// ============================================================================
// SKANDA ZTNA — EVENT PIPELINE, CAE, VERIFIED ENFORCEMENT, JIT & SLO TESTS
// Regression IDs refer to docs/ztna/04-defect-register.md.
// ============================================================================
import './ztna/env.js';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import { test, run } from './ztna/harness.js';
import {
  newTenant, enableZtna, addIdentity, addDevice, addApp, addSession, configureProvider, FakeProviderAdapter,
  ADMIN, ADMIN2, ADMIN3,
} from './ztna/helpers.js';
import { ztnaSecurityEventPipeline, signWebhook } from '../server/services/ztna/ZtnaSecurityEventPipeline.js';
import { ztnaRepository } from '../server/repositories/ZtnaRepository.js';
import { ztnaSessionService } from '../server/services/ztna/ZtnaSessionService.js';
import { ztnaEnforcementService } from '../server/services/ztna/ZtnaEnforcementService.js';
import { ztnaAdapterRegistry } from '../server/services/ztna/adapters/ZtnaAdapterRegistry.js';
import { twingateAdapter } from '../server/services/ztna/adapters/TwingateAdapter.js';
import { entraPrivateAccessAdapter } from '../server/services/ztna/adapters/EntraPrivateAccessAdapter.js';
import { ztnaThirdPartyAccessService } from '../server/services/ztna/ZtnaThirdPartyAccessService.js';
import { ztnaFeatureFlagService } from '../server/services/ztna/ZtnaFeatureFlagService.js';
import { ztnaSloService } from '../server/services/ztna/ZtnaSloService.js';
import { ztnaIdentityService } from '../server/services/ztna/ZtnaIdentityService.js';
import { ztnaGrcIntegrationService } from '../server/services/ztna/ZtnaGrcIntegrationService.js';

const fake = new FakeProviderAdapter('TWINGATE');
function useFake(mode: FakeProviderAdapter['mode']) { fake.mode = mode; fake.activeAtProvider = []; ztnaAdapterRegistry.register(fake); }
function useReal() { ztnaAdapterRegistry.register(twingateAdapter); }

function signed(tenantId: string, payload: Record<string, unknown>, opts: { key?: string; ts?: string; tamperTs?: string } = {}) {
  const body = JSON.stringify(payload);
  const key = opts.key ?? crypto.randomUUID();
  const ts = opts.ts ?? String(Math.floor(Date.now() / 1000));
  return {
    tenantId, body, payload, idempotencyKey: key,
    timestamp: opts.tamperTs ?? ts,
    signature: signWebhook(process.env.ZTNA_WEBHOOK_SECRET!, ts, key, body),
  };
}

function base() {
  const t = newTenant('cae');
  enableZtna(t);
  addIdentity(t, 'u1');
  const app = addApp(t);
  return { t, app };
}

// ── Webhook authenticity (ZTNA-005 / ZTNA-015) ──────────────────────────────
test('ZTNA-005: unsigned event is rejected', async () => {
  const { t } = base();
  await assert.rejects(ztnaSecurityEventPipeline.ingestSecurityEvent({ tenantId: t, body: '{}', payload: { eventType: 'USER_ACCOUNT_DISABLED' }, idempotencyKey: 'k1', timestamp: String(Math.floor(Date.now() / 1000)) }), (e: any) => e.code === 'WEBHOOK_SIGNATURE_INVALID');
});

test('ZTNA-005: missing timestamp or idempotency key is rejected', async () => {
  const { t } = base();
  const s = signed(t, { eventType: 'USER_ACCOUNT_DISABLED', userId: 'u1' });
  await assert.rejects(ztnaSecurityEventPipeline.ingestSecurityEvent({ ...s, timestamp: undefined }), (e: any) => e.code === 'WEBHOOK_TIMESTAMP_INVALID');
  await assert.rejects(ztnaSecurityEventPipeline.ingestSecurityEvent({ ...s, idempotencyKey: undefined }), (e: any) => e.code === 'WEBHOOK_IDEMPOTENCY_KEY_REQUIRED');
});

test('ZTNA-005: no fallback secret — missing ZTNA_WEBHOOK_SECRET disables ingestion (503)', async () => {
  const { t } = base();
  const s = signed(t, { eventType: 'POLICY_UPDATED' });
  const saved = process.env.ZTNA_WEBHOOK_SECRET;
  delete process.env.ZTNA_WEBHOOK_SECRET;
  try {
    await assert.rejects(ztnaSecurityEventPipeline.ingestSecurityEvent(s), (e: any) => e.code === 'WEBHOOK_SECRET_NOT_CONFIGURED' && e.httpStatus === 503);
  } finally { process.env.ZTNA_WEBHOOK_SECRET = saved; }
});

