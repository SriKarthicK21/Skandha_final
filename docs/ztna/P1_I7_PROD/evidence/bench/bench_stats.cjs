const fs = require('fs');
const rows = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n').map(JSON.parse);
const by = c => rows.filter(r => r.cfg === c);
const med = a => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const sd = a => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };
// Bootstrap 95% CI of the ratio of medians (B/A), seeded for reproducibility.
let seed = 42; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const boot = (a, b) => { const r = []; for (let i = 0; i < 5000; i++) { const ra = a.map(() => a[Math.floor(rnd() * a.length)]); const rb = b.map(() => b[Math.floor(rnd() * b.length)]); r.push(med(rb) / med(ra)); } r.sort((x, y) => x - y); return [r[124], r[4874]]; };
const out = { n: { A: by('A_baseline').length, B: by('B_item7').length }, metrics: {} };
for (const k of ['p50', 'p95', 'p99', 'cpuMsPerEval', 'wallMs']) {
  const a = by('A_baseline').map(r => r[k]), b = by('B_item7').map(r => r[k]);
  const ratio = med(b) / med(a); const ci = boot(a, b);
  out.metrics[k] = { A: { median: +med(a).toFixed(3), sd: +sd(a).toFixed(3), min: Math.min(...a), max: Math.max(...a) }, B: { median: +med(b).toFixed(3), sd: +sd(b).toFixed(3), min: Math.min(...b), max: Math.max(...b) },
    overheadPct: +((ratio - 1) * 100).toFixed(1), ci95Pct: [+((ci[0] - 1) * 100).toFixed(1), +((ci[1] - 1) * 100).toFixed(1)], significant: ci[0] > 1 || ci[1] < 1 };
}
console.log(JSON.stringify(out, null, 1));
