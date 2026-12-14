// Phase 0 v3 database-isolation probe. Loaded ONLY in disposable environments via NODE_OPTIONS="--import <this file>".
// Records every SQLite open (better-sqlite3 and node:sqlite) with pid/ppid/argv and, at exit, PRAGMA database_list for each
// connection still open. Writes JSONL to $P0_PROBE_DIR/<pid>.jsonl. Paths inside the real repository are flagged ALERT.
// It never opens a database itself and never alters application behaviour (constructors are passed through unchanged).
import { createRequire, syncBuiltinESMExports } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const dir = process.env.P0_PROBE_DIR;
if (dir) {
  const out = path.join(dir, `${process.pid}.jsonl`);
  const REAL = /Downloads[\\/]+Skandha/i;
  const write = (o) => { try { fs.appendFileSync(out, JSON.stringify({ t: new Date().toISOString(), pid: process.pid, ppid: process.ppid, ...o }) + '\n'); } catch {} };
  const argv = process.argv.slice(1, 3).map((a) => String(a).slice(-120));
  write({ ev: 'start', argv, cwd: process.cwd(), node: process.version });
  const live = [];
  const rec = (driver, filename, db) => {
    const f = filename === undefined ? '(default)' : String(filename);
    const abs = f === ':memory:' || f === '' || f === '(default)' ? f : path.resolve(f);
    write({ ev: 'open', driver, file: abs, alert: REAL.test(abs) ? 'REAL_REPO_PATH' : undefined });
    if (db) live.push({ driver, db });
  };
  const req = createRequire(path.join(process.cwd(), 'package.json'));
  // better-sqlite3 (CJS): replace the cached export so both require() and ESM import see the wrapper
  try {
    const id = req.resolve('better-sqlite3');
    const Orig = req('better-sqlite3');
    function Wrapped(...args) { // forward exactly the arguments given (no added undefined)
      const db = new Orig(...args);
      rec('better-sqlite3', args[0], db);
      return db;
    }
    Object.setPrototypeOf(Wrapped, Orig); Wrapped.prototype = Orig.prototype;
    for (const k of Object.getOwnPropertyNames(Orig)) { if (!(k in Wrapped)) { try { Wrapped[k] = Orig[k]; } catch {} } }
    req.cache[id].exports = Wrapped;
  } catch (e) { write({ ev: 'note', msg: 'better-sqlite3 not wrapped: ' + String(e && e.code || e).slice(0, 80) }); }
  // node:sqlite (builtin)
  try {
    const sq = req('node:sqlite');
    const OrigS = sq.DatabaseSync;
    class DatabaseSync extends OrigS { constructor(...args) { super(...args); rec('node:sqlite', args[0], this); } } // forward exactly the arguments given
    sq.DatabaseSync = DatabaseSync; syncBuiltinESMExports();
  } catch (e) { write({ ev: 'note', msg: 'node:sqlite not wrapped: ' + String(e && e.code || e).slice(0, 80) }); }
  process.on('exit', (code) => {
    for (const { driver, db } of live) {
      let list;
      try { list = driver === 'better-sqlite3' ? db.pragma('database_list') : db.prepare('PRAGMA database_list').all(); } catch (e) { list = 'closed'; }
      if (Array.isArray(list)) list = list.map((r) => ({ name: r.name, file: r.file, alert: REAL.test(String(r.file || '')) ? 'REAL_REPO_PATH' : undefined }));
      write({ ev: 'database_list', driver, list });
    }
    write({ ev: 'exit', code });
  });
}
