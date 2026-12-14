// ============================================================================
// SKANDA ZTNA — Command Center UI verification (acceptance criterion C9)
//
// Optional: ZTNA_UI_TOKEN=<server-issued JWT> to verify populated views (otherwise the
// screens are checked in their 401 / error state).
// Prerequisite: the app is running (npm run build && npm start) at BASE_URL with
// NODE_ENV=development and SKANDA_DEV_AUTH_BYPASS=1, ZTNA enabled for the tenant.
// Run:  BASE_URL=http://127.0.0.1:3000 node tests/ui/ztna-command-center.ui.cjs
//
// For every one of the 14 tabs at 1366/1440/1920/2560 px it checks:
//  - the tab renders, with no "NaN", "undefined", "Invalid Date", "null%", "[object Object]";
//  - no horizontal page overflow;
//  - no uncaught page errors;
//  - every visible text node meets WCAG 2.2 AA contrast (4.5:1, 3:1 for large text),
//    disabled controls excepted (WCAG 1.4.3 exception).
// Exits non-zero on any finding. Screenshots go to OUT_DIR (default ./ztna-ui-shots).
// ============================================================================
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.OUT_DIR || './ztna-ui-shots';
const WIDTHS = (process.env.WIDTHS || '1366,1440,1920,2560').split(',').map(Number);
const TABS = ['Command Center', 'Access Intelligence', 'Decision Intelligence', 'Identity Trust', 'Device Trust', 'Private Apps', 'Policy Engine', 'Active Sessions', 'Gateways & Edges', 'Third-Party & JIT', 'Network Intelligence', 'Threat & Risk', 'Compliance & Audit', 'PEP Providers', 'Audit History'];

function contrastScan() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data]; };
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const root = document.querySelector('[data-theme-surface="dark"].dark-surface');
  const bad = [];
  for (const el of root.querySelectorAll('*')) {
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || el.closest('[aria-hidden="true"]') || el.closest('button[disabled]')) continue;
    let e = el, bg = [0, 0, 0, 0];
    while (e) {
      const ecs = getComputedStyle(e);
      // A background image (e.g. a gradient from a global theme rule) paints over the colour:
      // use its first colour stop so light gradients behind light text are caught.
      // Gradients: evaluate EVERY colour stop and keep the worst case (a light middle stop behind light text counts).
      const stops = ecs.backgroundImage !== 'none' ? (ecs.backgroundImage.match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}/gi) || []).map(rgba).filter(sc => sc[3] > 100) : [];
      if (stops.length) { const fgL = lum(rgba(cs.color)); bg = stops.reduce((w, sc) => { const r = (Math.max(fgL, lum(sc)) + 0.05) / (Math.min(fgL, lum(sc)) + 0.05); const rw = (Math.max(fgL, lum(w)) + 0.05) / (Math.min(fgL, lum(w)) + 0.05); return r < rw ? sc : w; }); break; }
      bg = rgba(ecs.backgroundColor); if (bg[3] > 200) break; e = e.parentElement;
    }
    if (!e) bg = [8, 14, 27, 255];
    const fg = rgba(cs.color);
    const L1 = lum(fg), L2 = lum(bg);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const large = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && Number(cs.fontWeight) >= 700);
    if (ratio < (large ? 3 : 4.5)) bad.push(`${ratio.toFixed(2)}:1 "${el.textContent.trim().slice(0, 40)}"`);
  }
  return bad;
}

/** Closes first-run overlays (product tour, welcome modal) that would intercept clicks. */
async function dismissOverlays(page) {
  for (const label of ['Skip tour', 'Close tour']) {
    const l = page.getByRole('button', { name: label }).first();
    if (await l.count() && await l.isVisible().catch(() => false)) { await l.click(); await page.waitForTimeout(500); }
  }
  await page.evaluate(() => document.getElementById('welcome-modal-backdrop')?.remove());
}

/** Reaches the authenticated shell via the non-production evaluation path (landing → sign-in → sandbox → admin). */
async function enterApp(page) {
  const clickIf = async (text) => {
    const l = page.getByText(text, { exact: false }).first();
    if (await l.count() && await l.isVisible().catch(() => false)) { await l.click(); await page.waitForTimeout(1500); return true; }
    return false;
  };
  for (let i = 0; i < 6; i++) {
    await dismissOverlays(page);
    if (await page.getByText('Zero Trust (ZTNA)').count() || await page.getByText('Monitoring', { exact: true }).count()) return;
    if (await clickIf('Login as Admin')) continue;
    if (await clickIf('CISO / Lead Admin')) continue;
    if (await clickIf('Evaluation Sandbox')) continue;
    if (await clickIf('Sign in')) continue;
  }
  await page.evaluate(() => document.getElementById('welcome-modal-backdrop')?.remove());
}

