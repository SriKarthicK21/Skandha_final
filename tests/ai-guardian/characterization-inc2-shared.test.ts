// ============================================================================
// SKANDA AI GUARDIAN — INCREMENT 2 PRE-FLIGHT CHARACTERIZATION TESTS
// Path: tests/ai-guardian/characterization-inc2-shared.test.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC2-001 Section 0.3.6:
// Pins the exact baseline behavior of shared security modules:
// 1. server/lib/tenantGuard.ts
// 2. server/middleware/aiAccess.ts
// 3. server/services/aiGuardian/activationLock.ts
// Before any additive changes or route wiring.
// ============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import { requireTenantId, rejectTenantMismatch, assertRowTenant } from '../../server/lib/tenantGuard.js';
import {
  AI_ASSISTANT_PERMISSION,
  requireAiAssistantPermission,
  authenticateAiTenant,
  rejectBodyTenantMismatch
} from '../../server/middleware/aiAccess.js';
import {
  ActivationLockGuard,
  ActivationLockError,
  ALL_GOVERNED_CAPABILITIES,
  type GovernedCapability
} from '../../server/services/aiGuardian/activationLock.js';
import { createInternalTenantScope } from '../../server/lib/tenantScope.js';

test('Characterization - tenantGuard.ts', async (t) => {
  await t.test('requireTenantId rejects null/undefined/empty tenant string', () => {
    assert.throws(
      () => requireTenantId(''),
      /A tenant id is required for this query/i
    );
    assert.throws(
      () => requireTenantId(null as any),
      /A tenant id is required for this query/i
    );
    assert.throws(
      () => requireTenantId(undefined as any),
      /A tenant id is required for this query/i
    );
    assert.equal(requireTenantId('tenant-alpha'), 'tenant-alpha');
  });

  await t.test('rejectTenantMismatch factory returns middleware that denies token/body mismatch', () => {
    let statusCode = 0;
    let responseBody: any = null;
    let nextCalled = false;

    const mockRes: any = {
      status(code: number) {
        statusCode = code;
        return this;
      },
      json(body: any) {
        responseBody = body;
        return this;
      }
    };
    const mockNext = () => { nextCalled = true; };

    const guard = rejectTenantMismatch({ sources: ['body'] });

    // 1. Missing tenantContext -> 401
    guard({ body: {}, query: {}, headers: {} } as any, mockRes, mockNext);
    assert.equal(statusCode, 401);
    assert.equal(nextCalled, false);

    // 2. Mismatched body tenantId -> 403
    statusCode = 0;
    guard(
      {
        tenantContext: { tenantId: 'tenant-123' },
        body: { tenantId: 'tenant-attacker' },
        query: {},
        headers: {},
        method: 'POST',
        originalUrl: '/api/v1/test'
      } as any,
      mockRes,
      mockNext
    );
    assert.equal(statusCode, 403, 'Must return 403 Forbidden on tenant mismatch');
    assert.equal(responseBody.code, 'TENANT_MISMATCH_BLOCKED');
    assert.equal(nextCalled, false);

    // 3. Matching body tenantId -> next() called
    statusCode = 0;
    nextCalled = false;
    guard(
      {
        tenantContext: { tenantId: 'tenant-123' },
        body: { tenantId: 'tenant-123' },
        query: {},
        headers: {}
      } as any,
      mockRes,
      mockNext
    );
    assert.equal(nextCalled, true, 'Must call next() when tenants match');
  });

  await t.test('assertRowTenant confirms row belongs to expected tenant or throws', () => {
    const validRow = { id: 'item-1', tenant_id: 'tenant-alpha' };
    assert.doesNotThrow(() => assertRowTenant(validRow, 'tenant-alpha'));
    assert.throws(
      () => assertRowTenant(validRow, 'tenant-beta'),
      /Refusing to return a row owned by another tenant/i
    );
  });
});

test('Characterization - aiAccess.ts', async (t) => {
  await t.test('AI_ASSISTANT_PERMISSION is defined', () => {
    assert.ok(AI_ASSISTANT_PERMISSION, 'AI_ASSISTANT_PERMISSION must be exported');
  });

  await t.test('requireAiAssistantPermission enforces verified tenant identity and permissions', () => {
    let statusCode = 0;
    let nextCalled = false;
    let responseBody: any = null;

    const res: any = {
      status(code: number) {
        statusCode = code;
        return this;
      },
      json(b: any) {
        responseBody = b;
        return this;
      }
    };
    const next = () => { nextCalled = true; };

    // 1. Missing tenantId -> 401 AUTH_TOKEN_MISSING
    requireAiAssistantPermission({ tenantContext: {} } as any, res, next);
    assert.equal(statusCode, 401, 'Must return 401 when tenantContext is missing tenantId');
    assert.equal(responseBody.code, 'AUTH_TOKEN_MISSING');
    assert.equal(nextCalled, false);

    // 2. Authenticated user with tenantId -> calls next() per Gate 3b-1 canonical role inheritance
    statusCode = 0;
    nextCalled = false;
    requireAiAssistantPermission(
      {
        tenantContext: {
          tenantId: 'tenant-1',
          role: 'GRC_ANALYST',
          permissions: [AI_ASSISTANT_PERMISSION]
        }
      } as any,
      res,
      next
    );
    assert.equal(statusCode, 0);
    assert.equal(nextCalled, true, 'next() must be called for authenticated tenant user');
  });
});

test('Characterization - activationLock.ts', async (t) => {
  await t.test('all governed capabilities default strictly to LOCKED', () => {
    for (const cap of ALL_GOVERNED_CAPABILITIES) {
      const state = ActivationLockGuard.getState('test-tenant', cap);
      assert.equal(state, 'LOCKED', `Capability ${cap} must default to LOCKED`);
    }
  });

  await t.test('assertUnlocked throws ActivationLockError on locked capability', () => {
    assert.throws(
      () => ActivationLockGuard.assertUnlocked(createInternalTenantScope('test-tenant', 'admin@test.local', 'SECURITY_ADMIN'), 'EXTERNAL_INTEGRATIONS'),
      (err: any) => {
        assert.ok(err instanceof ActivationLockError);
        assert.equal(err.statusCode, 423);
        assert.equal(err.code, 'CAPABILITY_ACTIVATION_LOCKED');
        assert.equal(err.capability, 'EXTERNAL_INTEGRATIONS');
        return true;
      }
    );
  });

  await t.test('emergency global kill switch relocks everything immediately', () => {
    ActivationLockGuard.engageGlobalKillSwitch('security-officer-1', 'Drill test');
    const state = ActivationLockGuard.getState('test-tenant', 'EXTERNAL_INTEGRATIONS');
    assert.equal(state, 'LOCKED');
    ActivationLockGuard.disengageGlobalKillSwitch('security-officer-1', 'Drill complete');
  });
});
