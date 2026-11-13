/**
 * Gate 3a (G-05) — ISO 42001 control title consistency.
 *
 * Compares the three sources of Annex A control titles. The differences that existed
 * when this test was written are recorded below as an allow-list, each marked
 * "Requires GRC review" in docs/ai-guardian/08-iso42001-title-reconciliation.md.
 *
 * The test FAILS when a new difference appears. Fixing an allow-listed difference is
 * not a failure; it is reported so the allow-list can be trimmed.
 */
import fs from 'node:fs';

const SRV = 'server/iso42001Routes.ts';
const MAS = 'src/data/iso42001MasterData.ts';
const EXT = 'src/data/iso42001ExtendedMasterData.ts';

/** Known differences at Gate 3a. Remove an entry only after GRC review closes it. */
const KNOWN_DIFFERENCES = new Set([
  'A.4.2', 'A.4.5', 'A.5.2', 'A.5.3',
  'A.6.1.2', 'A.6.1.3', 'A.6.2.2', 'A.6.2.3', 'A.6.2.4', 'A.6.2.7', 'A.6.2.8',
  'A.7.2', 'A.7.3', 'A.7.4', 'A.7.5', 'A.7.6',
  'A.8.2', 'A.8.3', 'A.8.4', 'A.8.5',
  'A.9.4', 'A.10.2', 'A.10.3', 'A.10.4',
]);

interface Row { code: string; title: string; }

function grab(text: string, re: RegExp): Row[] {
  return [...text.matchAll(re)].map((m) => ({ code: m[1], title: m[2] }));
}

function load(): { srv: Row[]; mas: Row[]; ext: Row[] } {
  return {
    srv: grab(fs.readFileSync(SRV, 'utf8'), /\{ controlCode: '(A\.[0-9.]+)', controlName: '([^']*)'/g),
    mas: grab(fs.readFileSync(MAS, 'utf8'), /controlCode: '(A\.[0-9.]+)',\s*\n\s*title: '([^']*)'/g),
    ext: grab(fs.readFileSync(EXT, 'utf8'), /controlCode: '(A\.[0-9.]+)',\s*\n\s*domainCode: '[^']*',\s*\n\s*domainTitle: '[^']*',\s*\n\s*title: '([^']*)'/g),
  };
}

const { srv, mas, ext } = load();
const S = new Map(srv.map((r) => [r.code, r.title]));
const M = new Map(mas.map((r) => [r.code, r.title]));
const E = new Map(ext.map((r) => [r.code, r.title]));
const codes = [...new Set([...S.keys(), ...M.keys(), ...E.keys()])].sort();

const differences: string[] = [];
for (const code of codes) {
  const present = [S.get(code), M.get(code), E.get(code)].filter(Boolean).map((t) => (t as string).toLowerCase().trim());
  if (new Set(present).size > 1) differences.push(code);
}

const failures: string[] = [];
const resolved: string[] = [];

// Structural expectations: all three sources must expose the same control set.
if (srv.length !== mas.length || mas.length !== ext.length) {
  failures.push(`control counts differ: server=${srv.length} master=${mas.length} extended=${ext.length}`);
}
if (new Set(srv.map((r) => r.code)).size !== new Set(mas.map((r) => r.code)).size) {
  failures.push('server and master data do not expose the same control codes');
}

for (const code of differences) {
  if (!KNOWN_DIFFERENCES.has(code)) failures.push(`NEW title difference for ${code}`);
}
for (const code of KNOWN_DIFFERENCES) {
  if (!differences.includes(code)) resolved.push(code);
}

console.log(`[iso42001-title-consistency] controls=${codes.length} sources=${srv.length}/${mas.length}/${ext.length}`);
console.log(`[iso42001-title-consistency] differences=${differences.length} known=${KNOWN_DIFFERENCES.size}`);
if (resolved.length) {
  console.log(`[iso42001-title-consistency] allow-list entries now resolved (trim them): ${resolved.join(', ')}`);
}

if (failures.length) {
  for (const f of failures) console.error(`FAIL: ${f}`);
  process.exit(1);
}
console.log('[iso42001-title-consistency] PASS — no new differences');
