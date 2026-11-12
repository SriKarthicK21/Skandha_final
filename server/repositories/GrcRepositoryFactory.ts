// ============================================================================
// SKANDA ENTERPRISE GRC: REPOSITORY FACTORY
// File: server/repositories/GrcRepositoryFactory.ts
//
// Factory pattern supplying the active GRC repository singleton
// Relational SQLite database provider via node:sqlite DatabaseSync
// ============================================================================

import { IGrcDataStore } from './types.js';
import { SqliteGrcRepository } from './SqliteGrcRepository.js';
import { JsonGrcRepository } from './JsonGrcRepository.js';
import { PostgresGrcRepository } from './PostgresGrcRepository.js';
import { MySqlGrcRepository } from './MySqlGrcRepository.js';
import { cloudConfigManager } from '../config/environmentConfig.js';

export class GrcRepositoryFactory {
  private static instance: IGrcDataStore | null = null;
  private static tenantContext: { tenantId?: string; saasTier?: 'FREE' | 'PRO' | 'ENTERPRISE'; isTenantActive?: boolean } | null = null;

  public static getInstance(): IGrcDataStore {
    return GrcRepositoryFactory.getStoreInstance();
  }

  private static getStoreInstance(): IGrcDataStore {
    if (!GrcRepositoryFactory.instance) {
      const dbType = (process.env.SKANDA_DB_TYPE || '').toLowerCase();
      const hasPostgresUrl = Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('postgres'));
      const hasPostgresHost = Boolean(process.env.PGHOST && process.env.PGHOST.trim() !== '');
      const saasTier = cloudConfigManager.getSaaSTier();

      // In SaaS mode, prefer PostgreSQL for multi-tenant isolation
      if (dbType === 'postgres' || hasPostgresUrl || hasPostgresHost || saasTier !== 'FREE') {
        console.log(`[GrcRepositoryFactory] Initializing PostgreSQL Relational Database Engine (SaaS tier: ${saasTier})`);
        GrcRepositoryFactory.instance = new PostgresGrcRepository();
      } else if (dbType === 'json') {
        console.log('[GrcRepositoryFactory] SKANDA_DB_TYPE=json: Initializing JsonGrcRepository');
        GrcRepositoryFactory.instance = new JsonGrcRepository();
      } else {
        console.log('[GrcRepositoryFactory] Initializing SQLite Relational Database Engine (data/skanda.sqlite)');
        GrcRepositoryFactory.instance = new SqliteGrcRepository();
      }
    }
    return GrcRepositoryFactory.instance;
  }

  public static setTenantContext(context: { tenantId?: string; saasTier?: 'FREE' | 'PRO' | 'ENTERPRISE'; isTenantActive?: boolean }): void {
    GrcRepositoryFactory.tenantContext = context;
  }

  public static getTenantContext(): { tenantId?: string; saasTier?: 'FREE' | 'PRO' | 'ENTERPRISE'; isTenantActive?: boolean } | null {
    return GrcRepositoryFactory.tenantContext;
  }

  public static clearTenantContext(): void {
    GrcRepositoryFactory.tenantContext = null;
  }

  public static async withTenantTemporary(tenantId: string, callback: () => Promise<any>): Promise<any> {
    const store = GrcRepositoryFactory.getInstance();
    const prevContext = GrcRepositoryFactory.tenantContext;
    try {
      GrcRepositoryFactory.setTenantContext({ tenantId, saasTier: cloudConfigManager.getSaaSTier(), isTenantActive: true });
      return await callback();
    } finally {
      GrcRepositoryFactory.setTenantContext(prevContext);
    }
  }
}

export const getGrcDataStore = (): IGrcDataStore => GrcRepositoryFactory.getInstance();
