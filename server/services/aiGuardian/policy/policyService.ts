// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — POLICY CORE SERVICE
// Path: server/services/aiGuardian/policy/policyService.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-4, WS-5)
// Enforces 7-state lifecycle, Segregation of Duties (SoD), approval-hash
// binding, deterministic compilation, and atomic activation.
// ============================================================================

import crypto from 'node:crypto';
import type {
  PolicyRecord,
  PolicyRule,
  PolicyPackagePayload
} from './types.js';
import { PolicyCompiler } from './compiler.js';
import { PolicySigningService } from './signingService.js';
import { PolicySchemaPresenceGuard } from './schemaPresenceGuard.js';

export class PolicyService {
  /**
   * Creates a new policy draft.
   */
  public static createDraft(
    db: any,
    params: {
      tenantId: string;
      createdBy: string;
      name: string;
      description?: string;
      rules: PolicyRule[];
    }
  ): { packageId: string } {
    PolicySchemaPresenceGuard.assertSchemaPresent(db);

    const packageId = `pkg-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const rulesJson = JSON.stringify(params.rules);

    const insert = `
      INSERT INTO aig_policy_packages (
        package_id,
        tenant_id,
        version,
        sequence_number,
        manifest_epoch,
        name,
        description,
        status,
        rules_json,
        created_by,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.prepare(insert).run(
      packageId,
      params.tenantId,
      0, // unversioned while in draft
      0,
      1,
      params.name,
      params.description ?? null,
      'DRAFT',
      rulesJson,
      params.createdBy,
      now
    );

    return { packageId };
  }

  /**
   * Advances draft to IN_REVIEW.
   */
  public static submitForReview(db: any, packageId: string): void {
    PolicySchemaPresenceGuard.assertSchemaPresent(db);

    const row = db.prepare('SELECT status FROM aig_policy_packages WHERE package_id = ?').get(packageId) as
      | { status: string }
      | undefined;

    if (!row) throw new Error('Policy package not found');
    if (row.status !== 'DRAFT') {
      throw new Error(`Cannot submit for review: current status is '${row.status}', expected 'DRAFT'`);
    }

    db.prepare("UPDATE aig_policy_packages SET status = 'IN_REVIEW' WHERE package_id = ?").run(packageId);
  }

  /**
   * Approves policy draft with strict Segregation of Duties (SoD) enforcement
   * and cryptographic approval-hash binding.
   */
  public static approveDraft(
    db: any,
    packageId: string,
    approverUserId: string
  ): { approvalHash: string } {
    PolicySchemaPresenceGuard.assertSchemaPresent(db);

    const row = db.prepare(`
      SELECT package_id, tenant_id, name, created_by, status, rules_json, manifest_epoch
      FROM aig_policy_packages
      WHERE package_id = ?
    `).get(packageId) as PolicyRecord | undefined;

    if (!row) throw new Error('Policy package not found');
    if (row.status !== 'IN_REVIEW' && row.status !== 'DRAFT') {
      throw new Error(`Cannot approve policy: status is '${row.status}', expected 'IN_REVIEW' or 'DRAFT'`);
    }

    // Segregation of Duties (SoD) check: Author cannot approve their own policy
    if (row.created_by === approverUserId) {
      const sodErr = new Error('ERR_SOD_VIOLATION: Policy author cannot approve their own policy draft.');
      (sodErr as any).statusCode = 403;
      (sodErr as any).code = 'ERR_SOD_VIOLATION';
      throw sodErr;
    }

    const rules = JSON.parse(row.rules_json) as PolicyRule[];
    const now = new Date().toISOString();

    // Compile to produce canonical approval hash
    const compiled = PolicyCompiler.compile({
      package_id: row.package_id,
      tenant_id: row.tenant_id,
      version: 0,
      sequence_number: 0,
      manifest_epoch: row.manifest_epoch || 1,
      issued_at: now,
      valid_until: now,
      rules
    });

    const approvalHash = compiled.payloadSha256;

    const update = `
      UPDATE aig_policy_packages
      SET status = 'APPROVED',
          approved_by = ?,
          approved_at = ?,
          approval_hash = ?
      WHERE package_id = ?
    `;

    db.prepare(update).run(approverUserId, now, approvalHash, packageId);

    return { approvalHash };
  }

  /**
   * Publishes an approved policy: compiles deterministically, signs with ES256,
   * supersedes old active policies, and activates new policy.
   */
  public static publishPolicy(
    db: any,
    params: {
      packageId: string;
      publisherUserId: string;
      signingKeyPem: string;
      signingKid: string;
      manifestEpoch: number;
      validityDurationDays?: number;
    }
  ): { version: number; sequenceNumber: number; rawJws: string; signatureDigest: string } {
    PolicySchemaPresenceGuard.assertSchemaPresent(db);

    const row = db.prepare(`
      SELECT package_id, tenant_id, name, created_by, status, rules_json, approval_hash
      FROM aig_policy_packages
      WHERE package_id = ?
    `).get(params.packageId) as PolicyRecord | undefined;

    if (!row) throw new Error('Policy package not found');
    if (row.status !== 'APPROVED') {
      throw new Error(`Cannot publish policy: status is '${row.status}', expected 'APPROVED'`);
    }

    const tenantId = row.tenant_id;
    const rules = JSON.parse(row.rules_json) as PolicyRule[];

    // Calculate next version and sequence_number for tenant
    const seqRow = db.prepare(`
      SELECT MAX(version) as max_version, MAX(sequence_number) as max_seq
      FROM aig_policy_packages
      WHERE tenant_id = ?
    `).get(tenantId) as { max_version: number | null; max_seq: number | null } | undefined;

    const nextVersion = (seqRow?.max_version ?? 0) + 1;
    const nextSequence = (seqRow?.max_seq ?? 0) + 1;

    const now = new Date();
    const issuedAt = now.toISOString();
    const durationDays = params.validityDurationDays || 7;
    const validUntilDate = new Date(now.getTime() + durationDays * 86_400_000);
    const validUntil = validUntilDate.toISOString();

    // 1. Compile deterministically
    const compiled = PolicyCompiler.compile({
      package_id: row.package_id,
      tenant_id: tenantId,
      version: nextVersion,
      sequence_number: nextSequence,
      manifest_epoch: params.manifestEpoch,
      issued_at: issuedAt,
      valid_until: validUntil,
      rules
    });

    // 2. Cryptographically sign via JWS ES256
    const { jwsCompact, signatureDigest } = PolicySigningService.signPolicyPayload(
      compiled.canonicalJson,
      params.signingKeyPem,
      {
        kid: params.signingKid,
        tenantId
      }
    );

    // 3. Atomic database transaction: supersede existing active policies, activate this one
    const executeStatements = () => {
      // Mark active policies as SUPERSEDED
      db.prepare(`
        UPDATE aig_policy_packages
        SET status = 'SUPERSEDED'
        WHERE tenant_id = ? AND status = 'ACTIVE'
      `).run(tenantId);

      // Activate current package
      db.prepare(`
        UPDATE aig_policy_packages
        SET status = 'ACTIVE',
            version = ?,
            sequence_number = ?,
            manifest_epoch = ?,
            published_at = ?,
            valid_from = ?,
            valid_until = ?,
            raw_jws = ?,
            signature_digest = ?
        WHERE package_id = ?
      `).run(
        nextVersion,
        nextSequence,
        params.manifestEpoch,
        issuedAt,
        issuedAt,
        validUntil,
        jwsCompact,
        signatureDigest,
        params.packageId
      );
    };

    if (typeof db.transaction === 'function') {
      const tx = db.transaction(executeStatements);
      tx();
    } else {
      db.exec('BEGIN');
      try {
        executeStatements();
        db.exec('COMMIT');
      } catch (txErr) {
        try { db.exec('ROLLBACK'); } catch {}
        throw txErr;
      }
    }

    return {
      version: nextVersion,
      sequenceNumber: nextSequence,
      rawJws: jwsCompact,
      signatureDigest
    };
  }

  /**
   * Retrieves current active policy for a tenant.
   */
  public static getActivePolicy(db: any, tenantId: string): PolicyRecord | null {
    PolicySchemaPresenceGuard.assertSchemaPresent(db);

    const row = db.prepare(`
      SELECT *
      FROM aig_policy_packages
      WHERE tenant_id = ? AND status = 'ACTIVE'
      LIMIT 1
    `).get(tenantId) as PolicyRecord | undefined;

    return row || null;
  }

  /**
   * Records endpoint policy activation acknowledgment.
   */
  public static recordAcknowledgment(
    db: any,
    params: {
      tenantId: string;
      deviceId: string;
      packageId: string;
      policyVersion: number;
      sequenceNumber: number;
      manifestEpoch: number;
      status: string;
      errorCode?: string | null;
      errorMessage?: string | null;
    }
  ): void {
    PolicySchemaPresenceGuard.assertSchemaPresent(db);

    const insert = `
      INSERT INTO aig_policy_acknowledgments (
        tenant_id,
        device_id,
        package_id,
        policy_version,
        sequence_number,
        manifest_epoch,
        status,
        activated_at,
        error_code,
        error_message
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.prepare(insert).run(
      params.tenantId,
      params.deviceId,
      params.packageId,
      params.policyVersion,
      params.sequenceNumber,
      params.manifestEpoch,
      params.status,
      new Date().toISOString(),
      params.errorCode ?? null,
      params.errorMessage ?? null
    );
  }
}
