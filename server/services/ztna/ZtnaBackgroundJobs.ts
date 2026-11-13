// ============================================================================
// SKANDA ZTNA — BACKGROUND JOBS
// Path: server/services/ztna/ZtnaBackgroundJobs.ts
//
// Periodic, tenant-scoped jobs for tenants that have ZTNA enabled:
//  - enforcement reconciliation (confirm / time-out REQUESTED actions, drift findings)
//  - JIT grant expiry (verified revocation)
// Timers are unref()'d so they never keep a process alive. Disable with
// SKANDA_ZTNA_JOBS=off (used by the test suites).
// ============================================================================

import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { ztnaFeatureFlagService } from './ZtnaFeatureFlagService.js';
import { ztnaEnforcementService } from './ZtnaEnforcementService.js';
import { ztnaThirdPartyAccessService } from './ZtnaThirdPartyAccessService.js';

let started = false;
let running = false;

export async function runZtnaJobsOnce(): Promise<{ tenants: number; errors: number }> {
  if (running) return { tenants: 0, errors: 0 };
  running = true;
  let errors = 0;
  let tenants = 0;
  try {
    if (!ztnaRepository.isPersistent()) return { tenants: 0, errors: 0 };
    for (const tenantId of ztnaRepository.getTenantsWithFeatureFlags()) {
      if (!ztnaFeatureFlagService.isZtnaEnabled(tenantId)) continue;
      tenants++;
      try {
        await ztnaEnforcementService.reconcile(tenantId);
        if (ztnaFeatureFlagService.isJitEnabled(tenantId)) await ztnaThirdPartyAccessService.revokeExpiredGrants(tenantId);
      } catch (err: any) {
        errors++;
        console.error(`[ztna-jobs] tenant job failed (${err?.code || 'ERROR'})`);
      }
    }
  } finally {
    running = false;
  }
  return { tenants, errors };
}

export function startZtnaBackgroundJobs(intervalMs = Number(process.env.SKANDA_ZTNA_JOB_INTERVAL_MS || 60000)): void {
  if (started || process.env.SKANDA_ZTNA_JOBS === 'off') return;
  started = true;
  const timer = setInterval(() => { void runZtnaJobsOnce(); }, intervalMs);
  timer.unref();
}
