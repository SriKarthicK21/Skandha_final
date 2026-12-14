// ============================================================================
// SKANDA UCME: DURABLE AUDIT LEDGER WITH CRYPTOGRAPHIC HASH CHAINING
// Path: server/services/controlMapping/audit/AuditLedger.ts
//
// Dual-stack audit logger maintaining an append-only, tamper-evident hash chain.
// Compatible with PostgreSQL cm_audit_log table and SQLite cm_audit_log table.
// ============================================================================

import crypto from 'crypto';
import { sqliteManager } from '../../../db/sqliteManager.js';
import type { RequestContext } from '../context/RequestContext.js';

export interface AuditEntryParams {
  tenantId?: string | null;
  actorId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeState?: any;
  afterState?: any;
  correlationId?: string;
}

export interface AuditRecord {
  id: number;
  tenantId: string | null;
  seq: number;
  actorId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeState: any;
  afterState: any;
  correlationId: string | null;
  at: string;
  prevHash: string;
  hash: string;
}

const ZERO_HASH = '0'.repeat(64);

export class AuditLedger {
  private getDb(): any {
    return sqliteManager.getDb();
  }

  /**
   * Appends an immutable, hash-chained audit event to the ledger.
   */
  public log(params: AuditEntryParams): AuditRecord {
    const db = this.getDb();
    const now = new Date().toISOString();
    const tenantId = params.tenantId || null;

    // Find previous sequence and hash for this tenant / global scope
    const prevRow = db.prepare(`
      SELECT seq, hash FROM cm_audit_log
      WHERE (tenant_id IS ? OR (tenant_id IS NULL AND ? IS NULL))
      ORDER BY seq DESC
      LIMIT 1
    `).get(tenantId, tenantId);

    const seq = prevRow ? prevRow.seq + 1 : 1;
    const prevHash = prevRow ? prevRow.hash : ZERO_HASH;

    const beforeJson = params.beforeState !== undefined ? JSON.stringify(params.beforeState) : null;
    const afterJson = params.afterState !== undefined ? JSON.stringify(params.afterState) : null;

    // Construct deterministic hash payload
    // format: tenant_id|seq|actor_id|actor_role|action|entity_type|entity_id|before_state|after_state|correlation_id|at|prev_hash
    const payload = [
      tenantId || 'GLOBAL',
      seq,
      params.actorId,
      params.actorRole,
      params.action,
      params.entityType,
      params.entityId,
      beforeJson || '',
      afterJson || '',
      params.correlationId || '',
      now,
      prevHash,
    ].join('|');

    const hash = crypto.createHash('sha256').update(payload, 'utf8').digest('hex');

    const result = db.prepare(`
      INSERT INTO cm_audit_log (
        tenant_id, seq, actor_id, actor_role, action, entity_type, entity_id,
        before_state, after_state, correlation_id, at, prev_hash, hash
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      tenantId,
      seq,
      params.actorId,
      params.actorRole,
      params.action,
      params.entityType,
      params.entityId,
      beforeJson,
      afterJson,
      params.correlationId || null,
      now,
      prevHash,
      hash
    );

    return {
      id: Number(result.lastInsertRowid),
      tenantId,
      seq,
      actorId: params.actorId,
      actorRole: params.actorRole,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      beforeState: params.beforeState,
      afterState: params.afterState,
      correlationId: params.correlationId || null,
      at: now,
      prevHash,
      hash,
    };
  }

  /**
   * Helper method that accepts RequestContext
   */
  public logWithContext(
    ctx: RequestContext,
    action: string,
    entityType: string,
    entityId: string,
    beforeState?: any,
    afterState?: any
  ): AuditRecord {
    return this.log({
      tenantId: ctx.tenantId,
      actorId: ctx.userId,
      actorRole: ctx.role,
      action,
      entityType,
      entityId,
      beforeState,
      afterState,
      correlationId: ctx.correlationId,
    });
  }

  /**
   * Validates the cryptographic integrity of the audit chain for a tenant or global scope.
   */
  public verifyAuditChain(tenantId?: string | null): { intact: boolean; verifiedCount: number; brokenSeq?: number } {
    const db = this.getDb();
    const rows = db.prepare(`
      SELECT * FROM cm_audit_log
      WHERE (tenant_id IS ? OR (tenant_id IS NULL AND ? IS NULL))
      ORDER BY seq ASC
    `).all(tenantId || null, tenantId || null);

    let expectedPrevHash = ZERO_HASH;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (row.seq !== i + 1) {
        return { intact: false, verifiedCount: i, brokenSeq: row.seq };
      }
      if (row.prev_hash !== expectedPrevHash) {
        return { intact: false, verifiedCount: i, brokenSeq: row.seq };
      }

      const payload = [
        row.tenant_id || 'GLOBAL',
        row.seq,
        row.actor_id,
        row.actor_role,
        row.action,
        row.entity_type,
        row.entity_id,
        row.before_state || '',
        row.after_state || '',
        row.correlation_id || '',
        row.at,
        row.prev_hash,
      ].join('|');

      const computedHash = crypto.createHash('sha256').update(payload, 'utf8').digest('hex');
      if (computedHash !== row.hash) {
        return { intact: false, verifiedCount: i, brokenSeq: row.seq };
      }

      expectedPrevHash = row.hash;
    }

    return { intact: true, verifiedCount: rows.length };
  }

  /**
   * List recent audit logs for an entity
   */
  public getAuditTrailForEntity(entityType: string, entityId: string, tenantId?: string): AuditRecord[] {
    const db = this.getDb();
    let sql = 'SELECT * FROM cm_audit_log WHERE entity_type = ? AND entity_id = ?';
    const params: any[] = [entityType, entityId];

    if (tenantId) {
      sql += ' AND (tenant_id = ? OR tenant_id IS NULL)';
      params.push(tenantId);
    }

    sql += ' ORDER BY at DESC LIMIT 100';
    const rows = db.prepare(sql).all(...params);
    return rows.map((r: any) => ({
      id: r.id,
      tenantId: r.tenant_id,
      seq: r.seq,
      actorId: r.actor_id,
      actorRole: r.actor_role,
      action: r.action,
      entityType: r.entity_type,
      entityId: r.entity_id,
      beforeState: r.before_state ? JSON.parse(r.before_state) : null,
      afterState: r.after_state ? JSON.parse(r.after_state) : null,
      correlationId: r.correlation_id,
      at: r.at,
      prevHash: r.prev_hash,
      hash: r.hash,
    }));
  }
}

export const auditLedger = new AuditLedger();