test('Expired timestamp (>300s) is rejected even with a valid signature for that timestamp', async () => {
  const { t } = base();
  const old = String(Math.floor(Date.now() / 1000) - 301);
  await assert.rejects(ztnaSecurityEventPipeline.ingestSecurityEvent(signed(t, { eventType: 'POLICY_UPDATED' }, { ts: old })), (e: any) => e.code === 'WEBHOOK_TIMESTAMP_INVALID');
});

test('ZTNA-015: replay with a refreshed timestamp fails (timestamp is covered by the HMAC)', async () => {
  const { t } = base();
  const old = String(Math.floor(Date.now() / 1000) - 400);
  const s = signed(t, { eventType: 'POLICY_UPDATED' }, { ts: old, tamperTs: String(Math.floor(Date.now() / 1000)) });
  await assert.rejects(ztnaSecurityEventPipeline.ingestSecurityEvent(s), (e: any) => e.code === 'WEBHOOK_SIGNATURE_INVALID');
});

test('ZTNA-015: replay with a new idempotency key but the old signature fails', async () => {
  const { t } = base();
  const s = signed(t, { eventType: 'POLICY_UPDATED' });
  await ztnaSecurityEventPipeline.ingestSecurityEvent(s);
  await assert.rejects(ztnaSecurityEventPipeline.ingestSecurityEvent({ ...s, idempotencyKey: 'different-key' }), (e: any) => e.code === 'WEBHOOK_SIGNATURE_INVALID');
});

test('Exact replay is de-duplicated durably (survives cache clear); dedup is tenant-scoped', async () => {
  const { t } = base();
  const s = signed(t, { eventType: 'POLICY_UPDATED' }, { key: 'shared-key' });
  const first = await ztnaSecurityEventPipeline.ingestSecurityEvent(s);
  assert.equal(first.duplicate, false);
  ztnaSecurityEventPipeline.clearReplayCache();
  const again = await ztnaSecurityEventPipeline.ingestSecurityEvent(s);
  assert.equal(again.duplicate, true);
  const other = base().t;
  const sameKeyOtherTenant = await ztnaSecurityEventPipeline.ingestSecurityEvent(signed(other, { eventType: 'POLICY_UPDATED' }, { key: 'shared-key' }));
  assert.equal(sameKeyOtherTenant.duplicate, false, 'tenant B must not be suppressed by tenant A key');
});

test('Unsupported event type is rejected', async () => {
  const { t } = base();
  await assert.rejects(ztnaSecurityEventPipeline.ingestSecurityEvent(signed(t, { eventType: 'DROP_TABLES' })), (e: any) => e.code === 'VALIDATION_ERROR');
});

// ── CAE (ZTNA-004) ──────────────────────────────────────────────────────────
test('ZTNA-004: subject-less event never fans out to all tenant sessions', async () => {
  const { t, app } = base();
  useFake('confirm'); configureProvider(t);
  const s1 = addSession(t, { userId: 'u1', applicationId: app.id });
  const r = await ztnaSecurityEventPipeline.ingestSecurityEvent(signed(t, { eventType: 'ADMIN_EMERGENCY_REVOCATION' }));
  assert.equal(r.affectedSessionsCount, 0);
  assert.equal(ztnaRepository.getSessionById(t, s1.id)!.state, 'ACTIVE');
  useReal();
});

test('ZTNA-004: caeEnabled=false ⇒ event recorded, no enforcement', async () => {
  const { t, app } = base();
  ztnaFeatureFlagService.updateFlags(t, { caeEnabled: false }, ADMIN);
  useFake('confirm'); configureProvider(t);
  const s1 = addSession(t, { userId: 'u1', applicationId: app.id });
  const callsBefore = fake.revokeCalls;
  const r = await ztnaSecurityEventPipeline.ingestSecurityEvent(signed(t, { eventType: 'USER_ACCOUNT_DISABLED', userId: 'u1' }));
  assert.equal(r.caeTriggered, false);
  assert.equal(fake.revokeCalls, callsBefore, 'no provider call when CAE is disabled');
  assert.equal(ztnaRepository.getSessionById(t, s1.id)!.state, 'ACTIVE');
  useReal();
});

