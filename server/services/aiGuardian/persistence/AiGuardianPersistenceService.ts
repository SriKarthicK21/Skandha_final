// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — DOMAIN PERSISTENCE SERVICE (WS-5)
// Path: server/services/aiGuardian/persistence/AiGuardianPersistenceService.ts
//
// Invariants (FIND-007):
// 1. Strictly tenant-partitioned domain persistence for AI Guardian artifacts.
// 2. Requires verified TenantScope; never accepts raw unverified tenant strings.
// 3. Object-level authorization: Tenant A cannot read, mutate, or delete Tenant B data.
// 4. Strict allowlisting, key format verification, and payload size bounds (64KB max).
// ============================================================================

import { enterpriseAuditService } from '../../EnterpriseAuditService.js';
import type { TenantScope } from '../../../lib/tenantScope.js';

export interface PersistenceEntry<T = any> {
  tenantId: string;
  namespace: string;
  key: string;
  value: T;
  rowVersion: number;
  createdAt: string;
  updatedAt: string;
}

export class PersistenceValidationError extends Error {
  public readonly statusCode = 400;
  public readonly code = 'PERSISTENCE_VALIDATION_FAILED';
  constructor(message: string) {
    super(message);
    this.name = 'PersistenceValidationError';
    Object.setPrototypeOf(this, PersistenceValidationError.prototype);
  }
}

export class PersistenceNotFoundError extends Error {
  public readonly statusCode = 404;
  public readonly code = 'PERSISTENCE_ENTRY_NOT_FOUND';
  constructor(message = 'Persistence entry not found') {
    super(message);
    this.name = 'PersistenceNotFoundError';
    Object.setPrototypeOf(this, PersistenceNotFoundError.prototype);
  }
}

export class AiGuardianPersistenceService {
  private static MAX_KEY_LENGTH = 64;
  private static MAX_VALUE_SIZE_BYTES = 64 * 1024; // 64 KB
  private static KEY_PATTERN = /^[a-zA-Z0-9_\-\.]{1,64}$/;

  // In-memory tenant-isolated store (will map to aig_tenant_persistence table in DB)
  private store = new Map<string, PersistenceEntry>();

  private buildStoreKey(tenantId: string, namespace: string, key: string): string {
    return `${tenantId}::${namespace}::${key}`;
  }

  private validateKey(namespace: string, key: string): void {
    if (!namespace || !AiGuardianPersistenceService.KEY_PATTERN.test(namespace)) {
      throw new PersistenceValidationError(
        `Invalid namespace: '${namespace}'. Must be alphanumeric with hyphens/underscores up to 64 chars.`
      );
    }
    if (!key || !AiGuardianPersistenceService.KEY_PATTERN.test(key)) {
      throw new PersistenceValidationError(
        `Invalid key: '${key}'. Must be alphanumeric with hyphens/underscores up to 64 chars.`
      );
    }
  }

  private validateValue(value: unknown): void {
    if (value === undefined || value === null) {
      throw new PersistenceValidationError('Persistence value cannot be null or undefined.');
    }
    const serialized = JSON.stringify(value);
    const size = Buffer.byteLength(serialized, 'utf8');
    if (size > AiGuardianPersistenceService.MAX_VALUE_SIZE_BYTES) {
      throw new PersistenceValidationError(
        `Payload size (${size} bytes) exceeds maximum allowable limit of ${AiGuardianPersistenceService.MAX_VALUE_SIZE_BYTES} bytes.`
      );
    }
  }

  /**
   * Saves or updates a tenant-scoped persistence entry with optimistic concurrency control.
   */
  public save<T>(
    scope: TenantScope,
    namespace: string,
    key: string,
    value: T,
    expectedRowVersion?: number
  ): PersistenceEntry<T> {
    this.validateKey(namespace, key);
    this.validateValue(value);

    const storeKey = this.buildStoreKey(scope.tenantId, namespace, key);
    const existing = this.store.get(storeKey);

    if (expectedRowVersion !== undefined) {
      const currentVersion = existing ? existing.rowVersion : 0;
      if (currentVersion !== expectedRowVersion) {
        throw new PersistenceValidationError(
          `Version conflict: Expected version ${expectedRowVersion}, but current version is ${currentVersion}.`
        );
      }
    }

    const now = new Date().toISOString();

    const entry: PersistenceEntry<T> = {
      tenantId: scope.tenantId,
      namespace,
      key,
      value,
      rowVersion: existing ? existing.rowVersion + 1 : 1,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    this.store.set(storeKey, entry);

    try {
      enterpriseAuditService.recordAuditLog({
        tenantId: scope.tenantId,
        actor: scope.actorEmail,
        actorRole: scope.actorRole,
        action: existing ? 'AIG_PERSISTENCE_UPDATED' : 'AIG_PERSISTENCE_CREATED',
        entity: 'AiGuardianPersistence',
        entityId: `${namespace}:${key}`,
        reason: `Persistence entry saved (version ${entry.rowVersion})`,
        actorIp: 'system',
      } as any);
    } catch {}

    return entry;
  }

  /**
   * Retrieves an entry for the authenticated tenant.
   * Cross-tenant access returns 404 with zero existence leakage.
   */
  public get<T>(scope: TenantScope, namespace: string, key: string): PersistenceEntry<T> {
    this.validateKey(namespace, key);
    const storeKey = this.buildStoreKey(scope.tenantId, namespace, key);
    const entry = this.store.get(storeKey);

    if (!entry || entry.tenantId !== scope.tenantId) {
      throw new PersistenceNotFoundError();
    }

    return entry as PersistenceEntry<T>;
  }

  /**
   * Deletes an entry for the authenticated tenant.
   */
  public delete(scope: TenantScope, namespace: string, key: string): void {
    this.validateKey(namespace, key);
    const storeKey = this.buildStoreKey(scope.tenantId, namespace, key);
    const entry = this.store.get(storeKey);

    if (!entry || entry.tenantId !== scope.tenantId) {
      throw new PersistenceNotFoundError();
    }

    this.store.delete(storeKey);

    try {
      enterpriseAuditService.recordAuditLog({
        tenantId: scope.tenantId,
        actor: scope.actorEmail,
        actorRole: scope.actorRole,
        action: 'AIG_PERSISTENCE_DELETED',
        entity: 'AiGuardianPersistence',
        entityId: `${namespace}:${key}`,
        reason: 'Persistence entry deleted',
        actorIp: 'system',
      } as any);
    } catch {}
  }

  public clearForTests(): void {
    this.store.clear();
  }
}
