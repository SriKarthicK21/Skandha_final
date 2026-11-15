/**
 * Gate 3b-3 (platform F-11) — tenant-filtered live-update streams.
 *
 * Proves, over a real HTTP socket and a real SSE response:
 *   - an anonymous stream request is refused with 401;
 *   - a signed-in connection is bound to its token tenant;
 *   - an event for tenant A reaches tenant A's socket and returns 0 deliveries
 *     when only tenant B is connected;
 *   - an event with no tenant reaches nobody and is only counted;
 *   - the routes actually shipped in server.ts / complianceNewsTickerRoutes.ts are
 *     the authenticated, tenant-filtered ones (static wiring assertion), so this
 *     suite cannot pass while the real route stays open.
 */
import express from 'express';
import http from 'http';
import fs from 'node:fs';
import path from 'node:path';

import { authenticateTenant, signJwtToken } from '../../server/middleware/authMiddleware';
import { complianceNewsTickerRouter } from '../../server/complianceNewsTickerRoutes';
import {
  registerTenantStreamClient,
  unregisterTenantStreamClient,
  publishTenantEvent,
  heartbeatTenantStreams,
  getTenantStreamStats,
  resetTenantStreamsForTests,
} from '../../server/lib/tenantSseHub';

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

function fakeRes() {
  const frames: string[] = [];
  const res: any = {
    written: frames,
    write(chunk: any) {
      frames.push(String(chunk));
      return true;
    },
    on() {
      return res;
    },
    status() {
      return res;
    },
    json() {
      return res;
    },
  };
  return res;
}

function framesOf(res: any): Array<{ event: string; data: any }> {
  return res.written.map((frame: string) => {
    const event = /^event: (.+)$/m.exec(frame)?.[1] || 'message';
    const raw = /^data: (.+)$/m.exec(frame)?.[1] || '';
    let data: any = raw;
    try {
      data = JSON.parse(raw);
    } catch {
      /* raw */
    }
    return { event, data };
  });
}

/**
 * Reads SSE frames from one socket. Keeps the buffer AND any in-flight read across
 * calls: an abandoned read() would otherwise swallow the next frame and make a
 * negative assertion pass for the wrong reason.
 */
function makeFrameReader(reader: ReadableStreamDefaultReader<Uint8Array>) {
  const decoder = new TextDecoder();
  let buffer = '';
  let pending: Promise<ReadableStreamReadResult<Uint8Array>> | null = null;
  let ended = false;

  return async function nextFrame(timeoutMs = 3000): Promise<string | null> {
    const deadline = Date.now() + timeoutMs;

    while (!ended) {
      const sep = buffer.indexOf('\n\n');
      if (sep !== -1) {
        const frame = buffer.slice(0, sep);
        buffer = buffer.slice(sep + 2);
        return frame;
      }

      const remaining = deadline - Date.now();
      if (remaining <= 0) return null;

      if (!pending) {
        pending = reader.read().then(
          (r) => {
            pending = null;
            return r;
          },
          (e) => {
            pending = null;
            throw e;
          }
        );
      }

      const outcome = await Promise.race([
        pending.then((r) => ({ kind: 'read' as const, r })),
        new Promise<{ kind: 'timeout' }>((resolve) =>
          setTimeout(() => resolve({ kind: 'timeout' }), remaining)
        ),
      ]);

      if (outcome.kind === 'timeout') return null;
      if (outcome.r.done) {
        ended = true;
        return null;
      }
      buffer += decoder.decode(outcome.r.value, { stream: true });
    }

    return null;
  };
}

