/**
 * Gate 3b-1 (G-18) — no prompt, transcript or completion content in logs.
 *
 * Static scan of the AI-path files. A console.* / logger.* call is a violation
 * when its statement carries request body, prompt, messages, contents,
 * transcript or completion values. Error type, status code, model name and
 * request id remain allowed.
 */
import fs from 'node:fs';

const AI_PATH_FILES = [
  'server.ts',
  'server/geminiAiChatRoutes.ts',
  'server/policyGenerationRoutes.ts',
  'server/meetingAiScopeRoutes.ts',
  'server/complianceNewsTickerRoutes.ts',
  'server/lib/aiResponseCache.ts',
  'server/middleware/aiAccess.ts',
];

const LOG_CALL = /\b(?:console\.(?:log|info|warn|error|debug|trace)|logger\.(?:info|warn|error|debug|trace))\s*\(/;

/** Values that must never reach a log line. */
const CONTENT_PATTERNS: Array<{ name: string; re: RegExp }> = [
  { name: 'request body', re: /\breq\.body\b|\bbody\s*[,)]/ },
  { name: 'prompt', re: /\bprompt\b|\bprompts\b/ },
  { name: 'messages', re: /\bmessages\b/ },
  { name: 'contents', re: /\bcontents\b/ },
  { name: 'transcript', re: /\btranscript\w*\b/ },
  { name: 'completion', re: /\bcompletion\w*\b/ },
  { name: 'generated text', re: /\bresponseText\b|\baiResponse\b|\bgeminiResult\b|\bdocumentText\b/ },
  { name: 'user query', re: /\buserQuery\b|\bcustomQuery\b/ },
];

const MAX_STATEMENT_LINES = 6;
const violations: Array<{ file: string; line: number; rule: string; text: string }> = [];
let scannedFiles = 0;
let scannedLogCalls = 0;

for (const file of AI_PATH_FILES) {
  if (!fs.existsSync(file)) {
    violations.push({ file, line: 0, rule: 'missing-file', text: 'AI-path file not found' });
    continue;
  }
  scannedFiles++;
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (!LOG_CALL.test(lines[i])) continue;
    scannedLogCalls++;
    // Only the log call's own argument list: stop as soon as the parentheses balance.
    let statement = '';
    let depth = 0;
    for (let j = i; j < Math.min(lines.length, i + MAX_STATEMENT_LINES); j++) {
      statement += ' ' + lines[j];
      for (const ch of lines[j]) {
        if (ch === '(') depth++;
        else if (ch === ')') depth--;
      }
      if (depth <= 0) break;
    }
    for (const rule of CONTENT_PATTERNS) {
      if (rule.re.test(statement)) {
        violations.push({ file, line: i + 1, rule: rule.name, text: lines[i].trim().slice(0, 160) });
      }
    }
  }
}

console.log(`[no-ai-content-in-logs] files=${scannedFiles} logCalls=${scannedLogCalls} violations=${violations.length}`);

if (violations.length) {
  for (const v of violations) {
    console.error(`FAIL ${v.file}:${v.line} (${v.rule}) -> ${v.text}`);
  }
  console.error('AI-path log calls must log error type, status, model or request id — never prompt, transcript or completion content.');
  process.exit(1);
}
console.log('[no-ai-content-in-logs] PASS — no prompt, transcript or completion content in AI-path logs');
