// Generates the audit-service importer map from source (read-only). Usage: node importer_map.cjs <repoRoot>
const fs = require('fs'), path = require('path');
const root = process.argv[2];
const files = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (['node_modules', 'dist', '.git', 'data'].includes(e.name)) continue; const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(ts|tsx)$/.test(e.name)) files.push(p); } })(path.join(root, 'server')); (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(ts|tsx)$/.test(e.name)) files.push(p); } })(path.join(root, 'tests'));
const imp = /from\s+['"][^'"]*EnterpriseAuditService(\.js)?['"]/;
const rel = f => path.relative(root, f).split(path.sep).join('/');
const testSrc = files.filter(f => rel(f).startsWith('tests/')).map(f => [rel(f), fs.readFileSync(f, 'utf8')]);
const rows = [];
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8'); if (!imp.test(s)) continue;
  const r = rel(f); const base = path.basename(r).replace(/\.(ts|tsx)$/, '');
  rows.push({ file: r, callsRecordAuditLog: (s.match(/recordAuditLog\(/g) || []).length, usesInTransactionHook: /inTransaction\s*:/.test(s), otherApi: [...new Set((s.match(/enterpriseAuditService\.(\w+)/g) || []).map(x => x.split('.')[1]))].filter(x => x !== 'recordAuditLog').join(','), testedBy: r.startsWith('tests/') ? 'is-test' : testSrc.filter(([, t]) => t.includes(`/${base}.js`) || t.includes(`/${base}'`)).length });
}
console.log('file\tcalls_recordAuditLog\tuses_inTransaction\tother_api\ttest_files_importing');
for (const x of rows) console.log(`${x.file}\t${x.callsRecordAuditLog}\t${x.usesInTransactionHook}\t${x.otherApi}\t${x.testedBy}`);
console.error(`importers=${rows.length} server=${rows.filter(r => r.file.startsWith('server/')).length} tests=${rows.filter(r => r.file.startsWith('tests/')).length} with_inTransaction=${rows.filter(r => r.usesInTransactionHook).length} untested_server_importers=${rows.filter(r => r.file.startsWith('server/') && r.testedBy === 0).length}`);
