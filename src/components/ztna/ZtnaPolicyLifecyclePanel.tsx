// ============================================================================
// SKANDA ZTNA — POLICY LIFECYCLE PANEL (P1 item 6, ADR-009)
// Path: src/components/ztna/ZtnaPolicyLifecyclePanel.tsx
//
// Stage stepper, lint findings, per-policy test results, version diff,
// transition history, what-if replay and gated lifecycle actions. Every action
// calls the server; the server enforces gates, SoD and step-up MFA. The UI never
// infers success — it shows exactly what the API returned.
// ============================================================================

import React, { useState } from 'react';
import type { ZtnaPolicy, ZtnaPolicyLintFinding, ZtnaPolicyTestResult, ZtnaPolicyTransition } from '../../types/ztnaTypes';

const STAGES = ['DRAFT', 'SIMULATE', 'MONITOR', 'ENFORCE'] as const;

/** Mirrors server lifecycleStatus(): legacy statuses normalised for display. */
export function displayStage(p: Pick<ZtnaPolicy, 'status'>): string {
  if (p.status === 'PUBLISHED') return 'ENFORCE';
  if (p.status === 'ARCHIVED') return 'RETIRED';
  if (p.status === 'IN_REVIEW') return 'DRAFT';
  return p.status;
}

const NEXT: Record<string, Array<{ target: string; label: string; stepUp: boolean }>> = {
  DRAFT: [{ target: 'SIMULATE', label: 'Freeze & simulate', stepUp: true }, { target: 'RETIRED', label: 'Retire', stepUp: true }],
  SIMULATE: [{ target: 'MONITOR', label: 'Approve for shadow (MONITOR)', stepUp: true }, { target: 'DRAFT', label: 'Back to draft', stepUp: true }, { target: 'RETIRED', label: 'Retire', stepUp: true }],
  MONITOR: [{ target: 'ENFORCE', label: 'Approve & enforce', stepUp: true }, { target: 'DRAFT', label: 'Back to draft', stepUp: true }, { target: 'RETIRED', label: 'Retire', stepUp: true }],
  ENFORCE: [{ target: 'RETIRED', label: 'Retire', stepUp: true }],
  RETIRED: [],
};

const btn = 'px-2.5 py-1 rounded-md text-xs font-semibold border focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 disabled:opacity-50';

interface Props {
  policy: ZtnaPolicy;
  headers: () => Record<string, string>;
  onChanged: () => void;
  notify: (msg: string) => void;
}

type Pane = 'none' | 'lint' | 'tests' | 'diff' | 'history' | 'whatif';

