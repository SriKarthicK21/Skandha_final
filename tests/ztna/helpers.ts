// Shared fixtures for ZTNA tests. Creates data explicitly per test tenant —
// there is no seeded sample data anywhere in the product.
import crypto from 'crypto';
import { ztnaRepository } from '../../server/repositories/ZtnaRepository.js';
import { ztnaFeatureFlagService } from '../../server/services/ztna/ZtnaFeatureFlagService.js';
import { ztnaIdentityService } from '../../server/services/ztna/ZtnaIdentityService.js';
import { ztnaDeviceTrustService } from '../../server/services/ztna/ZtnaDeviceTrustService.js';
import { ztnaApplicationService } from '../../server/services/ztna/ZtnaApplicationService.js';
import { ztnaPolicyService } from '../../server/services/ztna/ZtnaPolicyService.js';
import { IZtnaProviderAdapter, ProviderConnectionConfig, SessionRevocationResult } from '../../server/services/ztna/adapters/IZtnaProviderAdapter.js';
import { ZtnaProviderType, ZtnaSession, ZtnaPolicyRule } from '../../src/types/ztnaTypes.js';
import { ZtnaActor } from '../../server/services/ztna/ZtnaErrors.js';

export const ADMIN: ZtnaActor = { userId: 'usr-admin-1', email: 'admin1@tenant.test' };
export const ADMIN2: ZtnaActor = { userId: 'usr-admin-2', email: 'admin2@tenant.test' };
export const ADMIN3: ZtnaActor = { userId: 'usr-admin-3', email: 'admin3@tenant.test' };

export function newTenant(prefix = 't'): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function enableZtna(tenantId: string, extra: Record<string, unknown> = {}) {
  return ztnaFeatureFlagService.updateFlags(tenantId, { enabled: true, caeEnabled: true, simulatorEnabled: true, jitEnabled: true, ...extra }, ADMIN);
}

export function addIdentity(tenantId: string, userId: string, opts: { groups?: string[]; mfaEnrolled?: boolean } = {}) {
  return ztnaIdentityService.syncUserFromIdp(tenantId, {
    userId, email: `${userId}@tenant.test`, idpProvider: 'ENTRA_ID', externalSubjectId: `ext-${userId}`,
    mfaEnrolled: opts.mfaEnrolled ?? true, groups: opts.groups ?? ['grp-eng'], assignedRoles: [],
  }, ADMIN, 'MANUAL_API');
}

export function addDevice(tenantId: string, deviceId: string, userId: string, overrides: Record<string, unknown> = {}) {
  return ztnaDeviceTrustService.ingestDeviceTelemetry(tenantId, {
    deviceId, userId, deviceHostname: `${deviceId}.local`, osName: 'MACOS', osVersion: '15.1', deviceType: 'CORPORATE_MANAGED',
    telemetrySource: 'MICROSOFT_INTUNE', isEncrypted: true, endpointProtectionActive: true, edrDefinitionFresh: true,
    jailbrokenOrRooted: false, patchLevelDaysOld: 3, ...overrides,
  }, ADMIN, 'MANUAL_API_SUBMISSION');
}

export function addApp(tenantId: string, name = 'Finance ERP', sensitivity = 'CONFIDENTIAL') {
  return ztnaApplicationService.registerApplication(tenantId, {
    name, environment: 'PRODUCTION', internalHostOrIp: '10.0.0.10', internalPort: 443, protocol: 'HTTPS',
    sensitivity, dataClassification: 'FINANCIAL', businessOwner: 'Finance', technicalOwner: 'IT',
  }, ADMIN);
}

export const ALLOW_MANAGED_RULE: ZtnaPolicyRule = {
  ruleId: 'r-allow-managed', name: 'Allow managed encrypted devices', description: '', priority: 10, effect: 'ALLOW',
  conditions: { requireCorporateManagedDevice: true, requireDiskEncryption: true, requireActiveEdr: true, maxIdentityRiskScore: 50, allowedUserGroups: ['grp-eng'] },
  obligations: { maxSessionDurationMinutes: 240 },
};

/** A test case every policy satisfies: an identity that does not exist is denied. */
export function denyUnknownCase(applicationId: string) {
  return { name: 'Unknown identity is denied', request: { userId: `nobody-${crypto.randomUUID()}`, applicationId }, expectedDecision: 'DENY' as const };
}

/** Runs the full lifecycle (ADR-009): author ADMIN; promotions approved by ADMIN2. */
export function publishPolicy(tenantId: string, applicationIds: string[], rules: ZtnaPolicyRule[] = [ALLOW_MANAGED_RULE], testCases?: unknown[]) {
  const appForCase = applicationIds.find(a => a !== '*') || applicationIds[0];
  const draft = ztnaPolicyService.createDraft(tenantId, { name: 'Test policy', applicationIds, rules, testCases: testCases ?? [denyUnknownCase(appForCase)] }, ADMIN);
  ztnaPolicyService.transition(tenantId, draft.id, 'SIMULATE', ADMIN, 'Ready for simulation');
  ztnaPolicyService.transition(tenantId, draft.id, 'MONITOR', ADMIN2, 'Shadow-evaluate before enforcing');
  return ztnaPolicyService.transition(tenantId, draft.id, 'ENFORCE', ADMIN2, 'Shadow results reviewed');
}