test('ZTNA-003/004: with the real (unimplemented) adapter, CAE leaves sessions ACTIVE with ENFORCEMENT_UNSUPPORTED', async () => {
  const { t, app } = base();
  configureProvider(t, 'MICROSOFT_ENTRA_PRIVATE_ACCESS');
  const s1 = addSession(t, { userId: 'u1', applicationId: app.id, providerType: 'MICROSOFT_ENTRA_PRIVATE_ACCESS' });
  const r = await ztnaSecurityEventPipeline.ingestSecurityEvent(signed(t, { eventType: 'USER_ACCOUNT_DISABLED', userId: 'u1' }));
  assert.equal(r.caeTriggered, true);
  const after = ztnaRepository.getSessionById(t, s1.id)!;
  assert.equal(after.state, 'ACTIVE');
  assert.equal(after.enforcementStatus, 'ENFORCEMENT_UNSUPPORTED');
  // Decision state is still updated so future PDP decisions deny.
  assert.equal(ztnaIdentityService.getIdentity(t, 'u1')!.accountStatus, 'DISABLED');
});

test('ZTNA-003: every shipped adapter is NOT_IMPLEMENTED with all capabilities off and never confirms', async () => {
  for (const m of ztnaAdapterRegistry.getAllCapabilityManifests()) {
    if (m.provider === 'TWINGATE' && m.providerDisplayName.startsWith('Fake')) continue;
    assert.equal(m.verificationStatus, 'NOT_IMPLEMENTED', m.provider);
    assert.ok(Object.values(m.capabilities).every(v => v === false), m.provider);
    assert.equal(m.requiredApiScopes.length, 0);
  }
  const res = await entraPrivateAccessAdapter.revokeSession({ tenantId: 't', apiEndpoint: 'x', credentialVaultKey: 'vault:anything', externalTenantIdentifier: 'x' }, 'p1', 'r');
  assert.equal(res.status, 'ENFORCEMENT_UNSUPPORTED');
  assert.equal((await entraPrivateAccessAdapter.testConnection({} as any)).success, false);
  await assert.rejects(entraPrivateAccessAdapter.syncApplicationInventory({} as any), (e: any) => e.code === 'PROVIDER_NOT_IMPLEMENTED');
});

// ── Verified enforcement loop (P0 item 4) ───────────────────────────────────
test('Item 4: provider confirms synchronously ⇒ CONFIRMED and session TERMINATED', async () => {
  const { t, app } = base();
  useFake('confirm'); configureProvider(t);
  const s = addSession(t, { userId: 'u1', applicationId: app.id });
  const r = await ztnaSessionService.terminateSession(t, s.id, 'Compromised credentials', ADMIN);
  assert.equal(r.enforcement.status, 'ENFORCEMENT_CONFIRMED');
  assert.equal(r.enforcement.confirmationMethod, 'PROVIDER_SYNCHRONOUS');
  assert.equal(r.session.state, 'TERMINATED');
  useReal();
});

test('Item 4: provider timeout ⇒ ENFORCEMENT_FAILED and session stays ACTIVE (never "revoked")', async () => {
  const { t, app } = base();
  useFake('timeout'); configureProvider(t);
  ztnaEnforcementService.setProviderTimeoutMs(50);
  const s = addSession(t, { userId: 'u1', applicationId: app.id });
  const r = await ztnaSessionService.terminateSession(t, s.id, 'Timeout scenario', ADMIN);
  assert.equal(r.enforcement.status, 'ENFORCEMENT_FAILED');
  assert.match(r.enforcement.errorMessage || '', /timed out/);
  assert.equal(r.session.state, 'ACTIVE');
  ztnaEnforcementService.setProviderTimeoutMs(10000);
  useReal();
});

test('Item 4: provider error ⇒ FAILED; no connection configured ⇒ UNSUPPORTED; state unchanged', async () => {
  const { t, app } = base();
  useFake('fail'); configureProvider(t);
  const s = addSession(t, { userId: 'u1', applicationId: app.id });
  assert.equal((await ztnaSessionService.terminateSession(t, s.id, 'Error scenario', ADMIN)).enforcement.status, 'ENFORCEMENT_FAILED');
  const t2 = base();
  useFake('confirm');
  const s2 = addSession(t2.t, { userId: 'u1', applicationId: t2.app.id });
  const r2 = await ztnaSessionService.terminateSession(t2.t, s2.id, 'No connection', ADMIN);
  assert.equal(r2.enforcement.status, 'ENFORCEMENT_UNSUPPORTED');
  assert.equal(r2.session.state, 'ACTIVE');
  useReal();
});

