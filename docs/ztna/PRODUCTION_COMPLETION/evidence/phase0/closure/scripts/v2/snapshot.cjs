// Read-only schema snapshot of a DISPOSABLE SQLite database: sqlite_master + PRAGMA table_xinfo per table.
// Usage: node snapshot.cjs <betterSqlite3Dir> <dbPath> <out.json>
const [bs, db, out] = process.argv.slice(2);
if (/Downloads[\\/]Skandha/i.test(db)) { console.error('ABORT: real repo path'); process.exit(3); }
const fs = require('fs');
if (!fs.existsSync(db)) { fs.writeFileSync(out, JSON.stringify({ db, exists: false })); console.log('no db file'); process.exit(0); }
const Database = require(bs);
const d = new Database(db, { readonly: true, fileMustExist: true });
const objs = d.prepare("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name").all();
const cols = {};
for (const o of objs.filter((o) => o.type === 'table')) cols[o.name] = d.prepare(`PRAGMA table_xinfo("${o.name.replace(/"/g, '""')}")`).all().map((c) => `${c.name}:${c.type}:${c.notnull}:${c.pk}:${c.hidden}`);
d.close();
const summary = objs.reduce((a, o) => (a[o.type] = (a[o.type] || 0) + 1, a), {});
fs.writeFileSync(out, JSON.stringify({ db, exists: true, summary, objects: objs.map((o) => ({ type: o.type, name: o.name, tbl: o.tbl_name })), columns: cols }, null, 1));
console.log(JSON.stringify(summary));