export function addSession(tenantId: string, opts: { userId: string; applicationId: string; providerType?: ZtnaProviderType; deviceId?: string; externalId?: string }): ZtnaSession {
  const now = new Date();
  return ztnaRepository.createSession(tenantId, {
    subjectUserId: opts.userId, subjectUserEmail: `${opts.userId}@tenant.test`, applicationId: opts.applicationId,
    applicationName: 'App', providerType: opts.providerType || 'TWINGATE', externalProviderSessionId: opts.externalId || `ext-${crypto.randomUUID()}`,
    deviceId: opts.deviceId, sourceIp: '203.0.113.10', sourceCountry: 'IN', state: 'ACTIVE', authMethod: 'OIDC', mfaVerified: true,
    startedAt: now.toISOString(), lastActivityAt: now.toISOString(), expiresAt: new Date(now.getTime() + 3600e3).toISOString(),
    sessionRiskScore: 10,
  });
}

export function configureProvider(tenantId: string, providerType: ZtnaProviderType = 'TWINGATE') {
  return ztnaRepository.upsertProviderConnection(tenantId, {
    providerType, name: `${providerType}-conn`, apiEndpoint: 'https://provider.invalid', vaultKey: 'vault:test/key',
    externalId: 'ext-tenant', status: 'ACTIVE', isEnabled: true,
  });
}

export type FakeMode = 'confirm' | 'accept-then-confirm' | 'accept-never' | 'timeout' | 'fail';

/** Test double for a provider. Only ever registered inside test processes. */
export class FakeProviderAdapter implements IZtnaProviderAdapter {
  public mode: FakeMode = 'confirm';
  public activeAtProvider: string[] = [];
  public revokeCalls = 0;
  constructor(public readonly providerType: ZtnaProviderType) {}
  getCapabilityManifest() {
    return {
      provider: this.providerType, providerDisplayName: 'Fake (test double)', documentationUrl: 'test', verifiedAt: 'test',
      verificationStatus: 'UNVERIFIED_PREVIEW' as const,
      capabilities: { userGroupSync: false, appInventorySync: false, policyPushSupported: false, sessionVisibility: true, sessionRevocationSupported: true, realtimeEventStreaming: false, continuousAccessEvaluation: false, jitAccountProvisioning: false, connectorHealthTelemetry: false },
      supportedAuthMethods: [], requiredApiScopes: [],
    };
  }
  async testConnection() { return { success: true, latencyMs: 1 }; }
  async syncApplicationInventory() { return []; }
  async getActiveSessions(_c: ProviderConnectionConfig) { return this.activeAtProvider.map(id => ({ externalProviderSessionId: id })); }
  async revokeSession(_c: ProviderConnectionConfig, providerSessionId: string): Promise<SessionRevocationResult> {
    this.revokeCalls++;
    if (this.mode === 'timeout') return new Promise(() => {});
    if (this.mode === 'fail') throw new Error('HTTP 500 from provider');
    if (this.mode === 'confirm') return { sessionId: '', providerSessionId, status: 'ENFORCEMENT_CONFIRMED', confirmedAt: new Date().toISOString() };
    return { sessionId: '', providerSessionId, status: 'ENFORCEMENT_REQUESTED' };
  }
  async pushPolicy() { return { status: 'ENFORCEMENT_UNSUPPORTED' as const, appliedAt: '' }; }
  async confirmSessionRevocation() {
    return { result: (this.mode === 'accept-then-confirm' ? 'CONFIRMED' : 'NOT_YET_CONFIRMED') as 'CONFIRMED' | 'NOT_YET_CONFIRMED', observedAt: new Date().toISOString() };
  }
}

/** HS256 token with optional OIDC amr/auth_time claims, signed with the test JWT secret. */
export function mintToken(claims: { userId: string; email: string; tenantId: string; permissions: string[]; amr?: string[]; authTime?: number; role?: string }): string {
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const payload: Record<string, unknown> = {
    iss: process.env.JWT_ISSUER || 'skanda-grc-auth', aud: process.env.JWT_AUDIENCE || 'skanda-grc-api',
    sub: claims.userId, email: claims.email, tenantId: claims.tenantId, orgId: 'org', role: claims.role || 'CUSTOM',
    permissions: claims.permissions, iat: now, nbf: now - 5, exp: now + 600,
  };
  if (claims.amr) payload.amr = claims.amr;
  if (claims.authTime !== undefined) payload.auth_time = claims.authTime;
  const input = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}`;
  const sig = crypto.createHmac('sha256', process.env.JWT_SECRET as string).update(input).digest('base64url');
  return `${input}.${sig}`;
}
