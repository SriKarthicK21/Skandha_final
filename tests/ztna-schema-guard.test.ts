// ============================================================================
// SKANDA ZTNA — L9 Workstream A: database safety guard (P0 Z7P-F-01 / Z7P-F-05 containment).
// Declared semantics (L9 directive §3.3, §5.4):
//  - No ZTNA schema change (table, index, trigger, column) unless schema creation is explicitly
//    enabled (SKANDA_ZTNA_SCHEMA_AUTOCREATE=1) for an allowlisted database path in a non-production
//    environment. Production refuses it entirely.
//  - Otherwise ZTNA fails safely (503 PERSISTENCE_UNAVAILABLE) when its schema is absent, and repairs nothing.
//  - Background jobs do not start unless SKANDA_ZTNA_JOBS=on, and a job tick cannot bypass the guard.
// Each scenario runs in a child process with its own environment and its own disposable database;
// the schema is compared before/after by an independent read-only connection (sqlite_master + columns).
// SYNTHETIC data only.
// ============================================================================
import './ztna/env.js';
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { spawn } from 'child_process';
import assert from 'node:assert/strict';
import { createRequire } from 'module';
import { test, run } from './ztna/harness.js';

const tsx = path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'cli.mjs');
const child = path.join('tests', 'ztna', 'schemaGuardChild.ts');
const scratchRoots: string[] = [];
const newDir = (tag: string) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), `skanda-guard-${tag}-`)); scratchRoots.push(d); return d; };

// Independent read-only connection (better-sqlite3 when it loads on this runtime, else node:sqlite).
async function openRO(p: string): Promise<{ all: (sql: string, ...a: unknown[]) => any[]; close: () => void }> {
  try {
    const D = createRequire(import.meta.url)('better-sqlite3'); const db = new D(p, { readonly: true });
    return { all: (s, ...a) => db.prepare(s).all(...a), close: () => db.close() };
  } catch {
    const { DatabaseSync } = await import('node:sqlite'); const db = new DatabaseSync(p, { readOnly: true });
    return { all: (s, ...a) => db.prepare(s).all(...(a as any[])) as any[], close: () => db.close() };
  }
}
async function schemaSig(p: string): Promise<{ hash: string; objects: string[] }> {
  if (!fs.existsSync(p)) return { hash: 'NO_FILE', objects: [] };
  const db = await openRO(p);
  try {
    const objs = db.all("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name");
    const cols = db.all("SELECT m.name AS t, c.name AS c FROM sqlite_master m JOIN pragma_table_xinfo(m.name) c WHERE m.type = 'table' ORDER BY 1, 2");
    return { hash: crypto.createHash('sha256').update(JSON.stringify([objs, cols])).digest('hex'), objects: objs.map((o: any) => `${o.type}:${o.name}`) };
  } finally { db.close(); }
}
function runChild(env: Record<string, string | undefined>, cwd = process.cwd()): Promise<any> {
  const base: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) if (v !== undefined && !/^SKANDA_ZTNA_|^SQLITE_DB_PATH$|^DATABASE_URL$|^NODE_ENV$/.test(k)) base[k] = v;
  for (const [k, v] of Object.entries(env)) if (v !== undefined) base[k] = v;
  return new Promise(resolve => {
    const k = spawn(process.execPath, [tsx, path.join(process.cwd(), child)], { env: base, cwd });
    let o = ''; k.stdout.on('data', d => o += d); k.stderr.on('data', d => o += d);
    k.on('close', () => { const m = o.match(/CHILD_RESULT (.*)/); resolve(m ? JSON.parse(m[1]) : { noResult: o.slice(-400) }); });
  });
}
async function freshPlatformDb(tag: string): Promise<string> {
  const p = path.join(newDir(tag), 'db.sqlite');
  const r = await runChild({ GUARD_ACTION: 'platform-init', SQLITE_DB_PATH: p, NODE_ENV: 'test' });
  assert.equal(r.resolvedDbPath, p, 'path override honoured before any ZTNA code runs');
  return p;
}
const ITEM7 = ['table:ztna_decision_explanations', 'table:ztna_decision_reasons', 'table:ztna_decision_replays', 'trigger:trg_ztna_decisions_no_update'];
const BASE = ['table:ztna_feature_flags', 'table:ztna_policy_versions'];
let provisioned = '';

