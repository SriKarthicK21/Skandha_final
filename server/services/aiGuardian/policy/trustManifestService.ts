// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — POLICY TRUST MANIFEST SERVICE
// Path: server/services/aiGuardian/policy/trustManifestService.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-5)
// Manages Root-signed cryptographic trust manifests with monotonic epochs.
// ============================================================================

import crypto from 'node:crypto';
import type { TrustManifest, AuthorizedKey } from './types.js';
import { PolicySigningService } from './signingService.js';
import { PolicySchemaPresenceGuard } from './schemaPresenceGuard.js';

export class TrustManifestService {
  /**
   * Generates a signed trust manifest and persists it to the database.
   */
  public static publishManifest(
    db: any,
    rootPrivateKeyPem: string,
    params: {
      manifestEpoch: number;
      issuedAt: string;
      validUntil: string;
      authorizedKeys: AuthorizedKey[];
      revokedKeys: string[];
    }
  ): { manifest: TrustManifest; rawJws: string; manifestSha256: string } {
    PolicySchemaPresenceGuard.assertSchemaPresent(db);

    // Verify monotonic epoch
    const existingRow = db.prepare(
      'SELECT MAX(manifest_epoch) as max_epoch FROM aig_policy_trust_manifest'
    ).get() as { max_epoch: number | null } | undefined;

    const currentMaxEpoch = existingRow?.max_epoch ?? 0;
    if (params.manifestEpoch <= currentMaxEpoch && currentMaxEpoch > 0) {
      throw new Error(
        `Manifest epoch downgrade or replay rejected: new epoch (${params.manifestEpoch}) <= current max (${currentMaxEpoch})`
      );
    }

    const manifest: TrustManifest = {
      manifest_epoch: params.manifestEpoch,
      issued_at: params.issuedAt,
      valid_until: params.validUntil,
      authorized_keys: params.authorizedKeys,
      revoked_keys: params.revokedKeys
    };

    const canonicalJson = JSON.stringify(manifest, Object.keys(manifest).sort());
    const manifestSha256 = crypto.createHash('sha256').update(canonicalJson, 'utf8').digest('hex');

    // Sign manifest using Root Key
    const { jwsCompact } = PolicySigningService.signPolicyPayload(
      canonicalJson,
      rootPrivateKeyPem,
      {
        kid: 'root-trust-key-v1',
        tenantId: 'system',
        criticalExtensions: ['bcf']
      }
    );

    // Persist to aig_policy_trust_manifest
    const insertStmt = db.prepare(`
      INSERT INTO aig_policy_trust_manifest (
        manifest_epoch,
        raw_jws,
        manifest_sha256,
        published_at,
        valid_until
      ) VALUES (?, ?, ?, ?, ?)
    `);

    insertStmt.run(
      params.manifestEpoch,
      jwsCompact,
      manifestSha256,
      params.issuedAt,
      params.validUntil
    );

    return {
      manifest,
      rawJws: jwsCompact,
      manifestSha256
    };
  }

  /**
   * Retrieves the latest active trust manifest from the database.
   */
  public static getLatestManifest(db: any): { manifest_epoch: number; raw_jws: string; manifest_sha256: string } | null {
    PolicySchemaPresenceGuard.assertSchemaPresent(db);

    const row = db.prepare(`
      SELECT manifest_epoch, raw_jws, manifest_sha256
      FROM aig_policy_trust_manifest
      ORDER BY manifest_epoch DESC
      LIMIT 1
    `).get() as { manifest_epoch: number; raw_jws: string; manifest_sha256: string } | undefined;

    return row || null;
  }
}
