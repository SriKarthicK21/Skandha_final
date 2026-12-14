// ============================================================================
// SKANDA ZTNA — Decision Intelligence browser validation (P1 item 7, Phase 6)
//
// Prerequisite: production build running at BASE_URL against a DISPOSABLE database
// (DI_DB = its path) whose decisions were produced through POST /evaluate.
// Env: DI_TOKEN (tenant A, analyst+viewer+policy_admin, with amr/auth_time),
//      DI_TOKEN_VIEWER (tenant A, ztna.viewer only), DI_TENANT, DI_FOREIGN_ID (a tenant-B decision).
// A step passes only when UI, API and database agree. Lab evidence on synthetic data.
// Run: BASE_URL=http://127.0.0.1:3000 node tests/ui/ztna-decision-intelligence.ui.cjs
// ============================================================================
const { chromium } = require('playwright');
const fs = require('fs');
const Database = require('better-sqlite3');
const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const OUT = process.env.OUT_DIR || './ztna-di-shots';
const WIDTHS = (process.env.WIDTHS || '1440,1024,768').split(',').map(Number);
const T = process.env.DI_TENANT;
const db = new Database(process.env.DI_DB, { readonly: true, fileMustExist: true });
const sql1 = (q, ...p) => db.prepare(q).get(...p);
const results = [];
const step = (name, ok, detail = '') => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`); };

function contrastScan(sel) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data]; };
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const root = document.querySelector(sel);
  if (!root) return ['root not found'];
  const bad = [];
  for (const el of root.querySelectorAll('*')) {
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || el.closest('[aria-hidden="true"]') || el.closest('button[disabled]')) continue;
    let e = el, bg = [0, 0, 0, 0];
    while (e) {
      const ecs = getComputedStyle(e);
      // Gradients: evaluate EVERY colour stop and keep the worst case (a light middle stop behind light text counts).
      const stops = ecs.backgroundImage !== 'none' ? (ecs.backgroundImage.match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}/gi) || []).map(rgba).filter(sc => sc[3] > 100) : [];
      if (stops.length) { const fgL = lum(rgba(cs.color)); bg = stops.reduce((w, sc) => { const r = (Math.max(fgL, lum(sc)) + 0.05) / (Math.min(fgL, lum(sc)) + 0.05); const rw = (Math.max(fgL, lum(w)) + 0.05) / (Math.min(fgL, lum(w)) + 0.05); return r < rw ? sc : w; }); break; }
      bg = rgba(ecs.backgroundColor); if (bg[3] > 200) break; e = e.parentElement;
    }
    if (!e) bg = [8, 14, 27, 255];
    const fg = rgba(cs.color);
    const ratio = (Math.max(lum(fg), lum(bg)) + 0.05) / (Math.min(lum(fg), lum(bg)) + 0.05);
    const large = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && Number(cs.fontWeight) >= 700);
    if (ratio < (large ? 3 : 4.5)) bad.push(`${ratio.toFixed(2)}:1 "${el.textContent.trim().slice(0, 40)}"`);
  }
  return bad;
}

async function dismiss(page) {
  for (const label of ['Skip tour', 'Close tour']) {
    const l = page.getByRole('button', { name: label }).first();
    if (await l.count() && await l.isVisible().catch(() => false)) { await l.click(); await page.waitForTimeout(400); }
  }
  await page.evaluate(() => document.getElementById('welcome-modal-backdrop')?.remove());
}
async function enter(page, token) {
  await page.goto(BASE, { waitUntil: 'networkidle', timeout: 60000 });
  const clickIf = async (t) => { const l = page.getByText(t, { exact: false }).first(); if (await l.count() && await l.isVisible().catch(() => false)) { await l.click(); await page.waitForTimeout(1500); return true; } return false; };
  for (let i = 0; i < 6; i++) {
    await dismiss(page);
    if (await page.getByText('Monitoring', { exact: true }).count()) break;
    if (await clickIf('CISO / Lead Admin')) continue; if (await clickIf('Evaluation Sandbox')) continue; await clickIf('Sign in');
  }
  await dismiss(page);
  await page.evaluate((t) => { sessionStorage.setItem('skanda_auth_token', t); localStorage.setItem('skanda_auth_token', t); }, token);
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('skanda:navigate-module', { detail: { moduleId: 'ztna_overview' } })));
  await page.waitForTimeout(3000); await dismiss(page);
  const scope = page.locator('[data-theme-surface="dark"].dark-surface').first();
  await scope.locator('button', { hasText: 'Decision Intelligence' }).first().click();
  await page.waitForSelector('[data-testid="decision-intelligence"]');
  await page.waitForTimeout(2500);
  return scope;
}
const api = (page, path, token, init = {}) => page.evaluate(async ({ path, token, init }) => {
  const r = await fetch(path, { ...init, headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, ...(init.headers || {}) } });
  return { status: r.status, body: await r.json().catch(() => null) };
}, { path, token, init });

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const tokenA = process.env.DI_TOKEN;
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  const scope = await enter(page, tokenA);
  const panel = page.locator('[data-testid="decision-intelligence"]');

  // 1. Dashboard KPIs = API = independent SQL (7-day window; all fixture decisions are recent).
  const kpi = async (label) => Number((await panel.locator(`[data-kpi="${label}"]`).innerText()).trim());
  const sqlCount = (where = '') => sql1(`SELECT COUNT(*) AS c FROM ztna_decisions WHERE tenant_id = ? ${where}`, T).c;
  const apiA = await api(page, '/api/v1/ztna/decisions/analytics', tokenA);
  const checks = [['Decisions', sqlCount(), apiA.body.data.metrics.decisionsTotal.value], ['Allowed', sqlCount("AND decision='ALLOW'"), null], ['Denied by policy', sqlCount("AND decision='DENY'"), apiA.body.data.metrics.deniedByPolicy.value], ['Device remediation', sqlCount("AND decision='REQUIRE_DEVICE_REMEDIATION'"), null], ['Challenged (step-up)', sqlCount("AND decision='STEP_UP_AUTHENTICATION'"), null], ['Restricted', sqlCount("AND decision='ALLOW_RESTRICTED'"), null]];
  for (const [label, s, a] of checks) { const u = await kpi(label); step(`KPI "${label}": UI=${u} SQL=${s}${a !== null ? ` API=${a}` : ''}`, u === s && (a === null || a === s)); }
  const expl = await panel.locator('[data-kpi="Explanations"]').innerText();
  const built = sql1(`SELECT COUNT(DISTINCT decision_id) AS c FROM ztna_decision_explanations WHERE tenant_id = ? AND status = 'BUILT'`, T).c;
  step(`KPI "Explanations": UI="${expl}" SQL built=${built}`, expl.startsWith(`${built} built`));
  step('Unavailable metrics shown as not available (never zero)', (await panel.innerText()).includes('Per-gateway breakdown: not available'));

  // 2. Explorer first page = API = SQL ordering; Load more; DENY filter.
  const rowIds = async () => panel.locator('tbody tr[data-decision-id]').evaluateAll(rs => rs.map(r => r.getAttribute('data-decision-id')));
  const sqlIds = db.prepare(`SELECT id FROM ztna_decisions WHERE tenant_id = ? ORDER BY evaluated_at DESC, id DESC`).all(T).map(r => r.id);
  let ids = await rowIds();
  step(`Explorer page 1: ${ids.length} rows, order = SQL keyset order`, ids.length === 25 && JSON.stringify(ids) === JSON.stringify(sqlIds.slice(0, 25)));
  await panel.getByRole('button', { name: 'Load more' }).click(); await page.waitForTimeout(1200);
  ids = await rowIds();
  step(`Explorer after "Load more": ${ids.length} rows, no duplicates, = SQL`, ids.length === 50 && new Set(ids).size === 50 && JSON.stringify(ids) === JSON.stringify(sqlIds.slice(0, 50)));
  await panel.locator('select').nth(1).selectOption('DENY');
  await panel.getByRole('button', { name: 'Search' }).click(); await page.waitForTimeout(1500);
  const denyIds = await rowIds();
  const denySql = db.prepare(`SELECT id FROM ztna_decisions WHERE tenant_id = ? AND decision = 'DENY' ORDER BY evaluated_at DESC, id DESC LIMIT 25`).all(T).map(r => r.id);
  const denyLabels = await panel.locator('tbody tr[data-decision-id] td:nth-child(2)').allInnerTexts();
  step(`Explorer DENY filter: ${denyIds.length} rows = SQL, all labelled "Denied"`, JSON.stringify(denyIds) === JSON.stringify(denySql) && denyLabels.every(l => l.trim() === 'Denied'));
  await page.screenshot({ path: `${OUT}/explorer-deny.png`, fullPage: false });

  // 3. Drawer for a multi-reason DENY with unavailable signals (ghost user → HR Portal).
  const ghost = sql1(`SELECT id FROM ztna_decisions WHERE tenant_id = ? AND subject_user_id = 'ghost' ORDER BY evaluated_at DESC LIMIT 1`, T).id;
  await panel.locator(`tr[data-decision-id="${ghost}"] button`).click();
  const drawer = page.getByRole('dialog', { name: 'Decision explanation' });
  await drawer.waitFor(); await page.waitForTimeout(1200);
  const dText = await drawer.innerText();
  const headings = await drawer.locator('h4').allInnerTexts();
  const closeHit = await drawer.getByRole('button', { name: 'Close' }).evaluate(b => { const r = b.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return hit === b || b.contains(hit); });
  step('Drawer is not obscured by the application header (Close button hit-testable)', closeHit);
  step(`Drawer shows 10 sections (${headings.length})`, headings.length === 10);
  const stored = JSON.parse(sql1(`SELECT explanation_json FROM ztna_decision_explanations WHERE tenant_id = ? AND decision_id = ? AND status = 'BUILT'`, T, ghost).explanation_json);
  const apiEx = await api(page, `/api/v1/ztna/decisions/${ghost}/explanation`, tokenA);
  step('Drawer explanation: API = stored row (DB)', JSON.stringify(apiEx.body.data.explanation) === JSON.stringify(stored));
  step('Drawer reasons = stored reasons (every reason text rendered)', stored.reasons.every(r => dText.includes(r.text)));
  step('Unavailable signal displayed: session MFA "Unavailable", never passed/failed', /authentication\.mfa_session: Unavailable/.test(dText));
  step('Outcome label in UI equals DB decision', dText.includes('Denied') && sql1(`SELECT decision FROM ztna_decisions WHERE id = ?`, ghost).decision === 'DENY');
  for (const w of WIDTHS) {
    await page.setViewportSize({ width: w, height: 900 }); await page.waitForTimeout(300);
    const c = await page.evaluate(contrastScan, '[role="dialog"]');
    step(`Drawer contrast WCAG AA at ${w}px`, c.length === 0, c.slice(0, 3).join('; '));
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await drawer.screenshot({ path: `${OUT}/drawer-explanation.png` });

  // 4. Timeline: executed-failed vs never-executed vs not-available.
  await drawer.getByRole('tab', { name: 'Timeline' }).click(); await page.waitForTimeout(500);
  const tText = await drawer.innerText();
  step('Timeline distinguishes Executed failed / Never executed / Not available in deployment', ['Executed failed', 'Never executed', 'Not available in deployment'].every(s => tText.includes(s)));
  await drawer.screenshot({ path: `${OUT}/drawer-timeline.png` });
  await drawer.getByRole('button', { name: 'Close' }).click();

  // 5. Policy trace viewer on a FIRST_APPLICABLE decision (Team Wiki).
  await panel.locator('select').nth(1).selectOption('');
  await panel.getByRole('button', { name: 'Search' }).click(); await page.waitForTimeout(1200);
  const wikiApp = sql1(`SELECT id FROM ztna_applications WHERE tenant_id = ? AND name = 'Team Wiki'`, T).id;
  const wiki = sql1(`SELECT id FROM ztna_decisions WHERE tenant_id = ? AND application_id = ? ORDER BY evaluated_at DESC LIMIT 1`, T, wikiApp).id;
  await panel.locator(`tr[data-decision-id="${wiki}"] button`).click();
  await drawer.waitFor(); await page.waitForTimeout(1000);
  await drawer.getByRole('tab', { name: 'Policy trace' }).click(); await page.waitForTimeout(500);
  const pText = await drawer.innerText();
  step('Policy trace: deciding policy, unreached rule "Not evaluated", other-app policies "Not applicable"', pText.includes('Deciding') && /r-ro.*Not evaluated/.test(pText.replace(/\n/g, ' ')) && pText.includes('Not applicable'));
  await drawer.screenshot({ path: `${OUT}/drawer-policy-trace.png` });

  // 6. Replay from the UI: MATCH, exactly one new replay row.
  const before = sql1(`SELECT COUNT(*) AS c FROM ztna_decision_replays WHERE tenant_id = ? AND decision_id = ?`, T, wiki).c;
  await drawer.getByRole('button', { name: 'Replay as recorded' }).click(); await page.waitForTimeout(2000);
  const after = db.prepare(`SELECT result FROM ztna_decision_replays WHERE tenant_id = ? AND decision_id = ?`).all(T, wiki);
  step(`Replay from UI: DB rows ${before}→${after.length}, result ${after[after.length - 1]?.result}, shown in UI`, after.length === before + 1 && after[after.length - 1].result === 'MATCH' && (await drawer.innerText()).includes('Match'));
  await drawer.getByRole('button', { name: 'Close' }).click();

  // 7. Cross-tenant and permission checks from the browser.
  const foreign = await api(page, `/api/v1/ztna/decisions/${process.env.DI_FOREIGN_ID}/explanation`, tokenA);
  const missing = await api(page, `/api/v1/ztna/decisions/dec-00000000-0000-4000-8000-000000000000/explanation`, tokenA);
  step(`Cross-tenant decision → ${foreign.status}, identical to nonexistent (${missing.status})`, foreign.status === 404 && JSON.stringify(foreign.body) === JSON.stringify(missing.body));
  const listA = await api(page, '/api/v1/ztna/decisions/explorer?limit=100', tokenA);
  step('Explorer never returns tenant-B rows', !listA.body.data.items.some(i => i.decisionId === process.env.DI_FOREIGN_ID));
  for (const w of WIDTHS) {
    await page.setViewportSize({ width: w, height: 900 }); await page.waitForTimeout(400);
    const c = await page.evaluate(contrastScan, '[data-testid="decision-intelligence"]');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    step(`Panel at ${w}px: contrast AA, no horizontal page overflow`, c.length === 0 && !overflow, `${c.slice(0, 3).join('; ')}${overflow ? ' overflow' : ''}`);
    await page.screenshot({ path: `${OUT}/panel-${w}.png`, fullPage: false });
  }
  // Keyboard path: Tab reaches an Explain button; Enter opens; Escape closes.
  await page.setViewportSize({ width: 1440, height: 1000 });
  const explainBtn = panel.locator('tbody tr[data-decision-id] button').first();
  await explainBtn.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(800);
  const opened = await drawer.isVisible();
  const focusInDialog = await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'));
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  const closed = !(await drawer.isVisible());
  step('Keyboard: Enter opens drawer, focus moves into dialog, Escape closes', opened && focusInDialog && closed, `opened=${opened} focusInDialog=${focusInDialog} closed=${closed}`);

  const page2 = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await enter(page2, process.env.DI_TOKEN_VIEWER);
  const p2 = page2.locator('[data-testid="decision-intelligence"]');
  const t2 = await p2.innerText();
  step('Viewer-only token: dashboard aggregates load; explorer shows a permission error (ztna.analyst required)', /Decisions\s*\n?\s*\d+/.test(t2) && /Search failed: .*PERMISSION_DENIED/.test(t2));
  await page2.close();

  step(`No uncaught page errors (${errors.length})`, errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();
  const failed = results.filter(r => !r.ok);
  console.log(`RESULT ${results.length - failed.length}/${results.length} passed`);
  fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 1));
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
