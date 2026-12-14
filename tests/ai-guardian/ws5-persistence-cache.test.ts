// ============================================================================
// Gate AIG-DLP-1 Workstream 5 Test Suite: Persistence & Cache Isolation (FIND-007, FIND-008)
// Path: tests/ai-guardian/ws5-persistence-cache.test.ts
//
// Invariants tested:
// 1. Length-prefixed canonical key derivation and collision immunity (FIND-008)
// 2. Per-tenant cache quotas & bounded capacity
// 3. Cross-tenant eviction prevention (noisy-neighbor defense)
// 4. Targeted tenant cache invalidation
// 5. AiGuardianPersistenceService object-level authorization & isolation (FIND-007)
// 6. Namespace and key pattern enforcement, payload size limits (64KB)
// 7. Optimistic concurrency control (rowVersion)
// ============================================================================

import assert from 'assert';
import {
  buildCanonicalAiCacheKey,
  buildTenantScopedAiCacheKey,
  getCachedAiResponse,
  setCachedAiResponse,
  invalidateTenantAiCache,
  resetAiResponseCacheForTests,
  getAiResponseCacheSize,
} from '../../server/lib/aiResponseCache.js';
import {
  AiGuardianPersistenceService,
  PersistenceValidationError,
  PersistenceNotFoundError,
} from '../../server/services/aiGuardian/persistence/AiGuardianPersistenceService.js';
import { createTenantScope } from '../../server/lib/tenantScope.js';

let totalTests = 0;
let passedTests = 0;

function it(name: string, fn: () => void | Promise<void>) {
  totalTests++;
  try {
    const res = fn();
    if (res instanceof Promise) {
      return res
        .then(() => {
          passedTests++;
          console.log(`  \x1b[32m✓\x1b[0m [PASS] ${name}`);
        })
        .catch((err) => {
          console.error(`  \x1b[31m✗\x1b[0m [FAIL] ${name}:`, err.message);
          throw err;
        });
    } else {
      passedTests++;
      console.log(`  \x1b[32m✓\x1b[0m [PASS] ${name}`);
    }
  } catch (err: any) {
    console.error(`  \x1b[31m✗\x1b[0m [FAIL] ${name}:`, err.message);
    throw err;
  }
}