test('Item 4: accepted-then-confirmed via follow-up read ⇒ CONFIRMED (FOLLOW_UP_READ)', async () => {
  const { t, app } = base();
  useFake('accept-then-confirm'); configureProvider(t);
  const s = addSession(t, { userId: 'u1', applicationId: app.id });
  const r = await ztnaSessionService.terminateSession(t, s.id, 'Async provider', ADMIN);
  assert.equal(r.enforcement.status, 'ENFORCEMENT_CONFIRMED');
  assert.equal(r.enforcement.confirmationMethod, 'FOLLOW_UP_READ');
  assert.equal(ztnaRepository.getSessionById(t, s.id)!.state, 'TERMINATED');
  useReal();
});

test('Item 4: accepted-never-confirmed stays REQUESTED, then reconciliation times out to FAILED + HIGH drift finding', async () => {
  const { t, app } = base();
  useFake('accept-never'); configureProvider(t);
  const s = addSession(t, { userId: 'u1', applicationId: app.id });
  const r = await ztnaSessionService.terminateSession(t, s.id, 'Never confirms', ADMIN);
  assert.equal(r.enforcement.status, 'ENFORCEMENT_REQUESTED');
  assert.equal(ztnaRepository.getSessionById(t, s.id)!.state, 'ACTIVE');
  ztnaEnforcementService.setConfirmationWindowMs(0);
  // Age must exceed the window strictly; on a fast machine requestedAt can equal "now" (ZTNA-029).
  await new Promise(r => setTimeout(r, 5));
  const rec = await ztnaEnforcementService.reconcile(t);
  ztnaEnforcementService.setConfirmationWindowMs(5 * 60 * 1000);
  assert.equal(rec.failed, 1);
  assert.equal(ztnaRepository.getSessionById(t, s.id)!.enforcementStatus, 'ENFORCEMENT_FAILED');
  assert.ok(ztnaRepository.getDriftFindings(t, 'OPEN').some(f => f.findingType === 'REVOCATION_UNCONFIRMED_TIMEOUT' && f.severity === 'HIGH'));
  useReal();
});

test('Item 4: reconciliation flags sessions terminated in SKANDA but still active at the provider (CRITICAL)', async () => {
  const { t, app } = base();
  useFake('confirm'); configureProvider(t);
  const s = addSession(t, { userId: 'u1', applicationId: app.id, externalId: 'ext-still-alive' });
  await ztnaSessionService.terminateSession(t, s.id, 'Terminate then drift', ADMIN);
  fake.activeAtProvider = ['ext-still-alive'];
  const rec = await ztnaEnforcementService.reconcile(t);
  assert.ok(rec.findings.some(f => f.findingType === 'REVOKED_IN_SKANDA_ACTIVE_AT_PROVIDER' && f.severity === 'CRITICAL'));
  useReal();
});

test('ZTNA-007: emergency disconnect reports per-session outcome; never a blanket CONFIRMED', async () => {
  const { t, app } = base();
  addIdentity(t, 'u2');
  addSession(t, { userId: 'u1', applicationId: app.id, providerType: 'MICROSOFT_ENTRA_PRIVATE_ACCESS' });
  addSession(t, { userId: 'u2', applicationId: app.id, providerType: 'MICROSOFT_ENTRA_PRIVATE_ACCESS' });
  const r = await ztnaSessionService.emergencyDisconnect(t, { allTenant: true }, 'Incident IR-42 containment', ADMIN);
  assert.equal(r.targetedSessions, 2);
  assert.equal(r.unsupported, 2);
  assert.equal(r.overallStatus, 'ENFORCEMENT_UNSUPPORTED');
  await assert.rejects(ztnaSessionService.emergencyDisconnect(t, {}, 'No scope given', ADMIN), (e: any) => e.code === 'VALIDATION_ERROR');
});

