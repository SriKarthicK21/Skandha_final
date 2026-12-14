// TypeScript reconciliation: normalise each diagnostic to key = file | TScode | message (line/col removed), multiset-match
// CURRENT vs HEAD, classify delta and ownership. Usage: node tsdelta.cjs <tsc_cur.txt> <tsc_head.txt> <OWNERSHIP_MAP.tsv> <out.tsv>
const fs = require('fs');
const [cur, head, own, out] = process.argv.slice(2);
const parse = (f) => fs.readFileSync(f, 'utf8').split(/\r?\n/).map((l) => l.match(/^(.+?)\((\d+),(\d+)\): error (TS\d+): (.*)$/)).filter(Boolean)
  .map((m) => ({ file: m[1].replace(/\\/g, '/'), code: m[4], msg: m[5].replace(/[A-Za-z]:[\\/][^"']*?scratchpad[\\/][^\\/"']+/gi, '<TREE>').replace(/\s+/g, ' ').trim() })); // embedded env paths normalised
const key = (d) => `${d.file}|${d.code}|${d.msg}`;
const C = parse(cur), H = parse(head);
const count = (a) => a.reduce((m, d) => m.set(key(d), (m.get(key(d)) || 0) + 1), new Map());
const cm = count(C), hm = count(H);
const owners = new Map();
for (const l of fs.readFileSync(own, 'utf8').split('\n').slice(1)) { const c = l.split('\t'); if (c[3]) owners.set(c[3], c[4]); }
const SHARED = /^(server\.ts|package\.json|server\/db\/sqliteManager\.ts|server\/middleware\/|server\/rbac\/|server\/services\/EnterpriseAuditService\.ts)/;
const ownerOf = (f) => /ztna/i.test(f) ? 'ZTNA_RELATED' : SHARED.test(f) ? 'SHARED_PLATFORM' : owners.has(f) && !/UNATTRIBUTED/.test(owners.get(f)) ? 'OTHER_PROGRAMME:' + owners.get(f).replace(/\t/g, ' ').slice(0, 60) : /hipaa|pci/i.test(f) ? 'OTHER_PROGRAMME:HIPAA/PCI' : /ai-guardian|aiGuardian/i.test(f) ? 'OTHER_PROGRAMME:AI Guardian' : 'UNCLASSIFIED';
const rows = []; const tally = {};
for (const k of new Set([...cm.keys(), ...hm.keys()])) {
  const c = cm.get(k) || 0, h = hm.get(k) || 0; const [file, code, msg] = k.split('|');
  const both = Math.min(c, h), nw = Math.max(0, c - h), rs = Math.max(0, h - c);
  const o = ownerOf(file);
  for (const [cls, n] of [['PRE_EXISTING', both], ['NEW_WORKING_TREE_REGRESSION', nw], ['RESOLVED', rs]]) if (n) { rows.push([cls, n, o, file, code, msg.slice(0, 160)].join('\t')); const t = `${cls} / ${o.split(':')[0]}`; tally[t] = (tally[t] || 0) + n; }
}
rows.sort();
fs.writeFileSync(out, 'class\tcount\townership\tfile\tcode\tmessage\n' + rows.join('\n') + '\n');
console.log(JSON.stringify({ current: C.length, head: H.length, tally }, null, 1));
const byFile = {}; for (const r of rows) { const [cls, n, o, file] = r.split('\t'); if (cls !== 'PRE_EXISTING') byFile[`${cls} ${file}`] = (byFile[`${cls} ${file}`] || 0) + +n; }
console.log(Object.entries(byFile).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => v + ' ' + k).join('\n'));
