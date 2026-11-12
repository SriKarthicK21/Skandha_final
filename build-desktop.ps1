
#Requires -Version 5.1
<#
.SYNOPSIS
    SKANDA GRC - Desktop Build Script
.DESCRIPTION
    Builds the Electron installer and portable executable.
    Pipeline:
      1. Install dependencies
      2. Generate application icons
      3. Build React frontend using Vite
      4. Bundle Express server using esbuild
      5. Compile Electron main process and preload
      6. Package using electron-builder
#>

[CmdletBinding()]
param(
    [switch]$PortableOnly, # Build portable EXE only
    [switch]$SkipInstall,  # Skip npm install
    [switch]$SkipIcons     # Skip icon generation
)

$ErrorActionPreference = 'Stop'
Set-Location -Path $PSScriptRoot

try {
    $Host.UI.RawUI.WindowTitle = 'SKANDA GRC - Desktop Build'
} catch {
    # Window title is optional in non-interactive PowerShell sessions.
}

function Write-Step {
    param(
        [Parameter(Mandatory = $true)]
        [int]$Number,

        [Parameter(Mandatory = $true)]
        [string]$Message
    )

    Write-Host ""
    Write-Host "  [$Number/5] $Message" -ForegroundColor Cyan
}

function Assert-Success {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Message
    )

    if ($LASTEXITCODE -ne 0) {
        Write-Host "  FAILED: $Message" -ForegroundColor Red
        exit 1
    }

    Write-Host "  OK: $Message" -ForegroundColor Green
}

function Invoke-NativeCommand {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Command,

        [string[]]$Arguments = @(),

        [Parameter(Mandatory = $true)]
        [string]$Description
    )

    & $Command @Arguments
    Assert-Success $Description
}

# ---------------------------------------------------------------
# Banner
# ---------------------------------------------------------------

Write-Host ""
Write-Host "  ==============================================" -ForegroundColor Blue
Write-Host "       SKANDA GRC - Desktop Build (.exe)" -ForegroundColor Blue
Write-Host "  ==============================================" -ForegroundColor Blue
Write-Host ""

# ---------------------------------------------------------------
# Check prerequisites
# ---------------------------------------------------------------

Write-Host "  Checking prerequisites..." -ForegroundColor Cyan

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "  ERROR: Node.js is not installed." -ForegroundColor Red
    Write-Host "  Install Node.js LTS from https://nodejs.org/" -ForegroundColor Yellow
    exit 1
}

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host "  ERROR: npm is not available in PATH." -ForegroundColor Red
    exit 1
}

$nodeVer = node --version
if ($LASTEXITCODE -ne 0) {
    Write-Host "  ERROR: Unable to determine Node.js version." -ForegroundColor Red
    exit 1
}

$npmVer = npm --version
if ($LASTEXITCODE -ne 0) {
    Write-Host "  ERROR: Unable to determine npm version." -ForegroundColor Red
    exit 1
}

Write-Host "  Node.js: $nodeVer" -ForegroundColor Gray
Write-Host "  npm:     $npmVer" -ForegroundColor Gray
Write-Host "  Project: $PSScriptRoot" -ForegroundColor Gray

if (-not (Test-Path ".\package.json")) {
    Write-Host "  ERROR: package.json was not found in the project root." -ForegroundColor Red
    exit 1
}

# ---------------------------------------------------------------
# 1. Install dependencies
# ---------------------------------------------------------------

Write-Step 1 "Installing project dependencies..."

