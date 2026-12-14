import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const REPO = process.cwd();
const EXEC3 = path.join(REPO, 'docs/assurance/ai-guardian-iso42001/exec-003');
const MANIFEST_DIR = path.join(EXEC3, 'manifests');
const EXIT_RUN_DIR = path.join(EXEC3, 'runs/exit-check');
fs.mkdirSync(EXIT_RUN_DIR, { recursive: true });

function sha256(filePath) {
  const h = crypto.createHash('sha256');
  h.update(fs.readFileSync(filePath));
  return h.digest('hex');
}

const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'release', '.wxt', '.output', '.vite', 'coverage',
  'chrome-profile', 'chrome_profile_s2', 'audit-chrome-profile', 'test-chrome-profile',
  'baseline_dist', 'stage2_baseline_dist', 'stage2_dist', 'transformed_dist',
  'Cache', 'Code Cache', 'GPUCache', 'GrShaderCache', 'DawnWebGPUCache', 'DawnGraphiteCache',
]);

const exitEntries = [];
const exitMap = new Map();

function walkRepo(dirAbs, isRoot = false) {
  const entries = fs.readdirSync(dirAbs, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const e of entries) {
    const abs = path.join(dirAbs, e.name);
    const rel = path.relative(REPO, abs).replace(/\\/g, '/');
    if (rel === 'docs/assurance/ai-guardian-iso42001/exec-003' || rel.startsWith('docs/assurance/ai-guardian-iso42001/exec-003/')) continue;
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name)) continue;
      if (!isRoot && fs.existsSync(path.join(abs, '.git'))) continue;
      walkRepo(abs, false);
    } else if (e.isFile()) {
      try {
        const digest = sha256(abs);
        exitEntries.push(`${digest}  ${rel}`);
        exitMap.set(rel, digest);
      } catch (err) {
        const val = `ERROR:${err.code || err.message}`;
        exitEntries.push(`${val}  ${rel}`);
        exitMap.set(rel, val);
      }
    }
  }
}

walkRepo(REPO, true);
fs.writeFileSync(path.join(MANIFEST_DIR, 'exit.sha256'), exitEntries.join('\n') + '\n');

const baselineLines = fs.readFileSync(path.join(MANIFEST_DIR, 'baseline.sha256'), 'utf8')
  .split(/\r?\n/)
  .filter(Boolean);
const baselineMap = new Map();
for (const line of baselineLines) {
  const idx = line.indexOf('  ');
  if (idx > 0) baselineMap.set(line.slice(idx + 2), line.slice(0, idx));
}

const addedOutsideExec003 = [];
const removedOutsideExec003 = [];
const modifiedOutsideExec003 = [];

for (const [rel, digest] of exitMap.entries()) {
  if (!baselineMap.has(rel)) addedOutsideExec003.push(rel);
  else if (baselineMap.get(rel) !== digest) {
    modifiedOutsideExec003.push({ file: rel, before: baselineMap.get(rel), after: digest });
  }
}
for (const rel of baselineMap.keys()) {
  if (!exitMap.has(rel)) removedOutsideExec003.push(rel);
}

const branch = execSync('git branch --show-current', { encoding: 'utf8' }).trim();
const headSha = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
const sqliteRel = 'data/skanda.sqlite';
const sqliteExitSha = fs.existsSync(path.join(REPO, sqliteRel)) ? sha256(path.join(REPO, sqliteRel)) : null;

const result = {
  checkedAtIso: new Date().toISOString(),
  branch,
  headSha,
  baselineFileCount: baselineMap.size,
  exitFileCount: exitMap.size,
  identicalOutsideExec003:
    addedOutsideExec003.length === 0 &&
    removedOutsideExec003.length === 0 &&
    modifiedOutsideExec003.length === 0,
  addedOutsideExec003,
  removedOutsideExec003,
  modifiedOutsideExec003,
  sqliteSha256Before: baselineMap.get(sqliteRel) ?? null,
  sqliteSha256After: sqliteExitSha,
  sqliteUnchanged: baselineMap.get(sqliteRel) === sqliteExitSha,
};

fs.writeFileSync(path.join(EXIT_RUN_DIR, 'manifest_diff.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
if (!result.identicalOutsideExec003 || !result.sqliteUnchanged) process.exit(1);
