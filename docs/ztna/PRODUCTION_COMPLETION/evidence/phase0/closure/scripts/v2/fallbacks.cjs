// Locate committed secret/key fallbacks: process.env.<NAME matching SECRET|KEY|TOKEN|SALT|PEPPER> (|| or ??) '<literal>'.
// Prints path:line, env name, literal LENGTH and character-class summary, and the introducing commit (git blame, hash only).
// NEVER prints the literal, a prefix of it, or a hash of it.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const repo = process.argv[2];
const files = cp.execFileSync('git', ['--no-optional-locks', 'ls-files', '-co', '--exclude-standard', 'server', 'server.ts', 'src', 'tests', 'scripts'], { cwd: repo, maxBuffer: 1 << 28 })
  .toString().split('\n').filter((f) => /\.(ts|tsx|js|mjs|cjs)$/.test(f));
const re = /process\.env\.([A-Z0-9_]*(?:SECRET|KEY|TOKEN|SALT|PEPPER|PASSWORD|PASSWD|PWD)[A-Z0-9_]*)\s*(\|\||\?\?)\s*(['"`])((?:(?!\3).){0,400})\3/g;
const out = [];
for (const f of files) {
  let txt; try { txt = fs.readFileSync(path.join(repo, f), 'utf8'); } catch { continue; }
  const lines = txt.split('\n');
  lines.forEach((ln, i) => { let m; re.lastIndex = 0; while ((m = re.exec(ln))) {
    const lit = m[4]; const cls = [/[a-z]/.test(lit) && 'lower', /[A-Z]/.test(lit) && 'upper', /[0-9]/.test(lit) && 'digit', /[^A-Za-z0-9]/.test(lit) && 'symbol'].filter(Boolean).join('+');
    let commit = 'UNKNOWN';
    try { const b = cp.execFileSync('git', ['--no-optional-locks', 'blame', '--porcelain', '-L', `${i + 1},${i + 1}`, '--', f], { cwd: repo, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
      commit = b.split(' ')[0].slice(0, 12); if (/^0+$/.test(commit)) commit = 'UNCOMMITTED_WORKING_TREE'; } catch { commit = 'UNTRACKED_FILE'; }
    let date = ''; if (/^[0-9a-f]{12}$/.test(commit)) { try { date = cp.execFileSync('git', ['--no-optional-locks', 'show', '-s', '--format=%cs', commit], { cwd: repo }).toString().trim(); } catch {} }
    out.push([`${f}:${i + 1}`, m[1], m[2], lit.length, cls, commit, date].join('\t'));
  } });
}
console.log('location\tenv_var\toperator\tliteral_length\tchar_classes\tintroducing_commit\tcommit_date');
console.log(out.join('\n'));
