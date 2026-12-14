// Read-only schema + row-count snapshot of a DISPOSABLE database (refuses any path inside the repository).
import { DatabaseSync } from 'node:sqlite';
import crypto from 'crypto';
const p = process.argv[2];
if (!p || /Downloads[\\/]Skandha/i.test(p)) { console.error('ABORT: not a disposable path'); process.exit(3); }
const db = new DatabaseSync(p, { readOnly: true });
const objs = db.prepare("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name").all();
const tables = objs.filter(o => o.type === 'table').map(o => o.name);
const cols = {}; const counts = {};
for (const t of tables) {
  cols[t] = db.prepare(`SELECT name, type FROM pragma_table_xinfo('${t.replace(/'/g, "''")}')`).all().map(c => `${c.name}:${c.type}`);
  counts[t] = Number(db.prepare(`SELECT COUNT(*) c FROM "${t.replace(/"/g, '""')}"`).get().c);
}
const out = { objects: objs.map(o => `${o.type}:${o.name}`), cols, counts, schemaHash: crypto.createHash('sha256').update(JSON.stringify(objs.map(o => [o.type, o.name, o.sql]))).digest('hex') };
console.log(JSON.stringify(out));
