const http = require('http');
const { spawn, execSync } = require('child_process');
const path = require('path');
const os = require('os');
const fs = require('fs');
const WebSocket = require('ws');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 3000;
const DEBUG_PORT = 9222;

const RESOLUTIONS = [
  { width: 1280, height: 720, name: '1280x720' },
  { width: 1366, height: 768, name: '1366x768' },
  { width: 1440, height: 900, name: '1440x900' },
  { width: 1536, height: 864, name: '1536x864' },
  { width: 1920, height: 1080, name: '1920x1080' }
];

function wait(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function checkPortOpen(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${port}/health/live`, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(800, () => {
      req.destroy();
      resolve(false);
    });
  });
}

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

function killProcessTree(pid) {
  try { execSync(`taskkill /F /T /PID ${pid}`, { stdio: 'ignore' }); } catch {}
}

async function auditViewports() {
  console.log('================================================================');
  console.log('SKANDA GRC - VIEWPORT & OVERFLOW AUDIT');
  console.log('================================================================');

  let serverProcess = null;
  const isUp = await checkPortOpen(PORT);
  if (!isUp) {
    console.log('[Step 1] Starting Production Server on port 3000...');
    serverProcess = spawn('node', ['dist/server.cjs'], {
      env: { ...process.env, NODE_ENV: 'production', PORT: '3000', SKANDA_ENFORCE_AUTH: '0' },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    serverProcess.stdout.on('data', d => process.stdout.write(`[SERVER] ${d}`));
    for (let i = 0; i < 30; i++) {
      await wait(500);
      if (await checkPortOpen(PORT)) break;
    }
  } else {
    console.log('[Step 1] Server is already active on port 3000.');
  }

  // Profile directory in OS temp to prevent file watcher clashes
  const profileDir = path.join(os.tmpdir(), 'skanda-audit-chrome-profile-' + Date.now());
  fs.mkdirSync(profileDir, { recursive: true });

  console.log('[Step 2] Launching Chrome in Headless Mode with CDP...');
  const chromeProcess = spawn(CHROME_PATH, [
    '--headless=new',
    `--remote-debugging-port=${DEBUG_PORT}`,
    '--window-size=1920,1080',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    `--user-data-dir=${profileDir}`,
    `http://localhost:${PORT}`
  ]);

  let wsUrl = null;
  for (let i = 0; i < 20; i++) {
    await wait(500);
    try {
      const ver = await getJson(`http://localhost:${DEBUG_PORT}/json/version`);
      wsUrl = ver.webSocketDebuggerUrl;
      break;
    } catch {}
  }

  if (!wsUrl) {
    console.error('Could not connect to Chrome debugging port.');
    if (serverProcess) killProcessTree(serverProcess.pid);
    killProcessTree(chromeProcess.pid);
    process.exit(1);
  }

  const tabs = await getJson(`http://localhost:${DEBUG_PORT}/json/list`);
  const pageTab = tabs.find(t => t.type === 'page') || tabs[0];
  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);

  let messageId = 1;
  const pending = new Map();
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = messageId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  ws.on('message', (raw) => {
    const msg = JSON.parse(raw);
    if (msg.id && pending.has(msg.id)) {
      const { resolve } = pending.get(msg.id);
      pending.delete(msg.id);
      resolve(msg.result);
    }
  });

  await new Promise(r => ws.on('open', r));
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');

  console.log('[Step 3] Waiting for initial page load...');
  await wait(6000);

  // Set active tenant to tenant_skanda and active module to command_center
  console.log('[Step 4] Ensuring tenant_skanda and command_center active...');
  await send('Runtime.evaluate', {
    expression: `(() => {
      localStorage.setItem('grc_portal_state_v1_active_tenant_id', 'tenant_skanda');
      localStorage.setItem('grc_portal_state_v1_active_module', 'command_center');
      localStorage.setItem('grc_portal_state_v1_is_authenticated', 'true');
      window.location.reload();
    })()`
  });

  await wait(6000);

  const auditReport = [];

  for (const res of RESOLUTIONS) {
    console.log(`\nAuditing resolution: ${res.name} (${res.width}x${res.height}) ...`);
    await send('Emulation.setDeviceMetricsOverride', {
      width: res.width,
      height: res.height,
      deviceScaleFactor: 1,
      mobile: false
    });
    await send('Emulation.setVisibleSize', { width: res.width, height: res.height });
    await wait(2000);

    // Deep layout inspection
    const evalResult = await send('Runtime.evaluate', {
      expression: `(() => {
        const docW = document.documentElement.scrollWidth;
        const winW = window.innerWidth;
        const docH = document.documentElement.scrollHeight;
        const winH = window.innerHeight;

        const mainViewport = document.getElementById('main-module-viewport');
        const mainW = mainViewport ? mainViewport.scrollWidth : 0;
        const mainClientW = mainViewport ? mainViewport.clientWidth : 0;
        const mainHasHScroll = mainW > mainClientW;

        const sidebar = document.querySelector('aside, nav, [role="navigation"]');
        const sidebarW = sidebar ? sidebar.getBoundingClientRect().width : 0;

        const header = document.querySelector('header');
        const headerRect = header ? header.getBoundingClientRect() : null;

        // Check for elements overflowing either the window or the main viewport
        const overflowingElements = [];
        const allElements = document.querySelectorAll('*');
        for (const el of allElements) {
          const rect = el.getBoundingClientRect();
          // Check if right edge exceeds window
          if (rect.right > winW + 1) {
            const id = el.id ? '#' + el.id : '';
            const className = typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).slice(0, 3).join('.') : '';
            overflowingElements.push({
              tag: el.tagName.toLowerCase(),
              selector: (el.tagName.toLowerCase() + id + className).slice(0, 80),
              right: Math.round(rect.right),
              width: Math.round(rect.width),
              overflowPx: Math.round(rect.right - winW),
              type: 'window-overflow'
            });
          }
          // Also check if element has internal scrollWidth > clientWidth (unintended horizontal scroll inside cards/tables)
          if (el.scrollWidth > el.clientWidth + 2 && !['pre', 'code', 'table'].includes(el.tagName.toLowerCase())) {
            const overflowX = window.getComputedStyle(el).overflowX;
            if (overflowX === 'hidden' || overflowX === 'visible') {
              const id = el.id ? '#' + el.id : '';
              const className = typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).slice(0, 3).join('.') : '';
              overflowingElements.push({
                tag: el.tagName.toLowerCase(),
                selector: (el.tagName.toLowerCase() + id + className).slice(0, 80),
                scrollWidth: el.scrollWidth,
                clientWidth: el.clientWidth,
                overflowPx: el.scrollWidth - el.clientWidth,
                type: 'internal-clip'
              });
            }
          }
        }

        // Sort descending by overflow
        overflowingElements.sort((a, b) => b.overflowPx - a.overflowPx);

        // Deduplicate selectors
        const seen = new Set();
        const uniqueOverflows = [];
        for (const o of overflowingElements) {
          if (!seen.has(o.selector)) {
            seen.add(o.selector);
            uniqueOverflows.push(o);
          }
        }

        return {
          winW,
          winH,
          docW,
          docH,
          sidebarW,
          headerW: headerRect ? Math.round(headerRect.width) : 0,
          mainClientW,
          mainScrollW: mainW,
          mainHasHScroll,
          overflowCount: uniqueOverflows.length,
          topOverflows: uniqueOverflows.slice(0, 8)
        };
      })()`,
      returnByValue: true
    });

    const data = evalResult.result?.value;
    auditReport.push({ ...res, ...data });

    console.log(`  Window: ${data?.winW}x${data?.winH}px | Sidebar: ${data?.sidebarW}px | Main Client: ${data?.mainClientW}px | Main Scroll: ${data?.mainScrollW}px`);
    console.log(`  Main Viewport Horizontal Scroll: ${data?.mainHasHScroll ? `YES (+${data.mainScrollW - data.mainClientW}px)` : 'NO'}`);
    console.log(`  Total Overflowing/Clipped Selectors: ${data?.overflowCount}`);
    if (data?.topOverflows?.length > 0) {
      console.log('  Detailed clipping/overflow targets:');
      data.topOverflows.forEach((o, idx) => {
        console.log(`    ${idx + 1}. [${o.type}] <${o.selector}> exceeds by ${o.overflowPx}px (scrollW: ${o.scrollWidth || o.width}px vs client: ${o.clientWidth || data.winW}px)`);
      });
    }

    // Capture screenshot
    const ss = await send('Page.captureScreenshot', { format: 'png' });
    const ssPath = path.join(process.cwd(), 'scratch', `audit-${res.width}x${res.height}.png`);
    fs.writeFileSync(ssPath, Buffer.from(ss.data, 'base64'));
    console.log(`  Screenshot saved: ${ssPath}`);
  }

  try { ws.close(); } catch {}
  killProcessTree(chromeProcess.pid);
  if (serverProcess) killProcessTree(serverProcess.pid);

  // Copy before screenshots to brain artifact dir
  const artifactDir = 'C:\\Users\\karthikeyan.j\\.gemini\\antigravity\\brain\\74f751c7-9364-4470-bd5d-234b3a83f0ff';
  if (fs.existsSync('scratch/audit-1366x768.png')) {
    fs.copyFileSync('scratch/audit-1366x768.png', path.join(artifactDir, 'before-1366x768.png'));
  }
  if (fs.existsSync('scratch/audit-1920x1080.png')) {
    fs.copyFileSync('scratch/audit-1920x1080.png', path.join(artifactDir, 'before-1920x1080.png'));
  }
  console.log('\n[Done] Saved audit screenshots.');
}

auditViewports().catch(e => {
  console.error('Audit failed:', e);
  process.exit(1);
});
