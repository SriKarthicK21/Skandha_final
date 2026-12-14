// W21: server started WITHOUT ZTNA_WEBHOOK_SECRET. A request signed with any secret must fail closed.
import crypto from 'crypto'; import http from 'http';
const PORT = Number(process.env.Z7P_PORT), JWT = process.env.JWT_SECRET, TENANT = process.env.Z7P_TENANT;
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const n = Math.floor(Date.now() / 1000);
const p = { iss: 'skanda-grc-auth', aud: 'skanda-grc-api', sub: 'svc-synthetic', email: 'svc@invalid', tenantId: TENANT, orgId: 'org', role: 'CUSTOM', permissions: ['ztna.integration_admin'], iat: n, nbf: n - 5, exp: n + 600 };
const i = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(p)}`; const tok = `${i}.${crypto.createHmac('sha256', JWT).update(i).digest('base64url')}`;
const body = JSON.stringify({ eventType: 'IDENTITY_RISK_ELEVATED', userId: 'synthetic-user', severity: 'HIGH' });
const ts = String(n), key = crypto.randomUUID();
const sig = crypto.createHmac('sha256', crypto.randomBytes(32).toString('hex')).update(`${ts}.${key}.${body}`).digest('hex');
const r = await new Promise(res => { const q = http.request({ host: '127.0.0.1', port: PORT, path: '/api/v1/ztna/events/webhook', method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body), authorization: `Bearer ${tok}`, 'x-ztna-timestamp': ts, 'idempotency-key': key, 'x-ztna-signature': sig } }, s => { let d = ''; s.on('data', c => d += c); s.on('end', () => { let code; try { code = JSON.parse(d)?.error?.code || JSON.parse(d)?.code; } catch {} res({ status: s.statusCode, code }); }); }); q.end(body); });
console.log(JSON.stringify({ cases: [{ id: 'W21', desc: 'missing server secret: fail closed', expected: ['4xx/5xx, never 2xx'], ...r, pass: r.status >= 400 }] }));
