/**
 * Gate 3b-2 WS-1 — 3b-1 carry-overs.
 *
 *  O-20: every provider call in PolicyDocxGenerator is tenant-scoped; no tenant,
 *        no call and no cache entry; A and B never share a key.
 *  D18 : /multi-turn-chat strips identity fields from the client tenantContext before
 *        the prompt is built; only the descriptive subset is sent, clearly labelled.
 *
 * No network and no provider: the DOCX path takes an injected provider function, and
 * the chat prompt builder is a pure function the route itself calls.
 */
import {
  generateAiContentForTenant,
  type AiProviderConfig,
} from '../../server/services/PolicyDocxGenerator';
import { buildMultiTurnSystemInstruction } from '../../server/geminiAiChatRoutes';
import { buildTenantScopedAiCacheKey, resetAiResponseCacheForTests } from '../../server/lib/aiResponseCache';

let total = 0;
let passed = 0;

function assert(condition: boolean, name: string, details?: string) {
  total++;
  if (condition) {
    passed++;
    console.log(`\u2713 PASS [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.log(`       Details: ${details}`);
  } else {
    console.error(`\u2717 FAIL [TEST ${String(total).padStart(2, '0')}] ${name}`);
    if (details) console.error(`       Details: ${details}`);
    throw new Error(`Assertion failed: ${name}`);
  }
}

async function expectRejects(fn: () => Promise<any>, code?: string): Promise<any> {
  try {
    await fn();
  } catch (err: any) {
    if (code && err?.code !== code) {
      throw new Error(`Expected ${code}, got ${err?.code}: ${err?.message}`);
    }
    return err;
  }
  throw new Error('Expected a rejection, but the call resolved');
}

const CONFIG: AiProviderConfig = { provider: 'GOOGLE', apiKey: 'test-key-not-used', model: 'gemini-test' };

async function run() {
  resetAiResponseCacheForTests();

  console.log('\n--- SUITE 1: O-20 — TENANT-SCOPED PROVIDER PATH ---');

  {
    const calls: Array<{ tenantTag: string }> = [];
    const tenantAText = 'PURPOSE_TEXT_FOR_TENANT_A';
    const fakeProvider = async () => {
      calls.push({ tenantTag: 'a' });
      return tenantAText;
    };

    const first = await generateAiContentForTenant(CONFIG, 'Shared prompt', 'tenant_a', fakeProvider);
    assert(first === tenantAText, 'Tenant A gets the provider text back', `length=${first.length}`);
    assert(calls.length === 1, 'The provider is called once for tenant A', `calls=${calls.length}`);

    const second = await generateAiContentForTenant(CONFIG, 'Shared prompt', 'tenant_a', fakeProvider);
    assert(
      second === tenantAText && calls.length === 1,
      'A repeat call for tenant A is served from the tenant-scoped cache (no second provider call)',
      `calls=${calls.length}`
    );

    const tenantBText = 'PURPOSE_TEXT_FOR_TENANT_B';
    const third = await generateAiContentForTenant(CONFIG, 'Shared prompt', 'tenant_b', async () => {
      calls.push({ tenantTag: 'b' });
      return tenantBText;
    });
    assert(
      third === tenantBText && calls.length === 2,
      'The identical prompt for tenant B misses the cache and calls the provider again',
      `calls=${calls.length}`
    );
    assert(
      second !== third,
      'Tenant A never receives tenant B content for the same prompt'
    );
  }

  {
    const keyA = buildTenantScopedAiCacheKey('tenant_a', { feature: 'policy_docx', prompt: 'p' });
    const keyB = buildTenantScopedAiCacheKey('tenant_b', { feature: 'policy_docx', prompt: 'p' });
    assert(!!keyA && !!keyB && keyA !== keyB, 'A and B produce different tenant-scoped cache keys');
    assert(
      buildTenantScopedAiCacheKey(undefined, { feature: 'policy_docx', prompt: 'p' }) === null,
      'No tenant => no cache key at all (the cache cannot be used without a tenant)'
    );
  }

  {
    let called = false;
    const err = await expectRejects(
      () =>
        generateAiContentForTenant(CONFIG, 'prompt', '' as any, async () => {
          called = true;
          return 'should not happen';
        }),
      'TENANT_REQUIRED'
    );
    assert(!called, 'A missing tenant throws before the provider is called', `code=${err.code}`);
  }

  {
    let called = false;
    const err = await expectRejects(
      () =>
        generateAiContentForTenant(CONFIG, 'prompt', undefined as any, async () => {
          called = true;
          return 'should not happen';
        }),
      'TENANT_REQUIRED'
    );
    assert(!called && err.code === 'TENANT_REQUIRED', 'An undefined tenant is refused identically');
  }

  console.log('\n--- SUITE 2: D18 — IDENTITY FIELDS NEVER REACH THE PROMPT ---');

  const ROLE_INSTRUCTION = 'You are the Chief GRC advisor.';

  {
    const hostileContext = {
      tenantId: 'tenant_b',
      tenantName: 'Spoofed Tenant B',
      organizationId: 'ORG-B-999',
      orgName: 'Spoofed Org Name',
      role: 'SUPER_ADMINISTRATOR',
      userId: 'user-from-body',
      email: 'attacker@tenant-b.test',
      permissions: ['admin.all'],
      organizationName: 'Acme Financial',
      industry: 'FinTech',
      frameworks: 'ISO/IEC 27001:2022',
      readinessScore: 42,
    };

    const instruction = buildMultiTurnSystemInstruction(ROLE_INSTRUCTION, hostileContext);
    const forbidden = [
      'tenant_b',
      'Spoofed Tenant B',
      'ORG-B-999',
      'Spoofed Org Name',
      'SUPER_ADMINISTRATOR',
      'user-from-body',
      'attacker@tenant-b.test',
      'admin.all',
    ];

    for (const value of forbidden) {
      assert(
        !instruction.includes(value),
        `Identity value never reaches the prompt: ${value === 'tenant_b' ? 'tenantId' : value}`
      );
    }

    assert(instruction.includes('Acme Financial'), 'The descriptive organization name is kept');
    assert(instruction.includes('FinTech'), 'The descriptive industry is kept');
    assert(instruction.includes('42'), 'The descriptive readiness score is kept');
    assert(
      instruction.includes('User-supplied context'),
      'The remaining text is labelled as user-supplied context',
      'notice present'
    );
    assert(
      instruction.startsWith(ROLE_INSTRUCTION),
      'The role system instruction is preserved unchanged'
    );
  }

  {
    const instruction = buildMultiTurnSystemInstruction(ROLE_INSTRUCTION, {});
    assert(
      instruction === ROLE_INSTRUCTION,
      'No client context => the system instruction is unchanged'
    );
  }

  {
    const instruction = buildMultiTurnSystemInstruction(ROLE_INSTRUCTION, {
      organizationName: 'Acme',
      role: 'CISO',
    });
    assert(!instruction.includes('CISO'), 'A role sent only as context is dropped');
  }

  {
    const instruction = buildMultiTurnSystemInstruction(ROLE_INSTRUCTION, null);
    assert(instruction === ROLE_INSTRUCTION, 'A null context is handled without throwing');
  }

  console.log(`\nTOTAL AI CONTEXT / DOCX TENANT ASSERTIONS: ${total}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${total - passed}`);
  if (passed !== total) process.exit(1);
  process.exit(0);
}

run().catch((err) => {
  console.error('SUITE ERROR:', err?.message || err);
  process.exit(1);
});
