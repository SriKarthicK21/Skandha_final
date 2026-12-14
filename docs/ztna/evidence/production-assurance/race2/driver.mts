import { TREE } from './common.mts';
const m = await import(TREE + '/server/db/sqliteManager.ts');
console.log(JSON.stringify(m.getSqliteDriverInfo()));
process.exit(0);
