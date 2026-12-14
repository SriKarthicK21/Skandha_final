// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: SECURITY EVENT PIPELINE
// Path: server/services/ztna/ZtnaSecurityEventPipeline.ts
//
// Ingests security events from IdP / EDR / PEP webhooks (ZTNA-005, ZTNA-015):
//  - signing secret is mandatory (ZTNA_WEBHOOK_SECRET, >= 32 chars); no fallback;
//  - signature, timestamp and idempotency key are all mandatory;
//  - the HMAC covers `${timestamp}.${idempotencyKey}.${body}` so neither the
//    timestamp nor the idempotency key can be altered to replay a captured event;
//  - timestamp must be within ±300 s;
//  - de-duplication is tenant-scoped and durable (UNIQUE(tenant_id, idempotency_key))
//    with a bounded in-memory front cache;
//  - event types and severities are validated against the documented enums.
// ============================================================================

import crypto from 'crypto';
import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { ZtnaSecurityEvent, ZtnaEventType } from '../../../src/types/ztnaTypes.js';
import { outboxBrokerService } from '../OutboxBrokerService.js';
import { ztnaContinuousAccessEvaluationService } from './ZtnaContinuousAccessEvaluationService.js';
import { ZtnaError } from './ZtnaErrors.js';
import { ztnaWebhookVerificationService } from './ZtnaWebhookVerificationService.js';

export const WEBHOOK_MAX_SKEW_SECONDS = 300;
const MIN_SECRET_LENGTH = 32;
const DEDUP_CACHE_MAX = 50000;

export const ZTNA_EVENT_TYPES: ReadonlyArray<ZtnaEventType> = [
  'USER_TERMINATED', 'USER_ACCOUNT_DISABLED', 'MFA_REVOKED', 'DEVICE_NON_COMPLIANT', 'DEVICE_EDR_COMPROMISED',
  'IDENTITY_RISK_ELEVATED', 'IMPOSSIBLE_TRAVEL_DETECTED', 'RESOURCE_SENSITIVITY_ELEVATED', 'POLICY_UPDATED',
  'PEP_SESSION_TERMINATED_EXTERNALLY', 'ADMIN_EMERGENCY_REVOCATION', 'JIT_GRANT_EXPIRED',
];
const SEVERITIES = ['INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;

export interface IngestEventInput {
  tenantId?: string;
  /** Exact body string that was signed (for JSON bodies: JSON.stringify of the parsed body). */
  body: string;
  rawBody?: Buffer | string;
  payload: Record<string, any>;
  signature?: string;
  timestamp?: string;
  idempotencyKey?: string;
  source?: string;
  keyId?: string;
}

export function resolveWebhookSecret(): string {
  const secret = process.env.ZTNA_WEBHOOK_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new ZtnaError('WEBHOOK_SECRET_NOT_CONFIGURED', 'Webhook ingestion is disabled: ZTNA_WEBHOOK_SECRET (>= 32 characters) is not configured');
  }
  return secret;
}

/** Computes the expected signature. Exported for senders/tests. */
export function signWebhook(secret: string, timestamp: string, idempotencyKey: string, body: string): string {
  return crypto.createHmac('sha256', secret).update(`${timestamp}.${idempotencyKey}.${body}`).digest('hex');
}

function parseTimestampSeconds(ts: string): number {
  if (/^\d{10}$/.test(ts)) return Number(ts);
  if (/^\d{13}$/.test(ts)) return Math.floor(Number(ts) / 1000);
  const ms = Date.parse(ts);
  return Number.isNaN(ms) ? NaN : Math.floor(ms / 1000);
}

export class ZtnaSecurityEventPipeline {
  private static instance: ZtnaSecurityEventPipeline;
  private recentKeys: Map<string, number> = new Map(); // `${tenant}\u0000${key}` → expiry ms

  private constructor() {}

  public static getInstance(): ZtnaSecurityEventPipeline {
    if (!ZtnaSecurityEventPipeline.instance) {
      ZtnaSecurityEventPipeline.instance = new ZtnaSecurityEventPipeline();
    }
    return ZtnaSecurityEventPipeline.instance;
  }

  private seenRecently(tenantId: string, key: string): boolean {
    const k = `${tenantId}\u0000${key}`;
    const exp = this.recentKeys.get(k);
    if (exp && exp > Date.now()) return true;
    if (exp) this.recentKeys.delete(k);
    return false;
  }

  private remember(tenantId: string, key: string): void {
    if (this.recentKeys.size >= DEDUP_CACHE_MAX) {
      const oldest = this.recentKeys.keys().next().value;
      if (oldest !== undefined) this.recentKeys.delete(oldest);
    }
    this.recentKeys.set(`${tenantId}\u0000${key}`, Date.now() + 24 * 3600 * 1000);
  }

