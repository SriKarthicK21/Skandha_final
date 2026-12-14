// Presence-only secret scan of the production frontend bundle. Never prints a secret value.
const fs = require('fs'), path = require('path');
const dist = process.argv[2], repo = process.argv[3];
const files = []; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : (/\.(js|mjs|css|html|map|json)$/.test(e.name) && files.push(p)); } })(dist);
const text = files.map(f => fs.readFileSync(f, 'utf8'));
const count = needle => text.reduce((n, t) => n + (t.includes(needle) ? 1 : 0), 0);
const lit = (file, line, re) => { const l = fs.readFileSync(path.join(repo, file), 'utf8').split('\n')[line - 1] || ''; const m = l.match(re); return m ? m[1] : null; };
const ndaLiteral = lit('server/trustCenterRoutes.ts', 26, /\|\|\s*'([^']+)'\s*;/);
const fixture = lit('src/services/saas/enterpriseSaaSService.ts', 283, /secret:\s*'([^']+)'/);
const regexes = { privateKeyPem: /-----BEGIN [A-Z ]*PRIVATE KEY-----/, awsAccessKey: /AKIA[0-9A-Z]{16}/, slackToken: /xox[baprs]-[0-9A-Za-z-]{10,}/, stripeLive: /sk_live_[0-9A-Za-z]{16,}/, jwtLike: /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/ };
const out = {
  filesScanned: files.length,
  name_JWT_SECRET: count('JWT_SECRET'), name_dev_jwt_secret_file: count('.dev-jwt-secret'), name_TRUST_CENTER_NDA_SECRET: count('TRUST_CENTER_NDA_SECRET'),
  trustCenterNdaFallbackLiteral_presentInBundle: ndaLiteral ? count(ndaLiteral) : 'literal-not-found',
  saasFixtureWebhookSecret_presentInBundle: fixture ? count(fixture) : 'literal-not-found',
};
for (const [k, re] of Object.entries(regexes)) out[`pattern_${k}`] = text.reduce((n, t) => n + (re.test(t) ? 1 : 0), 0);
console.log(JSON.stringify(out, null, 1));
