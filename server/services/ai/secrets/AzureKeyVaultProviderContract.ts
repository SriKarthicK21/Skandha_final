import { SecretValue } from './SecretValue.js';
import { ISecretProvider, SecretAccessAuditRecord } from './SecretProvider.js';

/**
 * Azure Key Vault Configuration Contract
 * Designed for Azure Key Vault with Managed Identity (DefaultAzureCredential).
 */
export interface AzureKeyVaultConfig {
  vaultUrl: string;
  managedIdentityClientId?: string;
  keyPrefix?: string;
  ttlMs?: number;
}

export interface IAzureKeyVaultClient {
  getSecret(secretName: string, options?: { version?: string }): Promise<{ value?: string; properties?: { version?: string } }>;
}

export class FakeAzureKeyVaultProvider implements ISecretProvider {
  private secrets: Map<string, Map<string, string>> = new Map();
  private auditLog: SecretAccessAuditRecord[] = [];
  private vaultUrl: string;

  constructor(vaultUrl: string = 'https://skanda-prod-kv.vault.azure.net/') {
    this.vaultUrl = vaultUrl;
  }

  public setSecretForTest(name: string, value: string, version: string = 'v1'): void {
    if (!this.secrets.has(name)) {
      this.secrets.set(name, new Map());
    }
    this.secrets.get(name)!.set(version, value);
  }

  public async getSecret(
    name: string,
    requesterComponent: string,
    version?: string
  ): Promise<SecretValue | null> {
    const versions = this.secrets.get(name);
    if (!versions || versions.size === 0) {
      this.recordAudit(name, version || 'latest', requesterComponent, 'MISSING');
      return null;
    }

    const targetVersion = version || Array.from(versions.keys())[versions.size - 1];
    const val = versions.get(targetVersion);

    if (!val) {
      this.recordAudit(name, targetVersion, requesterComponent, 'MISSING');
      return null;
    }

    this.recordAudit(name, targetVersion, requesterComponent, 'SUCCESS');
    return new SecretValue(val, targetVersion);
  }

  public async hasSecret(name: string): Promise<boolean> {
    return this.secrets.has(name) && this.secrets.get(name)!.size > 0;
  }

  public async reload(): Promise<void> {
    this.recordAudit('*', 'all', 'FakeAzureKeyVaultProvider.reload', 'RELOADED');
  }

  public getAuditLog(): SecretAccessAuditRecord[] {
    return [...this.auditLog];
  }

  public clearAuditLog(): void {
    this.auditLog = [];
  }

  public getVaultUrl(): string {
    return this.vaultUrl;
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
