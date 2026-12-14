// Gate 3b-2 WS-2 scanner: router -> auth? tenant source? literal fallback?
import fs from 'node:fs';
import path from 'node:path';

const serverSrc = fs.readFileSync('server.ts', 'utf8');
const serverLines = serverSrc.split(/\r?\n/);

// 1. Collect router imports: import { xRouter } from './server/…'
const imports = new Map();
for (const line of serverLines) {
  const m = /import\s*\{([^}]+)\}\s*from\s*'(\.\/server\/[^']+)'/.exec(line);
  if (!m) continue;
  for (const raw of m[1].split(',')) {
    const name = raw.trim().split(/\s+as\s+/).pop().trim();
    if (!name) continue;
    imports.set(name, m[2].replace('./server/', 'server/'));
  }
}

// 2. Collect mounts
const mounts = [];
serverLines.forEach((line, i) => {
  const m = /^app\.use\('([^']+)',\s*([A-Za-z0-9_]+)\)/.exec(line.trim());
  if (m) mounts.push({ mount: m[1], name: m[2], line: i + 1 });
});

function resolveFile(name) {
  const rel = imports.get(name);
  if (!rel) return null;
  for (const cand of [rel + '.ts', rel + '/index.ts']) {
    if (fs.existsSync(cand)) return cand;
  }
  return rel;
}

const rows = [];
for (const m of mounts) {
  const file = resolveFile(m.name);
  if (!file || !fs.existsSync(file)) {
    rows.push({ ...m, file: file || '(not found)', auth: 'n/a', body: 0, query: 0, header: 0, literal: 0, token: 0 });
    continue;
  }
  const src = fs.readFileSync(file, 'utf8');
  rows.push({
    ...m,
    file,
    routerAuth: /Router\.use\(\s*authenticateTenant|Router\.use\(\s*\.\.\.authenticate/.test(src),
    authUses: (src.match(/authenticateTenant|authenticateAiTenant/g) || []).length,
    body: (src.match(/req\.body[?.]*\.tenantId|req\.body\[.tenantId.\]/g) || []).length,
    query: (src.match(/req\.query[?.]*\.tenantId|req\.query\[.tenantId.\]/g) || []).length,
    header: (src.match(/x-tenant-id/g) || []).length,
    tokenCtx: (src.match(/tenantContext\?\.tenantId|tenantContext\.tenantId/g) || []).length,
    literal: (src.match(/'tenant-acme'|'tenant_skanda'|'tenant_new_reg'|'tenant-default'|'SKANDA-DEMO-ENTERPRISE'|'default'/g) || []).length,
  });
}

console.log('name | file | mount(line) | routerLevelAuth | authUses | tokenCtx | bodyTenant | queryTenant | headerTenant | literals');
for (const r of rows) {
  console.log(
    [
      r.name,
      r.file,
      `${r.mount}(${r.line})`,
      r.routerAuth ? 'YES' : 'no',
      r.authUses ?? 'n/a',
      r.tokenCtx ?? 0,
      r.body ?? 0,
      r.query ?? 0,
      r.header ?? 0,
      r.literal ?? 0,
    ].join(' | ')
  );
}
console.log('\nTOTAL ROUTERS: ' + rows.length);
console.log('ROUTERS WITH NO AUTH AT ALL: ' + rows.filter((r) => (r.authUses ?? 0) === 0).length);
console.log('ROUTERS WITH A LITERAL FALLBACK: ' + rows.filter((r) => (r.literal ?? 0) > 0).length);