export const ZtnaPolicyLifecyclePanel: React.FC<Props> = ({ policy, headers, onChanged, notify }) => {
  const stage = displayStage(policy);
  const [pane, setPane] = useState<Pane>('none');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lint, setLint] = useState<ZtnaPolicyLintFinding[] | null>(null);
  const [tests, setTests] = useState<{ passed: number; total: number; results: ZtnaPolicyTestResult[] } | null>(null);
  const [diff, setDiff] = useState<any | null>(null);
  const [history, setHistory] = useState<ZtnaPolicyTransition[] | null>(null);
  const [whatIf, setWhatIf] = useState<any | null>(null);
  const [reason, setReason] = useState('');
  const [rollbackTo, setRollbackTo] = useState('');

  const base = `/api/v1/ztna/policies/${encodeURIComponent(policy.id)}`;

  async function call(path: string, init?: RequestInit): Promise<any | null> {
    setBusy(true); setError(null);
    try {
      const res = await fetch(`${base}${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...headers() } });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = json?.code === 'STEP_UP_REQUIRED'
          ? 'Step-up MFA required: re-authenticate with MFA, then retry.'
          : `${json?.error || `Request failed (HTTP ${res.status})`}${json?.code ? ` [${json.code}]` : ''}`;
        setError(msg);
        return null;
      }
      return json.data;
    } catch {
      setError('Network error — the server could not be reached.');
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function open(next: Pane) {
    if (pane === next) { setPane('none'); return; }
    setPane(next);
    if (next === 'lint') setLint(await call('/lint'));
    if (next === 'tests') setTests(await call('/test', { method: 'POST', body: '{}' }));
    if (next === 'diff') setDiff(policy.enforcedVersion ? await call('/diff?from=enforced&to=current') : null);
    if (next === 'history') setHistory(await call('/transitions'));
    if (next === 'whatif') setWhatIf(await call('/what-if', { method: 'POST', body: JSON.stringify({ windowHours: 168 }) }));
  }

  async function transition(target: string) {
    if (reason.trim().length < 5) { setError('Enter a reason (min 5 characters) — it is recorded in the audit trail.'); return; }
    const data = await call('/transition', { method: 'POST', body: JSON.stringify({ targetStatus: target, reason }) });
    if (data) { notify(`Policy "${policy.name}" v${data.currentVersion} → ${data.status}`); setReason(''); onChanged(); }
  }

  async function rollback() {
    const v = Number(rollbackTo);
    if (!Number.isInteger(v) || v < 1) { setError('Enter the version number to restore.'); return; }
    if (reason.trim().length < 5) { setError('Enter a reason (min 5 characters) — it is recorded in the audit trail.'); return; }
    const data = await call('/rollback', { method: 'POST', body: JSON.stringify({ toVersion: v, reason }) });
    if (data) { notify(`Rolled back "${policy.name}": v${data.enforcedVersion} enforced`); setReason(''); setRollbackTo(''); onChanged(); }
  }

  const stageIdx = STAGES.indexOf(stage as any);
  const legacy = !!policy.legacyUnverified;

  return (
    <div className="space-y-3 border-t border-slate-800 pt-3" data-testid={`policy-lifecycle-${policy.id}`}>
      {/* Stage stepper — text + position, never colour alone */}
      <ol className="flex flex-wrap items-center gap-1.5 text-xs" aria-label="Policy lifecycle stage">
        {STAGES.map((s, i) => {
          const current = s === stage;
          const done = stageIdx > i;
          return (
            <li key={s} className="flex items-center gap-1.5">
              <span
                aria-current={current ? 'step' : undefined}
                className={`px-2 py-0.5 rounded border font-semibold ${current ? 'bg-violet-500/15 text-[#ddd6fe] border-violet-400/60' : done ? 'bg-slate-800 text-[#cbd5e1] border-slate-600' : 'bg-transparent text-[#94a3b8] border-slate-700'}`}
              >
                {done ? '✓ ' : ''}{s}
              </span>
              {i < STAGES.length - 1 && <span aria-hidden="true" className="text-[#64748b]">→</span>}
            </li>
          );
        })}
        {stage === 'RETIRED' && <li className="px-2 py-0.5 rounded border font-semibold bg-slate-800 text-[#e2e8f0] border-slate-500">RETIRED</li>}
        <li className="ml-auto text-[#cbd5e1]">
          Enforced version: <strong className="text-slate-50">{policy.enforcedVersion ? `v${policy.enforcedVersion}` : 'none'}</strong>
          {policy.enforcedVersion && policy.enforcedVersion !== policy.currentVersion && (
            <span className="ml-1 text-[#fcd34d]">(v{policy.currentVersion} in {stage})</span>
          )}
        </li>
      </ol>

      {stage === 'MONITOR' && (
        <p className="text-xs text-[#fcd34d]">Shadow mode: this version is evaluated on every real request and logged on the decision record. It does not grant or deny access.</p>
      )}

      {legacy ? (
        <p className="text-xs text-[#fda4af]">Legacy policy without stored rules — cannot be promoted. Re-author it.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Policy analysis">
            {([['lint', 'Lint'], ['tests', `Run tests (${policy.testCases?.length || 0})`], ['diff', 'Diff vs enforced'], ['history', 'History'], ['whatif', 'What-if replay']] as Array<[Pane, string]>).map(([k, label]) => (
              <button key={k} type="button" disabled={busy} aria-expanded={pane === k} onClick={() => open(k)}
                className={`${btn} ${pane === k ? 'bg-slate-700 text-slate-50 border-slate-500' : 'bg-slate-900 text-[#e2e8f0] border-slate-700 hover:bg-slate-800'}`}>
                {label}
              </button>
            ))}
          </div>

          {pane === 'lint' && lint && (
            lint.length === 0
              ? <p className="text-xs text-[#6ee7b7]">No lint findings.</p>
              : <ul className="space-y-1 text-xs">{lint.map((f, i) => (
                  <li key={i} className="flex gap-2">
                    <span className={`px-1.5 rounded border font-bold ${f.severity === 'ERROR' ? 'text-[#fda4af] border-rose-500/40' : 'text-[#fcd34d] border-amber-500/40'}`}>{f.severity}</span>
                    <span className="font-mono text-[#cbd5e1]">{f.code}</span>
                    <span className="text-[#e2e8f0]">{f.message}</span>
                  </li>))}
                </ul>
          )}

          {pane === 'tests' && tests && (
            <div className="text-xs space-y-1">
              <p className={tests.total > 0 && tests.passed === tests.total ? 'text-[#6ee7b7]' : 'text-[#fda4af]'}>
                {tests.total === 0 ? 'No test cases defined — at least one passing test case is required before MONITOR.' : `${tests.passed}/${tests.total} test cases pass (evaluated against v${policy.currentVersion}; not recorded).`}
              </p>
              <ul className="space-y-0.5">{tests.results.map(r => (
                <li key={r.testCaseId} className="text-[#e2e8f0]">
                  <span className={r.passed ? 'text-[#6ee7b7]' : 'text-[#fda4af]'}>{r.passed ? 'PASS' : 'FAIL'}</span> {r.name} — expected {r.expectedDecision}, got {r.actualDecision}
                </li>))}
              </ul>
            </div>
          )}

          {pane === 'diff' && (
            !policy.enforcedVersion ? <p className="text-xs text-[#cbd5e1]">No version is enforced yet; nothing to compare.</p>
            : diff && (
              <div className="text-xs space-y-1">
                <p className="text-[#cbd5e1]">v{diff.from} (enforced) → v{diff.to} (current)</p>
                {diff.rules.length === 0 && diff.metadata.length === 0 && <p className="text-[#cbd5e1]">No differences.</p>}
                <ul className="space-y-0.5 font-mono">
                  {diff.metadata.map((m: any) => <li key={m.field} className="text-[#e2e8f0]">~ {m.field}: {JSON.stringify(m.from)} → {JSON.stringify(m.to)}</li>)}
                  {diff.rules.map((r: any) => (
                    <li key={r.ruleId + r.change} className={r.change === 'ADDED' ? 'text-[#6ee7b7]' : r.change === 'REMOVED' ? 'text-[#fda4af]' : 'text-[#fcd34d]'}>
                      {r.change === 'ADDED' ? '+' : r.change === 'REMOVED' ? '−' : '~'} {r.change} {r.name}
                      {r.fields?.map((f: any) => <div key={f.field} className="pl-4 text-[#cbd5e1]">{f.field}: {JSON.stringify(f.from)} → {JSON.stringify(f.to)}</div>)}
                    </li>))}
                </ul>
              </div>
            )
          )}

          {pane === 'history' && history && (
            history.length === 0 ? <p className="text-xs text-[#cbd5e1]">No lifecycle transitions recorded.</p>
            : <ul className="text-xs space-y-0.5">{history.map(h => (
                <li key={h.id} className="text-[#e2e8f0]">
                  <span className="font-mono text-[#94a3b8]">{new Date(h.at).toLocaleString()}</span> v{h.version} {h.fromStatus} → <strong>{h.toStatus}</strong> by {h.actorEmail} — “{h.reason}”
                </li>))}
              </ul>
          )}

          {pane === 'whatif' && whatIf && (
            <div className="text-xs space-y-1" role="region" aria-label="What-if replay result">
              <p className="text-[#fcd34d] font-semibold">SIMULATION — not enforced, not recorded.</p>
              <p className="text-[#e2e8f0]">Replayed {whatIf.replayed} recorded decisions from the last {whatIf.windowHours} h against v{whatIf.version}: <strong>{whatIf.changed}</strong> outcome(s) would change{whatIf.skipped ? `, ${whatIf.skipped} skipped (no request context)` : ''}.</p>
              {Object.keys(whatIf.transitions).length > 0 && (
                <ul className="font-mono text-[#cbd5e1]">{Object.entries(whatIf.transitions).map(([k, v]) => <li key={k}>{k}: {String(v)}</li>)}</ul>
              )}
              <p className="text-[#94a3b8]">{whatIf.caveat}</p>
            </div>
          )}

          <div className="flex flex-wrap items-end gap-2">
            <label className="flex-1 min-w-[12rem] text-xs text-[#cbd5e1]">
              Reason (audited)
              <input value={reason} onChange={e => setReason(e.target.value)} maxLength={1000}
                className="mt-1 w-full px-2 py-1 rounded-md bg-slate-950 border border-slate-700 text-slate-50 text-xs"
                placeholder="Why this change?" />
            </label>
            {(NEXT[stage] || []).map(a => (
              <button key={a.target} type="button" disabled={busy} onClick={() => transition(a.target)}
                className={`${btn} ${a.target === 'ENFORCE' ? 'bg-violet-600 hover:bg-violet-700 text-slate-50 border-violet-500' : a.target === 'RETIRED' ? 'bg-slate-900 text-[#fda4af] border-rose-500/40 hover:bg-slate-800' : 'bg-slate-900 text-[#e2e8f0] border-slate-600 hover:bg-slate-800'}`}
                title={a.stepUp ? 'Requires step-up MFA' : undefined}>
                {a.label}
              </button>
            ))}
            <label className="text-xs text-[#cbd5e1]">
              Roll back to v
              <input value={rollbackTo} onChange={e => setRollbackTo(e.target.value.replace(/[^0-9]/g, ''))} inputMode="numeric" aria-label="Version to roll back to"
                className="ml-1 w-12 px-1.5 py-1 rounded-md bg-slate-950 border border-slate-700 text-slate-50 text-xs" />
            </label>
            <button type="button" disabled={busy || !rollbackTo} onClick={rollback}
              className={`${btn} bg-slate-900 text-[#fcd34d] border-amber-500/40 hover:bg-slate-800`} title="Requires step-up MFA">
              Roll back
            </button>
          </div>
          <p className="text-xs text-[#94a3b8]">Promotions need a different approver than the version's author, no lint errors and all test cases passing. Lifecycle changes and rollback require step-up MFA.</p>
        </>
      )}

      {error && <p role="alert" className="text-xs text-[#fda4af]">{error}</p>}
    </div>
  );
};

export default ZtnaPolicyLifecyclePanel;