test('G1 default configuration (no opt-in): ZTNA operations fail safely (503) and the schema is unchanged', async () => {
  const p = await freshPlatformDb('g1'); const before = await schemaSig(p);
  const r = await runChild({ GUARD_ACTION: 'ztna-ops', SQLITE_DB_PATH: p, NODE_ENV: 'test' });
  assert.equal(r.ztnaBase, 'ERR:PERSISTENCE_UNAVAILABLE', JSON.stringify(r)); assert.equal(r.item7, 'ERR:PERSISTENCE_UNAVAILABLE');
  assert.match(String(r.ztnaBaseMessage), /not provisioned/);
  assert.equal((await schemaSig(p)).hash, before.hash, 'no schema change');
});

test('G2 jobs: not started at module load by default; a tick under the guard changes nothing; SKANDA_ZTNA_JOBS=on starts them', async () => {
  const p = await freshPlatformDb('g2'); const before = await schemaSig(p);
  const off = await runChild({ GUARD_ACTION: 'jobs', SQLITE_DB_PATH: p, NODE_ENV: 'test' });
  assert.equal(off.jobsStartedAtModuleLoad, false, JSON.stringify(off));
  assert.equal((await schemaSig(p)).hash, before.hash, 'tick with guard default: no schema change');
  const on = await runChild({ GUARD_ACTION: 'jobs', SQLITE_DB_PATH: p, NODE_ENV: 'test', SKANDA_ZTNA_JOBS: 'on', SKANDA_ZTNA_JOB_INTERVAL_MS: '600000' });
  assert.equal(on.jobsStartedAtModuleLoad, true, 'explicit opt-in starts the timer');
  assert.equal((await schemaSig(p)).hash, before.hash, 'jobs enabled but schema creation not enabled: still no schema change');
});

test('G3 opt-in for a path OUTSIDE the allowlist (stand-in for an unexpected production path): refused, unchanged', async () => {
  const p = await freshPlatformDb('g3'); const before = await schemaSig(p);
  const r = await runChild({ GUARD_ACTION: 'ztna-ops', SQLITE_DB_PATH: p, NODE_ENV: 'test', SKANDA_ZTNA_SCHEMA_AUTOCREATE: '1', SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST: newDir('elsewhere') });
  assert.equal(r.ztnaBase, 'ERR:PERSISTENCE_UNAVAILABLE'); assert.match(String(r.ztnaBaseMessage), /not in SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST/);
  assert.equal((await schemaSig(p)).hash, before.hash);
});

test('G4 production refuses start-up schema changes even when opted in and allowlisted', async () => {
  const p = await freshPlatformDb('g4'); const before = await schemaSig(p);
  const r = await runChild({ GUARD_ACTION: 'ztna-ops', SQLITE_DB_PATH: p, NODE_ENV: 'production', SKANDA_ZTNA_SCHEMA_AUTOCREATE: '1', SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST: path.dirname(p) });
  assert.ok(String(r.ztnaBase).startsWith('ERR:'), JSON.stringify(r));
  assert.equal((await schemaSig(p)).hash, before.hash);
});

test('G5 opt-in with an empty allowlist: refused, unchanged', async () => {
  const p = await freshPlatformDb('g5'); const before = await schemaSig(p);
  const r = await runChild({ GUARD_ACTION: 'ztna-ops', SQLITE_DB_PATH: p, NODE_ENV: 'test', SKANDA_ZTNA_SCHEMA_AUTOCREATE: '1' });
  assert.equal(r.ztnaBase, 'ERR:PERSISTENCE_UNAVAILABLE'); assert.match(String(r.ztnaBaseMessage), /ALLOWLIST is empty/);
  assert.equal((await schemaSig(p)).hash, before.hash);
});

test('G6 positive control: explicit opt-in for an allowlisted non-production database creates the ZTNA schema', async () => {
  const p = await freshPlatformDb('g6');
  const r = await runChild({ GUARD_ACTION: 'ztna-ops', SQLITE_DB_PATH: p, NODE_ENV: 'test', SKANDA_ZTNA_SCHEMA_AUTOCREATE: '1', SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST: path.dirname(p) });
  assert.equal(r.ztnaBase, 'OK', JSON.stringify(r)); assert.equal(r.item7, 'OK');
  const after = await schemaSig(p);
  for (const o of [...BASE, ...ITEM7]) assert.ok(after.objects.includes(o), o);
  provisioned = p;
});

