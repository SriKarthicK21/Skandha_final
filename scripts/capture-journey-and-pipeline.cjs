const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const BROWSER_BIN = fs.existsSync(CHROME_PATH) ? CHROME_PATH : EDGE_PATH;

const PORT = 3458;
const BASE_URL = `http://localhost:${PORT}`;
const ARTIFACT_DIR = 'C:\\Users\\karthikeyan.j\\.gemini\\antigravity\\brain\\c39fcb82-92ce-48f2-83e1-dfa858f93941';

function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  return new Promise((resolve) => {
    const check = () => {
      http.get(url, (res) => {
        if (res.statusCode && res.statusCode < 500) {
          resolve(true);
        } else {
          retry();
        }
      }).on('error', retry);
    };

    const retry = () => {
      if (Date.now() - start > timeoutMs) {
        resolve(false);
      } else {
        setTimeout(check, 1000);
      }
    };

    check();
  });
}

function captureScreenshot(url, outputPath, width = 1920, height = 1080) {
  const tmpProfile = path.join(process.cwd(), 'reports', `.chrome-profile-${Date.now()}`);
  if (!fs.existsSync(tmpProfile)) {
    fs.mkdirSync(tmpProfile, { recursive: true });
  }

  return new Promise((resolve) => {
    const args = [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      `--user-data-dir=${tmpProfile}`,
      `--window-size=${width},${height}`,
      '--hide-scrollbars',
      '--virtual-time-budget=6000',
      `--screenshot=${outputPath}`,
      url
    ];

    const proc = spawn(BROWSER_BIN, args, { stdio: 'ignore' });
    proc.on('close', () => {
      try {
        fs.rmSync(tmpProfile, { recursive: true, force: true });
      } catch {}
      if (fs.existsSync(outputPath)) {
        const stats = fs.statSync(outputPath);
        resolve(stats.size > 1000);
      } else {
        resolve(false);
      }
    });
    proc.on('error', () => resolve(false));
  });
}

async function run() {
  console.log('[Capture] Starting Skanda application server on port', PORT);
  const serverProcess = spawn('node', ['dist/server.cjs', '--port', String(PORT)], {
    env: { ...process.env, PORT: String(PORT), APP_PORT: String(PORT) },
    stdio: 'pipe'
  });

  serverProcess.stdout.on('data', d => {
    const s = d.toString();
    if (s.includes('Phoenix GRC Server') || s.includes('port')) console.log('[Server]', s.trim());
  });

  const ready = await waitForServer(BASE_URL);
  if (!ready) {
    console.error('[Capture] Server failed to respond');
    serverProcess.kill();
    process.exit(1);
  }
  console.log('[Capture] Server online at', BASE_URL);

  const dashPath = path.join(ARTIFACT_DIR, 'continuous-compliance-and-evidence-pipeline-overview.png');
  console.log('[Capture] Capturing overview screenshot to:', dashPath);
  const ok1 = await captureScreenshot(`${BASE_URL}/`, dashPath, 1920, 1080);
  console.log('[Capture] Overview screenshot result:', ok1 ? `SUCCESS (${fs.statSync(dashPath).size} bytes)` : 'FAILED');

  serverProcess.kill();
  process.exit(0);
}

run().catch(err => {
  console.error('[Capture] Fatal error:', err);
  process.exit(1);
});
