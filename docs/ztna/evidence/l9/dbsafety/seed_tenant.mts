// Initialises a disposable DB through the platform's normal start-up (sqliteManager), then optionally
// enables ZTNA for one SYNTHETIC tenant. Uses the working-tree COPY's code. Path override proven first.
const W = 'file:///' + process.env.Z7P_WTCOPY!.replace(/\\/g, '/');
const p = process.env.SQLITE_DB_PATH || '';
if (!p || /Downloads[\\/]Skandha/i.test(p)) { console.error('ABORT'); process.exit(3); }
const { sqliteManager } = await import(W + '/server/db/sqliteManager.ts');
console.log('target_is_disposable=' + (String((sqliteManager as any).dbPath) === p));
if (process.env.Z7P_ENABLE_ZTNA === '1') {
  const { ztnaFeatureFlagService } = await import(W + '/server/services/ztna/ZtnaFeatureFlagService.ts');
  ztnaFeatureFlagService.updateFlags('tenant-dbsafety-synthetic', { enabled: true }, { userId: 'synthetic-admin', email: 'synthetic@invalid' });
  console.log('ztna tenant enabled');
}
process.exit(0);
