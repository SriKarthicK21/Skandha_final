// ============================================================================
// SKANDA DESKTOP: ELECTRON-AWARE SQLITE CONFIGURATION
// Path: electron/sqlite-desktop.ts
//
// When running inside Electron, the SQLite database path is resolved from
// environment variables set by the Electron main process (USER_DATA_DIR,
// SQLITE_DB_PATH). This module patches the default SqliteManager path
// resolution before any other module imports it.
//
// The server.ts entry point imports this at the top when ELECTRON_APP=1.
// ============================================================================

import path from 'path';
import fs from 'fs';

export function configureDesktopPaths() {
  const isElectron = process.env.ELECTRON_APP === '1';
  if (!isElectron) return;

  const userDataDir = process.env.USER_DATA_DIR;
  if (!userDataDir) {
    console.warn('[desktop] USER_DATA_DIR not set — using default data/ directory');
    return;
  }

  // Ensure all required directories exist
  const dirs = [
    userDataDir,
    path.join(userDataDir, 'data'),
    path.join(userDataDir, 'evidence_vault'),
  ];
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  // Override environment variables so all services pick up the correct paths
  process.env.SQLITE_DB_PATH   = process.env.SQLITE_DB_PATH   || path.join(userDataDir, 'skanda.sqlite');
  process.env.SKANDA_AUTH_STORE = process.env.SKANDA_AUTH_STORE || path.join(userDataDir, 'auth_store.json');
  process.env.DATA_DIR          = process.env.DATA_DIR          || path.join(userDataDir, 'data');

  // Copy seed database if first run (database doesn't exist yet)
  const dbPath = process.env.SQLITE_DB_PATH;
  if (!fs.existsSync(dbPath)) {
    // Try to seed from the bundled template database
    const seedPaths = [
      path.join(process.resourcesPath ?? '', 'app', 'data', 'skanda.sqlite'),
      path.join(process.cwd(), 'data', 'skanda.sqlite'),
    ];
    for (const seedPath of seedPaths) {
      if (fs.existsSync(seedPath)) {
        fs.copyFileSync(seedPath, dbPath);
        console.log(`[desktop] Seeded database from ${seedPath} → ${dbPath}`);
        break;
      }
    }
  }

  console.log(`[desktop] SQLite path: ${process.env.SQLITE_DB_PATH}`);
  console.log(`[desktop] Auth store:  ${process.env.SKANDA_AUTH_STORE}`);
}
