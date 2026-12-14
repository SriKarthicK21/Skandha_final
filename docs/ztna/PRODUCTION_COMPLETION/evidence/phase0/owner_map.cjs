// Path/evidence-based ownership attribution. Never asserts certainty beyond the rule's confidence.
const fs = require('fs');
const rows = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n').map(l => l.split('\t'));
const STAGED_AIG = new Set(['.ws2-scan.mjs', '.ws2-scan2.mjs', 'server/lib/persistenceKeyGuard.ts', 'server/lib/tenantGuard.ts', 'server/middleware/aiAccess.ts', 'src/context/GRCContext.tsx', 'tests/ai-guardian/persistence-tenant-isolation.test.ts', 'package.json', 'server.ts']);
const SHARED = { 'server.ts': 'Platform (shared; staged by AI Guardian WS-2; also edited by HIPAA/PCI)', 'package.json': 'Platform (shared; staged by AI Guardian WS-2)', 'server/db/sqliteManager.ts': 'Platform database module (shared; edited by HIPAA/PCI and others)', 'server/middleware/authMiddleware.ts': 'Platform authentication (shared)', 'server/services/EnterpriseAuditService.ts': 'Audit service (shared; L8 ZTNA hook change, owner authorization absent)', 'server/middleware/rbacMiddleware.ts': 'Platform RBAC (AIG-DEC-007 dependency)', 'server/rbac/permissions.ts': 'Platform RBAC', 'server/trustCenterRoutes.ts': 'Trust center (platform)' };
function attribute(st, f) {
  const p = f.toLowerCase();
  if (st === 'staged' && STAGED_AIG.has(f)) return ['AI Guardian (WS-2 / Gate 3b)', 'HIGH', 'staged set recorded as AI Guardian WS-2 in Z7-PR-12; branch ai-guardian/gate-3b; commits "Gate 3b-*"'];
  if (SHARED[f]) return [SHARED[f], 'MEDIUM', 'shared module; multiple programmes'];
  if (/ztna/.test(p) || /docs\/ztna\//.test(p)) return ['ZTNA', 'HIGH', 'path marker ztna'];
  if (/hipaa|pci[-_]?dss|pcidss/.test(p)) return ['HIPAA / PCI-DSS', 'HIGH', 'path marker hipaa/pci'];
  if (/ai-guardian|aiguardian|\/aig[-_]|docs\/ai-guardian/.test(p)) return ['AI Guardian', 'HIGH', 'path marker ai-guardian'];
  if (/lira/.test(p)) return ['LIRA', 'HIGH', 'path marker lira'];
  if (/ucme|control-mapping|controlmapping/.test(p)) return ['UCME / Control Mapping', 'MEDIUM', 'path marker ucme/control-mapping'];
  if (/^docs\/([^/]+)\//.test(f)) return [`docs programme: ${f.split('/')[1]}`, 'MEDIUM', 'docs folder'];
  if (/^tests\/ai\/|server\/services\/ai\/|server\/lib\/airesponsecache/.test(p)) return ['AI Guardian (probable)', 'MEDIUM', 'ai path; AI Guardian commits touch AI routes'];
  if (/^\.aig1-xfer\//.test(p)) return ['AI Guardian (probable)', 'MEDIUM', '.aig1 transfer bundles'];
  return ['UNATTRIBUTED', 'LOW', 'no explicit marker; needs owner confirmation'];
}
console.log('state\tcode\tsha256_or_note\tpath\tprogramme\tconfidence\tbasis\tcontested');
const counts = {};
for (const [st, code, h, f] of rows) {
  const [prog, conf, basis] = attribute(st, f);
  const contested = prog === 'ZTNA' ? 'NO' : 'CONTESTED';
  counts[`${st}|${prog}|${conf}`] = (counts[`${st}|${prog}|${conf}`] || 0) + 1;
  console.log([st, code, h, f, prog, conf, basis, contested].join('\t'));
}
for (const [k, v] of Object.entries(counts).sort()) console.error(v + '\t' + k);
