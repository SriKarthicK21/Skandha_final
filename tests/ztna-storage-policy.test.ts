// ============================================================================
// SKANDA ZTNA — STORAGE POLICY TESTS (ADR-007 / acceptance criterion C10)
// ============================================================================
import './ztna/env.js';
import '../server/services/audit/registerDurableAudit.js';
import assert from 'node:assert/strict';
import { test, run } from './ztna/harness.js';
import { getSqliteDriverInfo } from '../server/db/sqliteManager.js';
import { ztnaRepository } from '../server/repositories/ZtnaRepository.js';
import { newTenant, enableZtna, addApp } from './ztna/helpers.js';

const info = getSqliteDriverInfo();
console.log(`  (active SQLite driver: ${info.driver}, support level: ${info.supportLevel})`);

function withEnv(env: Record<string, string | undefined>, fn: () => void) {
  const saved: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) { saved[k] = process.env[k]; if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  try { fn(); } finally { for (const k of Object.keys(saved)) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; } }
}

test('Driver is detected and classified (better-sqlite3 = STABLE, node:sqlite = EXPERIMENTAL)', () => {
  assert.ok(['better-sqlite3', 'node:sqlite'].includes(info.driver));
  assert.equal(info.supportLevel, info.driver === 'better-sqlite3' ? 'STABLE' : 'EXPERIMENTAL');
});

test('Non-production: writes accepted with either driver', () => {
  withEnv({ NODE_ENV: 'test' }, () => assert.equal(ztnaRepository.storageStatus().acceptedForWrites, true));
});

test('Production + experimental driver without operator acceptance ⇒ ZTNA writes fail closed (503)', () => {
  const t = newTenant('stor');
  enableZtna(t);
  withEnv({ NODE_ENV: 'production', SKANDA_ALLOW_EXPERIMENTAL_SQLITE: undefined }, () => {
    const st = ztnaRepository.storageStatus();
    if (info.supportLevel === 'STABLE') {
      assert.equal(st.acceptedForWrites, true);
      addApp(t, 'Prod app on stable driver');
    } else {
      assert.equal(st.acceptedForWrites, false);
      assert.throws(() => addApp(t, 'Should not persist'), (e: any) => e.code === 'PERSISTENCE_UNAVAILABLE' && e.httpStatus === 503);
    }
  });
});

test('Production + experimental driver WITH explicit operator acceptance ⇒ writes accepted', () => {
  withEnv({ NODE_ENV: 'production', SKANDA_ALLOW_EXPERIMENTAL_SQLITE: '1' }, () => {
    assert.equal(ztnaRepository.storageStatus().acceptedForWrites, true);
  });
});

test('Production without a durable audit ledger ⇒ ZTNA writes fail closed', async () => {
  const { EnterpriseAuditService } = await import('../server/services/EnterpriseAuditService.js');
  const { durableAuditLedger } = await import('../server/services/audit/DurableAuditLedger.js');
  EnterpriseAuditService.registerDurableLedger({ isAvailable: () => false, append: () => { throw new Error('x'); }, listByTenant: () => [], iterateAll: () => [], count: () => 0 });
  try {
    withEnv({ NODE_ENV: 'production', SKANDA_ALLOW_EXPERIMENTAL_SQLITE: '1' }, () => {
      const st = ztnaRepository.storageStatus();
      assert.equal(st.acceptedForWrites, false);
      assert.match(st.reason || '', /durable audit ledger/);
    });
  } finally {
    EnterpriseAuditService.registerDurableLedger(durableAuditLedger);
  }
});

run('ZTNA Storage Policy');
