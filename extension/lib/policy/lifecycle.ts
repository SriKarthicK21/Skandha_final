// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — EXTENSION POLICY LIFECYCLE COORDINATOR
// Path: extension/lib/policy/lifecycle.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-7, WS-8)
// Coordinates background policy synchronization, staged verification,
// atomic IndexedDB activation, time integrity checks, and tab broadcasts.
// ============================================================================

import type {
  ExtensionPolicyPackage,
  PolicyValidityState
} from './types.js';
import { ExtensionPolicyStore } from './store.js';
import { ExtensionManifestManager } from './manifestManager.js';
import { ExtensionSignatureVerifier } from './signatureVerifier.js';
import { ExtensionPolicyClient } from './client.js';

export class ExtensionPolicyLifecycle {
  private static lastKnownServerTime: number = 0;
  private static anchorPerfNow: number = 0;

  /**
   * Updates time anchor from server response headers.
   */
  public static recordServerTimeAnchor(serverDateHeader: string): void {
    const parsed = Date.parse(serverDateHeader);
    if (!isNaN(parsed)) {
      this.lastKnownServerTime = parsed;
      this.anchorPerfNow = performance.now();
    }
  }

  /**
   * Evaluates system clock integrity against monotonic counters.
   */
  public static checkClockIntegrity(): { ok: boolean; reason?: string } {
    if (this.lastKnownServerTime === 0) {
      return { ok: true }; // Not yet anchored
    }

    const elapsedWall = Date.now() - this.lastKnownServerTime;
    const elapsedMono = performance.now() - this.anchorPerfNow;

    // Detect clock rollback (wall clock moved backward)
    if (elapsedWall < -300_000) {
      return { ok: false, reason: 'SYSTEM_CLOCK_ROLLBACK_DETECTED' };
    }

    // Detect forward jump anomaly (> 30 days jump while monotonic timer ran < 1 day)
    if (elapsedWall > 30 * 86_400_000 && elapsedMono < 86_400_000) {
      return { ok: false, reason: 'SYSTEM_CLOCK_FORWARD_JUMP_DETECTED' };
    }

    return { ok: true };
  }

  /**
   * Evaluates the validity state of the active policy.
   */
  public static evaluatePolicyValidity(policy: ExtensionPolicyPackage): PolicyValidityState {
    const now = Date.now();
    const validUntilMs = Date.parse(policy.valid_until);

    if (isNaN(validUntilMs)) {
      return 'CORRUPTED';
    }

    // Valid until nominal expiration
    if (now <= validUntilMs) {
      return 'FRESH_ACTIVE';
    }

    // Grace period: valid_until to valid_until + 7 days
    if (now <= validUntilMs + 7 * 86_400_000) {
      return 'GRACE_PERIOD';
    }

    // Beyond grace period: expired/stale
    return 'EXPIRED_STALE';
  }

  /**
   * Executes the full policy synchronization sequence.
   */
  public static async synchronize(enrolledTenantId?: string): Promise<{
    updated: boolean;
    packageId?: string;
    version?: number;
    error?: string;
  }> {
    try {
      const clockCheck = this.checkClockIntegrity();
      if (!clockCheck.ok) {
        return { updated: false, error: clockCheck.reason };
      }

      const activePointer = await ExtensionPolicyStore.getActivePointer();
      const currentSeq = activePointer?.sequence_number ?? 0;

      // 1. Fetch current policy package
      const packageResult = await ExtensionPolicyClient.fetchCurrentPackage();
      if (packageResult.notModified || !packageResult.rawJws) {
        return { updated: false };
      }

      const rawJws = packageResult.rawJws;
      const parts = rawJws.split('.');
      if (parts.length !== 3) {
        return { updated: false, error: 'ERR_MALFORMED_JWS' };
      }

      const header = JSON.parse(ExtensionSignatureVerifier.base64UrlToString(parts[0]));
      const signingKey = await ExtensionManifestManager.getAuthorizedKey(header.kid);

      if (!signingKey) {
        return { updated: false, error: `ERR_UNAUTHORIZED_KEY: kid '${header.kid}' is not in trust manifest` };
      }

      // 2. Cryptographic verification & anti-rollback assertion
      const verifResult = await ExtensionSignatureVerifier.verifyPolicyJws(
        rawJws,
        signingKey,
        currentSeq,
        enrolledTenantId
      );

      if (!verifResult.valid || !verifResult.payload) {
        // Acknowledge failure
        await ExtensionPolicyClient.acknowledge({
          packageId: 'unknown',
          version: 0,
          sequenceNumber: 0,
          manifestEpoch: 0,
          status: 'FAILED',
          errorCode: verifResult.errorCode,
          errorMessage: verifResult.errorMessage
        });
        return { updated: false, error: verifResult.errorMessage };
      }

      const verifiedPackage = verifResult.payload;

      // 3. Stage in IndexedDB
      await ExtensionPolicyStore.stagePolicy({
        package_id: verifiedPackage.package_id,
        raw_jws: rawJws,
        parsed_package: verifiedPackage,
        verified_at: new Date().toISOString()
      });

      // 4. Atomic Activation
      const activatedPointer = await ExtensionPolicyStore.activateStagedPolicy(verifiedPackage.package_id);

      // 5. Broadcast to content scripts / tabs
      if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.query) {
        try {
          const tabs = await chrome.tabs.query({});
          for (const tab of tabs) {
            if (tab.id) {
              chrome.tabs.sendMessage(tab.id, {
                type: 'POLICY_UPDATED',
                version: activatedPointer.version,
                package_id: activatedPointer.package_id
              }).catch(() => {});
            }
          }
        } catch {
          // Tab broadcast non-fatal
        }
      }

      // 6. Acknowledge activation to backend
      await ExtensionPolicyClient.acknowledge({
        packageId: verifiedPackage.package_id,
        version: verifiedPackage.version,
        sequenceNumber: verifiedPackage.sequence_number,
        manifestEpoch: verifiedPackage.manifest_epoch,
        status: 'ACTIVATED'
      });

      return {
        updated: true,
        packageId: verifiedPackage.package_id,
        version: verifiedPackage.version
      };
    } catch (err: any) {
      return { updated: false, error: err.message || 'Policy sync error' };
    }
  }
}