test('G7 provisioned database + default configuration: verify-only passes, operations work, nothing changes', async () => {
  const before = await schemaSig(provisioned);
  const r = await runChild({ GUARD_ACTION: 'ztna-ops', SQLITE_DB_PATH: provisioned, NODE_ENV: 'test' });
  assert.equal(r.ztnaBase, 'OK', JSON.stringify(r)); assert.equal(r.item7, 'OK');
  assert.equal((await schemaSig(provisioned)).hash, before.hash, 'verify-only never writes schema');
});

test('G8 partial schema (one item-7 index missing): verify-only refuses and does not repair', async () => {
  const dir = newDir('g8'); const p = path.join(dir, 'db.sqlite'); fs.copyFileSync(provisioned, p);
  for (const ext of ['-wal', '-shm']) if (fs.existsSync(provisioned + ext)) fs.copyFileSync(provisioned + ext, p + ext);
  const { DatabaseSync } = await import('node:sqlite'); const w = new DatabaseSync(p); w.exec('DROP INDEX idx_ztna_decisions_keyset'); w.close();
  const before = await schemaSig(p);
  const r = await runChild({ GUARD_ACTION: 'ztna-ops', SQLITE_DB_PATH: p, NODE_ENV: 'test' });
  assert.equal(r.ztnaBase, 'OK', 'base schema intact'); assert.equal(r.item7, 'ERR:PERSISTENCE_UNAVAILABLE', JSON.stringify(r));
  assert.equal((await schemaSig(p)).hash, before.hash, 'not repaired implicitly');
});

test('G9 missing path (SQLITE_DB_PATH unset; default path under the process cwd): ZTNA schema never created', async () => {
  const cwd = newDir('g9');
  const r = await runChild({ GUARD_ACTION: 'ztna-ops', NODE_ENV: 'test' }, cwd);
  const created = path.join(cwd, 'data', 'skanda.sqlite');
  assert.equal(String(r.ztnaBase).startsWith('ERR:'), true, JSON.stringify(r));
  const sig = await schemaSig(created);
  for (const o of [...BASE, ...ITEM7]) assert.ok(!sig.objects.includes(o), `${o} must not exist`);
});

test('G10 invalid path (directory does not exist): no ZTNA schema anywhere, no silent directory creation by ZTNA', async () => {
  const root = newDir('g10'); const p = path.join(root, 'missing-dir', 'db.sqlite');
  const r = await runChild({ GUARD_ACTION: 'ztna-ops', SQLITE_DB_PATH: p, NODE_ENV: 'test' });
  console.log('G10_OBSERVED ' + JSON.stringify({ sqliteAvailable: r.sqliteAvailable, ztnaBase: r.ztnaBase, item7: r.item7, fatal: r.fatal || null, fileExists: fs.existsSync(p) }));
  assert.notEqual(r.ztnaBase, 'OK', 'ZTNA must not report success on an unusable database');
  const sig = await schemaSig(p);
  for (const o of [...BASE, ...ITEM7]) assert.ok(!sig.objects.includes(o));
});

test('G11 database write-locked by another connection: verify-only behaviour unchanged, nothing written', async () => {
  const p = await freshPlatformDb('g11'); const before = await schemaSig(p);
  const { DatabaseSync } = await import('node:sqlite'); const lock = new DatabaseSync(p); lock.exec('PRAGMA journal_mode = WAL'); lock.exec('BEGIN IMMEDIATE');
  try {
    const r = await runChild({ GUARD_ACTION: 'ztna-ops', SQLITE_DB_PATH: p, NODE_ENV: 'test' });
    assert.ok(String(r.ztnaBase).startsWith('ERR:') || r.fatal, JSON.stringify(r));
  } finally { lock.exec('ROLLBACK'); lock.close(); }
  assert.equal((await schemaSig(p)).hash, before.hash);
});

test('teardown', () => { for (const d of scratchRoots) fs.rmSync(d, { recursive: true, force: true }); });

run('ztna-schema-guard');
