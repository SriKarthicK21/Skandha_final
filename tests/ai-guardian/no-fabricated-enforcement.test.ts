/**
 * Gate 3a (G-03/G-04/G-06) — no fabricated enforcement claims.
 *
 * Two rules:
 *  A. Phrase rule  — user-facing text claiming traffic was blocked/intercepted/redacted.
 *  B. Literal rule — seed/fallback object literals such as `result: 'BLOCKED'`,
 *     `status: 'BLOCKED'`, `'INTERCEPTED'`, `'REDACTED'` unless the same object carries
 *     `simulated: true` or the hit is allow-listed with a written reason.
 *
 * Rule B exists because the phrase rule alone missed a seeded red-team record
 * (`server/iso42001Routes.ts` RT-2026-001) that still returned a BLOCKED result.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOTS = ['src', 'server'];
const EXTENSIONS = new Set(['.ts', '.tsx']);

const ALLOW_LIST: Array<{ file: string; contains: string; reason: string }> = [
  {
    file: 'src/components/mas/realtime/FEATGenAIRiskSentinel.tsx',
    contains: 'nothing is blocked.',
    reason: 'Demo banner states explicitly that nothing is blocked (D2).',
  },
  {
    file: 'src/components/mas/realtime/FEATGenAIRiskSentinel.tsx',
    contains: "verdict: 'BLOCKED_BY_SENTINEL'",
    reason: 'Internal enum value in demo sample rows; rendered via verdictLabel() as "Would be flagged (demo)".',
  },
  {
    file: 'server/iso42001Routes.ts',
    contains: "result: 'BLOCKED' | 'FLAGGED'",
    reason: 'Type union declaration, not a stored result.',
  },
];

const CLAIM_PATTERNS: RegExp[] = [
  /INTERCEPTED\s*&\s*BLOCKED/i,
  /All defenses active/i,
  /defenses active/i,
  /INTERCEPTED\b/,
  /BLOCKED_BY_SENTINEL\s*:\s*/,
];

const JSX_BLOCKED = />\s*([^<>{}]*\b(?:BLOCKED|REDACTED|INTERCEPTED)\b[^<>{}]*)\s*</;

/**
 * Event-scoped exception for real, enforced authentication outcomes.
 * Matched on the event type — not on the file — so a new fabricated `result: 'BLOCKED'`
 * added anywhere in that file still fails.
 */
const AUTH_EVENT_ALLOW: Array<{ file: string; eventType: string; reason: string }> = [
  {
    file: 'src/services/auth/identityGatewayService.ts',
    eventType: 'ACCOUNT_LOCKED',
    reason: 'Telemetry written after the auth gate locked the account (real, enforced outcome).',
  },
  {
    file: 'src/services/auth/identityGatewayService.ts',
    eventType: 'CROSS_TENANT_ACCESS_BLOCKED',
    reason: 'Telemetry written after the auth gate refused a cross-tenant request (real, enforced outcome).',
  },
  {
    file: 'src/services/auth/identityGatewayService.ts',
    eventType: 'SUSPICIOUS_LOGIN',
    reason: 'Telemetry written when the auth gate refused a suspicious login (real, enforced outcome).',
  },
  {
    file: 'src/services/auth/identityGatewayService.ts',
    eventType: 'UNAUTHORIZED_MODULE_BLOCKED',
    reason: 'Telemetry written when the auth gate refused access to a module (real, enforced outcome).',
  },
];

function isAllowedAuthEvent(file: string, nearby: string): boolean {
  const norm = file.replace(/\\/g, '/');
  return AUTH_EVENT_ALLOW.some((a) => norm.endsWith(a.file) && nearby.includes(`eventType: '${a.eventType}'`));
}

/** Object-literal enforcement values in seed or fallback data. */
const LITERAL_RULE = /(?:result|status|verdict|outcome|attackResult)\s*:\s*['"](BLOCKED|INTERCEPTED|REDACTED|BLOCKED_BY_SENTINEL|CRITICAL_BLOCKED)['"]/;
const LITERAL_TYPES = /(?:result|status|verdict|outcome|attackResult)\s*:\s*(?:'[^']*'\s*\|\s*)+/;

const DEMO_MARKERS = /demo|simulated|planned control|would be|not implemented|no model was called/i;
const WINDOW = 8;

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (EXTENSIONS.has(path.extname(entry.name))) out.push(full);
  }
  return out;
}

function isAllowed(file: string, line: string): boolean {
  const norm = file.replace(/\\/g, '/');
  return ALLOW_LIST.some((a) => norm.endsWith(a.file) && line.includes(a.contains));
}

const violations: Array<{ file: string; line: number; text: string; rule: string }> = [];
let files = 0;
let lines = 0;

for (const root of ROOTS) {
  if (!fs.existsSync(root)) continue;
  for (const file of walk(root)) {
    files++;
    const rows = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    rows.forEach((text, i) => {
      lines++;
      if (DEMO_MARKERS.test(text) || isAllowed(file, text)) return;

      // A. phrase rule
      for (const re of CLAIM_PATTERNS) {
        if (re.test(text)) {
          violations.push({ file, line: i + 1, text: text.trim().slice(0, 160), rule: `phrase:${re.source}` });
          return;
        }
      }
      const jsx = text.match(JSX_BLOCKED);
      if (jsx && /\b(BLOCKED|REDACTED|INTERCEPTED)\b/.test(jsx[1])) {
        violations.push({ file, line: i + 1, text: text.trim().slice(0, 160), rule: 'jsx-text' });
        return;
      }

      // B. object-literal rule (type unions excluded)
      if (LITERAL_TYPES.test(text)) return;
      if (!LITERAL_RULE.test(text)) return;

      const from = Math.max(0, i - WINDOW);
      const to = Math.min(rows.length, i + WINDOW + 1);
      const nearby = rows.slice(from, to).join('\n');
      if (/simulated\s*:\s*true/.test(nearby)) return;
      if (DEMO_MARKERS.test(nearby)) return;
      if (isAllowedAuthEvent(file, nearby)) return;

      violations.push({ file, line: i + 1, text: text.trim().slice(0, 160), rule: 'object-literal' });
    });
  }
}

console.log(`[no-fabricated-enforcement] files=${files} lines=${lines} violations=${violations.length}`);
console.log(`[no-fabricated-enforcement] allow-list entries=${ALLOW_LIST.length}`);

if (violations.length) {
  for (const v of violations) console.error(`FAIL ${v.file}:${v.line} (${v.rule}) -> ${v.text}`);
  console.error('Seed or fallback enforcement values need `simulated: true`, a demo label, or an allow-list entry with a reason.');
  process.exit(1);
}
console.log('[no-fabricated-enforcement] PASS — no unlabelled enforcement claims or literals');
