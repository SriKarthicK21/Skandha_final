import { SecretValue } from './SecretValue.js';

export interface SecretAccessAuditRecord {
  timestamp: string;
  secretName: string;
  version: string;
  requesterComponent: string;
  outcome: 'SUCCESS' | 'MISSING' | 'RELOADED' | 'ROTATION_OVERLAP';
}

export interface ISecretProvider {
  /**
   * Retrieves a secret value by identifier and optional version.
   */
  getSecret(name: string, requesterComponent: string, version?: string): Promise<SecretValue | null>;

  /**
   * Checks whether a secret is configured and present.
   */
  hasSecret(name: string): Promise<boolean>;

  /**
   * Reloads secrets from the underlying store without server restart.
   */
  reload(): Promise<void>;

  /**
   * Returns immutable copy of the secret access audit log.
   */
  getAuditLog(): SecretAccessAuditRecord[];

  /**
   * Clears or rotates audit log (for test harness only).
   */
  clearAuditLog(): void;
}
