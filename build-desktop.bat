@echo off
REM ============================================================
REM  SKANDA GRC — Desktop Build Script
REM  Double-click this file or run from Command Prompt.
REM  Prerequisites: Node.js 20+ installed and in PATH.
REM ============================================================

title SKANDA GRC — Desktop Build

echo.
echo  ╔═══════════════════════════════════════╗
echo  ║   SKANDA GRC — Desktop Build          ║
echo  ║   Electron + SQLite .exe packager      ║
echo  ╚═══════════════════════════════════════╝
echo.

REM ── Check Node.js ──────────────────────────────────────────
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo  ERROR: Node.js is not installed or not in PATH.
    echo  Download from: https://nodejs.org
    pause
    exit /b 1
)
for /f "tokens=*" %%v in ('node --version') do set NODE_VER=%%v
echo  Node.js %NODE_VER% found
echo.

REM ── Install npm deps (including electron + electron-builder) 
echo  [1/5] Installing dependencies...
call npm install --legacy-peer-deps
if %ERRORLEVEL% neq 0 (
    echo  ERROR: npm install failed. Check your internet connection.
    pause
    exit /b 1
)
echo  ✓ Dependencies installed
echo.

REM ── Generate app icons ──────────────────────────────────────
echo  [2/5] Generating app icons...
node electron\make-icons.cjs
if %ERRORLEVEL% neq 0 (
    echo  WARNING: Icon generation failed ^(non-fatal^). Using default icon.
)
echo  ✓ Icons ready
echo.

REM ── Build Vite frontend ─────────────────────────────────────
echo  [3/5] Building React frontend (Vite)...
call node --max-old-space-size=8192 node_modules\vite\bin\vite.js build
if %ERRORLEVEL% neq 0 (
    echo  ERROR: Vite build failed.
    pause
    exit /b 1
)
echo  ✓ Frontend built → dist/
echo.

REM ── Bundle Express server ────────────────────────────────────
echo  [4/5] Bundling Express server (esbuild)...
call node_modules\.bin\esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs
if %ERRORLEVEL% neq 0 (
    echo  ERROR: Server bundle failed.
    pause
    exit /b 1
)
REM Compile Electron main + preload
node electron\build-electron.mjs
if %ERRORLEVEL% neq 0 (
    echo  ERROR: Electron main build failed.
    pause
    exit /b 1
)
echo  ✓ Server + Electron bundled → dist/
echo.

REM ── Package with electron-builder ────────────────────────────
echo  [5/5] Packaging Windows installer + portable EXE...
call node_modules\.bin\electron-builder --win --x64 --config electron-builder.json
if %ERRORLEVEL% neq 0 (
    echo  ERROR: electron-builder failed.
    pause
    exit /b 1
)
echo.
echo  ╔════════════════════════════════════════════════════════╗
echo  ║   BUILD COMPLETE!                                       ║
echo  ║                                                         ║
echo  ║   Output files are in the  release\  folder:           ║
echo  ║                                                         ║
echo  ║   • SKANDA GRC-1.0.0-Setup.exe   (NSIS installer)      ║
echo  ║   • SKANDA-GRC-Portable-1.0.0.exe (portable .exe)      ║
echo  ╚════════════════════════════════════════════════════════╝
echo.

start explorer release
pause
