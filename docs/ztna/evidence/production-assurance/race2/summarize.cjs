const rows = require('fs').readFileSync(process.argv[2], 'utf8').trim().split('\n').map(l => JSON.parse(l));
const s = k => rows.map(r => (r.check ? r.check[k] : 'NULL'));
console.log(JSON.stringify({
  reps: rows.length, scenario: rows[0]?.scenario, procs: rows[0]?.procs, inner: rows[0]?.inner,
  explainDupKeys: s('explainKeysWithDuplicateLedger'), orphanExplainLedger: s('orphanExplainLedgerEntries'), builtWithoutLedger: s('builtWithoutLedger'),
  multiBuilt: s('decisionsWithMultipleBuilt'), built: s('explanationsBuilt'), decisions: s('decisions'),
  replayRows: s('replayRows'), replayLedger: s('replayLedgerEntries'), orphanReplayLedger: s('orphanReplayLedgerEntries'),
  chainValid: s('chainValid'), crossTenant: s('crossTenantRefs'),
}));
