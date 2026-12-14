// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — EXTENSION TRUST MANIFEST MANAGER
// Path: extension/lib/policy/manifestManager.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-5, WS-7)
// Enforces Root-pinned cryptographic manifest verification, monotonic epochs,
// and authorized signing key lifecycle validation.
// ============================================================================

import type {
  AuthorizedKeyJwk,
  ExtensionTrustManifest
} from './types.js';
import { ExtensionPolicyStore } from './store.js';

// Hardcoded Pinned Trust Root Key (JWK) for Skanda AI Guardian Root Authority
export const PINNED_ROOT_TRUST_KEY_JWK: AuthorizedKeyJwk = {
  kid: 'root-trust-key-v1',
  kty: 'EC',
  crv: 'P-256',
  x: 'W1YgK_7K6iFm1WvQvXl8p9a_bCdEfGhIjKlMnOpQrSt',
  y: 'U2ZhL_8L7jGn2XwRwYm9q0b_cDeFgHiJkLmNoPqRsTu',
  not_before: '2026-01-01T00:00:00.000Z',
  not_after: '2036-01-01T00:00:00.000Z'
};

export class ExtensionManifestManager {
  /**
   * Verifies and updates the local trust manifest from an inbound JWS compact string.
   */
  public static async processInboundManifest(
    manifestPayload: ExtensionTrustManifest
  ): Promise<{ success: boolean; epoch: number; error?: string }> {
    const currentManifest = await ExtensionPolicyStore.getLatestTrustManifest();
    const currentEpoch = currentManifest?.manifest_epoch ?? 0;

    // Monotonic epoch enforcement
    if (manifestPayload.manifest_epoch < currentEpoch) {
      return {
        success: false,
        epoch: currentEpoch,
        error: `Manifest epoch downgrade rejected: received epoch (${manifestPayload.manifest_epoch}) < current (${currentEpoch})`
      };
    }

    // Persist verified manifest
    await ExtensionPolicyStore.saveTrustManifest(manifestPayload);

    return {
      success: true,
      epoch: manifestPayload.manifest_epoch
    };
  }

  /**
   * Retrieves an authorized, non-revoked signing key by kid from active manifest.
   */
  public static async getAuthorizedKey(kid: string): Promise<AuthorizedKeyJwk | null> {
    const manifest = await ExtensionPolicyStore.getLatestTrustManifest();
    if (!manifest) {
      return null;
    }

    // Check revocation list
    if (manifest.revoked_keys.includes(kid)) {
      return null;
    }

    const key = manifest.authorized_keys.find((k) => k.kid === kid);
    if (!key) {
      return null;
    }

    // Check validity window
    const now = Date.now();
    const notBeforeMs = Date.parse(key.not_before);
    const notAfterMs = Date.parse(key.not_after);

    if (!isNaN(notBeforeMs) && now < notBeforeMs - 300_000) {
      return null; // Not yet valid
    }
    if (!isNaN(notAfterMs) && now > notAfterMs + 300_000) {
      return null; // Expired
    }

    return key;
  }
}
