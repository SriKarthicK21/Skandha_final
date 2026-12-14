import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const REPO = process.cwd();
const EXEC3 = path.join(REPO, 'docs/assurance/ai-guardian-iso42001/exec-003');
const MANIFEST_DIR = path.join(EXEC3, 'manifests');
const RUN_DIR = path.join(EXEC3, 'runs/p0-baseline');
fs.mkdirSync(MANIFEST_DIR, { recursive: true });
fs.mkdirSync(RUN_DIR, { recursive: true });

function sha256(filePath) {
  const h = crypto.createHash('sha256');
  h.update(fs.readFileSync(filePath));
  return h.digest('hex');
}

// 1. Git state
const branch = execSync('git branch --show-current', { encoding: 'utf8' }).trim();
const headSha = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
const statusRaw = execSync('git status --porcelain=v2', { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
fs.writeFileSync(path.join(RUN_DIR, 'git_status_porcelain_v2.txt'), statusRaw);
const statusLines = statusRaw.split(/\r?\n/).filter(Boolean);
const trackedModified = statusLines.filter((l) => l.startsWith('1 ') || l.startsWith('2 '));
const untracked = statusLines.filter((l) => l.startsWith('? '));

// 2. Full repo manifest excluding node_modules, build output, caches, .git, nested worktree checkouts, and exec-003 itself
const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'release', '.wxt', '.output', '.vite', 'coverage',
  'chrome-profile', 'chrome_profile_s2', 'audit-chrome-profile', 'test-chrome-profile',
  'baseline_dist', 'stage2_baseline_dist', 'stage2_dist', 'transformed_dist',
  'Cache', 'Code Cache', 'GPUCache', 'GrShaderCache', 'DawnWebGPUCache', 'DawnGraphiteCache',
]);
const manifestEntries = [];
function walkRepo(dirAbs, isRoot = false) {
  const entries = fs.readdirSync(dirAbs, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const e of entries) {
    const abs = path.join(dirAbs, e.name);
    const rel = path.relative(REPO, abs).replace(/\\/g, '/');
    if (rel === 'docs/assurance/ai-guardian-iso42001/exec-003' || rel.startsWith('docs/assurance/ai-guardian-iso42001/exec-003/')) continue;
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name)) continue;
      // Skip nested git worktree checkouts / archives inside scratch/
      if (!isRoot && fs.existsSync(path.join(abs, '.git'))) continue;
      walkRepo(abs, false);
    } else if (e.isFile()) {
      try {
        manifestEntries.push(`${sha256(abs)}  ${rel}`);
      } catch (err) {
        manifestEntries.push(`ERROR:${err.code || err.message}  ${rel}`);
      }
    }
  }
}
walkRepo(REPO, true);
fs.writeFileSync(path.join(MANIFEST_DIR, 'baseline.sha256'), manifestEntries.join('\n') + '\n');

// 3. Assurance / EXEC-001 / EXEC-002 integrity counts & key hashes
function summarizeDir(relDir) {
  const rootAbs = path.join(REPO, relDir);
  if (!fs.existsSync(rootAbs)) return { exists: false, fileCount: 0, files: [] };
  const files = [];
  const w = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const abs = path.join(d, e.name);
      if (e.isDirectory()) {
        if (e.name === 'exec-003') continue;
        w(abs);
      } else if (e.isFile()) {
        files.push({ path: path.relative(REPO, abs).replace(/\\/g, '/'), sha256: sha256(abs), bytes: fs.statSync(abs).size });
      }
    }
  };
  w(rootAbs);
  return { exists: true, fileCount: files.length, files };
}
const assuranceDocs = summarizeDir('docs/assurance/ai-guardian-iso42001');
const exec001Docs = summarizeDir('docs/ai-guardian/production-readiness');
const exec002Docs = summarizeDir('docs/ai-guardian/remediation/exec-002');
fs.writeFileSync(path.join(MANIFEST_DIR, 'prior_programmes_sha256.json'), JSON.stringify({ assuranceDocs, exec001Docs, exec002Docs }, null, 2));

// 4. Package manifests & lockfiles
const lockFiles = ['package.json', 'package-lock.json', 'extension/package.json', 'extension/package-lock.json']
  .map((rel) => {
    const abs = path.join(REPO, rel);
    return fs.existsSync(abs) ? { path: rel, exists: true, sha256: sha256(abs), bytes: fs.statSync(abs).size } : { path: rel, exists: false };
  });

