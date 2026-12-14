// ============================================================================
// SKANDA ZTNA — ACCESS DECISION INTELLIGENCE (P1 item 7, ADR-010)
// Path: src/components/ztna/ZtnaDecisionIntelligence.tsx
//
// Dashboard, Decision Explorer, decision drawer (10 sections), timeline and policy
// trace viewer. Every value comes from /api/v1/ztna/decisions/*; nothing is seeded or
// hard-coded. Status is always written as text (never colour alone). Loading, empty,
// error, partial (pending/failed explanation) and not-available states are explicit.
// ============================================================================

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ZtnaApplication, ZtnaPolicy } from '../../types/ztnaTypes';

interface Props {
  headers: () => Record<string, string>;
  applications: ZtnaApplication[];
  policies: ZtnaPolicy[];
  notify: (msg: string) => void;
}

type Json = any;
const API = '/api/v1/ztna/decisions';
const WINDOWS: Array<{ id: string; label: string; hours: number }> = [
  { id: '24h', label: 'Last 24 hours', hours: 24 },
  { id: '7d', label: 'Last 7 days', hours: 168 },
  { id: '30d', label: 'Last 30 days', hours: 720 },
];
const OUTCOME_TONE: Record<string, string> = {
  ALLOW: 'text-[#6ee7b7] border-emerald-500/40', DENY: 'text-[#fda4af] border-rose-500/40', STEP_UP_AUTHENTICATION: 'text-[#fcd34d] border-amber-500/40',
  ALLOW_RESTRICTED: 'text-[#93c5fd] border-sky-500/40', REQUIRE_DEVICE_REMEDIATION: 'text-[#fdba74] border-orange-500/40',
};
const STATUS_TONE: Record<string, string> = {
  VERIFIED: 'text-[#6ee7b7]', FAILED: 'text-[#fda4af]', NOT_VERIFIED: 'text-[#fcd34d]', UNAVAILABLE: 'text-[#cbd5e1]', NOT_EVALUATED: 'text-[#cbd5e1]', NOT_APPLICABLE: 'text-[#cbd5e1]',
  COMPLETED: 'text-[#6ee7b7]', NOT_IMPLEMENTED: 'text-[#cbd5e1]', SKIPPED: 'text-[#cbd5e1]', PENDING: 'text-[#fcd34d]', BLOCKED: 'text-[#fda4af]',
  MATCHED: 'text-[#e2e8f0]', NOT_MATCHED: 'text-[#cbd5e1]', DECIDING: 'text-[#ddd6fe]', MATCHED_NOT_DECIDING: 'text-[#fcd34d]', EVALUATED_NO_MATCH: 'text-[#cbd5e1]',
  EXECUTED: 'text-[#6ee7b7]', EXECUTED_FAILED: 'text-[#fda4af]', NEVER_EXECUTED: 'text-[#cbd5e1]', NOT_AVAILABLE_IN_DEPLOYMENT: 'text-[#cbd5e1]',
  MATCH: 'text-[#6ee7b7]', MISMATCH: 'text-[#fda4af]', NOT_REPLAYABLE: 'text-[#fcd34d]',
};
const human = (s: string) => s.replace(/_/g, ' ').toLowerCase().replace(/^\w/, c => c.toUpperCase());
const fmtTime = (iso?: string | null) => (iso ? new Date(iso).toLocaleString() : '—');
const card = 'bg-[#080E1B] border border-slate-800 rounded-xl p-4';
const btn = 'px-2.5 py-1 rounded-md text-xs font-semibold border focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 disabled:opacity-50';
const input = 'px-2 py-1 rounded-md bg-slate-950 border border-slate-700 text-slate-50 text-xs';

