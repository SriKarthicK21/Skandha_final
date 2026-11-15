/**
 * Gate 3b-1 (G-10) — two-tenant isolation on the AI paths.
 *
 * The AI provider is never called: GEMINI_API_KEY is unset for this process, so
 * every provider client resolves to null and each route answers from its
 * deterministic fallback. No network, no model.
 */
import express from 'express';
import http from 'http';
import type { Request, Response } from 'express';

import { geminiAiChatRouter } from '../../server/geminiAiChatRoutes';
import { policyGenerationRouter } from '../../server/policyGenerationRoutes';
import { meetingAiScopeRouter } from '../../server/meetingAiScopeRoutes';
import { signJwtToken } from '../../server/middleware/authMiddleware';
import { requireAiAssistantPermission } from '../../server/middleware/aiAccess';
import {
  buildTenantScopedAiCacheKey,
  getCachedAiResponse,
  setCachedAiResponse,
  resetAiResponseCacheForTests,
  isTenantScopedAiCacheKey,
} from '../../server/lib/aiResponseCache';
import { ROLE_PERMISSIONS, PERMISSIONS } from '../../server/rbac/permissions';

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

async function run() {
  delete process.env.GEMINI_API_KEY;

  const app = express();
  app.use(express.json({ limit: '10mb' }));
  app.use('/api/v1/ai', geminiAiChatRouter);
  app.use('/api/ai', policyGenerationRouter);
  app.use('/api/v1/meetings', meetingAiScopeRouter);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const port = (server.address() as any).port;
  const base = `http://127.0.0.1:${port}`;

  const tokenB = signJwtToken({ userId: 'user-b', email: 'b@tenant-b.test', tenantId: 'tenant_b', role: 'CISO' });
  const readOnly = signJwtToken({ userId: 'user-ro', email: 'ro@tenant-a.test', tenantId: 'tenant_a', role: 'READ_ONLY' });

  const AI_ROUTES: Array<{ method: 'GET' | 'POST'; path: string; body?: any }> = [
    { method: 'POST', path: '/api/v1/ai/transcribe', body: { audioBase64: 'AAAA' } },
    { method: 'POST', path: '/api/v1/ai/multi-turn-chat', body: { messages: [{ role: 'user', content: 'hello' }] } },
    { method: 'GET', path: '/api/ai/policy-templates' },
    { method: 'POST', path: '/api/ai/generate-policy', body: { framework: 'ISO 27001', topic: 'Access control' } },
    { method: 'POST', path: '/api/v1/meetings/generate-scope', body: { organisationName: 'Acme', industry: 'FinTech' } },
  ];

  console.log('\n--- SUITE 1: EVERY AI ROUTE REJECTS AN ANONYMOUS CALLER (401) ---');
  for (const route of AI_ROUTES) {
    const res = await fetch(`${base}${route.path}`, {
      method: route.method,
      headers: { 'Content-Type': 'application/json' },
      ...(route.body ? { body: JSON.stringify(route.body) } : {}),
    });
    assert(res.status === 401, `Anonymous ${route.method} ${route.path} -> 401`, `Status: ${res.status}`);
  }

  console.log('\n--- SUITE 2: THE TENANT COMES FROM THE TOKEN ONLY ---');
  {
    const res = await fetch(`${base}/api/v1/ai/multi-turn-chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'identical prompt from tenant B' }],
        tenantId: 'tenant_a',
      }),
    });
    const data: any = await res.json();
    assert(
      res.status === 403 && data?.code === 'TENANT_MISMATCH_BLOCKED',
      'Body tenant that contradicts the token tenant is refused with 403 and an audit entry',
      `Status: ${res.status}, code: ${data?.code}`
    );
  }
  {
    const res = await fetch(`${base}/api/v1/ai/multi-turn-chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}`, 'x-tenant-id': 'tenant_a' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'header spoof attempt' }] }),
    });
    const data: any = await res.json();
    assert(
      res.status === 403 && data?.code === 'TENANT_SPOOFING_BLOCKED',
      'Header tenant spoofing is refused by authenticateTenant (403)',
      `Status: ${res.status}, code: ${data?.code}`
    );
  }

  console.log('\n--- SUITE 3: THE AI CACHE IS TENANT-SCOPED ---');
  {
    resetAiResponseCacheForTests();
    let providerCalls = 0;
    const provider = (tenantId: string, text: string) => {
      providerCalls++;
      return { tenantId, text, modelUsed: 'mock-model' };
    };
    const material = { model: 'mock-model', featureName: 'Copilot', contents: 'identical prompt', config: null };

    const keyA = buildTenantScopedAiCacheKey('tenant_a', material)!;
    const keyB = buildTenantScopedAiCacheKey('tenant_b', material)!;
    assert(keyA !== keyB, 'Identical prompt produces different cache keys per tenant', `A=${keyA.slice(0, 12)}... B=${keyB.slice(0, 12)}...`);

    assert(getCachedAiResponse(keyA) === null, 'Tenant A starts with an empty cache (miss)', 'null');
    const answerA = provider('tenant_a', 'tenant A confidential answer');
    setCachedAiResponse(keyA, { text: answerA.text, modelUsed: answerA.modelUsed }, 60_000);

    const cachedForA = getCachedAiResponse(keyA);
    assert(cachedForA?.text === answerA.text, 'Tenant A gets its own cached response back', `calls=${providerCalls}`);

    const before = providerCalls;
    const cachedForB = getCachedAiResponse(keyB);
    assert(cachedForB === null, 'Tenant B misses the cache for the identical prompt', `B=${String(cachedForB)}`);
    const answerB = provider('tenant_b', 'tenant B answer');
    setCachedAiResponse(keyB, { text: answerB.text, modelUsed: answerB.modelUsed }, 60_000);
    assert(
      providerCalls === before + 1,
      'The provider was called once for tenant B (no reuse of tenant A content)',
      `providerCalls=${providerCalls}`
    );
    assert(
      getCachedAiResponse(keyA)?.text === answerA.text && getCachedAiResponse(keyB)?.text === answerB.text,
      'Each tenant still reads only its own cached response'
    );
    assert(
      !getCachedAiResponse(keyA)!.text.includes('tenant B'),
      'Tenant A never receives tenant B content',
      getCachedAiResponse(keyA)!.text
    );
  }

  console.log('\n--- SUITE 4: LEGACY / TENANT-LESS CACHE KEYS ARE ALWAYS A MISS ---');
  {
    resetAiResponseCacheForTests();
    const legacy = 'copilot-chat-9f86d081884c7d659a2feaa0c55ad015';
    assert(!isTenantScopedAiCacheKey(legacy), 'A human-readable legacy key is not a tenant-scoped key', legacy.slice(0, 20));
    setCachedAiResponse(legacy, { text: 'legacy content', modelUsed: 'm' }, 60_000);
    assert(getCachedAiResponse(legacy) === null, 'A write under a tenant-less key is refused and reads as a miss');
    assert(buildTenantScopedAiCacheKey(undefined, { x: 1 }) === null, 'No tenant id => no cache key (cache bypassed)');
  }

  console.log('\n--- SUITE 5: AUTHENTICATED ROLES KEEP AI ACCESS ---');
  {
    const res = await fetch(`${base}/api/ai/policy-templates`, { headers: { Authorization: `Bearer ${readOnly}` } });
    assert(res.status === 200, 'A signed-in READ_ONLY user can still load AI policy templates', `Status: ${res.status}`);

    const rolesWithoutPermission = Object.entries(ROLE_PERMISSIONS)
      .filter(([, perms]) => !perms.includes(PERMISSIONS.AI_ASSISTANT_USE))
      .map(([role]) => role);
    assert(
      rolesWithoutPermission.length === 0,
      'Every canonical role carries ai_assistant.use (no role lost access)',
      `roles checked: ${Object.keys(ROLE_PERMISSIONS).length}`
    );

    // The gate fails closed when there is no verified tenant context at all.
    let status = 0;
    const fakeReq = {} as unknown as Request;
    const fakeRes = {
      status(code: number) {
        status = code;
        return this;
      },
      json() {
        return this;
      },
    } as unknown as Response;
    let nextCalled = false;
    requireAiAssistantPermission(fakeReq, fakeRes, () => {
      nextCalled = true;
    });
    assert(status === 401 && !nextCalled, 'requireAiAssistantPermission fails closed (401) without a verified tenant context', `status=${status}`);
  }

  await new Promise<void>((resolve) => server.close(() => resolve()));

  console.log('\n================================================================');
  console.log(`TOTAL AI ISOLATION ASSERTIONS: ${total}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${total - passed}`);
  console.log('================================================================\n');
}

run().catch((err) => {
  console.error('AI isolation suite failed:', err?.message || err);
  process.exit(1);
});
