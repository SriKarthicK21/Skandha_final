import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import crypto from 'node:crypto';

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (
      ent.name === 'node_modules' ||
      ent.name === '.git' ||
      ent.name === '.output' ||
      ent.name === '.wxt' ||
      ent.name === 'release' ||
      ent.name.startsWith('.chrome-profile')
    ) {
      continue;
    }
    const p = path.posix.join(dir.replace(/\\/g, '/'), ent.name);
    if (ent.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const head = execSync('git --no-optional-locks rev-parse HEAD', { encoding: 'utf8' }).trim();
const headTree = new Set(
  execSync('git --no-optional-locks ls-tree -r --name-only ' + head, { encoding: 'utf8' })
    .split(/\r?\n/)
    .filter(Boolean)
);
const tag = (p) => (headTree.has(p) ? 'HEAD+WT' : 'WT_ONLY');

const out = [];
out.push('=== SRC EXACT MATCHES FOR AI GUARDIAN / SHADOW AI / CLAIMS ===');
for (const p of walk('src').sort()) {
  if (!/\.(ts|tsx|css|html|json)$/.test(p)) continue;
  const lines = fs.readFileSync(p, 'utf8').split(/\r?\n/);
  lines.forEach((l, idx) => {
    if (
      /ai\s*guardian|ai-guardian|aiGuardian|aiguardian|Enterprise telemetry schema v2|Zero-trust ingestion|Privacy-first|employee monitoring|ROADMAP|IN_DEVELOPMENT|IN DEVELOPMENT|SHADOW_AI|Shadow AI/i.test(
        l
      )
    ) {
      out.push(`[${tag(p)}] ${p}:${idx + 1}: ${l.trim().slice(0, 160)}`);
    }
  });
}

out.push('\n=== SERVER EXACT MATCHES FOR AI GUARDIAN ===');
for (const p of walk('server').sort()) {
  if (!/\.(ts|js|sql|json)$/.test(p)) continue;
  const lines = fs.readFileSync(p, 'utf8').split(/\r?\n/);
  lines.forEach((l, idx) => {
    if (/ai[-_]?guardian|aiGuardian|SHADOW_AI/i.test(l)) {
      out.push(`[${tag(p)}] ${p}:${idx + 1}: ${l.trim().slice(0, 160)}`);
    }
  });
}

out.push('\n=== HEAD AI-RELATED PATHS ===');
Array.from(headTree)
  .filter((f) => /^(server\/services\/ai|tests\/ai-guardian|src\/.*guardian)/i.test(f))
  .sort()
  .forEach((f) => out.push('HEAD: ' + f));

out.push('\n=== MANIFEST.JSON IN REPO ===');
for (const d of ['extension', 'src', 'public', 'electron', 'scratch']) {
  walk(d)
    .filter((f) => f.endsWith('manifest.json'))
    .forEach((f) => out.push(`[${tag(f)}] ${f}`));
}

const text = out.join('\n') + '\n';
const outFile = 'docs/ai-guardian/production-readiness/evidence/stage_a_search_results.txt';
fs.writeFileSync(outFile, text, 'utf8');
const hash = crypto.createHash('sha256').update(text).digest('hex');
console.log('SAVED:', outFile, 'LINES:', out.length, 'SHA256:', hash);
