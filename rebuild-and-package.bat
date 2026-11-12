@echo off
REM ============================================================
REM  SKANDA GRC — Full Clean Rebuild + Package EXE
REM  Run this from the project root in Command Prompt.
REM  Requires: Node.js 20+ installed
REM ============================================================

title SKANDA GRC — Clean Rebuild & Package
cd /d "%~dp0"

REM ── Auto-elevate to Administrator (needed for symlink creation) ──
net session >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo  Requesting Administrator privileges for packaging...
    powershell -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

REM ── Disable code signing (we're building an unsigned app) ────────
set CSC_IDENTITY_AUTO_DISCOVERY=false
set CSC_LINK=
set WIN_CSC_LINK=

echo.
echo  ================================================================
echo    SKANDA GRC — Full Clean Rebuild and Windows EXE Packaging
echo    (Running as Administrator)
echo  ================================================================
echo.

REM ── Step 0: Nuclear clean — remove everything for a guaranteed clean state ──
echo  [0/7] Full clean (removing node_modules + cache for a guaranteed fix)...
if exist node_modules\.vite rmdir /s /q node_modules\.vite 2>nul
if exist dist rmdir /s /q dist 2>nul
if exist release rmdir /s /q release 2>nul
if exist package-lock.json del /f /q package-lock.json 2>nul
if exist node_modules rmdir /s /q node_modules 2>nul
echo  ✓ Everything cleaned — starting fresh
echo.

REM ── Step 1: Clean npm install from scratch ───────────────────────
echo  [1/7] Installing all dependencies from scratch (may take 2-5 minutes)...
call npm install --legacy-peer-deps
if %ERRORLEVEL% neq 0 (
    echo  ERROR: npm install failed. Check your internet connection and try again.
    pause
    exit /b 1
)
echo  ✓ All dependencies installed fresh
echo.

REM ── Step 2: Generate app icons ─────────────────────────────────
echo  [2/7] Generating app icons...
node electron\make-icons.cjs 2>nul
if %ERRORLEVEL% neq 0 (
    echo  WARNING: Icon generation skipped (non-fatal)
)
echo  ✓ Icons ready
echo.

REM ── Step 3: Build React frontend (Vite) ────────────────────────
echo  [3/7] Building React frontend...
call node --max-old-space-size=8192 node_modules\vite\bin\vite.js build
if %ERRORLEVEL% neq 0 (
    echo  ERROR: Vite build failed.
    pause
    exit /b 1
)
echo  ✓ Frontend built to dist\
echo.

REM ── Step 4: Bundle Express server ──────────────────────────────
echo  [4/7] Bundling Express server...
call node --max-old-space-size=8192 node_modules\esbuild\bin\esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs
if %ERRORLEVEL% neq 0 (
    echo  ERROR: Server bundle failed.
    pause
    exit /b 1
)
echo  ✓ Server bundled to dist\server.cjs
echo.

REM ── Step 5: Compile Electron main process ──────────────────────
echo  [5/7] Compiling Electron main + preload...
node electron\build-electron.mjs
if %ERRORLEVEL% neq 0 (
    echo  ERROR: Electron build failed.
    pause
    exit /b 1
)
echo  ✓ Electron compiled to dist\electron\
echo.

REM ── Step 6: Package Windows installer + portable EXE ────────────
echo  [6/7] Packaging Windows installer and portable EXE...
if exist node_modules\.bin\electron-builder.cmd (
    call node_modules\.bin\electron-builder --win --x64 --config electron-builder.json
) else (
    call npx --yes electron-builder --win --x64 --config electron-builder.json
)
if %ERRORLEVEL% neq 0 (
    echo  ERROR: electron-builder failed.
    echo  Try running manually: npx electron-builder --win --x64
    pause
    exit /b 1
)
echo  ✓ Packaging complete
echo.

REM ── Step 7: Done ────────────────────────────────────────────────
echo  ================================================================
echo    BUILD COMPLETE!
echo.
echo    Output files in the release\ folder:
echo.
echo    * SKANDA GRC-1.0.0-Setup.exe        (NSIS installer)
echo    * SKANDA-GRC-Portable-1.0.0.exe      (portable EXE)
echo.
echo    The installer creates desktop and start menu shortcuts.
echo    The portable EXE runs without installation.
echo.
echo    User data is stored in %%APPDATA%%\SKANDA GRC\
echo  ================================================================
echo.

start explorer release
pause