test('ZTNA-007: identity lifecycle suspends in SKANDA but sessions are not claimed revoked without confirmation', async () => {
  const { t, app } = base();
  const s = addSession(t, { userId: 'u1', applicationId: app.id, providerType: 'MICROSOFT_ENTRA_PRIVATE_ACCESS' });
  const r = await ztnaIdentityService.suspendOrDeprovisionUser(t, 'u1', 'SUSPEND', ADMIN);
  assert.equal(r.identity.accountStatus, 'SUSPENDED');
  assert.equal(ztnaRepository.getSessionById(t, s.id)!.state, 'ACTIVE');
  assert.equal(r.enforcement.unsupported, 1);
});

test('Terminating an already-terminated session is rejected (409)', async () => {
  const { t, app } = base();
  useFake('confirm'); configureProvider(t);
  const s = addSession(t, { userId: 'u1', applicationId: app.id });
  await ztnaSessionService.terminateSession(t, s.id, 'First termination', ADMIN);
  await assert.rejects(ztnaSessionService.terminateSession(t, s.id, 'Second termination', ADMIN), (e: any) => e.code === 'INVALID_STATE');
  useReal();
});

// ── JIT (ZTNA-009) ──────────────────────────────────────────────────────────
test('ZTNA-009: JIT state machine — security approval before sponsor is rejected', () => {
  const { t, app } = base();
  const r = ztnaThirdPartyAccessService.submitRequest(t, { targetApplicationId: app.id, requestedDurationHours: 2, justification: 'Quarterly audit evidence walkthrough' }, ADMIN);
  assert.equal(r.applicantUserId, ADMIN.userId, 'applicant comes from the authenticated actor');
  assert.throws(() => ztnaThirdPartyAccessService.approveBySecurity(t, r.id, ADMIN2), /prior sponsor approval/);
});

test('ZTNA-009: applicant cannot sponsor; sponsor cannot give security approval; happy path sets expiry from approval', () => {
  const { t, app } = base();
  const r = ztnaThirdPartyAccessService.submitRequest(t, { targetApplicationId: app.id, requestedDurationHours: 3, justification: 'Database maintenance window access' }, ADMIN);
  assert.throws(() => ztnaThirdPartyAccessService.approveBySponsor(t, r.id, ADMIN), /applicant cannot sponsor/);
  ztnaThirdPartyAccessService.approveBySponsor(t, r.id, ADMIN2);
  assert.throws(() => ztnaThirdPartyAccessService.approveBySecurity(t, r.id, ADMIN2), /sponsor cannot also/);
  const ok = ztnaThirdPartyAccessService.approveBySecurity(t, r.id, ADMIN3);
  assert.equal(ok.status, 'APPROVED');
  assert.equal(ok.providerSyncStatus, 'NOT_PROVISIONED_UNSUPPORTED');
  const hours = (new Date(ok.expiresAt!).getTime() - new Date(ok.securityApprovedAt!).getTime()) / 3600e3;
  assert.equal(hours, 3);
  assert.throws(() => ztnaThirdPartyAccessService.approveBySponsor(t, r.id, ADMIN3), /not possible/);
});

test('ZTNA-009: designated sponsor only; duration ceiling 8h; unknown application rejected', () => {
  const { t, app } = base();
  const r = ztnaThirdPartyAccessService.submitRequest(t, { targetApplicationId: app.id, requestedDurationHours: 1, justification: 'Vendor support ticket 1234', sponsorUserId: ADMIN3.userId }, ADMIN);
  assert.throws(() => ztnaThirdPartyAccessService.approveBySponsor(t, r.id, ADMIN2), /designated sponsor/);
  assert.throws(() => ztnaThirdPartyAccessService.submitRequest(t, { targetApplicationId: app.id, requestedDurationHours: 9, justification: 'Too long a window' }, ADMIN), /between 1 and 8/);
  assert.throws(() => ztnaThirdPartyAccessService.submitRequest(t, { targetApplicationId: 'nope', requestedDurationHours: 1, justification: 'Unknown application' }, ADMIN), /not a registered/);
});