if (-not $SkipInstall) {
    Invoke-NativeCommand `
        -Command "npm" `
        -Arguments @("install", "--legacy-peer-deps") `
        -Description "npm install"
} else {
    Write-Host "  Skipped dependency installation." -ForegroundColor Yellow
}

# ---------------------------------------------------------------
# Verify required build tools
# ---------------------------------------------------------------

$vite = Join-Path $PSScriptRoot "node_modules\.bin\vite.cmd"
$esbuild = Join-Path $PSScriptRoot "node_modules\.bin\esbuild.cmd"
$electronBuilder = Join-Path $PSScriptRoot "node_modules\.bin\electron-builder.cmd"

# Node.js binary paths (for running with increased memory)
$nodeExe = "node"
$viteJs  = Join-Path $PSScriptRoot "node_modules\vite\bin\vite.js"

$requiredFiles = @(
    ".\electron\make-icons.cjs",
    ".\electron\build-electron.mjs",
    ".\electron-builder.json",
    ".\server.ts"
)

foreach ($file in $requiredFiles) {
    if (-not (Test-Path $file)) {
        Write-Host "  ERROR: Required project file not found: $file" -ForegroundColor Red
        exit 1
    }
}

if (-not $SkipInstall) {
    # Dependencies were just installed; verify the required tools.
    foreach ($tool in @($vite, $esbuild, $electronBuilder)) {
        if (-not (Test-Path $tool)) {
            Write-Host "  ERROR: Required build tool is missing: $tool" -ForegroundColor Red
            Write-Host "  Verify the project's package.json dependencies." -ForegroundColor Yellow
            exit 1
        }
    }
} else {
    # --SkipInstall requires dependencies to already exist.
    foreach ($tool in @($vite, $esbuild, $electronBuilder)) {
        if (-not (Test-Path $tool)) {
            Write-Host "  ERROR: Build tool missing: $tool" -ForegroundColor Red
            Write-Host "  Run npm install first, or remove -SkipInstall." -ForegroundColor Yellow
            exit 1
        }
    }
}

# ---------------------------------------------------------------
# 2. Generate application icons
# ---------------------------------------------------------------

Write-Step 2 "Generating application icons..."

if (-not $SkipIcons) {
    & node ".\electron\make-icons.cjs"

    if ($LASTEXITCODE -ne 0) {
        Write-Host "  WARNING: Icon generation failed." -ForegroundColor Yellow
        Write-Host "  Continuing; verify that the configured default icon exists." -ForegroundColor Yellow
    } else {
        Write-Host "  Application icons generated." -ForegroundColor Green
    }
} else {
    Write-Host "  Skipped icon generation." -ForegroundColor Yellow
}

# ---------------------------------------------------------------
# 3. Build React frontend
# ---------------------------------------------------------------

Write-Step 3 "Building React frontend with Vite..."

# Run Vite with increased memory (8 GB) to handle the large codebase
Invoke-NativeCommand `
    -Command $nodeExe `
    -Arguments @("--max-old-space-size=8192", $viteJs, "build") `
    -Description "Vite build -> dist/"

# ---------------------------------------------------------------
# 4. Bundle Express server and Electron
# ---------------------------------------------------------------

Write-Step 4 "Bundling Express server and Electron..."

$distDirectory = Join-Path $PSScriptRoot "dist"

if (-not (Test-Path $distDirectory)) {
    New-Item -ItemType Directory -Path $distDirectory -Force | Out-Null
}

Invoke-NativeCommand `
    -Command $esbuild `
    -Arguments @(
        "server.ts",
        "--bundle",
        "--platform=node",
        "--format=cjs",
        "--packages=external",
        "--sourcemap",
        "--outfile=dist/server.cjs"
    ) `
    -Description "esbuild server.ts -> dist/server.cjs"

Invoke-NativeCommand `
    -Command "node" `
    -Arguments @(".\electron\build-electron.mjs") `
    -Description "Electron main process and preload build"

# ---------------------------------------------------------------
# 5. Package Windows executable(s)
# ---------------------------------------------------------------

Write-Step 5 "Packaging with electron-builder..."

if ($PortableOnly) {
    $builderArguments = @(
        "--win",
        "portable",
        "--x64",
        "--config",
        "electron-builder.json"
    )
} else {
    $builderArguments = @(
        "--win",
        "--x64",
        "--config",
        "electron-builder.json"
    )
}

Invoke-NativeCommand `
    -Command $electronBuilder `
    -Arguments $builderArguments `
    -Description "electron-builder packaging"

# ---------------------------------------------------------------
# Verify build output
# ---------------------------------------------------------------

Write-Host ""
Write-Host "  ==============================================" -ForegroundColor Green
Write-Host "       SKANDA GRC - BUILD COMPLETE" -ForegroundColor Green
Write-Host "  ==============================================" -ForegroundColor Green
Write-Host ""

$releaseDirectory = Join-Path $PSScriptRoot "release"

if (-not (Test-Path $releaseDirectory)) {
    Write-Host "  ERROR: Release directory was not created." -ForegroundColor Red
    exit 1
}

$executables = @(
    Get-ChildItem -Path $releaseDirectory -Filter "*.exe" -File
)

if ($executables.Count -eq 0) {
    Write-Host "  WARNING: No EXE files found in the release directory." -ForegroundColor Yellow
    Write-Host "  Check electron-builder configuration and build logs." -ForegroundColor Yellow
} else {
    Write-Host "  Generated executable(s):" -ForegroundColor Green

    foreach ($exe in $executables) {
        Write-Host "    $($exe.Name)" -ForegroundColor Gray
        Write-Host "    Size: $([math]::Round($exe.Length / 1MB, 2)) MB" -ForegroundColor Gray
    }
}

Write-Host ""
Write-Host "  Output directory: $releaseDirectory" -ForegroundColor Green
Write-Host ""

try {
    Invoke-Item -Path $releaseDirectory
} catch {
    Write-Host "  Could not open the release directory automatically." -ForegroundColor Yellow
}

Write-Host "  Build script finished." -ForegroundColor Green