// 5. Complete repository SQL migration registry
const sqlFiles = [];
function findSql(dirAbs) {
  for (const e of fs.readdirSync(dirAbs, { withFileTypes: true })) {
    const abs = path.join(dirAbs, e.name);
    const rel = path.relative(REPO, abs).replace(/\\/g, '/');
    if (rel.includes('/exec-003') || rel.startsWith('scratch/') || rel.startsWith('docs/ztna/')) continue;
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name)) continue;
      findSql(abs);
    } else if (e.isFile() && e.name.endsWith('.sql')) {
      const m = e.name.match(/^(\d+)_/);
      const isRollback = rel.includes('rollback') || e.name.includes('.down.') || e.name.includes('_rollback');
      const txt = fs.readFileSync(abs, 'utf8');
      const hasEnableRls = /ENABLE ROW LEVEL SECURITY/i.test(txt) && !/--[^\n]*ENABLE ROW LEVEL SECURITY/i.test(txt.split('\n').filter((l) => /ENABLE ROW LEVEL SECURITY/i.test(l) && !l.trim().startsWith('--')).join('\n') === '' ? 'ONLY_COMMENT' : '');
      const execEnableRls = txt.split(/\r?\n/).some((l) => /ENABLE ROW LEVEL SECURITY/i.test(l) && !l.trim().startsWith('--'));
      const execForceRls = txt.split(/\r?\n/).some((l) => /FORCE ROW LEVEL SECURITY/i.test(l) && !l.trim().startsWith('--'));
      sqlFiles.push({
        path: rel,
        seq: m ? m[1] : null,
        isRollback,
        moduleGroup: rel.split('/').slice(0, 3).join('/'),
        execEnableRls,
        execForceRls,
        sha256: sha256(abs),
      });
    }
  }
}
findSql(REPO);

// Detect numbering collisions among non-rollback migrations
const forwardBySeq = {};
for (const f of sqlFiles.filter((x) => !x.isRollback && x.seq)) {
  forwardBySeq[f.seq] = forwardBySeq[f.seq] || [];
  forwardBySeq[f.seq].push(f.path);
}
const collisions = Object.entries(forwardBySeq).filter(([, list]) => list.length > 1);

// 6. Repo-wide AI egress inventory (WS-04)
const aiEgressMatches = [];
function scanAiEgress(dirRel) {
  const root = path.join(REPO, dirRel);
  if (!fs.existsSync(root)) return;
  const w = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const abs = path.join(d, e.name);
      if (e.isDirectory()) {
        if (SKIP_DIRS.has(e.name)) continue;
        w(abs);
      } else if (e.isFile() && /\.(ts|tsx|js|mjs|cjs)$/.test(e.name)) {
        const rel = path.relative(REPO, abs).replace(/\\/g, '/');
        const txt = fs.readFileSync(abs, 'utf8');
        const hasSdkImport = /@google\/genai|@google\/generative-ai|\bopenai\b|@anthropic-ai\/sdk|generativelanguage\.googleapis\.com|api\.openai\.com|api\.anthropic\.com/i.test(txt);
        const hasAiEnv = /GEMINI_API_KEY|OPENAI_API_KEY|ANTHROPIC_API_KEY|GOOGLE_API_KEY/.test(txt);
        const usesGateway = /ProviderRouter|OutboundDataProtection/.test(txt);
        if (hasSdkImport || hasAiEnv || usesGateway) {
          aiEgressMatches.push({
            path: rel,
            hasSdkOrEndpointRef: hasSdkImport,
            hasAiApiKeyEnvRef: hasAiEnv,
            usesProviderRouterOrOdp: usesGateway,
          });
        }
      }
    }
  };
  w(root);
}
scanAiEgress('server');
scanAiEgress('src');
scanAiEgress('extension');
// Check root server.ts explicitly
{
  const srvTxt = fs.readFileSync(path.join(REPO, 'server.ts'), 'utf8');
  aiEgressMatches.push({
    path: 'server.ts',
    hasSdkOrEndpointRef: /@google\/genai|generativelanguage\.googleapis\.com/i.test(srvTxt),
    hasAiApiKeyEnvRef: /GEMINI_API_KEY|OPENAI_API_KEY|ANTHROPIC_API_KEY/.test(srvTxt),
    usesProviderRouterOrOdp: /ProviderRouter|OutboundDataProtection/.test(srvTxt),
  });
}

// 7. Database configuration inspection (redacted)
const envFiles = ['.env', '.env.local', '.env.example', '.env.test', 'docker-compose.yml']
  .map((f) => ({ file: f, exists: fs.existsSync(path.join(REPO, f)) }));

const summary = {
  capturedAtIst: new Date().toISOString(),
  branch,
  headSha,
  porcelainV2: {
    totalLines: statusLines.length,
    trackedModifiedCount: trackedModified.length,
    untrackedCount: untracked.length,
  },
  repoManifestFileCount: manifestEntries.length,
  priorDocsCounts: {
    assuranceFiles: assuranceDocs.fileCount,
    exec001Files: exec001Docs.fileCount,
    exec002Files: exec002Docs.fileCount,
  },
  lockFiles,
  sqlMigrationsTotal: sqlFiles.length,
  sqlForwardCollisions: collisions,
  aiEgressFileCount: aiEgressMatches.length,
  envFiles,
};

fs.writeFileSync(path.join(RUN_DIR, 'baseline_capture.json'), JSON.stringify({ summary, sqlFiles, aiEgressMatches }, null, 2));
console.log(JSON.stringify(summary, null, 2));