async function run() {
  console.log('\n--- WS-5 TEST SUITE: CACHE ISOLATION & CANONICAL KEY DERIVATION (FIND-008) ---');

  it('generates SHA-256 hex digest for valid tenant materials', () => {
    const key = buildCanonicalAiCacheKey('tenant_alpha', 'policy_eval', 'gpt-4', 'v1', 'hash123');
    assert.strictEqual(typeof key, 'string');
    assert.strictEqual(key?.length, 64);
    assert.match(key!, /^[a-f0-9]{64}$/);
  });

  it('returns null for missing or invalid tenantId', () => {
    assert.strictEqual(buildCanonicalAiCacheKey(null, 'p', 'm', 'v', 'd'), null);
    assert.strictEqual(buildCanonicalAiCacheKey(undefined, 'p', 'm', 'v', 'd'), null);
    assert.strictEqual(buildCanonicalAiCacheKey('', 'p', 'm', 'v', 'd'), null);
  });

  it('is completely immune to delimiter injection and collisions', () => {
    // Delimiter attack scenario:
    // Case 1: tenant = "alpha:beta", purpose = "gamma"
    // Case 2: tenant = "alpha", purpose = "beta:gamma"
    // With naive concatenation (e.g. `${t}:${p}`), these produce identical keys.
    // With length-prefixing `${t.length}:${t}|${p.length}:${p}`, they are provably distinct.
    const key1 = buildCanonicalAiCacheKey('alpha:beta', 'gamma', 'mod', '1', 'hash');
    const key2 = buildCanonicalAiCacheKey('alpha', 'beta:gamma', 'mod', '1', 'hash');

    assert.notStrictEqual(key1, key2, 'Keys must not collide despite delimiter injection');
  });

  it('enforces per-tenant quotas without evicting other tenants', () => {
    resetAiResponseCacheForTests();

    const tenantA = 'tenant_quota_a';
    const tenantB = 'tenant_quota_b';

    // Tenant B adds 5 entries
    for (let i = 0; i < 5; i++) {
      const keyB = buildCanonicalAiCacheKey(tenantB, 'eval', 'model', '1', `input_b_${i}`)!;
      setCachedAiResponse(keyB, { text: `resp_b_${i}`, modelUsed: 'model' }, 60000, tenantB);
    }
    assert.strictEqual(getAiResponseCacheSize(), 5);

    // Tenant A fills 55 entries (max quota is 50)
    for (let i = 0; i < 55; i++) {
      const keyA = buildCanonicalAiCacheKey(tenantA, 'eval', 'model', '1', `input_a_${i}`)!;
      setCachedAiResponse(keyA, { text: `resp_a_${i}`, modelUsed: 'model' }, 60000, tenantA);
    }

    // Total cache size should now be 50 (Tenant A capped) + 5 (Tenant B untouched) = 55
    assert.strictEqual(getAiResponseCacheSize(), 55);

    // Tenant A's oldest entries (0-4) should have been evicted
    const oldestKeyA = buildCanonicalAiCacheKey(tenantA, 'eval', 'model', '1', 'input_a_0')!;
    assert.strictEqual(getCachedAiResponse(oldestKeyA), null, 'Oldest Tenant A entry was evicted');

    // Tenant A's newest entry (54) should exist
    const newestKeyA = buildCanonicalAiCacheKey(tenantA, 'eval', 'model', '1', 'input_a_54')!;
    assert.strictEqual(getCachedAiResponse(newestKeyA)?.text, 'resp_a_54');

    // Tenant B's entries must ALL still exist (noisy neighbor defense)
    for (let i = 0; i < 5; i++) {
      const keyB = buildCanonicalAiCacheKey(tenantB, 'eval', 'model', '1', `input_b_${i}`)!;
      assert.strictEqual(
        getCachedAiResponse(keyB)?.text,
        `resp_b_${i}`,
        `Tenant B entry ${i} must survive Tenant A spam`
      );
    }
  });

  it('invalidates cache strictly per tenant', () => {
    resetAiResponseCacheForTests();

    const tenantA = 'tenant_inv_a';
    const tenantB = 'tenant_inv_b';

    const keyA = buildCanonicalAiCacheKey(tenantA, 'p', 'm', '1', 'dA')!;
    const keyB = buildCanonicalAiCacheKey(tenantB, 'p', 'm', '1', 'dB')!;

    setCachedAiResponse(keyA, { text: 'valA', modelUsed: 'm' }, 60000, tenantA);
    setCachedAiResponse(keyB, { text: 'valB', modelUsed: 'm' }, 60000, tenantB);

    assert.strictEqual(getCachedAiResponse(keyA)?.text, 'valA');
    assert.strictEqual(getCachedAiResponse(keyB)?.text, 'valB');

    // Invalidate Tenant A only
    invalidateTenantAiCache(tenantA);

    assert.strictEqual(getCachedAiResponse(keyA), null, 'Tenant A cache purged');
    assert.strictEqual(getCachedAiResponse(keyB)?.text, 'valB', 'Tenant B cache preserved untouched');
  });

  console.log('\n--- WS-5 TEST SUITE: AI GUARDIAN DOMAIN PERSISTENCE (FIND-007) ---');

  const persistence = new AiGuardianPersistenceService();
  const scopeA = createTenantScope({
    tenantContext: { tenantId: 'tenant_acme', role: 'admin' },
    user: { id: 'user_1', tenantId: 'tenant_acme', role: 'admin' },
  } as any);
  const scopeB = createTenantScope({
    tenantContext: { tenantId: 'tenant_cyberdyne', role: 'admin' },
    user: { id: 'user_2', tenantId: 'tenant_cyberdyne', role: 'admin' },
  } as any);

  await it('persists and retrieves tenant-scoped domain records', async () => {
    const saved = await persistence.save(scopeA, 'policies', 'dlp_rule_1', {
      ruleName: 'Block SSN',
      action: 'BLOCK',
    });

    assert.strictEqual(saved.tenantId, 'tenant_acme');
    assert.strictEqual(saved.namespace, 'policies');
    assert.strictEqual(saved.key, 'dlp_rule_1');
    assert.strictEqual(saved.rowVersion, 1);

    const retrieved = await persistence.get(scopeA, 'policies', 'dlp_rule_1');
    assert.deepStrictEqual(retrieved.value, { ruleName: 'Block SSN', action: 'BLOCK' });
  });

  await it('strictly isolates data between tenants (Tenant B cannot read Tenant A)', async () => {
    await assert.rejects(
      async () => {
        await persistence.get(scopeB, 'policies', 'dlp_rule_1');
      },
      (err: any) => err instanceof PersistenceNotFoundError
    );
  });

  await it('strictly isolates mutations between tenants (Tenant B cannot update Tenant A)', async () => {
    // Tenant B attempts to update Tenant A's key with expected rowVersion 1
    await assert.rejects(
      async () => {
        await persistence.save(
          scopeB,
          'policies',
          'dlp_rule_1',
          { malicious: true },
          1 // expected rowVersion
        );
      },
      (err: any) => err instanceof PersistenceValidationError && err.message.includes('Version conflict')
    );

    // Verify Tenant A's data was not modified
    const retrieved = await persistence.get(scopeA, 'policies', 'dlp_rule_1');
    assert.strictEqual((retrieved.value as any).ruleName, 'Block SSN');
  });

  await it('rejects invalid namespaces and keys violating pattern', async () => {
    await assert.rejects(
      async () => {
        await persistence.save(scopeA, 'invalid namespace with spaces', 'valid_key', { a: 1 });
      },
      (err: any) => err instanceof PersistenceValidationError
    );

    await assert.rejects(
      async () => {
        await persistence.save(scopeA, 'valid_ns', 'key/with/slashes', { a: 1 });
      },
      (err: any) => err instanceof PersistenceValidationError
    );

    await assert.rejects(
      async () => {
        const longKey = 'k'.repeat(65);
        await persistence.save(scopeA, 'valid_ns', longKey, { a: 1 });
      },
      (err: any) => err instanceof PersistenceValidationError
    );
  });

  await it('rejects null, undefined, or oversized payloads (> 64 KB)', async () => {
    await assert.rejects(
      async () => {
        await persistence.save(scopeA, 'valid_ns', 'null_val', null);
      },
      (err: any) => err instanceof PersistenceValidationError
    );

    const oversizedValue = { largeData: 'X'.repeat(70 * 1024) };
    await assert.rejects(
      async () => {
        await persistence.save(scopeA, 'valid_ns', 'big_val', oversizedValue);
      },
      (err: any) =>
        (err instanceof PersistenceValidationError || err.name === 'PersistenceValidationError') &&
        err.message.includes('exceeds maximum allowable limit')
    );
  });

  await it('enforces optimistic concurrency control with rowVersion', async () => {
    // Current rowVersion is 1
    const update1 = await persistence.save(scopeA, 'policies', 'dlp_rule_1', { action: 'WARN' }, 1);
    assert.strictEqual(update1.rowVersion, 2);

    // Stale update with rowVersion 1 fails
    await assert.rejects(
      async () => {
        await persistence.save(scopeA, 'policies', 'dlp_rule_1', { action: 'ALERT' }, 1);
      },
      (err: any) => err instanceof PersistenceValidationError && err.message.includes('Version conflict')
    );

    // Valid update with rowVersion 2 succeeds
    const update2 = await persistence.save(scopeA, 'policies', 'dlp_rule_1', { action: 'ALERT' }, 2);
    assert.strictEqual(update2.rowVersion, 3);
  });

  console.log(`\n\x1b[32m--- ALL ${passedTests}/${totalTests} WS-5 TESTS PASSED ---\x1b[0m\n`);
}

run().catch((err) => {
  console.error('WS-5 Suite failed:', err);
  process.exit(1);
});
