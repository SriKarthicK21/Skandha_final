// ============================================================================
// BROWSER STUB FOR `node:sqlite`
// Path: src/lib/nodeStubs/sqlite.ts
//
// `node:sqlite` is a Node 22+ built-in dependency.
// This stub prevents Vite bundling crashes if client-side code traverses
// modules that mention SQLite.
// ============================================================================

function browserOnlyError(detail: string): never {
  throw new Error(
    `[SKANDA] SQLite ("node:sqlite") cannot run in a browser. Attempted use: ${detail}. ` +
      'Database access belongs to the Express server (server.ts); browser code must call the /api endpoints instead.'
  );
}

export class DatabaseSync {
  constructor(_path?: string, _options?: unknown) {
    browserOnlyError('new DatabaseSync(...)');
  }
  exec(_sql: string): void {
    browserOnlyError('DatabaseSync.exec');
  }
  prepare(_sql: string): unknown {
    browserOnlyError('DatabaseSync.prepare');
  }
  close(): void {
    browserOnlyError('DatabaseSync.close');
  }
}

export class StatementSync {
  all(..._args: unknown[]): unknown[] {
    browserOnlyError('StatementSync.all');
  }
  get(..._args: unknown[]): unknown {
    browserOnlyError('StatementSync.get');
  }
  run(..._args: unknown[]): unknown {
    browserOnlyError('StatementSync.run');
  }
}

const sqliteStub = {
  DatabaseSync,
  StatementSync
};

export default sqliteStub;
