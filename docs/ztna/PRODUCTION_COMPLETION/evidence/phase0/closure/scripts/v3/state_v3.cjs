// Phase 0 finalization: read-only state capture of the REAL repository.
// Usage: node state.cjs <repoRoot> <outDir> <label>
// Reads files only to hash them. Never opens the database with SQLite. Runs git read-only with --no-optional-locks.
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const [repo, out, label] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const git = (args, opts = {}) => cp.execFileSync('git', ['--no-optional-locks', ...args], { cwd: repo, maxBuffer: 1 << 30, ...opts });
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const SENSITIVE = /secret|credential|(^|\/)\.env($|\.)|\.pem$|\.key$|\.p12$/i;
const fileHash = (rel) => { try { return sha(fs.readFileSync(path.join(repo, rel))); } catch (e) { return e.code === 'ENOENT' ? 'DELETED' : 'UNREADABLE'; } };

const now = new Date().toISOString();
const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']).toString().trim();
const head = git(['rev-parse', 'HEAD']).toString().trim();
const raw = git(['status', '--porcelain=v2', '-z', '--untracked-files=all']).toString();
const recs = raw.split('\0');
const rows = [];
for (let i = 0; i < recs.length; i++) {
  const r = recs[i]; if (!r) continue;
  if (r[0] === '1') { const f = r.split(' '); const xy = f[1]; const p = f.slice(8).join(' ');
    if (xy[0] !== '.') rows.push(['staged', xy, p]); if (xy[1] !== '.') rows.push(['unstaged', xy, p]); }
  else if (r[0] === '2') { const f = r.split(' '); const xy = f[1]; const p = f.slice(9).join(' '); i++;
    if (xy[0] !== '.') rows.push(['staged', xy, p]); if (xy[1] !== '.') rows.push(['unstaged', xy, p]); }
  else if (r[0] === 'u') { const f = r.split(' '); rows.push(['unmerged', f[1], f.slice(10).join(' ')]); }
  else if (r[0] === '?') rows.push(['untracked', '??', r.slice(2)]);
}
const tsv = rows.map(([c, xy, p]) => [c, xy, SENSITIVE.test(p) ? 'SENSITIVE_PATH_ONLY' : fileHash(p), p].join('\t')).join('\n') + '\n';
fs.writeFileSync(path.join(out, `entries_${label}.tsv`), tsv);

const cachedText = git(['diff', '--cached']);
const cachedBin = git(['diff', '--cached', '--binary']);
const stagedList = git(['diff', '--cached', '--name-status']).toString();

const db = {};
for (const f of ['skanda.sqlite', 'skanda.sqlite-wal', 'skanda.sqlite-shm']) {
  const p = path.join(repo, 'data', f);
  try { const st = fs.statSync(p); db[f] = { size: st.size, mtime: st.mtime.toISOString(), note: "metadata only (v3: content never read)" }; }
  catch (e) { db[f] = { missing: e.code }; }
}

const nm = path.join(repo, 'node_modules');
const top = fs.readdirSync(nm).sort();
const nmStat = (p) => { try { const s = fs.statSync(path.join(nm, p)); return { mtime: s.mtime.toISOString(), dir: s.isDirectory() }; } catch { return 'ABSENT'; } };
const sample = ['better-sqlite3/package.json', 'better-sqlite3/build/Release/better_sqlite3.node', 'vite/package.json', 'tsx/package.json',
  'esbuild/package.json', 'typescript/package.json', 'vitest/package.json', 'react/package.json', 'express/package.json', 'jsonwebtoken/package.json',
  '.package-lock.json', 'zod/package.json', '@vitejs/plugin-react/package.json', 'jsdom/package.json', 'pg/package.json'];
const nmSample = {}; for (const s of sample) { try { nmSample[s] = sha(fs.readFileSync(path.join(nm, s))); } catch { nmSample[s] = 'ABSENT'; } }

const walk = (d, acc = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name);
  if (e.isDirectory()) walk(p, acc); else { const s = fs.statSync(p); acc.push(`${path.relative(repo, p).replace(/\\/g, '/')}|${s.size}|${s.mtime.toISOString()}`); } } return acc; };
let distList = []; try { distList = walk(path.join(repo, 'dist')).sort(); } catch { distList = ['ABSENT']; }
fs.writeFileSync(path.join(out, `dist_${label}.txt`), distList.join('\n') + '\n');

const counts = rows.reduce((a, [c]) => (a[c] = (a[c] || 0) + 1, a), {});
const summary = { label, utc: now, branch, head, counts,
  stagedHash_text: sha(cachedText), stagedHash_binary: sha(cachedBin), stagedNameStatus: stagedList.trim().split('\n'),
  entriesTsvSha256: sha(tsv), sensitivePathOnly: rows.filter(([, , p]) => SENSITIVE.test(p)).length,
  database: db,
  node_modules: { topLevelCount: top.length, topLevelListingSha256: sha(top.join('\n')), dirMtime: fs.statSync(nm).mtime.toISOString(),
    '.vite': nmStat('.vite'), '.vite-temp': nmStat('.vite-temp'), sample: nmSample },
  dist: { files: distList.length, listingSha256: sha(distList.join('\n')) } };
fs.writeFileSync(path.join(out, `state_${label}.json`), JSON.stringify(summary, null, 2));
console.log(JSON.stringify({ ...summary, stagedNameStatus: summary.stagedNameStatus.length, node_modules: { ...summary.node_modules, sample: Object.keys(nmSample).length } }, null, 1));
