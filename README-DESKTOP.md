# SKANDA GRC — Desktop (.exe) Build Guide

This guide explains how to build the SKANDA Enterprise GRC platform as a
standalone Windows `.exe` installer or portable executable.

---

## Prerequisites

| Requirement | Version | Notes |
|---|---|---|
| Node.js | ≥ 20.x | https://nodejs.org |
| npm / bun | latest | package manager |
| Windows | 10/11 x64 | for building Windows targets |

---

## Step 1 — Install dependencies (first time only)

```bash
npm install
```

This installs:
- `electron` — Chromium-based desktop runtime
- `electron-builder` — cross-platform packager / NSIS installer generator
- All existing app dependencies

---

## Step 2 — Generate app icons (first time only)

```bash
node electron/generate-icons.mjs
```

This creates `electron/build/icon.ico` and `electron/build/tray.ico` from
the built-in SVG shield logo.

---

## Step 3 — Build the app

```bash
npm run electron:build
```

This runs three steps:
1. `vite build` — builds the React frontend into `dist/`
2. `esbuild server.ts` — bundles the Express server into `dist/server.cjs`
3. `node electron/build-electron.mjs` — compiles `electron/main.ts` and
   `electron/preload.ts` into `dist/electron/`

---

## Step 4 — Package as installer

### Full NSIS Installer + Portable EXE

```bash
npm run electron:dist
```

Output in `release/`:
```
release/
  SKANDA GRC Setup 1.0.0.exe       ← full NSIS installer (recommended)
  SKANDA-GRC-Portable-1.0.0.exe    ← standalone portable EXE
```

### Portable EXE only (faster)

```bash
npm run electron:dist:portable
```

---

## Step 5 — Test locally without packaging

```bash
npm run electron:dev
```

Opens Electron pointing at the built app (not live Vite HMR).

---

## Data Storage

When installed, all user data lives in:

```
%APPDATA%\skanda-grc\
  skanda.sqlite          ← SQLite database (all GRC data)
  auth_store.json        ← User accounts & sessions
  data\                  ← Persistence snapshots
  evidence_vault\        ← Uploaded evidence files
  app.log                ← Application log
```

- Data survives app updates automatically.
- Uninstalling does **not** delete user data (by design — deselectable in installer).
- The database path is shown in `About → About SKANDA GRC`.

---

## Architecture

```
SKANDA GRC Desktop
├── Electron Main Process (electron/main.ts)
│   ├── Spawns Express server as a child process on a free port (default 3000)
│   ├── Creates BrowserWindow pointing to http://127.0.0.1:<port>
│   └── Shows splash screen while server boots
│
├── Express Backend (server.ts / dist/server.cjs)
│   ├── Serves Vite-built React frontend from dist/
│   ├── SQLite DB at %APPDATA%\skanda-grc\skanda.sqlite
│   └── All API routes: /api/v1/...
│
└── React Frontend (dist/index.html + JS chunks)
    └── Loaded in BrowserWindow as a normal web page
```

The React frontend communicates with the backend via standard `fetch()` calls
to `http://127.0.0.1:<port>/api/...` — exactly like a browser would.

---

## Troubleshooting

| Problem | Solution |
|---|---|
| Blank white screen on startup | Check `%APPDATA%\skanda-grc\app.log` for errors |
| Port 3000 already in use | App automatically finds a free port (3000–3100) |
| `electron` command not found | Run `npm install` first |
| Icons missing | Run `node electron/generate-icons.mjs` |
| Build fails on `node:sqlite` | Ensure Node.js ≥ 20 (built-in SQLite) |

---

## Quick Reference

```bash
# Full build + installer
npm install && node electron/generate-icons.mjs && npm run electron:dist

# Quick dev run
npm run electron:dev

# Portable EXE only
npm run electron:dist:portable
```
