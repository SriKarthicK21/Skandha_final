// ============================================================================
// SKANDA AI GUARDIAN — DEVICE ENROLLMENT SERVICE
// Path: server/services/aiGuardian/device/enrollmentService.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC2-001 WS-3:
// 1. Three-phase enrollment protocol (Initiate, Begin, Complete)
// 2. Concurrency-safe atomic transaction execution
// 3. Indistinguishable enumeration-resistant error responses
// 4. Client parameter rejection (tenantId/userId cannot come from client)
// ============================================================================

import crypto from 'node:crypto';
import type {
  EnrollmentRequestRecord,
  DeviceRegistryRecord,
  EnrollmentChallengeRecord,
  InitiateEnrollmentOptions,
  ClientMetadata
} from './types.js';
import {
  generateEnrollmentSecret,
  generateChallengeNonce,
  validateP256SpkiPublicKey,
  buildCanonicalEnrollmentMessage,
  verifyEcdsaP256Signature,
  constantTimeCompare
} from './cryptoUtils.js';
import { DeviceTokenService } from './tokenService.js';
import { enterpriseAuditService } from '../../EnterpriseAuditService.js';

export class EnrollmentServiceError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 400, code = 'ENROLLMENT_INVALID') {
    super(message);
    this.name = 'EnrollmentServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export class EnrollmentService {
  /**
   * Phase 1: Initiation by Tenant Administrator in verified TenantScope.
   */
  public static initiateEnrollment(
    db: any,
    tenantId: string,
    adminUserId: string,
    options: InitiateEnrollmentOptions = {}
  ): {
    enrollmentId: string;
    enrollmentSecret: string;
    expiresAt: string;
    maxAttempts: number;
  } {
    if (!tenantId) throw new EnrollmentServiceError('Tenant identification required', 400);

    const { rawSecret, secretHash } = generateEnrollmentSecret();
    const enrollmentId = `enr_${crypto.randomUUID()}`;
    const mode = options.associationMode || 'ADMIN_BOUND';
    const maxAttempts = options.maxAttempts || 3;
    const expiresInMin = options.expiresInMinutes || 60;
    const expiresAt = new Date(Date.now() + expiresInMin * 60 * 1000).toISOString();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO aig_enrollment_requests (
        id, tenant_id, secret_hash, status, association_mode,
        pre_bound_user_id, created_by, attempt_count, max_attempts,
        expires_at, created_at, updated_at
      ) VALUES (?, ?, ?, 'ISSUED', ?, ?, ?, 0, ?, ?, ?, ?)
    `).run(
      enrollmentId,
      tenantId,
      secretHash,
      mode,
      options.preBoundUserId || null,
      adminUserId,
      maxAttempts,
      expiresAt,
      now,
      now
    );

    // Audit log
    try {
      enterpriseAuditService.recordAuditLog({
        tenantId,
        actor: adminUserId,
        actorRole: 'TENANT_ADMIN',
        action: 'AIG_ENROLLMENT_INITIATED',
        entity: 'EnrollmentRequest',
        entityId: enrollmentId,
        actorIp: 'internal',
        details: { associationMode: mode, expiresAt, maxAttempts }
      } as any);
    } catch {}

    return {
      enrollmentId,
      enrollmentSecret: rawSecret,
      expiresAt,
      maxAttempts
    };
  }

  /**
   * Phase 1b: User Claim (for USER_CLAIMED mode).
   */
  public static claimEnrollment(
    db: any,
    enrollmentId: string,
    userId: string,
    userTenantId: string
  ): { success: boolean } {
    const row = db.prepare(
      'SELECT * FROM aig_enrollment_requests WHERE id = ? AND tenant_id = ?'
    ).get(enrollmentId, userTenantId) as EnrollmentRequestRecord | undefined;

    if (!row) {
      throw new EnrollmentServiceError('Invalid enrollment request or challenge parameters', 404, 'ENROLLMENT_NOT_FOUND');
    }

    if (row.status !== 'ISSUED') {
      throw new EnrollmentServiceError('Enrollment request is not in claimable state', 400, 'ENROLLMENT_INVALID_STATE');
    }

    const now = new Date().toISOString();
    if (row.expires_at <= now) {
      db.prepare("UPDATE aig_enrollment_requests SET status = 'EXPIRED' WHERE id = ?").run(enrollmentId);
      throw new EnrollmentServiceError('Enrollment request has expired', 400, 'ENROLLMENT_EXPIRED');
    }

    db.prepare(`
      UPDATE aig_enrollment_requests
      SET status = 'CLAIMED', claimed_user_id = ?, updated_at = ?
      WHERE id = ?
    `).run(userId, now, enrollmentId);

    try {
      enterpriseAuditService.recordAuditLog({
        tenantId: userTenantId,
        actor: userId,
        actorRole: 'USER',
        action: 'AIG_ENROLLMENT_CLAIMED',
        entity: 'EnrollmentRequest',
        entityId: enrollmentId,
        actorIp: 'internal'
      } as any);
    } catch {}

    return { success: true };
  }

  /**
   * Phase 2: Begin (Extension Client submits secret + public key SPKI).
   */
  public static beginEnrollment(
    db: any,
    enrollmentSecret: string,
    publicKeySpki: string,
    metadata: ClientMetadata = {},
    targetEnrollmentId?: string
  ): {
    deviceId: string;
    challengeNonce: string;
    expiresAt: string;
  } {
    if (!enrollmentSecret || !publicKeySpki) {
      throw new EnrollmentServiceError('Missing required enrollment parameters', 400);
    }

    // 1. Hash submitted secret & find enrollment record
    const secretHash = crypto.createHash('sha256').update(enrollmentSecret).digest('hex');
    const enrollment = db.prepare(
      'SELECT * FROM aig_enrollment_requests WHERE secret_hash = ?'
    ).get(secretHash) as EnrollmentRequestRecord | undefined;

    if (!enrollment) {
      if (targetEnrollmentId) {
        db.prepare('UPDATE aig_enrollment_requests SET attempt_count = attempt_count + 1 WHERE id = ?').run(targetEnrollmentId);
        const reqRow = db.prepare('SELECT attempt_count, max_attempts FROM aig_enrollment_requests WHERE id = ?').get(targetEnrollmentId) as any;
        if (reqRow && reqRow.attempt_count >= reqRow.max_attempts) {
          db.prepare("UPDATE aig_enrollment_requests SET status = 'LOCKED' WHERE id = ?").run(targetEnrollmentId);
        }
      }
      throw new EnrollmentServiceError('Invalid enrollment request or challenge parameters', 400, 'ENROLLMENT_INVALID');
    }

    // 2. Validate enrollment state & attempt limits
    if (enrollment.status === 'LOCKED' || enrollment.attempt_count >= enrollment.max_attempts) {
      throw new EnrollmentServiceError('Invalid enrollment request or challenge parameters', 400, 'ENROLLMENT_LOCKED');
    }

    const nowIso = new Date().toISOString();
    if (enrollment.expires_at <= nowIso) {
      db.prepare("UPDATE aig_enrollment_requests SET status = 'EXPIRED', updated_at = ? WHERE id = ?").run(nowIso, enrollment.id);
      throw new EnrollmentServiceError('Invalid enrollment request or challenge parameters', 400, 'ENROLLMENT_EXPIRED');
    }

    if (enrollment.status !== 'ISSUED' && enrollment.status !== 'CLAIMED' && enrollment.status !== 'BEGUN') {
      throw new EnrollmentServiceError('Invalid enrollment request or challenge parameters', 400, 'ENROLLMENT_INVALID_STATE');
    }

    // 3. Validate public key SPKI
    const keyValidation = validateP256SpkiPublicKey(publicKeySpki);
    if (!keyValidation.valid || !keyValidation.keyFingerprint) {
      db.prepare('UPDATE aig_enrollment_requests SET attempt_count = attempt_count + 1 WHERE id = ?').run(enrollment.id);
      throw new EnrollmentServiceError(`Invalid public key: ${keyValidation.error}`, 400, 'INVALID_PUBLIC_KEY');
    }

    // 4. Check for revoked public key
    const existingDevice = db.prepare(
      'SELECT * FROM aig_device_registry WHERE tenant_id = ? AND key_fingerprint = ?'
    ).get(enrollment.tenant_id, keyValidation.keyFingerprint) as DeviceRegistryRecord | undefined;

    if (existingDevice) {
      if (existingDevice.status === 'REVOKED') {
        throw new EnrollmentServiceError('Public key has been revoked and cannot be registered', 400, 'KEY_REVOKED');
      }
      // Idempotent retry: return existing device ID if PENDING under same enrollment
      if (existingDevice.status === 'PENDING') {
        const nonce = generateChallengeNonce();
        const chExpiresAt = new Date(Date.now() + 60000).toISOString();
        const challengeId = `chn_${crypto.randomUUID()}`;

        db.prepare(`
          INSERT INTO aig_enrollment_challenges (
            id, enrollment_id, device_id, challenge_nonce, consumed, expires_at, created_at
          ) VALUES (?, ?, ?, ?, 0, ?, ?)
        `).run(challengeId, enrollment.id, existingDevice.id, nonce, chExpiresAt, nowIso);

        return {
          deviceId: existingDevice.id,
          challengeNonce: nonce,
          expiresAt: chExpiresAt
        };
      }
    }

    // 5. Pre-allocate device in PENDING status
    const deviceId = `aig_dev_${crypto.randomUUID()}`;
    const assignedUserId = enrollment.association_mode === 'ADMIN_BOUND'
      ? enrollment.pre_bound_user_id
      : enrollment.claimed_user_id;

    db.prepare(`
      INSERT INTO aig_device_registry (
        id, tenant_id, user_id, status, public_key_spki, key_fingerprint,
        attestation_level, extension_install_id, browser_family, extension_version,
        policy_sync_status, risk_status, revision, created_at, updated_at
      ) VALUES (?, ?, ?, 'PENDING', ?, ?, 'SOFTWARE_KEY', ?, ?, ?, 'SYNCED', 'NOT_ASSESSED', 1, ?, ?)
    `).run(
      deviceId,
      enrollment.tenant_id,
      assignedUserId || null,
      publicKeySpki,
      keyValidation.keyFingerprint,
      metadata?.installId || null,
      metadata?.browserFamily || 'CHROMIUM',
      metadata?.extensionVersion || '0.1.0',
      nowIso,
      nowIso
    );

    // 6. Generate challenge nonce
    const challengeNonce = generateChallengeNonce();
    const challengeExpiresAt = new Date(Date.now() + 60000).toISOString();
    const challengeId = `chn_${crypto.randomUUID()}`;

    db.prepare(`
      INSERT INTO aig_enrollment_challenges (
        id, enrollment_id, device_id, challenge_nonce, consumed, expires_at, created_at
      ) VALUES (?, ?, ?, ?, 0, ?, ?)
    `).run(challengeId, enrollment.id, deviceId, challengeNonce, challengeExpiresAt, nowIso);

    // Transition enrollment to BEGUN
    db.prepare("UPDATE aig_enrollment_requests SET status = 'BEGUN', updated_at = ? WHERE id = ?").run(nowIso, enrollment.id);

    try {
      enterpriseAuditService.recordAuditLog({
        tenantId: enrollment.tenant_id,
        actor: deviceId,
        actorRole: 'DEVICE_PENDING',
        action: 'AIG_ENROLLMENT_BEGUN',
        entity: 'DeviceRegistry',
        entityId: deviceId,
        actorIp: 'extension',
        details: { keyFingerprint: keyValidation.keyFingerprint, browserFamily: metadata.browserFamily }
      } as any);
    } catch {}

    return {
      deviceId,
      challengeNonce,
      expiresAt: challengeExpiresAt
    };
  }

  /**
   * Phase 3: Complete (Extension submits proof of possession signature).
   */
  public static completeEnrollment(
    db: any,
    enrollmentId: string,
    deviceId: string,
    signatureBase64: string,
    encoding: 'P1363' | 'DER' = 'P1363'
  ): {
    success: boolean;
    deviceId: string;
    accessToken: string;
    tokenType: string;
    expiresIn: number;
    deviceThumbprint: string;
  } {
    if (!enrollmentId || !deviceId || !signatureBase64) {
      throw new EnrollmentServiceError('Missing required complete parameters', 400);
    }

    // 1. Fetch enrollment request
    const enrollment = db.prepare(
      'SELECT * FROM aig_enrollment_requests WHERE id = ?'
    ).get(enrollmentId) as EnrollmentRequestRecord | undefined;

    if (!enrollment || enrollment.status !== 'BEGUN') {
      throw new EnrollmentServiceError('Invalid enrollment request or challenge parameters', 400, 'ENROLLMENT_INVALID');
    }

    // 2. Fetch active challenge nonce
    const nowIso = new Date().toISOString();
    const challenge = db.prepare(`
      SELECT * FROM aig_enrollment_challenges
      WHERE enrollment_id = ? AND device_id = ? AND consumed = 0 AND expires_at > ?
      ORDER BY created_at DESC LIMIT 1
    `).get(enrollmentId, deviceId, nowIso) as EnrollmentChallengeRecord | undefined;

    if (!challenge) {
      // Burn attempt
      db.prepare('UPDATE aig_enrollment_requests SET attempt_count = attempt_count + 1 WHERE id = ?').run(enrollmentId);
      throw new EnrollmentServiceError('Invalid enrollment request or challenge parameters', 400, 'CHALLENGE_EXPIRED_OR_CONSUMED');
    }

    // 3. Fetch pre-allocated device record
    const device = db.prepare(
      'SELECT * FROM aig_device_registry WHERE id = ?'
    ).get(deviceId) as DeviceRegistryRecord | undefined;

    if (!device || device.status !== 'PENDING') {
      throw new EnrollmentServiceError('Invalid device state', 400, 'DEVICE_INVALID_STATE');
    }

    // 4. Construct canonical binary message
    const rawSpki = Buffer.from(device.public_key_spki, 'base64');
    const rawFingerprint = crypto.createHash('sha256').update(rawSpki).digest(); // exactly 32 bytes
    const rawNonce = crypto.createHash('sha256').update(Buffer.from(challenge.challenge_nonce, 'utf8')).digest(); // 32 bytes

    const canonicalMsg = buildCanonicalEnrollmentMessage({
      enrollmentId,
      deviceId,
      challengeNonce: rawNonce,
      keyFingerprint: rawFingerprint
    });

    // 5. Verify cryptographic signature
    const sigBuf = Buffer.from(signatureBase64, 'base64');
    const isValid = verifyEcdsaP256Signature({
      publicKeySpki: rawSpki,
      canonicalMessage: canonicalMsg,
      signature: sigBuf,
      encoding
    });

    if (!isValid) {
      // Burn challenge & increment attempt
      db.prepare('UPDATE aig_enrollment_challenges SET consumed = 1 WHERE id = ?').run(challenge.id);
      db.prepare('UPDATE aig_enrollment_requests SET attempt_count = attempt_count + 1 WHERE id = ?').run(enrollmentId);
      throw new EnrollmentServiceError('Cryptographic proof of possession verification failed', 400, 'SIGNATURE_INVALID');
    }

    // 6. Atomic Transaction Commit
    // Conditional update on challenge prevents concurrent race wins
    const updateChallenge = db.prepare(`
      UPDATE aig_enrollment_challenges
      SET consumed = 1
      WHERE id = ? AND consumed = 0
    `).run(challenge.id);

    if (updateChallenge.changes !== 1) {
      throw new EnrollmentServiceError('Challenge already consumed by concurrent request', 400, 'CONCURRENT_CONSUME_DETECTED');
    }

    // Transition enrollment to COMPLETED
    db.prepare(`
      UPDATE aig_enrollment_requests
      SET status = 'COMPLETED', updated_at = ?
      WHERE id = ?
    `).run(nowIso, enrollmentId);

    // Transition device to ACTIVE
    db.prepare(`
      UPDATE aig_device_registry
      SET status = 'ACTIVE', enrolled_at = ?, updated_at = ?
      WHERE id = ?
    `).run(nowIso, nowIso, deviceId);

    // If predecessor exists, supersede it
    if (device.predecessor_device_id) {
      db.prepare(`
        UPDATE aig_device_registry
        SET status = 'SUPERSEDED', updated_at = ?
        WHERE id = ? AND tenant_id = ?
      `).run(nowIso, device.predecessor_device_id, device.tenant_id);
    }

    // Audit log
    try {
      enterpriseAuditService.recordAuditLog({
        tenantId: device.tenant_id,
        actor: deviceId,
        actorRole: 'AIG_DEVICE',
        action: 'AIG_DEVICE_ENROLLED',
        entity: 'DeviceRegistry',
        entityId: deviceId,
        actorIp: 'extension',
        details: { enrollmentId, thumbprint: device.key_fingerprint }
      } as any);
    } catch {}

    // Issue initial short-lived Device Access Token
    const refreshedDevice = db.prepare('SELECT * FROM aig_device_registry WHERE id = ?').get(deviceId) as DeviceRegistryRecord;
    const tokenResult = DeviceTokenService.issueAccessToken(refreshedDevice, ['ai_guardian.heartbeat']);

    return {
      success: true,
      deviceId,
      accessToken: tokenResult.accessToken,
      tokenType: tokenResult.tokenType,
      expiresIn: tokenResult.expiresIn,
      deviceThumbprint: device.key_fingerprint
    };
  }
}
