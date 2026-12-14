// Sends webhook cases to the FULL running scratch application (server.ts). SYNTHETIC data only.
// Never prints secrets, tokens or signatures.
import crypto from 'crypto'; import http from 'http'; import fs from 'fs';
const PORT = Number(process.env.Z7P_PORT), SECRET = process.env.ZTNA_WEBHOOK_SECRET, JWT = process.env.JWT_SECRET, TENANT = process.env.Z7P_TENANT;
const PATH = '/api/v1/ztna/events/webhook';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
function token(perms) {
  const now = Math.floor(Date.now() / 1000);
  const p = { iss: 'skanda-grc-auth', aud: 'skanda-grc-api', sub: 'svc-synthetic', email: 'svc@invalid', tenantId: TENANT, orgId: 'org', role: 'CUSTOM', permissions: perms, iat: now, nbf: now - 5, exp: now + 600 };
  const i = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(p)}`;
  return `${i}.${crypto.createHmac('sha256', JWT).update(i).digest('base64url')}`;
}
const sign = (ts, key, bodyStr, secret = SECRET) => crypto.createHmac('sha256', secret).update(`${ts}.${key}.${bodyStr}`).digest('hex');
const usedSigs = [];
function send(bodyBuf, headers, perms = ['ztna.integration_admin'], auth = true) {
  return new Promise(res => {
    const h = { 'content-type': 'application/json', 'content-length': bodyBuf.length, ...headers };
    if (auth) h.authorization = `Bearer ${token(perms)}`;
    const t0 = Date.now();
    const r = http.request({ host: '127.0.0.1', port: PORT, path: PATH, method: 'POST', headers: h }, resp => {
      let d = ''; resp.on('data', c => d += c);
      resp.on('end', () => {
        let code; try { const j = JSON.parse(d); code = j?.error?.code || j?.code || j?.errorCode; } catch {}
        res({ status: resp.statusCode, code, duplicate: /"duplicate":true/.test(d), internalLeak: /SQLITE_|\.ts:\d+|\n\s+at /i.test(d), ms: Date.now() - t0 });
      });
    });
    r.on('error', e => res({ status: 'ERR', code: e.code })); r.end(bodyBuf);
  });
}
const now = () => String(Math.floor(Date.now() / 1000));
const payload = { eventType: 'IDENTITY_RISK_ELEVATED', userId: 'synthetic-user', severity: 'HIGH' };
const canon = JSON.stringify(payload);
const cases = [];
async function c(id, desc, expected, bodyStr, mk, opts = {}) {
  const ts = now(), key = crypto.randomUUID();
  const h = mk(ts, key, bodyStr);
  if (h['x-ztna-signature']) usedSigs.push(h['x-ztna-signature']);
  const r = await send(Buffer.from(bodyStr, 'utf8'), h, opts.perms, opts.auth !== false);
  cases.push({ id, desc, expected, ...r, pass: expected.includes(r.status) });
  return { h };
}
const std = (ts, key, b) => ({ 'x-ztna-timestamp': ts, 'idempotency-key': key, 'x-ztna-signature': sign(ts, key, b) });

const first = await c('W01', 'valid signature, canonical bytes', [202], canon, std);
{ const r = await send(Buffer.from(canon), first.h); cases.push({ id: 'W02', desc: 'exact replay of W01', expected: [409, 200], ...r, pass: [409, 200].includes(r.status) && (r.status === 409 || r.duplicate) }); }
await c('W03', 'valid signature over exact NON-canonical bytes (pretty-printed)', [202], JSON.stringify(payload, null, 2), std);
await c('W04', 'valid signature over exact bytes using \\u00e9 escape', [202], '{"eventType":"IDENTITY_RISK_ELEVATED","userId":"synth\\u00e9tic","severity":"HIGH"}', std);
await c('W05', 'valid signature over exact bytes, raw UTF-8 e-acute', [202], '{"eventType":"IDENTITY_RISK_ELEVATED","userId":"synthétic","severity":"HIGH"}', std);
await c('W06', 'valid signature over exact bytes with number 1.0', [202], '{"eventType":"IDENTITY_RISK_ELEVATED","userId":"synthetic-user","severity":"HIGH","score":1.0}', std);
await c('W07', 'invalid signature', [401], canon, (ts, key) => ({ 'x-ztna-timestamp': ts, 'idempotency-key': key, 'x-ztna-signature': 'a'.repeat(64) }));
await c('W08', 'altered payload after signing', [401], JSON.stringify({ ...payload, severity: 'LOW' }), (ts, key) => ({ 'x-ztna-timestamp': ts, 'idempotency-key': key, 'x-ztna-signature': sign(ts, key, canon) }));
await c('W09', 'altered idempotency header after signing', [401], canon, (ts, key, b) => ({ 'x-ztna-timestamp': ts, 'idempotency-key': key + 'x', 'x-ztna-signature': sign(ts, key, b) }));
await c('W10', 'expired timestamp (now - 1000 s)', [401], canon, (ts, key, b) => { const old = String(Number(ts) - 1000); return { 'x-ztna-timestamp': old, 'idempotency-key': key, 'x-ztna-signature': sign(old, key, b) }; });
await c('W11', 'signature made with a different secret', [401], canon, (ts, key, b) => ({ 'x-ztna-timestamp': ts, 'idempotency-key': key, 'x-ztna-signature': sign(ts, key, b, crypto.randomBytes(32).toString('hex')) }));
await c('W12', 'malformed JSON', [400, 401], '{"eventType": ', std);
await c('W13', 'empty body', [400, 401], '', std);
await c('W14', 'missing signature header', [401], canon, (ts, key) => ({ 'x-ztna-timestamp': ts, 'idempotency-key': key }));
await c('W15', '5 MB body with invalid signature', [401, 413], JSON.stringify({ ...payload, pad: 'x'.repeat(5 * 1024 * 1024) }), (ts, key) => ({ 'x-ztna-timestamp': ts, 'idempotency-key': key, 'x-ztna-signature': 'b'.repeat(64) }));
await c('W16', 'valid signature, caller holds only ztna.viewer', [403], canon, std, { perms: ['ztna.viewer'] });
await c('W17', 'valid signature, no bearer token', [401], canon, std, { auth: false });
// ── Additional cases (production assurance Phase 3) ──
{ // W18 concurrent duplicate delivery: 6 identical signed requests in parallel
  const ts = now(), key = crypto.randomUUID(); const h = std(ts, key, canon); usedSigs.push(h['x-ztna-signature']);
  const rs = await Promise.all(Array.from({ length: 6 }, () => send(Buffer.from(canon), h)));
  const fresh = rs.filter(r => r.status === 202).length, dup = rs.filter(r => r.status === 200 && r.duplicate).length;
  cases.push({ id: 'W18', desc: 'concurrent duplicate delivery x6', expected: ['exactly one 202, rest deduplicated'], status: rs.map(r => r.status).join(','), pass: fresh === 1 && dup === 5 });
}
{ // W19 unsupported content type with a valid signature over the exact bytes
  const ts = now(), key = crypto.randomUUID(); const h = { ...std(ts, key, canon), 'content-type': 'text/plain' };
  const r = await send(Buffer.from(canon), h);
  cases.push({ id: 'W19', desc: 'text/plain body, valid signature', expected: [415], ...r, pass: r.status === 415 });
}
{ // W20 incorrect / unknown key identifier (keyed branch)
  const ts = now(), key = crypto.randomUUID(); const h = { ...std(ts, key, canon), 'x-ztna-key-id': 'kid-unknown-0001' };
  const r = await send(Buffer.from(canon), h);
  cases.push({ id: 'W20', desc: 'unknown x-ztna-key-id', expected: [401], ...r, pass: r.status === 401 });
}
const log2 = fs.existsSync(process.env.Z7P_SERVER_LOG) ? fs.readFileSync(process.env.Z7P_SERVER_LOG, 'utf8') : '';
const realSigs2 = usedSigs.filter(s => /^[0-9a-f]{64}$/.test(s) && !/^(a+|b+)$/.test(s));
const leak2 = { webhookSecretInServerLog: log2.includes(SECRET), jwtSecretInServerLog: log2.includes(JWT), anySignatureInServerLog: realSigs2.some(s => log2.includes(s)), syntheticUserIdInServerLog: log2.includes('synthetic-user') };
console.log(JSON.stringify({ cases, leak: leak2 }, null, 1));
