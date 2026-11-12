// ============================================================================
// SKANDA ENTERPRISE GRC — ELECTRON MAIN PROCESS
// Path: electron/main.ts
//
// The Express server runs IN-PROCESS (not as a child process) because in a
// packaged Electron app, process.execPath is the Electron binary, not Node.
// Running the server in-process avoids needing a separate Node.js installation.
// ============================================================================

import {
  app, BrowserWindow, dialog, Menu, Tray,
  nativeImage, shell, ipcMain,
} from 'electron';
import path   from 'path';
import fs     from 'fs';
import net    from 'net';
import http   from 'http';

// ── App constants ─────────────────────────────────────────────────────────────
const IS_PACKAGED = app.isPackaged;
const IS_DEV      = !IS_PACKAGED || process.env.NODE_ENV === 'development';
const APP_VERSION = app.getVersion();

// ── User-writable data directory ──────────────────────────────────────────────
const USER_DATA   = app.getPath('userData');
const SQLITE_PATH = path.join(USER_DATA, 'skanda.sqlite');
const AUTH_STORE  = path.join(USER_DATA, 'auth_store.json');
const DATA_DIR    = path.join(USER_DATA, 'data');
const VAULT_DIR   = path.join(USER_DATA, 'evidence_vault');
const LOG_FILE    = path.join(USER_DATA, 'app.log');

// ── Paths ────────────────────────────────────────────────────────────────────
// In packaged mode:
//   app.asar                 — frontend static files (readable by express.static)
//   app.asar.unpacked/dist/  — server.cjs (spawnable / requireable)
const RES_UNPACKED = IS_PACKAGED
  ? path.join(process.resourcesPath, 'app.asar.unpacked')
  : path.join(__dirname, '..');

// ── State ────────────────────────────────────────────────────────────────────
let mainWin:    BrowserWindow | null = null;
let tray:       Tray          | null = null;
let serverPort  = 3000;
let httpServer: http.Server | null = null;

// ── Logging ───────────────────────────────────────────────────────────────────
function ensureDirs() {
  for (const d of [USER_DATA, DATA_DIR, VAULT_DIR]) {
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  }
}

function log(level: 'INFO' | 'WARN' | 'ERROR', msg: string) {
  const line = `[${new Date().toISOString()}] [${level}] ${msg}\n`;
  process.stdout.write(line);
  try { fs.appendFileSync(LOG_FILE, line); } catch { /* ignore */ }
}

// ── Database seed ─────────────────────────────────────────────────────────────
function seedDatabaseIfNeeded() {
  if (fs.existsSync(SQLITE_PATH)) return;
  const candidates = [
    path.join(process.resourcesPath ?? '', 'app', 'data', 'skanda.sqlite'),
    path.join(process.resourcesPath ?? '', 'app.asar.unpacked', 'data', 'skanda.sqlite'),
    path.join(__dirname, '..', 'data', 'skanda.sqlite'),
  ];
  for (const src of candidates) {
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, SQLITE_PATH);
      log('INFO', `Seeded database: ${src} → ${SQLITE_PATH}`);
      return;
    }
  }
}

// ── Port discovery ────────────────────────────────────────────────────────────
function findFreePort(from = 3000, to = 3100): Promise<number> {
  return new Promise((resolve, reject) => {
    let attempt = from;
    function tryPort() {
      if (attempt > to) { reject(new Error('No free port in 3000–3100')); return; }
      const srv = net.createServer();
      srv.listen(attempt, '127.0.0.1', () => {
        const p = (srv.address() as net.AddressInfo).port;
        srv.close(() => resolve(p));
      });
      srv.on('error', () => { attempt++; tryPort(); });
    }
    tryPort();
  });
}

