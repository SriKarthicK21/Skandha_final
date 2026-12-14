import fs from 'node:fs';
import path from 'node:path';

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '.output', '.wxt', 'dist', 'release'].includes(ent.name)) continue;
    const p = path.posix.join(dir.replace(/\\/g, '/'), ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|js|mjs|sql)$/.test(ent.name)) out.push(p);
  }
  return out;
}

const files = [...walk('server'), ...walk('src'), ...walk('extension'), 'server.ts'];
const patterns = {
  activeDatabase: /activeDatabase/g,
  OutboundDataProtection: /OutboundDataProtection|outboundDataProtection/g,
  RedactionScrubber: /RedactionScrubber/g,
  aiGuardianImport: /aiGuardian|deviceRoutes|telemetryRoutes|policyRoutes/g,
  shadowAiFrontend: /shadow_ai|SHADOW_AI|TelemetryExplorer|telemetryMonitoring|live-monitoring/g,
  policyEngineExt: /ExtensionPolicyLifecycle|ExtensionPolicyStore|ExtensionPolicyClient|ExtensionTelemetryClient|ExtensionTelemetryOutbox|ExtensionEnrollmentClient/g,
  rbacAigPerms: /ai_guardian|aiGuardian|guardian|aig:/g,
};

for (const [label, rx] of Object.entries(patterns)) {
  console.log(`=== ${label} ===`);
  for (const f of files) {
    const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/);
    lines.forEach((l, i) => {
      rx.lastIndex = 0;
      if (rx.test(l)) {
        console.log(`  ${f}:${i + 1}: ${l.trim().slice(0, 140)}`);
      }
    });
  }
}
