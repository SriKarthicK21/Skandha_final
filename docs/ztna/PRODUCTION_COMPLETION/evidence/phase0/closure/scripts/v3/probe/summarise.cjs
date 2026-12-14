// Summarise one test's probe directory: processes, opens, distinct files, alerts, drivers, and disposable-DB fingerprints
// (sha256/size/mtime of each opened file that still exists and lies under the disposable root; real-repo paths are never read).
// Usage: node summarise.cjs <probeDir> <disposableRootWin> <overrideExistedBefore> <overridePath>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [dir, root, pre, ovr] = process.argv.slice(2);
const L = []; for (const f of fs.readdirSync(dir)) for (const l of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) if (l) { try { L.push(JSON.parse(l)); } catch {} }
const procs = new Set(L.map((x) => x.pid)).size;
const opens = L.filter((x) => x.ev === 'open');
const files = [...new Set(opens.map((x) => x.file))];
const REAL = /Downloads[\\/]+Skandha/i;
const alerts = L.filter((x) => x.alert || (Array.isArray(x.list) && x.list.some((r) => r.alert))).length + files.filter((f) => REAL.test(f)).length;
const drivers = [...new Set(opens.map((x) => x.driver))].join('+') || 'none';
const norm = (p) => p.toLowerCase().replace(/\\/g, '/');
const fps = files.filter((f) => f && f !== ':memory:' && f !== '(default)').map((f) => {
  const outside = !norm(f).startsWith(norm(root)) && !norm(f).includes('/temp/') ? 'OUTSIDE_DISPOSABLE_ROOT' : '';
  if (REAL.test(f)) return `${path.basename(f)}=REAL_REPO_PATH_NOT_READ`;
  try { const st = fs.statSync(f); const h = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 12); return `${path.basename(f)}=${h}/${st.size}B${outside ? '/' + outside : ''}`; }
  catch { return `${path.basename(f)}=deleted_by_test${outside ? '/' + outside : ''}`; }
});
const ovrNote = `override:${pre}->${fs.existsSync(ovr) ? 'created' : 'not_created'}`;
console.log([procs, opens.length, files.length, alerts, drivers, [ovrNote, ...fps].join(' ').slice(0, 600)].join('\t'));