// ── Start Express server IN-PROCESS ─────────────────────────────────────────
// We require() the server bundle directly so it runs inside the Electron
// process. This avoids spawning a child because process.execPath is the
// Electron binary, not node.exe.
function startServerInProcess(port: number): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      // Set environment variables BEFORE requiring the server so all modules
      // that read process.env at import-time get the correct values.
      process.env.NODE_ENV          = 'production';
      process.env.PORT              = String(port);
      process.env.APP_PORT          = String(port);
      process.env.SKANDA_DB_TYPE    = 'sqlite';
      process.env.SQLITE_DB_PATH    = SQLITE_PATH;
      process.env.SKANDA_AUTH_STORE = AUTH_STORE;
      process.env.DATA_DIR          = DATA_DIR;
      process.env.USER_DATA_DIR     = USER_DATA;
      process.env.ELECTRON_APP      = '1';
      process.env.SKIP_VITE_DEV     = '1';
      process.env.SKANDA_ENFORCE_AUTH = IS_DEV ? '0' : '1';

      const candidates = [
        path.join(RES_UNPACKED, 'dist', 'server.cjs'),
        path.join(__dirname, '..', 'server.cjs'),
        path.join(__dirname, '..', 'dist', 'server.cjs'),
        path.join(process.cwd(), 'dist', 'server.cjs'),
      ];
      const serverBundle = candidates.find(c => fs.existsSync(c));

      if (!serverBundle) {
        reject(new Error(`Server bundle not found. Checked:\n${candidates.join('\n')}\nRun: npm run build`));
        return;
      }

      log('INFO', `Loading server bundle: ${serverBundle}`);

      // Require the bundled server — it calls app.listen() internally
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      require(serverBundle);

      // Poll until the port is accepting connections
      const deadline = Date.now() + 30000;
      const poll = setInterval(() => {
        const sock = net.createConnection({ port, host: '127.0.0.1' });
        sock.on('connect', () => {
          sock.destroy();
          clearInterval(poll);
          log('INFO', `Server ready on port ${port}`);
          resolve();
        });
        sock.on('error', () => {
          sock.destroy();
          if (Date.now() > deadline) {
            clearInterval(poll);
            reject(new Error(`Server did not respond on port ${port} within 30s`));
          }
        });
      }, 300);

    } catch (err: any) {
      reject(new Error(`Failed to load server bundle: ${err.message}`));
    }
  });
}