/** Opens the ZTNA module from either navigation generation (legacy sidebar or task-based menu). */
async function openZtna(page) {
  await dismissOverlays(page);
  // The evaluation sandbox issues a client-side session token that the API correctly
  // rejects. Supply a server-issued token (ZTNA_UI_TOKEN) to verify the populated views.
  if (process.env.ZTNA_UI_TOKEN) {
    await page.evaluate((t) => { sessionStorage.setItem('skanda_auth_token', t); localStorage.setItem('skanda_auth_token', t); }, process.env.ZTNA_UI_TOKEN);
  }
  const legacy = page.getByText('Zero Trust (ZTNA)').first();
  if (await legacy.count()) { await legacy.click(); return; }
  // Task-based navigation: prefer the sidebar link; otherwise use the app's own
  // in-app navigation event (a full page reload would end the sandbox session).
  const link = page.getByText('Zero-trust access', { exact: false }).first();
  if (await link.count() && await link.isVisible().catch(() => false)) { await link.click(); }
  else {
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('skanda:navigate-module', { detail: { moduleId: 'ztna_overview' } })));
  }
  await page.waitForTimeout(1500);
  await dismissOverlays(page);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const findings = [];
  for (const w of WIDTHS) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 } });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(BASE, { waitUntil: 'networkidle', timeout: 60000 });
    await enterApp(page);
    await page.evaluate(() => document.getElementById('welcome-modal-backdrop')?.remove());
    await openZtna(page);
    await page.waitForTimeout(3500);
    const scope = page.locator('[data-theme-surface="dark"].dark-surface').first();
    for (const tab of TABS) {
      const btn = scope.locator('button', { hasText: tab }).first();
      if (await btn.count() === 0) { findings.push(`${w}px ${tab}: tab not found`); continue; }
      await btn.click();
      await page.waitForTimeout(500);
      const text = await scope.innerText();
      for (const bad of ['NaN', 'undefined', 'Invalid Date', 'null%', '[object Object]']) if (text.includes(bad)) findings.push(`${w}px ${tab}: renders "${bad}"`);
      if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) findings.push(`${w}px ${tab}: horizontal overflow`);
      for (const c of await page.evaluate(contrastScan)) findings.push(`${w}px ${tab}: contrast ${c}`);
      await scope.screenshot({ path: `${OUT}/${w}-${tab.replace(/[^a-z]+/gi, '_')}.png` });
      if (tab === 'Policy Engine') {
        // Lifecycle panel (P1 item 6): open every analysis pane of every policy and re-check.
        const panels = scope.locator('[data-testid^="policy-lifecycle-"]');
        for (let i = 0; i < await panels.count(); i++) {
          for (const pane of ['Lint', 'Run tests', 'Diff vs enforced', 'History', 'What-if replay']) {
            const b = panels.nth(i).locator('button', { hasText: pane }).first();
            if (await b.count() === 0) continue;
            await b.click();
            await page.waitForTimeout(400);
            const t2 = await scope.innerText();
            for (const bad of ['NaN', 'undefined', 'Invalid Date', '[object Object]']) if (t2.includes(bad)) findings.push(`${w}px ${tab} [${pane} #${i}]: renders "${bad}"`);
            if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) findings.push(`${w}px ${tab} [${pane} #${i}]: horizontal overflow`);
            for (const c of await page.evaluate(contrastScan)) findings.push(`${w}px ${tab} [${pane} #${i}]: contrast ${c}`);
            await panels.nth(i).screenshot({ path: `${OUT}/${w}-Policy_lifecycle_${i}_${pane.replace(/[^a-z]+/gi, '_')}.png` });
          }
        }
      }
    }
    for (const e of errors) findings.push(`${w}px page error: ${e.slice(0, 200)}`);
    await page.close();
  }
  await browser.close();
  console.log(`checked ${WIDTHS.length} widths × ${TABS.length} tabs`);
  console.log(findings.length ? `FINDINGS (${findings.length}):\n` + findings.join('\n') : 'RESULT: PASS (0 findings)');
  process.exit(findings.length ? 1 : 0);
})();
