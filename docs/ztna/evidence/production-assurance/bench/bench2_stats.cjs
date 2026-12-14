// Statistics for bench2 (standard library only). Exclusion rule declared before analysis: NONE —
// every run and every sample is included; outliers are counted and reported, never removed.
const fs = require('fs'); const path = require('path');
const dir = process.argv[2];
const runs = fs.readFileSync(path.join(dir, 'runs.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
const cfgs = ['A_on', 'B_on', 'A_off', 'B_off'];
const q = (s, p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const sd = a => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };
const med = a => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
let seed = 20261125; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const r3 = x => +x.toFixed(3);
const out = { exclusionRule: 'none (declared before analysis)', pooled: {}, runLevel: {}, paired: {}, ledgerAttribution: {} };
for (const c of cfgs) {
  const f = path.join(dir, `raw_${c}.txt`);
  if (!fs.existsSync(f)) continue;
  const s = fs.readFileSync(f, 'utf8').trim().split('\n').map(Number).sort((x, y) => x - y);
  const iqr = q(s, .75) - q(s, .25), hi = q(s, .75) + 3 * iqr;
  out.pooled[c] = { samples: s.length, mean: r3(mean(s)), median: r3(q(s, .5)), p95: r3(q(s, .95)), p99: r3(q(s, .99)), sd: r3(sd(s)), min: r3(s[0]), max: r3(s[s.length - 1]), extremeOutliers_gt_Q3plus3IQR: s.filter(x => x > hi).length };
  const rr = runs.filter(r => r.cfg === c);
  out.runLevel[c] = { runs: rr.length, p50: { min: Math.min(...rr.map(r => r.p50)), max: Math.max(...rr.map(r => r.p50)), sd: r3(sd(rr.map(r => r.p50))) }, p95: { min: Math.min(...rr.map(r => r.p95)), max: Math.max(...rr.map(r => r.p95)) }, cpuMsPerEval: { median: r3(med(rr.map(r => r.cpuMsPerEval))), sd: r3(sd(rr.map(r => r.cpuMsPerEval))) } };
}
// Paired by round: difference of run-level metrics B - A (same round, adjacent in time).
function paired(bc, ac, metric) {
  const rounds = [...new Set(runs.map(r => r.round))];
  const d = [], pct = [];
  for (const r of rounds) { const b = runs.find(x => x.cfg === bc && x.round === r), a = runs.find(x => x.cfg === ac && x.round === r); if (a && b) { d.push(b[metric] - a[metric]); pct.push((b[metric] / a[metric] - 1) * 100); } }
  const boot = arr => { const m = []; for (let i = 0; i < 10000; i++) m.push(med(arr.map(() => arr[Math.floor(rnd() * arr.length)]))); m.sort((x, y) => x - y); return [r3(m[249]), r3(m[9749])]; };
  const ci = boot(d), cip = boot(pct);
  return { pairs: d.length, medianDiff: r3(med(d)), ci95: ci, medianPct: r3(med(pct)), ci95Pct: cip, established: ci[0] > 0 || ci[1] < 0, perRoundDiff: d.map(r3) };
}
for (const m of ['p50', 'p95', 'p99', 'cpuMsPerEval']) {
  out.paired[`B_on_vs_A_on_${m}`] = paired('B_on', 'A_on', m);
  out.paired[`B_off_vs_A_off_${m}`] = paired('B_off', 'A_off', m);
  out.ledgerAttribution[`A_on_vs_A_off_${m}`] = paired('A_on', 'A_off', m);
  out.ledgerAttribution[`B_on_vs_B_off_${m}`] = paired('B_on', 'B_off', m);
}
console.log(JSON.stringify(out, null, 1));