// ── Splash window ──────────────────────────────────────────────────────────────
function createSplash(): BrowserWindow {
  const w = new BrowserWindow({
    width: 440, height: 260,
    frame: false, resizable: false, center: true,
    alwaysOnTop: true, backgroundColor: '#070B16',
    webPreferences: { nodeIntegration: false, contextIsolation: true },
  });
  w.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(`<!DOCTYPE html>
<html><head><meta charset="utf-8"/>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{display:flex;flex-direction:column;align-items:center;justify-content:center;
     height:100vh;background:#070B16;font-family:'Segoe UI',sans-serif;-webkit-app-region:drag}
.logo{font-size:38px;font-weight:800;letter-spacing:3px;
      background:linear-gradient(90deg,#4F7DFF,#22D3EE);
      -webkit-background-clip:text;-webkit-text-fill-color:transparent;margin-bottom:6px}
.sub{font-size:12px;color:#475569;letter-spacing:1px;margin-bottom:28px;text-transform:uppercase}
.track{width:280px;height:3px;background:#1E293B;border-radius:2px;overflow:hidden}
.bar{height:100%;background:linear-gradient(90deg,#4F7DFF,#22D3EE);border-radius:2px;
     animation:sweep 2.4s ease-in-out infinite}
@keyframes sweep{0%{width:0}60%{width:100%}100%{width:100%}}
.msg{margin-top:14px;font-size:11px;color:#334155}
.ver{position:absolute;bottom:12px;right:16px;font-size:10px;color:#1E293B}
</style></head>
<body>
<div class="logo">SKANDA</div>
<div class="sub">Enterprise GRC Platform</div>
<div class="track"><div class="bar"></div></div>
<div class="msg">Initialising secure server\u2026</div>
<div class="ver">v${APP_VERSION}</div>
</body></html>`)}`);
  return w;
}

// ── Main window ───────────────────────────────────────────────────────────────
function createMainWindow() {
  const iconIco = IS_PACKAGED
    ? path.join(process.resourcesPath, 'icon.ico')
    : path.join(__dirname, '..', 'electron', 'build', 'icon.ico');

  mainWin = new BrowserWindow({
    width: 1440, height: 900,
    minWidth: 1100, minHeight: 700,
    title: 'SKANDA GRC',
    icon: fs.existsSync(iconIco) ? iconIco : undefined,
    backgroundColor: '#070B16',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  Menu.setApplicationMenu(buildMenu());

  const url = `http://127.0.0.1:${serverPort}`;
  log('INFO', `Loading: ${url}`);
  mainWin.loadURL(url);

  mainWin.once('ready-to-show', () => {
    mainWin!.show();
    if (IS_DEV) mainWin!.webContents.openDevTools({ mode: 'detach' });
  });

  mainWin.webContents.setWindowOpenHandler(({ url: u }) => {
    if (!u.startsWith(`http://127.0.0.1:${serverPort}`)) {
      shell.openExternal(u);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  mainWin.on('closed', () => { mainWin = null; });
}

// ── App menu ──────────────────────────────────────────────────────────────────
function buildMenu(): Electron.Menu {
  return Menu.buildFromTemplate([
    {
      label: 'SKANDA GRC',
      submenu: [
        {
          label: `About SKANDA GRC v${APP_VERSION}`,
          click: () => dialog.showMessageBox({
            type: 'info', title: 'About SKANDA GRC',
            message: `SKANDA Enterprise GRC\nVersion ${APP_VERSION}`,
            detail: `Data: ${USER_DATA}\nDB: ${SQLITE_PATH}\nPort: ${serverPort}`,
            buttons: ['OK'],
          }),
        },
        { type: 'separator' },
        { label: 'Open Data Folder', click: () => shell.openPath(USER_DATA) },
        { label: 'View Log',         click: () => shell.openPath(LOG_FILE) },
        { type: 'separator' },
        { label: 'Quit', accelerator: 'Alt+F4', click: () => app.quit() },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
        ...(IS_DEV ? [{ role: 'toggleDevTools' as const }] : []),
      ],
    },
  ]);
}

// ── Tray ──────────────────────────────────────────────────────────────────────
function createTray() {
  const iconPath = IS_PACKAGED
    ? path.join(process.resourcesPath, 'tray.ico')
    : path.join(__dirname, '..', 'electron', 'build', 'tray.ico');

  const img = fs.existsSync(iconPath)
    ? nativeImage.createFromPath(iconPath)
    : nativeImage.createEmpty();

  tray = new Tray(img);
  tray.setToolTip('SKANDA GRC');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Show', click: () => { mainWin?.show(); mainWin?.focus(); } },
    { type: 'separator' },
    { label: 'Open Data Folder', click: () => shell.openPath(USER_DATA) },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]));
  tray.on('double-click', () => { mainWin?.show(); mainWin?.focus(); });
}

// ── IPC ───────────────────────────────────────────────────────────────────────
function setupIpc() {
  ipcMain.handle('get-app-info', () => ({
    version: APP_VERSION, userDataDir: USER_DATA,
    sqlitePath: SQLITE_PATH, port: serverPort, isDev: IS_DEV,
  }));
  ipcMain.handle('open-data-folder', () => shell.openPath(USER_DATA));
}

// ── Single-instance lock ──────────────────────────────────────────────────────
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWin) { if (mainWin.isMinimized()) mainWin.restore(); mainWin.focus(); }
  });
}

// ── App lifecycle ─────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  try {
    ensureDirs();
    seedDatabaseIfNeeded();
    log('INFO', `SKANDA GRC v${APP_VERSION} — userData: ${USER_DATA}`);

    const splash = createSplash();

    serverPort = await findFreePort();
    log('INFO', `Port: ${serverPort}`);

    // Start server IN-PROCESS (not as child process — Electron EXE ≠ node.exe)
    await startServerInProcess(serverPort);

    splash.close();
    setupIpc();
    createTray();
    createMainWindow();

  } catch (err: any) {
    log('ERROR', `Startup failed: ${err.message}\n${err.stack}`);
    dialog.showErrorBox(
      'SKANDA GRC — Startup Error',
      `Could not start the application:\n\n${err.message}\n\nSee log:\n${LOG_FILE}`,
    );
    app.quit();
  }
});

app.on('window-all-closed', () => { /* keep alive in tray */ });
app.on('activate', () => { if (!mainWin) createMainWindow(); });

app.on('before-quit', () => {
  log('INFO', 'Shutting down');
  tray?.destroy();
});