  /** Verifies authenticity, freshness and uniqueness. Throws ZtnaError on any failure. */
  public verify(input: IngestEventInput): { timestampSeconds: number; idempotencyKey: string } {
    const secret = resolveWebhookSecret();
    const idempotencyKey = (input.idempotencyKey || '').trim();
    if (!idempotencyKey || idempotencyKey.length > 200) {
      throw new ZtnaError('WEBHOOK_IDEMPOTENCY_KEY_REQUIRED', 'Idempotency-Key header (1–200 chars) is required');
    }
    const ts = (input.timestamp || '').trim();
    const tsSeconds = ts ? parseTimestampSeconds(ts) : NaN;
    if (!ts || Number.isNaN(tsSeconds) || Math.abs(Math.floor(Date.now() / 1000) - tsSeconds) > WEBHOOK_MAX_SKEW_SECONDS) {
      throw new ZtnaError('WEBHOOK_TIMESTAMP_INVALID', `X-ZTNA-Timestamp is missing or outside the ±${WEBHOOK_MAX_SKEW_SECONDS}s window`);
    }
    const provided = (input.signature || '').replace(/^sha256=/, '').trim();
    const expected = signWebhook(secret, ts, idempotencyKey, input.body);
    const a = Buffer.from(provided, 'hex');
    const b = Buffer.from(expected, 'hex');
    if (!/^[0-9a-fA-F]{64}$/.test(provided) || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new ZtnaError('WEBHOOK_SIGNATURE_INVALID', 'Webhook HMAC-SHA256 signature verification failed');
    }
    return { timestampSeconds: tsSeconds, idempotencyKey };
  }

  public async ingestSecurityEvent(input: IngestEventInput): Promise<{
    accepted: boolean;
    duplicate: boolean;
    eventId: string | null;
    caeTriggered: boolean;
    affectedSessionsCount: number;
    evaluationResult?: any;
    tenantId: string;
  }> {
    const receivedAt = new Date().toISOString();
    let tenantId = input.tenantId || '';
    let idempotencyKey = (input.idempotencyKey || '').trim();

    if (input.keyId) {
      // Per-tenant verified credential ingress (FIND-006 / WS-1 remediation)
      const result = ztnaWebhookVerificationService.verifyWebhookRequest({
        keyId: input.keyId,
        signatureHeader: input.signature,
        timestampHeader: input.timestamp,
        idempotencyKey: input.idempotencyKey,
        rawBody: input.rawBody || input.body,
        parsedBody: input.payload,
      });
      tenantId = result.tenantId;
      idempotencyKey = result.idempotencyKey;
    } else {
      // Legacy global verification (if keyId not provided)
      const verified = this.verify(input as any);
      idempotencyKey = verified.idempotencyKey;
      if (!tenantId) {
        throw new ZtnaError('VALIDATION_ERROR', 'tenantId is required when keyId is omitted');
      }
    }

    const p = input.payload || {};
    if (!ZTNA_EVENT_TYPES.includes(p.eventType)) {
      throw new ZtnaError('VALIDATION_ERROR', `Unsupported eventType '${String(p.eventType)}'`);
    }
    const severity = p.severity === undefined ? 'MEDIUM' : p.severity;
    if (!SEVERITIES.includes(severity)) throw new ZtnaError('VALIDATION_ERROR', `Unsupported severity '${String(p.severity)}'`);
    const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 200) : undefined);

    if (this.seenRecently(tenantId, idempotencyKey) || ztnaRepository.hasSecurityEvent(tenantId, idempotencyKey)) {
      return { accepted: true, duplicate: true, eventId: null, caeTriggered: false, affectedSessionsCount: 0, tenantId };
    }

    const eventRecord: ZtnaSecurityEvent = {
      eventId: `evt-${crypto.randomUUID()}`,
      tenantId,
      idempotencyKey,
      eventType: p.eventType,
      subjectUserId: str(p.userId ?? p.subjectUserId),
      deviceId: str(p.deviceId),
      applicationId: str(p.applicationId),
      sessionId: str(p.sessionId),
      severity,
      source: str(input.source) || (input.keyId ? 'TENANT_VERIFIED_WEBHOOK' : 'SIGNED_WEBHOOK'),
      timestamp: receivedAt,
      signatureVerified: true,
      payload: p,
      processed: false,
    };

    const inserted = ztnaRepository.recordSecurityEvent(tenantId, eventRecord);
    this.remember(tenantId, idempotencyKey);
    if (!inserted) {
      return { accepted: true, duplicate: true, eventId: null, caeTriggered: false, affectedSessionsCount: 0, tenantId };
    }

    outboxBrokerService.enqueueEvent({
      tenantId,
      eventType: `ZTNA_EVENT_${eventRecord.eventType}`,
      aggregateType: 'ZTNA_SECURITY_EVENT',
      aggregateId: eventRecord.eventId,
      payload: eventRecord,
    });

    const caeResult = await ztnaContinuousAccessEvaluationService.evaluateSecurityEvent(tenantId, eventRecord, { eventReceivedAt: receivedAt });
    ztnaRepository.markSecurityEventProcessed(tenantId, eventRecord.eventId, {
      actionRequired: caeResult.actionRequired,
      actionType: caeResult.actionType,
      enforcementStatus: caeResult.enforcementStatus,
      affectedSessionIds: caeResult.affectedSessionIds,
      evaluatedAt: caeResult.evaluatedAt,
    });

    return {
      accepted: true,
      duplicate: false,
      eventId: eventRecord.eventId,
      caeTriggered: caeResult.actionRequired,
      affectedSessionsCount: caeResult.affectedSessionIds.length,
      evaluationResult: caeResult,
      tenantId,
    };
  }

  /** Test hook. */
  public clearReplayCache(): void {
    this.recentKeys.clear();
  }
}

export const ztnaSecurityEventPipeline = ZtnaSecurityEventPipeline.getInstance();