test('JIT expiry revokes only the applicant sessions on the granted app via verified enforcement', async () => {
  const { t, app } = base();
  const other = addApp(t, 'Other app');
  useFake('confirm'); configureProvider(t);
  addIdentity(t, ADMIN.userId);
  const r = ztnaThirdPartyAccessService.submitRequest(t, { targetApplicationId: app.id, requestedDurationHours: 1, justification: 'Short maintenance access' }, ADMIN);
  ztnaThirdPartyAccessService.approveBySponsor(t, r.id, ADMIN2);
  ztnaThirdPartyAccessService.approveBySecurity(t, r.id, ADMIN3);
  const onGrant = addSession(t, { userId: ADMIN.userId, applicationId: app.id });
  const onOther = addSession(t, { userId: ADMIN.userId, applicationId: other.id });
  const n = await ztnaThirdPartyAccessService.revokeExpiredGrants(t, Date.now() + 2 * 3600e3);
  assert.equal(n, 1);
  assert.equal(ztnaRepository.getAccessRequestById(t, r.id)!.status, 'EXPIRED');
  assert.equal(ztnaRepository.getSessionById(t, onGrant.id)!.state, 'REVOKED');
  assert.equal(ztnaRepository.getSessionById(t, onOther.id)!.state, 'ACTIVE');
  useReal();
});

// ── Flags (ZTNA-014) ────────────────────────────────────────────────────────
test('ZTNA-014: flags default OFF, reject unknown keys / wrong types, persist across cache reset', () => {
  const t = newTenant('flags');
  assert.equal(ztnaFeatureFlagService.getFlags(t).enabled, false);
  assert.throws(() => ztnaFeatureFlagService.updateFlags(t, { enabled: 'yes' }, ADMIN), /boolean/);
  assert.throws(() => ztnaFeatureFlagService.updateFlags(t, { godMode: true }, ADMIN), /Unknown feature flag/);
  ztnaFeatureFlagService.updateFlags(t, { enabled: true }, ADMIN);
  ztnaFeatureFlagService.clearCache();
  assert.equal(ztnaFeatureFlagService.getFlags(t).enabled, true);
});

// ── No fabricated data (ZTNA-010) ───────────────────────────────────────────
test('ZTNA-010: a fresh tenant has no seeded data; KPIs are zero / null (no data)', () => {
  const t = newTenant('fresh');
  const k = ztnaRepository.getOverviewKpis(t);
  assert.equal(k.protectedApplications, 0);
  assert.equal(k.activeSessions, 0);
  assert.equal(k.policyViolations24h, 0);
  assert.equal(k.p95EvaluationLatencyMs, null);
  assert.equal(k.activeSecurityIncidents, null);
  assert.equal(ztnaRepository.getApplications(t).length, 0);
  assert.equal(ztnaRepository.getPolicies(t).length, 0);
});

test('ZTNA-010: device posture requires every attribute (no healthy defaults); provenance is labelled', () => {
  const t = newTenant('dev');
  assert.throws(() => addDevice(t, 'dx', 'u1', { isEncrypted: undefined }), /isEncrypted/);
  const d = addDevice(t, 'dy', 'u1');
  assert.equal(d.recordSource, 'MANUAL_API_SUBMISSION');
  assert.equal(d.submittedBy, ADMIN.email);
});

test('ZTNA-010: GRC evidence contains no compliance percentage and labels mappings as unverified examples', () => {
  const { t } = base();
  const m = ztnaGrcIntegrationService.getFrameworkMappings(t)[0];
  assert.equal(m.compliancePercentage, null);
  assert.ok(m.evidenceItems.every(e => e.mappingStatus === 'EXAMPLE_MAPPING_UNVERIFIED' && e.effectivenessStatus === 'NOT_ASSESSED'));
});

// ── Measured SLOs (P0 item 5) ───────────────────────────────────────────────
test('Item 5: SLO metrics are computed from recorded timestamps; NO_DATA when there are no samples', async () => {
  const empty = ztnaSloService.compute(newTenant('slo-empty'));
  assert.ok(empty.metrics.every(m => m.status === 'NO_DATA' && m.p95Ms === null));
  const { t, app } = base();
  useFake('confirm'); configureProvider(t);
  for (let i = 0; i < 5; i++) {
    addIdentity(t, `su${i}`);
    addSession(t, { userId: `su${i}`, applicationId: app.id });
    await ztnaSecurityEventPipeline.ingestSecurityEvent(signed(t, { eventType: 'USER_ACCOUNT_DISABLED', userId: `su${i}` }));
  }
  const slo = ztnaSloService.compute(t);
  const conf = slo.metrics.find(m => m.metric === 'eventToConfirmation' && m.providerType === 'TWINGATE')!;
  assert.equal(conf.samples, 5);
  assert.ok(conf.p50Ms !== null && conf.p95Ms !== null && conf.p95Ms >= conf.p50Ms);
  useReal();
});

run('ZTNA Event Pipeline, CAE, Verified Enforcement, JIT & SLO');
