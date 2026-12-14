// Child process for tests/ztna-schema-guard.test.ts. Deliberately does NOT import tests/ztna/env.ts:
// each scenario controls its own environment before any database module is loaded.
const action = process.env.GUARD_ACTION || '';
const out: Record<string, unknown> = { action };
const dbPath = process.env.SQLITE_DB_PATH || '';
if (/Downloads[\\/]Skandha[\\/]data/i.test(dbPath)) { console.error('ABORT: repository database path'); process.exit(3); }
async function attempt(label: string, fn: () => unknown | Promise<unknown>) {
  try { await fn(); out[label] = 'OK'; }
  catch (e: any) { out[label] = `ERR:${e?.code || 'ERROR'}`; out[`${label}Message`] = String(e?.message || '').slice(0, 300); }
}
try {
  const { sqliteManager, isSqliteBackendAvailable } = await import('../../server/db/sqliteManager.js');
  out.sqliteAvailable = isSqliteBackendAvailable();
  out.resolvedDbPath = String((sqliteManager as any).dbPath || '');
  if (action === 'platform-init') {
    // platform start-up only (sqliteManager constructor runs the platform's own runner)
  } else if (action === 'ztna-ops') {
    const { ztnaFeatureFlagService } = await import('../../server/services/ztna/ZtnaFeatureFlagService.js');
    const { ztnaDecisionRepository } = await import('../../server/repositories/ZtnaDecisionRepository.js');
    await attempt('ztnaBase', () => ztnaFeatureFlagService.updateFlags('tenant-guard-synthetic', { enabled: true }, { userId: 'synthetic-admin', email: 'synthetic@invalid' }));
    await attempt('item7', () => ztnaDecisionRepository.ensureSchema());
  } else if (action === 'jobs') {
    const jobs = await import('../../server/services/ztna/ZtnaBackgroundJobs.js');
    await import('../../server/ztnaRoutes.js'); // module load calls startZtnaBackgroundJobs() exactly as server.ts does
    out.jobsStartedAtModuleLoad = jobs.ztnaBackgroundJobsStarted();
    const r = await jobs.runZtnaJobsOnce(); // one tick, whatever the start-up decision was
    out.tick = r;
  }
} catch (e: any) {
  out.fatal = `${e?.code || 'ERROR'}: ${String(e?.message || '').slice(0, 200)}`;
}
console.log('CHILD_RESULT ' + JSON.stringify(out));
process.exit(0);
export {};