function Badge({ text, tone }: { text: string; tone?: string }) {
  return <span className={`inline-block px-2 py-0.5 rounded border text-xs font-semibold bg-slate-900 ${tone || 'text-[#e2e8f0] border-slate-600'}`}>{text}</span>;
}
function StatusText({ value }: { value: string }) {
  return <span className={`font-semibold ${STATUS_TONE[value] || 'text-[#e2e8f0]'}`}>{human(value)}</span>;
}
function Bars({ rows, total, label }: { rows: Array<{ key: string; label: string; count: number }>; total: number; label: string }) {
  if (!rows.length) return <p className="text-xs text-[#cbd5e1]">No data in this window.</p>;
  return (
    <ul className="space-y-1.5" aria-label={label}>
      {rows.map(r => (
        <li key={r.key} className="text-xs">
          <div className="flex justify-between gap-2 text-[#e2e8f0]"><span className="truncate" title={r.label}>{r.label}</span><span className="font-mono">{r.count}</span></div>
          <div className="h-1.5 rounded bg-slate-800" aria-hidden="true"><div className="h-1.5 rounded bg-violet-500" style={{ width: `${total ? Math.max(2, Math.round((r.count / total) * 100)) : 0}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

export const ZtnaDecisionIntelligence: React.FC<Props> = ({ headers, applications, policies, notify }) => {
  const [win, setWin] = useState('7d');
  const [analytics, setAnalytics] = useState<Json | null>(null);
  const [meta, setMeta] = useState<Json | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<Json[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [listState, setListState] = useState<'idle' | 'loading' | 'error'>('idle');
  const [filters, setFilters] = useState({ decision: '', reasonCode: '', applicationId: '', policyId: '', userId: '' });
  const [selected, setSelected] = useState<string | null>(null);

  const appName = useMemo(() => new Map(applications.map(a => [a.id, a.name])), [applications]);
  const polName = useMemo(() => new Map(policies.map(p => [p.id, p.name])), [policies]);
  const range = () => { const h = WINDOWS.find(w => w.id === win)!.hours; const to = new Date(); return { from: new Date(to.getTime() - h * 3600e3).toISOString(), to: to.toISOString() }; };

  async function get(path: string) {
    const res = await fetch(path, { headers: { 'Content-Type': 'application/json', ...headers() } });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`${json?.error || `HTTP ${res.status}`}${json?.code ? ` [${json.code}]` : ''}`);
    return json.data;
  }

  async function loadDashboard() {
    setState('loading'); setError(null);
    try {
      const { from, to } = range();
      const [a, m] = await Promise.all([get(`${API}/analytics?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`), meta ? Promise.resolve(meta) : get(`${API}/meta`)]);
      setAnalytics(a); setMeta(m); setState('ready');
    } catch (e: any) { setError(e.message); setState('error'); }
  }

  async function search(more = false) {
    setListState('loading');
    try {
      const { from, to } = range();
      const q = new URLSearchParams({ from, to, limit: '25' });
      for (const [k, v] of Object.entries(filters)) if (v) q.set(k, v);
      if (more && cursor) q.set('cursor', cursor);
      const data = await get(`${API}/explorer?${q.toString()}`);
      setItems(prev => (more ? [...prev, ...data.items] : data.items));
      setCursor(data.nextCursor); setListState('idle');
    } catch (e: any) { setError(e.message); setListState('error'); }
  }

  useEffect(() => { void loadDashboard(); void search(false); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [win]);

  const m = analytics?.metrics;
  const total = m?.decisionsTotal?.value ?? 0;
  const byOutcome: Record<string, number> = Object.fromEntries((m?.byOutcome?.value || []).map((r: Json) => [r.key, r.count]));
  const cov = m?.explanationCoverage?.value;

  return (
    <div className="bg-[#101827] border border-[#1E2B40] rounded-xl p-5 space-y-5" data-testid="decision-intelligence">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-50">Access Decision Intelligence</h2>
          <p className="text-xs text-[#cbd5e1] max-w-3xl">Why each access decision was made, built from the PDP's recorded evaluation. Explanations are a read model: they never change or delay a decision. Signals from providers that are not integrated are shown as not verified or unavailable.</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-[#cbd5e1]">Window{' '}
            <select aria-label="Time window" value={win} onChange={e => setWin(e.target.value)} className={input}>
              {WINDOWS.map(w => <option key={w.id} value={w.id}>{w.label}</option>)}
            </select>
          </label>
          <button type="button" className={`${btn} bg-slate-900 text-[#e2e8f0] border-slate-600`} onClick={() => { void loadDashboard(); void search(false); }}>Refresh</button>
        </div>
      </div>

      {state === 'loading' && <p role="status" className="text-xs text-[#cbd5e1]">Loading decision analytics…</p>}
      {state === 'error' && <p role="alert" className="text-xs text-[#fda4af]">Could not load decision analytics: {error}</p>}

      {state === 'ready' && m && (
        <>
          <section aria-label="Decision KPIs" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-7 gap-3">
            {[
              ['Decisions', total], ['Allowed', byOutcome.ALLOW || 0], ['Denied by policy', m.deniedByPolicy.value], ['Challenged (step-up)', byOutcome.STEP_UP_AUTHENTICATION || 0],
              ['Restricted', byOutcome.ALLOW_RESTRICTED || 0], ['Device remediation', byOutcome.REQUIRE_DEVICE_REMEDIATION || 0],
            ].map(([label, v]) => (
              <div key={label as string} className={card}><div className="text-xs text-[#cbd5e1]">{label}</div><div className="text-xl font-bold text-slate-50 font-mono" data-kpi={label}>{v as number}</div></div>
            ))}
            <div className={card}><div className="text-xs text-[#cbd5e1]">Explanations</div>
              <div className="text-xs text-[#e2e8f0] font-mono" data-kpi="Explanations">{cov ? `${cov.built} built · ${cov.pending} pending · ${cov.failed} failed` : '—'}</div></div>
          </section>
          {total === 0 && <p role="status" className="text-xs text-[#cbd5e1]">No decisions were recorded in this window.</p>}

          <section className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div className={card}>
              <h3 className="text-xs font-bold text-[#e2e8f0] uppercase tracking-wider mb-2">Trend ({m.trend.bucket})</h3>
              <Bars label="Decisions over time" total={Math.max(1, ...Object.values((m.trend.value as Json[]).reduce((a: Record<string, number>, r: Json) => ({ ...a, [r.bucket]: (a[r.bucket] || 0) + r.count }), {})) as number[])}
                rows={Object.entries((m.trend.value as Json[]).reduce((a: Record<string, number>, r: Json) => ({ ...a, [r.bucket]: (a[r.bucket] || 0) + r.count }), {})).slice(-12).map(([k, v]) => ({ key: k, label: k.replace('T', ' '), count: v as number }))} />
            </div>
            <div className={card}>
              <h3 className="text-xs font-bold text-[#e2e8f0] uppercase tracking-wider mb-2">Reasons</h3>
              <Bars label="Reason distribution" total={(m.byReason.value as Json[]).reduce((a: number, r: Json) => a + r.count, 0)} rows={(m.byReason.value as Json[]).slice(0, 8).map((r: Json) => ({ key: `${r.key}-${r.outcome}`, label: `${human(r.key)} → ${r.outcome}`, count: r.count }))} />
            </div>
            <div className={card}>
              <h3 className="text-xs font-bold text-[#e2e8f0] uppercase tracking-wider mb-2">Identity risk at decision time</h3>
              <Bars label="Risk distribution" total={(m.riskDistribution.value as Json[]).reduce((a: number, r: Json) => a + r.count, 0)} rows={(m.riskDistribution.value as Json[]).map((r: Json) => ({ key: r.key, label: r.key === 'NOT_RECORDED' ? 'Not recorded (no identity)' : r.key, count: r.count }))} />
              <p className="text-xs text-[#94a3b8] mt-2">Directory risk level only; no separate risk engine.</p>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {[['Policy effectiveness', m.byPolicy.value], ['Application patterns', m.byApplication.value]].map(([title, rows]) => (
              <div key={title as string} className={card}>
                <h3 className="text-xs font-bold text-[#e2e8f0] uppercase tracking-wider mb-2">{title as string}</h3>
                {(rows as Json[]).length === 0 ? <p className="text-xs text-[#cbd5e1]">No data in this window.</p> : (
                  <table className="w-full text-xs">
                    <thead><tr className="text-left text-[#cbd5e1]"><th className="py-1 font-semibold">Name</th><th className="font-semibold">Outcome</th><th className="text-right font-semibold">Decisions</th></tr></thead>
                    <tbody>{(rows as Json[]).slice(0, 10).map((r: Json, i: number) => (
                      <tr key={i} className="border-t border-slate-800 text-[#e2e8f0]"><td className="py-1 pr-2 truncate max-w-[16rem]" title={r.name}>{r.name}</td><td>{human(r.decision)}</td><td className="text-right font-mono">{r.count}</td></tr>))}
                    </tbody>
                  </table>
                )}
              </div>
            ))}
          </section>
          <section className={`${card} text-xs text-[#cbd5e1] space-y-1`} aria-label="Unavailable metrics">
            <div><strong className="text-[#e2e8f0]">Per-gateway breakdown:</strong> not available — {m.byGateway.reason}</div>
            <div><strong className="text-[#e2e8f0]">Pending approvals:</strong> not available — {m.pendingApprovals.reason}</div>
          </section>
        </>
      )}

      {/* ── Decision Explorer ─────────────────────────────────────────────── */}
      <section aria-label="Decision explorer" className="space-y-3">
        <h3 className="text-sm font-bold text-slate-50">Decision Explorer</h3>
        <form className="flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); void search(false); }}>
          <label className="text-xs text-[#cbd5e1]">Outcome<br />
            <select className={input} value={filters.decision} onChange={e => setFilters({ ...filters, decision: e.target.value })}>
              <option value="">Any</option>
              {meta && Object.entries(meta.outcomes as Record<string, string>).filter(([k]) => (meta.outcomeSupport.emittedByPdp as string[]).includes(k)).map(([k, v]) => <option key={k} value={k}>{human(v)}</option>)}
            </select></label>
          <label className="text-xs text-[#cbd5e1]">Reason<br />
            <select className={input} value={filters.reasonCode} onChange={e => setFilters({ ...filters, reasonCode: e.target.value })}>
              <option value="">Any</option>
              {(meta?.reasons || []).map((r: Json) => <option key={r.code} value={r.code}>{human(r.code)}</option>)}
            </select></label>
          <label className="text-xs text-[#cbd5e1]">Application<br />
            <select className={input} value={filters.applicationId} onChange={e => setFilters({ ...filters, applicationId: e.target.value })}>
              <option value="">Any</option>{applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select></label>
          <label className="text-xs text-[#cbd5e1]">Deciding policy<br />
            <select className={input} value={filters.policyId} onChange={e => setFilters({ ...filters, policyId: e.target.value })}>
              <option value="">Any</option>{policies.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select></label>
          <label className="text-xs text-[#cbd5e1]">User ID<br />
            <input className={input} value={filters.userId} maxLength={128} onChange={e => setFilters({ ...filters, userId: e.target.value.trim() })} placeholder="exact user ID" /></label>
          <button type="submit" className={`${btn} bg-violet-600 text-slate-50 border-violet-500`}>Search</button>
        </form>
        {listState === 'error' && <p role="alert" className="text-xs text-[#fda4af]">Search failed: {error}</p>}
        {listState !== 'loading' && items.length === 0 && listState !== 'error' && <p role="status" className="text-xs text-[#cbd5e1]">No decisions match these filters in this window.</p>}
        {items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs" aria-label="Decisions">
              <thead><tr className="text-left text-[#cbd5e1]"><th className="py-1.5 font-semibold">Time</th><th className="font-semibold">Outcome</th><th className="font-semibold">User</th><th className="font-semibold">Application</th><th className="font-semibold">Deciding policy</th><th className="font-semibold">Reasons</th><th /></tr></thead>
              <tbody>
                {items.map(it => (
                  <tr key={it.decisionId} className="border-t border-slate-800 text-[#e2e8f0]" data-decision-id={it.decisionId}>
                    <td className="py-1.5 pr-2 whitespace-nowrap font-mono">{fmtTime(it.evaluatedAt)}</td>
                    <td><Badge text={human(it.outcomeLabel)} tone={OUTCOME_TONE[it.decision]} /></td>
                    <td className="pr-2 font-mono">{it.subjectUserId}</td>
                    <td className="pr-2">{appName.get(it.applicationId) || 'Unregistered application'}</td>
                    <td className="pr-2">{it.decidingPolicyId ? polName.get(it.decidingPolicyId) || 'Policy (removed)' : 'None'}</td>
                    <td className="pr-2">{it.reasonCodes.length ? it.reasonCodes.map(human).join(', ') : 'Recorded text only (schema v1)'}</td>
                    <td><button type="button" className={`${btn} bg-slate-900 text-[#e2e8f0] border-slate-600`} onClick={() => setSelected(it.decisionId)} aria-label={`Explain decision ${it.decisionId}`}>Explain</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {listState === 'loading' && <p role="status" className="text-xs text-[#cbd5e1]">Loading decisions…</p>}
        {cursor && listState !== 'loading' && <button type="button" className={`${btn} bg-slate-900 text-[#e2e8f0] border-slate-600`} onClick={() => void search(true)}>Load more</button>}
      </section>

      {selected && <DecisionDrawer id={selected} onClose={() => setSelected(null)} get={get} headers={headers} notify={notify} appName={appName} polName={polName} />}
    </div>
  );
};

// ── Drawer ───────────────────────────────────────────────────────────────────
function DecisionDrawer({ id, onClose, get, headers, notify, appName, polName }: { id: string; onClose: () => void; get: (p: string) => Promise<Json>; headers: () => Record<string, string>; notify: (m: string) => void; appName: Map<string, string>; polName: Map<string, string> }) {
  const [view, setView] = useState<'explanation' | 'timeline' | 'trace'>('explanation');
  const [ex, setEx] = useState<Json | null>(null);
  const [tl, setTl] = useState<Json | null>(null);
  const [ev, setEv] = useState<Json | null>(null);
  const [replays, setReplays] = useState<Json[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  async function load() {
    setErr(null);
    try {
      const [a, b, c, d] = await Promise.all([get(`${API}/${encodeURIComponent(id)}/explanation`), get(`${API}/${encodeURIComponent(id)}/timeline`), get(`${API}/${encodeURIComponent(id)}/evidence`), get(`${API}/${encodeURIComponent(id)}/replays`)]);
      setEx(a); setTl(b); setEv(c); setReplays(d);
    } catch (e: any) { setErr(e.message); }
  }
  useEffect(() => {
    void load(); ref.current?.focus();
    // Capture phase on window: another app-level listener stops Escape before it bubbles (Z7-F-01).
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && ref.current?.contains(document.activeElement)) onClose(); };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [id]);

  async function replay() {
    setBusy(true); setErr(null);
    try {
      const key = `ui-${(globalThis.crypto as any)?.randomUUID ? (globalThis.crypto as any).randomUUID() : String(Date.now())}`;
      const res = await fetch(`${API}/${encodeURIComponent(id)}/replay`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key, ...headers() }, body: JSON.stringify({ mode: 'REPLAY_AS_RECORDED' }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.code === 'STEP_UP_REQUIRED' ? 'Step-up MFA required: re-authenticate with MFA, then retry.' : `${json?.error || `HTTP ${res.status}`}${json?.code ? ` [${json.code}]` : ''}`);
      notify(`Replay result: ${json.data.result}${json.data.reasonCode ? ` (${json.data.reasonCode})` : ''}`);
      await load();
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }

  const x = ex?.explanation;
  const sig = (prefix: string) => (x?.signals || []).filter((s: Json) => s.signal.startsWith(prefix));
  const Section = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
    <section className="border-t border-slate-800 pt-3" aria-labelledby={`sec-${n}`}><h4 id={`sec-${n}`} className="text-xs font-bold text-[#e2e8f0] uppercase tracking-wider mb-1.5">{n}. {title}</h4>{children}</section>
  );
  const SignalList = ({ rows }: { rows: Json[] }) => rows.length === 0 ? <p className="text-xs text-[#cbd5e1]">Not recorded.</p> : (
    <ul className="space-y-1 text-xs">{rows.map((s: Json) => (
      <li key={s.signal} className="text-[#e2e8f0]"><span className="font-mono">{s.signal}</span>: <StatusText value={s.status} /> <span className="text-[#cbd5e1]">— {s.detail}</span><div className="text-[#94a3b8]">Provenance: {s.provenance}</div></li>))}</ul>
  );

  // Portalled to <body> so no ancestor stacking context (the app header) can cover it (Z7-F-04).
  // The wrapper keeps the dark-surface scope for descendants but renders no box (display: contents),
  // so the global light-theme gradient on dark-surface roots is never painted (Z7-F-03).
  return createPortal(
    <div className="dark-surface" data-theme-surface="dark" style={{ display: 'contents' }}>
    <div className="fixed inset-0 z-[1000] flex justify-end bg-black/60" role="presentation" onClick={onClose}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Decision explanation" onClick={e => e.stopPropagation()}
        // Not a second dark-surface root: the global light-theme rule paints dark-surface roots with a
        // gradient whose middle stop is light (Z7-F-03). The drawer inherits the scoped rules of the
        // enclosing Command Center surface and sets an opaque background of its own.
        style={{ backgroundColor: '#0B1220', backgroundImage: 'none' }}
        className="w-full max-w-3xl h-full overflow-y-auto border-l border-slate-700 p-5 space-y-3 focus:outline-none">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-50">Decision {id}</h3>
            {x && <p className="text-xs text-[#cbd5e1]">{fmtTime(x.decision.evaluatedAt)} · engine {x.evaluator.engineVersion} · template {x.templateVersion ?? ''}</p>}
          </div>
          <button type="button" className={`${btn} bg-slate-900 text-[#e2e8f0] border-slate-600`} onClick={onClose}>Close</button>
        </div>
        <div className="flex gap-1.5" role="tablist" aria-label="Decision views">
          {(['explanation', 'timeline', 'trace'] as const).map(v => (
            <button key={v} role="tab" aria-selected={view === v} type="button" onClick={() => setView(v)} className={`${btn} ${view === v ? 'bg-violet-600 text-slate-50 border-violet-500' : 'bg-slate-900 text-[#e2e8f0] border-slate-600'}`}>{v === 'trace' ? 'Policy trace' : human(v)}</button>
          ))}
        </div>
        {err && <p role="alert" className="text-xs text-[#fda4af]">{err}</p>}
        {!ex && !err && <p role="status" className="text-xs text-[#cbd5e1]">Loading…</p>}
        {ex && ex.status !== 'EXPLANATION_BUILT' && (
          <p role="status" className="text-xs text-[#fcd34d]">{ex.status === 'EXPLANATION_PENDING' ? 'Explanation pending: it is built shortly after the decision and does not affect access.' : `Explanation failed (${ex.errorCode}). Access was not affected; the outbox sweep does not overwrite failures.`}</p>
        )}

        {view === 'explanation' && x && (
          <div className="space-y-1">
            <Section n={1} title="Outcome and summary">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#e2e8f0]"><Badge text={human(x.decision.outcomeLabel)} tone={OUTCOME_TONE[x.decision.outcome]} /><span>{x.summary}</span></div>
              <div className="text-xs text-[#cbd5e1] mt-1">User <span className="font-mono">{x.decision.subjectUserId}</span> · application {appName.get(x.decision.applicationId) || 'Unregistered application'} · deciding policy {x.decision.decidingPolicyId ? `${polName.get(x.decision.decidingPolicyId) || 'Policy'} v${x.decision.decidingPolicyVersion}` : 'none (deny by default or baseline)'}</div>
            </Section>
            <Section n={2} title="Reasons">
              <ul className="space-y-1 text-xs">{x.reasons.map((r: Json, i: number) => (
                <li key={i} className="text-[#e2e8f0]"><Badge text={r.code ? human(r.code) : 'Recorded text'} />{' '}{r.outcome && <span className="text-[#cbd5e1]">→ {r.outcome}{r.contributesToFinal ? ' (decisive)' : ''}</span>}<div>{r.text}</div></li>))}</ul>
            </Section>
            <Section n={3} title="Identity and authentication"><SignalList rows={[...sig('identity'), ...sig('authentication')]} /></Section>
            <Section n={4} title="Device"><SignalList rows={sig('device')} /></Section>
            <Section n={5} title="Network context"><SignalList rows={sig('network')} /></Section>
            <Section n={6} title="Policy evaluation">
              <p className="text-xs text-[#cbd5e1]">Baseline {x.policyTrace.baselineOutcome || '—'} · policy outcome {x.policyTrace.policyOutcome || '—'} · {x.policyTrace.policies.length} polic{x.policyTrace.policies.length === 1 ? 'y' : 'ies'} in the enforced set. See “Policy trace”.</p>
            </Section>
            <Section n={7} title="Conflicts">{x.conflicts.length === 0 ? <p className="text-xs text-[#cbd5e1]">No conflicting applicable rules.</p> : <ul className="text-xs text-[#e2e8f0] space-y-1">{x.conflicts.map((c: Json, i: number) => <li key={i}>{c.description} Winner: <strong>{c.winner}</strong> ({c.rule}).</li>)}</ul>}</Section>
            <Section n={8} title="Risk"><p className="text-xs text-[#e2e8f0]">{x.risk.assessed ? `${x.risk.level}${x.risk.score !== null ? ` (score ${x.risk.score})` : ''} — ${x.risk.source}` : x.risk.source}</p></Section>
            <Section n={9} title="Remediation">{x.remediation.length === 0 ? <p className="text-xs text-[#cbd5e1]">No remediation needed.</p> : <ul className="list-disc pl-4 text-xs text-[#e2e8f0]">{x.remediation.map((r: string) => <li key={r}>{r}</li>)}</ul>}</Section>
            <Section n={10} title="Evidence and integrity">
              <div className="text-xs text-[#e2e8f0] space-y-0.5 break-all">
                <div>Decision digest: <span className="font-mono">{ev?.decisionDigest || '—'}</span></div>
                <div>Input digest: <span className="font-mono">{ev?.inputDigest || 'not recorded (schema v1)'}</span></div>
                <div>Explanation digest: <span className="font-mono">{ev?.explanationDigest || '—'}</span> · ledger record <span className="font-mono">{ev?.ledgerRecordId || '—'}</span></div>
                <div>{ev?.items?.length || 0} evidence references{ev?.danglingReferences?.length ? ` · dangling: ${ev.danglingReferences.join(', ')}` : ' · no dangling references'}</div>
                <div className="text-[#94a3b8]">{ev?.redaction}</div>
              </div>
              {x.limitations.length > 0 && <ul className="mt-1 text-xs text-[#94a3b8] list-disc pl-4">{x.limitations.map((l: string) => <li key={l}>{l}</li>)}</ul>}
            </Section>
          </div>
        )}

        {view === 'timeline' && tl && (
          <div className="space-y-3 text-xs">
            <table className="w-full" aria-label="Pipeline stages">
              <thead><tr className="text-left text-[#cbd5e1]"><th className="py-1 font-semibold">Stage</th><th className="font-semibold">State</th><th className="font-semibold">Execution</th><th className="font-semibold">Detail</th></tr></thead>
              <tbody>{tl.stages.map((s: Json) => (
                <tr key={s.stage} className="border-t border-slate-800 text-[#e2e8f0] align-top"><td className="py-1 pr-2 font-mono">{s.stage}</td><td className="pr-2"><StatusText value={s.state} /></td><td className="pr-2"><StatusText value={s.execution} /></td><td className="text-[#cbd5e1]">{s.detail}</td></tr>))}
              </tbody>
            </table>
            <p className="text-[#94a3b8]">{tl.note}</p>
            <ol className="space-y-1">{tl.events.map((e: Json, i: number) => (
              <li key={i} className="text-[#e2e8f0]"><span className="font-mono text-[#cbd5e1]">{e.at ? fmtTime(e.at) : 'not yet'}</span> · <strong>{human(e.type)}</strong> — {e.detail}</li>))}
            </ol>
          </div>
        )}

        {view === 'trace' && x && (
          <div className="space-y-3 text-xs">
            <p className="text-[#cbd5e1]">{x.policyTrace.combiningRule}</p>
            {!x.policyTrace.recorded && <p className="text-[#fcd34d]">The enforced policy set was not recorded for this decision (schema v1); only evaluated policies are shown.</p>}
            {x.policyTrace.policies.map((p: Json) => (
              <div key={p.policyId} className={card}>
                <div className="flex flex-wrap items-center gap-2"><strong className="text-slate-50">{p.name}</strong><span className="text-[#cbd5e1]">v{p.version ?? '?'} · {p.algorithm || 'algorithm not recorded'}</span><StatusText value={p.status} /></div>
                {p.whyNotDeciding && <p className="text-[#fcd34d] mt-1">{p.whyNotDeciding}</p>}
                {p.status === 'NOT_APPLICABLE' ? <p className="text-[#cbd5e1] mt-1">Does not target this application; not evaluated.</p> : (
                  <ul className="mt-2 space-y-1.5">{p.rules.map((r: Json) => (
                    <li key={r.ruleId} className="text-[#e2e8f0]"><span className="font-mono">{r.ruleId}</span> {r.effect && <span className="text-[#cbd5e1]">({r.effect})</span>} — <StatusText value={r.status} />{r.note && <span className="text-[#cbd5e1]"> · {r.note}</span>}
                      {r.predicates.length > 0 && <ul className="pl-4 mt-0.5">{r.predicates.map((pr: Json, i: number) => <li key={i} className="text-[#cbd5e1]"><span className={pr.result === 'PASS' ? 'text-[#6ee7b7]' : 'text-[#fda4af]'}>{pr.result}</span> {pr.attribute}: {pr.detail}</li>)}</ul>}
                    </li>))}</ul>
                )}
              </div>
            ))}
          </div>
        )}

        <section className="border-t border-slate-800 pt-3 space-y-2" aria-label="Replay">
          <div className="flex items-center gap-2">
            <button type="button" disabled={busy} onClick={() => void replay()} className={`${btn} bg-slate-900 text-[#e2e8f0] border-slate-600`} title="Requires ztna.policy_admin and step-up MFA">Replay as recorded</button>
            <span className="text-xs text-[#94a3b8]">Read-only re-evaluation on recorded inputs and policy versions. Requires step-up MFA. Nothing is enforced.</span>
          </div>
          {replays.length > 0 && <ul className="text-xs space-y-0.5">{replays.map(r => <li key={r.id} className="text-[#e2e8f0]"><span className="font-mono text-[#cbd5e1]">{fmtTime(r.createdAt)}</span> · <StatusText value={r.result} />{r.reasonCode ? ` (${r.reasonCode})` : ''}{r.record?.differences?.length ? ` · differs: ${r.record.differences.map((d: Json) => d.field).join(', ')}` : ''}</li>)}</ul>}
        </section>
      </div>
    </div>
    </div>,
    document.body,
  );
}

export default ZtnaDecisionIntelligence;