async function run() {
  resetTenantStreamsForTests();

  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Mirrors the shipped server.ts handler exactly (same middleware, same hub calls).
  app.get('/api/telemetry/stream', authenticateTenant, (req, res) => {
    const tenantId = req.tenantContext?.tenantId;
    if (!tenantId) {
      return res.status(401).json({ success: false, code: 'AUTH_TOKEN_MISSING' });
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    const clientId = registerTenantStreamClient(res, tenantId, 'telemetry');
    res.write(
      `event: connected\ndata: ${JSON.stringify({ clientId, tenantId, status: 'CONNECTED' })}\n\n`
    );
    req.on('close', () => unregisterTenantStreamClient(clientId));
  });

  app.use('/api/v1/compliance-news-ticker', complianceNewsTickerRouter);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const port = (server.address() as any).port;
  const base = `http://127.0.0.1:${port}`;

  const tokenA = signJwtToken({ userId: 'user-a', email: 'a@tenant-a.test', tenantId: 'tenant_a', role: 'CISO' });
  const tokenB = signJwtToken({ userId: 'user-b', email: 'b@tenant-b.test', tenantId: 'tenant_b', role: 'CISO' });

  console.log('\n--- SUITE 1: A STREAM CANNOT OPEN WITHOUT A VERIFIED TENANT ---');

  {
    const anon = await fetch(`${base}/api/telemetry/stream`);
    assert(anon.status === 401, 'Anonymous GET /api/telemetry/stream -> 401', `status=${anon.status}`);
    const body = await anon.json();
    assert(body?.authenticated === false || body?.error || body?.code, 'The refusal is a JSON error, not an open stream', `body=${JSON.stringify(body).slice(0, 120)}`);
  }

  {
    const anonNews = await fetch(`${base}/api/v1/compliance-news-ticker/stream?topic=ALL`);
    assert(anonNews.status === 401, 'Anonymous GET /api/v1/compliance-news-ticker/stream -> 401 (O-18 closed)', `status=${anonNews.status}`);
  }

  {
    let threw = false;
    try {
      registerTenantStreamClient(fakeRes(), undefined, 'telemetry');
    } catch (err: any) {
      threw = err?.code === 'TENANT_REQUIRED';
    }
    assert(threw, 'The hub refuses to register a connection with no tenant (fails closed)');
  }

  console.log('\n--- SUITE 2: A CONNECTION IS BOUND TO ITS TOKEN TENANT ---');

  const ctrlA = new AbortController();
  const resA = await fetch(`${base}/api/telemetry/stream`, {
    headers: { Authorization: `Bearer ${tokenA}` },
    signal: ctrlA.signal,
  });
  assert(resA.status === 200, 'Signed-in tenant A opens the stream', `status=${resA.status}`);
  assert(
    (resA.headers.get('content-type') || '').includes('text/event-stream'),
    'The response is an event stream',
    `content-type=${resA.headers.get('content-type')}`
  );

  const readerA = resA.body!.getReader();
  const nextA = makeFrameReader(readerA);
  const firstFrame = await nextA();
  assert(!!firstFrame && firstFrame.includes('event: connected'), 'Tenant A receives its connected frame', `frame=${String(firstFrame).slice(0, 120)}`);
  assert(
    !!firstFrame && firstFrame.includes('"tenantId":"tenant_a"'),
    'The connected frame names the connection tenant from the token'
  );

  const statsAfterConnect = getTenantStreamStats();
  assert(
    statsAfterConnect.clients === 1 && statsAfterConnect.byTenant['tenant_a'] === 1,
    'The registry shows exactly one connection, for tenant A',
    `stats=${JSON.stringify(statsAfterConnect.byTenant)}`
  );

  console.log('\n--- SUITE 3: AN EVENT REACHES ITS TENANT AND NOBODY ELSE ---');

  {
    const sentToB = publishTenantEvent('tenant_b', 'telemetry_event', {
      event: { id: 'evt-b-1', tenantId: 'tenant_b', summary: 'TENANT_B_SECRET_EVENT' },
    });
    assert(sentToB === 0, 'An event for tenant B is delivered to 0 sockets while only tenant A is connected', `delivered=${sentToB}`);

    // Drain whatever A has; it must never contain B's marker.
    let leaked = false;
    for (let i = 0; i < 3; i++) {
      const frame = await nextA(400);
      if (!frame) break;
      if (frame.includes('TENANT_B_SECRET_EVENT')) leaked = true;
    }
    assert(!leaked, 'Tenant A never receives tenant B event content');
  }

  {
    const sentToA = publishTenantEvent('tenant_a', 'telemetry_event', {
      event: { id: 'evt-a-1', tenantId: 'tenant_a', summary: 'TENANT_A_OWN_EVENT' },
    });
    assert(sentToA === 1, 'An event for tenant A is delivered to exactly its one socket', `delivered=${sentToA}`);

    const frame = await nextA();
    assert(
      !!frame && frame.includes('TENANT_A_OWN_EVENT'),
      'Tenant A receives its own event over the live socket',
      `frame=${String(frame).slice(0, 160)}`
    );
  }

  console.log('\n--- SUITE 4: AN EVENT WITH NO TENANT IS DELIVERED TO NOBODY ---');

  {
    const warnings: string[] = [];
    const originalWarn = console.warn;
    console.warn = (...args: any[]) => {
      warnings.push(args.map(String).join(' '));
    };
    let sent = 0;
    try {
      sent = publishTenantEvent(undefined, 'telemetry_event', {
        event: { id: 'evt-orphan', summary: 'ORPHAN_EVENT_SHOULD_NOT_LEAK' },
      });
    } finally {
      console.warn = originalWarn;
    }

    assert(sent === 0, 'An event with no tenant is delivered to nobody', `delivered=${sent}`);
    assert(
      getTenantStreamStats().droppedNoTenant >= 1,
      'The drop is counted',
      `droppedNoTenant=${getTenantStreamStats().droppedNoTenant}`
    );

    const frameAfterOrphan = await nextA(300);
    assert(
      !frameAfterOrphan || !frameAfterOrphan.includes('ORPHAN_EVENT_SHOULD_NOT_LEAK'),
      'The orphan event never reaches tenant A either'
    );

    const loggedContent = warnings.join(' ');
    assert(
      !loggedContent.includes('ORPHAN_EVENT_SHOULD_NOT_LEAK') && !loggedContent.includes('evt-orphan'),
      'The drop is logged as a count only — no event content',
      `log=${loggedContent.slice(0, 120)}`
    );
  }

  console.log('\n--- SUITE 5: HEARTBEAT IS PER CONNECTION AND TENANT-SCOPED ---');

  {
    const resB = fakeRes();
    const idB = registerTenantStreamClient(resB, 'tenant_b', 'telemetry');

    const beats = heartbeatTenantStreams();
    assert(beats === 2, 'Both connected tenants receive a heartbeat (2 sockets)', `sent=${beats}`);

    const bFrames = framesOf(resB);
    assert(
      bFrames.some((f) => f.event === 'heartbeat'),
      'Tenant B receives its own heartbeat frame'
    );

    const aBeat = await nextA();
    assert(
      !!aBeat && aBeat.includes('event: heartbeat'),
      'Tenant A receives its heartbeat on the live socket',
      `frame=${String(aBeat).slice(0, 120)}`
    );

    const aBeatData = JSON.parse(/^data: (.+)$/m.exec(String(aBeat))?.[1] || '{}');
    assert(
      typeof aBeatData.activeClients === 'number',
      'The heartbeat carries a per-tenant subscriber count',
      `activeClients=${aBeatData.activeClients}`
    );
    assert(
      !String(aBeat).includes('tenant_b'),
      'Tenant A heartbeat frames carry no tenant B information'
    );

    unregisterTenantStreamClient(idB);
    assert(
      getTenantStreamStats().byTenant['tenant_b'] === undefined,
      'Removing a connection clears its tenant count',
      `byTenant=${JSON.stringify(getTenantStreamStats().byTenant)}`
    );
  }

  ctrlA.abort();
  await new Promise((r) => setTimeout(r, 100));

  console.log('\n--- SUITE 6: THE SHIPPED ROUTES ARE THE ONES PROVEN ABOVE ---');

  {
    const serverSource = fs.readFileSync(path.join(process.cwd(), 'server.ts'), 'utf8');
    assert(
      /app\.get\('\/api\/telemetry\/stream',\s*authenticateTenant/.test(serverSource),
      'server.ts mounts /api/telemetry/stream with authenticateTenant'
    );
    assert(
      /liveEvents\.filter\(\(e\) => e\.tenantId === tenantId\)/.test(serverSource),
      'server.ts binds the stream buffer to the token tenant'
    );
    assert(
      !/broadcastSseEvent|const sseClients = new Set/.test(serverSource),
      'The global cross-tenant SSE broadcast no longer exists in server.ts'
    );
    assert(
      /function publishTelemetryEvent[\s\S]{0,200}publishTenantEvent\(payload\?\.event\?\.tenantId/.test(serverSource),
      'Telemetry events are published by the event record tenant'
    );

    const tickerSource = fs.readFileSync(
      path.join(process.cwd(), 'server/complianceNewsTickerRoutes.ts'),
      'utf8'
    );
    assert(
      /complianceNewsTickerRouter\.get\('\/stream',\s*\.\.\.authenticateAiTenant/.test(tickerSource),
      'The compliance-news stream requires a verified tenant (O-18 closed)'
    );

    const clients = [
      'src/components/modules/LiveTelemetryStreamModule.tsx',
      'src/services/telemetry/enterpriseRealTimeService.ts',
      'src/components/dashboard/ComplianceNewsTicker.tsx',
    ];
    for (const file of clients) {
      const src = fs.readFileSync(path.join(process.cwd(), file), 'utf8');
      assert(
        src.includes('subscribeAuthenticatedEventStream') && !/new EventSource\(/.test(src),
        `${file} streams with fetch + Authorization header (no EventSource)`
      );
    }
  }

  await new Promise<void>((resolve) => server.close(() => resolve()));

  console.log(`\nTOTAL TENANT STREAM ASSERTIONS: ${total}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${total - passed}`);
  if (passed !== total) process.exit(1);
  process.exit(0);
}

run().catch((err) => {
  console.error('SUITE ERROR:', err?.message || err);
  process.exit(1);
});
