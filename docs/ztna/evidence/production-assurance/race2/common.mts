// Shared guard + tree selection for the ledger race harness. SYNTHETIC data, disposable DB only.
export const TREE = 'file:///C:/Users/karthikeyan.j/AppData/Local/Temp/claude/f6f36b70257a32ec/952cde1d-0f0f-4a40-9092-300b99762d6a/scratchpad/' + (process.env.Z7P_TREE || 'wt');
const p = process.env.SQLITE_DB_PATH || '';
if (!p || /Downloads[\\/]Skandha/i.test(p)) { console.error('ABORT: SQLITE_DB_PATH not disposable'); process.exit(3); }
export const T = process.env.Z7P_TENANT!;
