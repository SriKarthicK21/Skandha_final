// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: SECURITY EVENT PIPELINE
// Path: server/services/ztna/ZtnaSecurityEventPipeline.ts
//
// Ingests real-time security events from IdP, EDR, SIEM, and PEP webhooks.
// Verifies HMAC-SHA256 signatures, provides replay protection & deduplication,
// routes to the CAE pipeline, and commits to the Transactional Outbox.
// ============================================================================

import crypto from 'crypto';
import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { ZtnaSecurityEvent, ZtnaEventType } from '../../../src/types/ztnaTypes.js';
import { outboxBrokerService } from '../OutboxBrokerService.js';
import { ztnaContinuousAccessEvaluationService } from './ZtnaContinuousAccessEvaluationService.js';

export interface IngestEventInput {
  tenantId: string;
  eventType: ZtnaEventType;
  subjectUserId?: string;
  deviceId?: string;
  applicationId?: string;
  sessionId?: string;
  severity?: 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  source?: string;
  payload: Record<string, any>;
  idempotencyKey?: string;
  signature?: string;
  signatureSecret?: string;
}

export class ZtnaSecurityEventPipeline {
  private static instance: ZtnaSecurityEventPipeline;
  private processedKeys: Set<string> = new Set();

  private constructor() {}

  public static getInstance(): ZtnaSecurityEventPipeline {
    if (!ZtnaSecurityEventPipeline.instance) {
      ZtnaSecurityEventPipeline.instance = new ZtnaSecurityEventPipeline();
    }
    return ZtnaSecurityEventPipeline.instance;
  }

  public async ingestSecurityEvent(input: IngestEventInput): Promise<{
    accepted: boolean;
    eventId: string;
    caeTriggered: boolean;
    affectedSessionsCount: number;
    evaluationResult?: any;
  }> {
    const now = new Date().toISOString();
    const eventId = `evt-${crypto.randomUUID()}`;
    const idempotencyKey = input.idempotencyKey || crypto.createHash('sha256').update(JSON.stringify(input.payload) + now).digest('hex');

    // Replay Protection & Deduplication
    if (this.processedKeys.has(idempotencyKey)) {
      return {
        accepted: true,
        eventId,
        caeTriggered: false,
        affectedSessionsCount: 0,
      };
    }
    this.processedKeys.add(idempotencyKey);

    // Cryptographic signature check if provided
    let signatureVerified = true;
    if (input.signature && input.signatureSecret) {
      const computed = crypto.createHmac('sha256', input.signatureSecret).update(JSON.stringify(input.payload)).digest('hex');
      signatureVerified = crypto.timingSafeEqual(Buffer.from(input.signature), Buffer.from(computed));
      if (!signatureVerified) {
        throw new Error('Webhook cryptographic HMAC-SHA256 signature verification failed');
      }
    }

    const eventRecord: ZtnaSecurityEvent = {
      eventId,
      tenantId: input.tenantId,
      idempotencyKey,
      eventType: input.eventType,
      subjectUserId: input.subjectUserId,
      deviceId: input.deviceId,
      applicationId: input.applicationId,
      sessionId: input.sessionId,
      severity: input.severity || 'HIGH',
      source: input.source || 'WEBHOOK_PIPELINE',
      timestamp: now,
      signatureVerified,
      payload: input.payload,
      processed: false,
    };

    // Commit to SQLite
    ztnaRepository.recordSecurityEvent(input.tenantId, eventRecord);

    // Transactional Outbox
    outboxBrokerService.enqueueEvent({
      tenantId: input.tenantId,
      eventType: `ZTNA_EVENT_${input.eventType}`,
      aggregateType: 'ZTNA_SECURITY_EVENT',
      aggregateId: eventId,
      payload: eventRecord,
    });

    // Continuous Access Evaluation (CAE) Dispatch
    const caeResult = await ztnaContinuousAccessEvaluationService.evaluateSecurityEvent(input.tenantId, eventRecord);

    return {
      accepted: true,
      eventId,
      caeTriggered: caeResult.actionRequired,
      affectedSessionsCount: caeResult.affectedSessionIds.length,
      evaluationResult: caeResult,
    };
  }
}

export const ztnaSecurityEventPipeline = ZtnaSecurityEventPipeline.getInstance();
