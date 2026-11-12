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
  timestamp?: string | number;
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
    // 1. Timestamp Freshness Check (>300 seconds is rejected as expired replay)
    if (input.timestamp) {
      const eventTime = typeof input.timestamp === 'number' ? input.timestamp : new Date(input.timestamp).getTime();
      const nowMs = Date.now();
      if (isNaN(eventTime) || Math.abs(nowMs - eventTime) > 300 * 1000) {
        throw new Error('Webhook event timestamp expired or exceeded maximum clock skew tolerance (300s)');
      }
    }

    // 2. Cryptographic HMAC-SHA256 Signature Verification
    let signatureVerified = false;
    if (input.signature) {
      const secret = input.signatureSecret || process.env.ZTNA_WEBHOOK_SECRET || 'skanda_ztna_webhook_signing_key_2026';
      const computedHex = crypto.createHmac('sha256', secret).update(JSON.stringify(input.payload)).digest('hex');
      const sigClean = input.signature.replace(/^sha256=/, '').trim();

      // Safe buffer length comparison before timingSafeEqual to avoid RangeError
      const sigBuf = Buffer.from(sigClean, 'hex');
      const compBuf = Buffer.from(computedHex, 'hex');

      if (sigBuf.length === 0 || sigBuf.length !== compBuf.length || !crypto.timingSafeEqual(sigBuf, compBuf)) {
        throw new Error('Webhook cryptographic HMAC-SHA256 signature verification failed');
      }
      signatureVerified = true;
    }

    // 3. Replay Protection & Event Deduplication
    const idempotencyKey = input.idempotencyKey || (input.payload?.eventId ? `idemp-${input.payload.eventId}` : crypto.createHash('sha256').update(JSON.stringify(input.payload) + now).digest('hex'));

    if (this.processedKeys.has(idempotencyKey)) {
      return {
        accepted: true,
        eventId: `dedup-${idempotencyKey}`,
        caeTriggered: false,
        affectedSessionsCount: 0,
      };
    }
    this.processedKeys.add(idempotencyKey);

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
