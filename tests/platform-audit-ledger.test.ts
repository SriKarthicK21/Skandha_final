// ============================================================================
// SKANDA — DURABLE AUDIT LEDGER TESTS (ZTNA-018 / acceptance criterion C15)
// ============================================================================
import './ztna/env.js';
import assert from 'node:assert/strict';
import { createRequire } from 'module';
import { test, run } from './ztna/harness.js';
import '../server/services/audit/registerDurableAudit.js';
import { enterpriseAuditService } from '../server/services/EnterpriseAuditService.js';
import { sqliteManager, getSqliteDriverInfo } from '../server/db/sqliteManager.js';

const require = createRequire(import.meta.url);
// Independent connection using the SAME driver as the application: two different SQLite
// builds must not share one WAL database concurrently (see ADR-007).
const openRaw = () => getSqliteDriverInfo().driver === 'better-sqlite3'
  ? new (require('better-sqlite3'))(process.env.SQLITE_DB_PATH)
  : new (require('node:sqlite').DatabaseSync)(process.env.SQLITE_DB_PATH);

function write(n: number, tenantId = 'tenant-audit') {
  for (let i = 0; i < n; i++) {
    enterpriseAuditService.recordAuditLog({ tenantId, action: `TEST_ACTION_${i}`, entity: 'TEST', entityId: `e${i}`, actor: 'tester@x.test', actorRole: 'TESTER', newState: { i } });
  }
}

test('Records are persisted to disk (readable from an independent connection) and flagged persisted', () => {
  const rec = enterpriseAuditService.recordAuditLog({ tenantId: 'tenant-audit', action: 'DISK_CHECK', entity: 'TEST', entityId: 'x', actor: 'a', actorRole: 'r' });
  assert.equal(rec.persisted, true);
  const raw = openRaw();
  const row = raw.prepare('SELECT record_json FROM platform_audit_ledger WHERE id = ?').get(rec.id);
  raw.close();
  assert.ok(row, 'record must be in the on-disk ledger');
  assert.equal(enterpriseAuditService.health().durable, true);
});

test('Ledger is append-only: UPDATE and DELETE are rejected by the database', () => {
  write(1);
  const db: any = sqliteManager.getDb();
  assert.throws(() => db.prepare("UPDATE platform_audit_ledger SET action = 'TAMPERED'").run(), /append-only/);
  assert.throws(() => db.prepare('DELETE FROM platform_audit_ledger').run(), /append-only/);
});

test('Hash chain verifies across all stored records', () => {
  write(25);
  const v = enterpriseAuditService.verifyAuditChainIntegrity();
  assert.equal(v.source, 'DURABLE_LEDGER');
  assert.equal(v.valid, true);
  assert.ok(v.totalRecords >= 27);
});

test('Tampering with a stored payload (bypassing triggers) is detected by chain verification', () => {
  write(3, 'tenant-tamper');
  const raw = openRaw();
  raw.exec('DROP TRIGGER platform_audit_ledger_no_update');
  const row = raw.prepare("SELECT id, record_json FROM platform_audit_ledger WHERE tenant_id = 'tenant-tamper' ORDER BY seq LIMIT 1").get() as any;
  const rec = JSON.parse(row.record_json);
  rec.newState = { i: 999 };
  raw.prepare('UPDATE platform_audit_ledger SET record_json = ? WHERE id = ?').run(JSON.stringify(rec), row.id);
  raw.close();
  const v = enterpriseAuditService.verifyAuditChainIntegrity();
  assert.equal(v.valid, false, 'payload tampering must break the chain');
});

test('getAuditLogs reads from the durable ledger, tenant-scoped, newest first', () => {
  write(2, 'tenant-scope-a');
  write(1, 'tenant-scope-b');
  const a = enterpriseAuditService.getAuditLogs('tenant-scope-a', 10);
  assert.equal(a.length, 2);
  assert.ok(a.every(r => r.tenantId === 'tenant-scope-a' && r.persisted === true));
  assert.ok(a[0].timestamp >= a[1].timestamp);
});

run('Platform Durable Audit Ledger');
