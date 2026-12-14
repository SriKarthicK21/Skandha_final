// ============================================================================
// SKANDA ZTNA — DATABASE SAFETY GUARD FOR START-UP / LAZY SCHEMA CHANGES (L9 Workstream A)
// Path: server/services/ztna/ZtnaSchemaGuard.ts
//
// ZTNA code used to create tables, indexes, triggers and columns on first use against whatever
// database SQLITE_DB_PATH named (finding Z7P-F-01 / Z7P-F-05; P0 confirmed by execution).
// This guard makes schema creation an explicit, environment-scoped opt-in:
//   * AUTO_CREATE only when ALL hold:
//       - NODE_ENV !== 'production'                       (production never changes schema at start-up)
//       - SKANDA_ZTNA_SCHEMA_AUTOCREATE === '1'           (explicit opt-in; default off)
//       - the resolved database path starts with an entry of SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST
//         (';'-separated absolute directory or file prefixes for this environment)
//   * otherwise VERIFY_ONLY: required objects are checked read-only (sqlite_master / table_xinfo);
//     if anything is missing the operation fails safely (503 PERSISTENCE_UNAVAILABLE) and NOTHING is
//     written. Provisioning is the job of the governed migration runner (allocation pending).
// No in-memory state decides safety; every decision is recomputed from configuration and the database.
// ============================================================================

import path from 'path';
import { ZtnaError } from './ZtnaErrors.js';

export type SchemaMode = 'AUTO_CREATE' | 'VERIFY_ONLY';

export interface SchemaPolicy { mode: SchemaMode; reason: string; dbPath: string }

function norm(p: string): string {
  const r = path.resolve(p);
  return process.platform === 'win32' ? r.toLowerCase() : r;
}

/** Decides whether this process may create ZTNA schema objects in `dbPath`. */
export function ztnaSchemaPolicy(dbPath: string): SchemaPolicy {
  const resolved = dbPath ? path.resolve(dbPath) : '';
  if (process.env.NODE_ENV === 'production') {
    return { mode: 'VERIFY_ONLY', reason: 'production: start-up schema changes are refused; use the controlled migration job', dbPath: resolved };
  }
  if (process.env.SKANDA_ZTNA_SCHEMA_AUTOCREATE !== '1') {
    return { mode: 'VERIFY_ONLY', reason: 'SKANDA_ZTNA_SCHEMA_AUTOCREATE is not enabled', dbPath: resolved };
  }
  const allow = String(process.env.SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST || '').split(';').map(s => s.trim()).filter(Boolean);
  if (!resolved || allow.length === 0) {
    return { mode: 'VERIFY_ONLY', reason: 'SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST is empty', dbPath: resolved };
  }
  const target = norm(resolved);
  const ok = allow.some(a => {
    const prefix = norm(a);
    return target === prefix || target.startsWith(prefix.endsWith(path.sep) ? prefix : prefix + path.sep);
  });
  return ok
    ? { mode: 'AUTO_CREATE', reason: 'explicitly enabled for an allowlisted database path (non-production)', dbPath: resolved }
    : { mode: 'VERIFY_ONLY', reason: 'database path is not in SKANDA_ZTNA_SCHEMA_DB_ALLOWLIST', dbPath: resolved };
}

/** Extracts object names from CREATE TABLE/INDEX/TRIGGER statements in a DDL string. */
export function objectsInDdl(ddl: string): Array<{ type: 'table' | 'index' | 'trigger'; name: string }> {
  const out: Array<{ type: 'table' | 'index' | 'trigger'; name: string }> = [];
  for (const m of ddl.matchAll(/CREATE\s+(?:UNIQUE\s+)?(TABLE|INDEX|TRIGGER)\s+IF\s+NOT\s+EXISTS\s+([A-Za-z0-9_]+)/gi)) {
    out.push({ type: m[1].toLowerCase() as any, name: m[2] });
  }
  return out;
}

/** Read-only check: which required objects / columns are absent. Never writes. */
export function missingSchema(db: any, objects: Array<{ type: string; name: string }>, columns: Record<string, string[]>): string[] {
  const missing: string[] = [];
  const have = new Set((db.prepare(`SELECT type || ':' || name AS k FROM sqlite_master`).all() as any[]).map(r => r.k));
  for (const o of objects) if (!have.has(`${o.type}:${o.name}`)) missing.push(`${o.type}:${o.name}`);
  for (const [table, cols] of Object.entries(columns)) {
    if (!have.has(`table:${table}`)) { missing.push(`table:${table}`); continue; }
    const present = new Set((db.prepare(`SELECT name FROM pragma_table_xinfo(?)`).all(table) as any[]).map(c => c.name));
    for (const c of cols) if (!present.has(c)) missing.push(`column:${table}.${c}`);
  }
  return [...new Set(missing)];
}

/**
 * Applies `create` only when the policy allows AUTO_CREATE; otherwise verifies read-only and throws
 * PERSISTENCE_UNAVAILABLE (HTTP 503) when anything required is absent. Returns the mode used.
 */
export function guardedEnsureSchema(args: {
  label: string; db: any; dbPath: string;
  objects: Array<{ type: string; name: string }>; columns: Record<string, string[]>;
  create: () => void;
}): SchemaMode {
  const policy = ztnaSchemaPolicy(args.dbPath);
  if (policy.mode === 'AUTO_CREATE') { args.create(); return 'AUTO_CREATE'; }
  const missing = missingSchema(args.db, args.objects, args.columns);
  if (missing.length) {
    throw new ZtnaError('PERSISTENCE_UNAVAILABLE',
      `${args.label}: required schema is not provisioned (${missing.length} object(s) missing) and start-up schema creation is disabled (${policy.reason}). Provision it with the governed migration job.`);
  }
  return 'VERIFY_ONLY';
}
