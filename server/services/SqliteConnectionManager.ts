// ============================================================================
// SKANDA ENTERPRISE GRC: SQLITE CONNECTION & HEALTH MANAGER
// File: server/services/SqliteConnectionManager.ts
//
// Relational SQLite health validator and boot verification guard.
// Asserts file accessibility, WAL journal status, schema integrity, and tables.
// ============================================================================

import { sqliteManager, SqliteHealthStatus } from '../db/sqliteManager.js';

export interface DatabaseHealthResult {
  status: 'HEALTHY' | 'DEGRADED' | 'FATAL_UNAVAILABLE';
  isProduction: boolean;
  persistenceMode: 'SQLITE_RELATIONAL' | 'MANAGED_POSTGRESQL' | 'IN_MEMORY_FALLBACK';
  host: string;
  database: string;
  sslMode?: string;
  schemaVersion: string;
  latencyMs: number;
  lastChecked: string;
  errorMessage?: string;
  tableStats?: Record<string, number>;
}

export class SqliteConnectionManager {
  private static instance: SqliteConnectionManager;

  private constructor() {}

  public static getInstance(): SqliteConnectionManager {
    if (!SqliteConnectionManager.instance) {
      SqliteConnectionManager.instance = new SqliteConnectionManager();
    }
    return SqliteConnectionManager.instance;
  }

  public isProductionEnvironment(): boolean {
    const nodeEnv = (process.env.NODE_ENV || '').toLowerCase();
    const skandaEnv = (process.env.SKANDA_ENV || '').toLowerCase();
    return nodeEnv === 'production' || skandaEnv === 'production';
  }

  public evaluateConnectivity(): DatabaseHealthResult {
    const isProd = this.isProductionEnvironment();
    try {
      const health = sqliteManager.healthCheck();
      return {
        status: 'HEALTHY',
        isProduction: isProd,
        persistenceMode: 'SQLITE_RELATIONAL',
        host: 'localhost',
        database: health.databasePath,
        schemaVersion: '001_canonical_sqlite',
        latencyMs: health.latencyMs,
        lastChecked: health.timestamp,
        tableStats: health.tableStats
      };
    } catch (err: any) {
      return {
        status: isProd ? 'FATAL_UNAVAILABLE' : 'DEGRADED',
        isProduction: isProd,
        persistenceMode: 'IN_MEMORY_FALLBACK',
        host: 'localhost',
        database: sqliteManager.getDbPath(),
        schemaVersion: '001_canonical_sqlite',
        latencyMs: 0,
        lastChecked: new Date().toISOString(),
        errorMessage: err?.message || 'SQLite connection error'
      };
    }
  }

  public assertProductionDatabaseBootGuard(): void {
    const health = this.evaluateConnectivity();
    if (health.status !== 'HEALTHY') {
      console.error('[CRITICAL P0] SQLite database failed health validation:', health.errorMessage);
      throw new Error(`Production SQLite boot guard failed: ${health.errorMessage}`);
    }
    console.log(`[BOOT] SQLite Relational Engine verified: Path=${health.database}, Schema=${health.schemaVersion}, Latency=${health.latencyMs}ms`);
  }
}

export const sqliteConnectionManager = SqliteConnectionManager.getInstance();
