// Extract executed/passed/failed/skipped counts and the runner's own verdict from a test log.
// Usage: node counts.cjs <log>  -> prints "executed\tpassed\tfailed\tskipped\tsource\tverdict"
// A count is reported only when the runner output states it; otherwise "?" (exit code is recorded separately).
const fs = require('fs');
const t = fs.readFileSync(process.argv[2], 'utf8').replace(/\x1b\[[0-9;]*m/g, '');
const last = (re) => { let m, r = null; const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'); while ((m = g.exec(t))) r = m; return r; };
let e = '?', p = '?', f = '?', s = '0', src = 'NONE';
let m;
if (/^SKIPPED:/m.test(t) && !/RESULT_JSON|PASSED:/.test(t)) { console.log(['0','0','0','SUITE','SUITE_SKIPPED',(t.match(/^SKIPPED:.*$/m)[0]).slice(0,90)].join('	')); process.exit(0); }
if ((m = last(/RESULT_JSON (\{.*\})/))) { const j = JSON.parse(m[1]); e = j.total; p = j.passed; f = j.failed; s = j.skipped ?? 0; src = 'RESULT_JSON'; }
else if ((m = last(/^\s*Tests\s+(.*)\((\d+)\)\s*$/m))) { const body = m[1]; e = +m[2];
  p = +((body.match(/(\d+) passed/) || [0, 0])[1]); f = +((body.match(/(\d+) failed/) || [0, 0])[1]); s = +((body.match(/(\d+) skipped/) || [0, 0])[1]) + +((body.match(/(\d+) todo/) || [0, 0])[1]); src = 'VITEST'; }
else if ((m = last(/^(?:# |ℹ )tests (\d+)/m))) { e = +m[1]; p = +(last(/^(?:# |ℹ )pass (\d+)/m) || [0, 0])[1]; f = +(last(/^(?:# |ℹ )fail (\d+)/m) || [0, 0])[1];
  s = +(last(/^(?:# |ℹ )skipped (\d+)/m) || [0, 0])[1] + +(last(/^(?:# |ℹ )todo (\d+)/m) || [0, 0])[1]; src = 'NODE_TEST'; }
else if ((m = last(/^\s*PASSED:\s*(\d+)\s*$/m)) && last(/^\s*FAILED:\s*(\d+)\s*$/m)) { p = +m[1]; f = +last(/^\s*FAILED:\s*(\d+)\s*$/m)[1]; e = p + f; src = 'PASSED_FAILED'; }
else if ((m = last(/^\s*Passed:\s*(\d+)\s*$/m)) && last(/^\s*Failed:\s*(\d+)\s*$/m)) { p = +m[1]; f = +last(/^\s*Failed:\s*(\d+)\s*$/m)[1]; e = p + f; src = 'Passed_Failed'; }
else if ((m = last(/TOTAL ASSERTIONS PASSED:\s*(\d+)/)) && last(/TOTAL ASSERTIONS FAILED:\s*(\d+)/)) { p = +m[1]; f = +last(/TOTAL ASSERTIONS FAILED:\s*(\d+)/)[1]; e = p + f; src = 'TOTAL_ASSERTIONS'; }
else if ((m = last(/(\d+) passed, (\d+) failed\s*$/m))) { p = +m[1]; f = +m[2]; e = p + f; src = 'n_passed_m_failed'; }
else if ((m = last(/Results:\s*(\d+) Passed,\s*(\d+) Failed/))) { p = +m[1]; f = +m[2]; e = p + f; src = 'Results_line'; }
else if ((m = last(/(\d+)\s*\/\s*(\d+) (?:ASSERTIONS |TESTS |assertions)/i)) || (m = last(/ALL (\d+)\/(\d+) TESTS PASSED/))) { p = +m[1]; e = +m[2]; f = e - p; src = 'n_of_m'; }
else if ((m = last(/ALL (\d+) [A-Z ]*TESTS PASSED/))) { p = +m[1]; e = p; f = 0; src = 'ALL_n_PASSED'; }
else { const ps = (t.match(/^\s*(✓ PASS|PASS )/gm) || []).length, fs_ = (t.match(/^\s*(✗ FAIL|FAIL )/gm) || []).length;
  if (ps + fs_ > 0) { p = ps; f = fs_; e = ps + fs_; src = 'LINE_COUNT'; } }
const vm = last(/^.*\b(PASS(?:ED)?|FAIL(?:ED)?)\b.*$/m);
const verdict = (last(/^.*(?:FINAL RESULT|STATUS:|ALL .*PASSED|All .* passed|PASS —|FAIL —|passed, \d+ failed|Test Files).*$/m) || vm || [''])[0].trim().slice(0, 90).replace(/\t/g, ' ');
console.log([e, p, f, s, src, verdict].join('\t'));
