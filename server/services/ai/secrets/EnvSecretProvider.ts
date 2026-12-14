import { SecretValue } from './SecretValue.js';
import { ISecretProvider, SecretAccessAuditRecord } from './SecretProvider.js';

interface CachedSecret {
  value: SecretValue;
  version: string;
  cachedAt: number;
}

export class EnvSecretProvider implements ISecretProvider {
  private auditLog: SecretAccessAuditRecord[] = [];
  private cache: Map<string, CachedSecret> = new Map();
  private previousVersionCache: Map<string, CachedSecret> = new Map();
  private readonly ttlMs: number;
  private readonly defaultVersion: string;

  constructor(options?: { ttlMs?: number; defaultVersion?: string }) {
    this.ttlMs = options?.ttlMs ?? 300000; // 5 minutes default TTL
    this.defaultVersion = options?.defaultVersion ?? 'v1';
  }

  public async getSecret(
    name: string,
    requesterComponent: string,
    version?: string
  ): Promise<SecretValue | null> {
    const requestedVersion = version || this.defaultVersion;
    const now = Date.now();

    // 1. Check primary active cache
    const cached = this.cache.get(name);
    if (cached && (now - cached.cachedAt) < this.ttlMs) {
      if (!version || cached.version === requestedVersion) {
        this.recordAudit(name, cached.version, requesterComponent, 'SUCCESS');
        return cached.value;
      }
    }

    // 2. Check overlap cache (rotation grace window)
    const prev = this.previousVersionCache.get(name);
    if (prev && prev.version === requestedVersion) {
      this.recordAudit(name, prev.version, requesterComponent, 'ROTATION_OVERLAP');
      return prev.value;
    }

    // 3. Read from environment variable
    const envVal = process.env[name];
    if (!envVal || envVal.trim() === '') {
      this.recordAudit(name, requestedVersion, requesterComponent, 'MISSING');
      return null;
    }

    // Wrap in SecretValue and cache
    const secretObj = new SecretValue(envVal.trim(), requestedVersion);
    this.cache.set(name, {
      value: secretObj,
      version: requestedVersion,
      cachedAt: now
    });

    this.recordAudit(name, requestedVersion, requesterComponent, 'SUCCESS');
    return secretObj;
  }

  public async hasSecret(name: string): Promise<boolean> {
    const envVal = process.env[name];
    return !!(envVal && envVal.trim().length > 0);
  }

  public async reload(): Promise<void> {
    // Move current cache to previousVersionCache to support rotation overlap
    for (const [key, val] of Array.from(this.cache.entries())) {
      this.previousVersionCache.set(key, val);
    }
    this.cache.clear();
    this.recordAudit('*', 'all', 'SecretProvider.reload', 'RELOADED');
  }

  public getAuditLog(): SecretAccessAuditRecord[] {
    return [...this.auditLog];
  }

  public clearAuditLog(): void {
    this.auditLog = [];
  }

  private recordAudit(
    secretName: string,
    version: string,
    requesterComponent: string,
    outcome: 'SUCCESS' | 'MISSING' | 'RELOADED' | 'ROTATION_OVERLAP'
  ): void {
    this.auditLog.push({
      timestamp: new Date().toISOString(),
      secretName,
      version,
      requesterComponent,
      outcome
    });
  }
}
