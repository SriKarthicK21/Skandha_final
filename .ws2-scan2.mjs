import fs from 'node:fs';
import path from 'node:path';

const serverLines = fs.readFileSync('server.ts', 'utf8').split(/\r?\n/);

const imports = new Map();
for (const line of serverLines) {
  const m = /import\s*\{([^}]+)\}\s*from\s*'(\.\/server\/[^']+)'/.exec(line);
  if (!m) continue;
  for (const raw of m[1].split(',')) {
    const name = raw.trim().split(/\s+as\s+/).pop().trim();
    if (name) imports.set(name, m[2].replace('./server/', 'server/'));
  }
}

const mounts = [];
serverLines.forEach((line, i) => {
  const m = /^app\.use\('([^']+)',\s*([A-Za-z0-9_]+)\)/.exec(line.trim());
  if (m) mounts.push({ mount: m[1], name: m[2], line: i + 1 });
});

function resolveFile(name) {
  const rel = imports.get(name);
  if (!rel) return null;
  const base = rel.replace(/\.js$/, '');
  for (const cand of [rel, base + '.ts', base + '.js', rel + '.ts']) {
    if (fs.existsSync(cand) && fs.statSync(cand).isFile()) return cand;
  }
  return null;
}

// client call sites: count fetch/EventSource URLs containing the mount path
const srcFiles = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(e.name)) srcFiles.push(p);
  }
})('src');

const srcSources = srcFiles.map((f) => ({ file: f, src: fs.readFileSync(f, 'utf8') }));

const seen = new Set();
const rows = [];
for (const m of mounts) {
  const file = resolveFile(m.name);
  const key = file || m.name;
  if (file && seen.has(file)) continue;
  if (file) seen.add(file);
  if (!file) {
    rows.push({ name: m.name, file: '(not found)', mounts: m.mount, line: m.line, size: 0, authRefs: 0, routerUse: false, body: 0, query: 0, header: 0, token: 0, literals: [], clients: 0, clientFiles: [] });
    continue;
  }
  const src = fs.readFileSync(file, 'utf8');
  const lines = src.split(/\r?\n/).length;
  const literals = [...new Set((src.match(/'tenant-acme'|'tenant_skanda'|'tenant_new_reg'|'tenant-default'|'SKANDA-DEMO-ENTERPRISE'|"tenant-acme"|"tenant_skanda"|"tenant_new_reg"|"tenant-default"/g) || []))];
  // client call sites: URLs beginning with the mount path
  const mountBase = m.mount.replace(/\/$/, '');
  let clients = 0;
  const clientFiles = [];
  for (const s of srcSources) {
    const re = new RegExp('[`\'"]' + mountBase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[`\'"/]', 'g');
    const hits = (s.src.match(re) || []).length;
    if (hits > 0) {
      clients += hits;
      clientFiles.push(`${s.file}(${hits})`);
    }
  }
  rows.push({
    name: m.name,
    file,
    mounts: m.mount,
    line: m.line,
    size: lines,
    authRefs: (src.match(/authenticateTenant|authenticateAiTenant|authenticateScimToken|requirePermission/g) || []).length,
    routerUse: /\.use\(\s*(\.\.\.)?authenticate/.test(src),
    body: (src.match(/req\.body[?.]*\.tenantId|req\.body\[['"]tenantId['"]\]/g) || []).length,
    query: (src.match(/req\.query[?.]*\.tenantId|req\.query\[['"]tenantId['"]\]/g) || []).length,
    header: (src.match(/x-tenant-id/gi) || []).length,
    token: (src.match(/tenantContext[?.]*\.tenantId/g) || []).length,
    literals,
    clients,
    clientFiles: clientFiles.slice(0, 3),
  });
}

for (const r of rows) {
  console.log(
    `${r.name} :: ${r.file} :: ${r.mounts}@${r.line} :: lines=${r.size} :: authRefs=${r.authRefs}${r.routerUse ? ' (router.use)' : ''} :: token=${r.token} body=${r.body} query=${r.query} header=${r.header} :: literals=${r.literals.join(',') || '-'} :: clients=${r.clients} ${r.clientFiles.join(' ')}`
  );
}
console.log('\nROUTER FILES: ' + rows.length);
console.log('NO AUTH REFERENCE AT ALL: ' + rows.filter((r) => r.authRefs === 0).length);
console.log('WITH BODY/QUERY/HEADER TENANT READ: ' + rows.filter((r) => r.body + r.query + r.header > 0).length);
console.log('WITH LITERAL TENANT FALLBACK: ' + rows.filter((r) => r.literals.length > 0).length);
console.log('JS FILES: ' + rows.filter((r) => r.file.endsWith('.js')).length);
