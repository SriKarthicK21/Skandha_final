import React from 'react';
import { AlertTriangle, Inbox, Lock, RefreshCw } from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// PageLayout — the one page frame every screen should use.
// Order: breadcrumbs → title (the page's only <h1>) → one-line description →
// actions → optional tabs/filters → content. The `state` prop swaps the content
// for a standard loading / empty / error / no-permission view so no page has to
// invent its own.
// ─────────────────────────────────────────────────────────────────────────────

export type PageState =
  | { kind: 'ready' }
  | { kind: 'loading'; label?: string }
  | { kind: 'empty'; title: string; description?: string; action?: React.ReactNode }
  | { kind: 'error'; title?: string; description?: string; onRetry?: () => void }
  | { kind: 'no-permission'; description?: string };

export interface PageLayoutProps {
  title: string;
  description?: string;
  breadcrumbs?: string[];
  actions?: React.ReactNode;
  toolbar?: React.ReactNode;
  state?: PageState;
  children?: React.ReactNode;
  /** 'reading' caps width for text-heavy pages; 'full' for data-heavy pages */
  width?: 'reading' | 'full';
}

export const StateView: React.FC<{ state: Exclude<PageState, { kind: 'ready' }> }> = ({ state }) => {
  if (state.kind === 'loading') {
    return (
      <div role="status" aria-live="polite" className="py-10 space-y-3">
        <span className="sr-only">{state.label || 'Loading…'}</span>
        <div aria-hidden className="h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-800 motion-safe:animate-pulse" />
        <div aria-hidden className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800 motion-safe:animate-pulse" />
        <div aria-hidden className="h-24 w-full rounded-lg bg-slate-200 dark:bg-slate-800 motion-safe:animate-pulse" />
      </div>
    );
  }
  const config = {
    empty: { Icon: Inbox, title: state.kind === 'empty' ? state.title : '', tone: 'text-slate-500' },
    error: { Icon: AlertTriangle, title: (state.kind === 'error' && state.title) || 'Something went wrong', tone: 'text-rose-600 dark:text-rose-400' },
    'no-permission': { Icon: Lock, title: 'You don’t have access to this page', tone: 'text-slate-500' },
  }[state.kind];
  const description =
    state.kind === 'no-permission'
      ? state.description || 'Ask your organisation administrator to give your role access.'
      : 'description' in state
      ? state.description
      : undefined;
  return (
    <div role={state.kind === 'error' ? 'alert' : 'status'} className="py-12 px-4 flex flex-col items-center text-center">
      <config.Icon aria-hidden className={`w-8 h-8 ${config.tone}`} />
      <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">{config.title}</h2>
      {description && <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300 max-w-md">{description}</p>}
      {state.kind === 'empty' && state.action && <div className="mt-4">{state.action}</div>}
      {state.kind === 'error' && state.onRetry && (
        <button
          type="button"
          onClick={state.onRetry}
          className="mt-4 h-9 px-4 inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <RefreshCw aria-hidden className="w-4 h-4" /> Try again
        </button>
      )}
    </div>
  );
};

export const PageLayout: React.FC<PageLayoutProps> = ({
  title,
  description,
  breadcrumbs,
  actions,
  toolbar,
  state = { kind: 'ready' },
  children,
  width = 'full',
}) => (
  <div className={`w-full ${width === 'reading' ? 'max-w-3xl' : ''} mx-auto`}>
    {breadcrumbs && breadcrumbs.length > 0 && (
      <nav aria-label="Breadcrumb" className="mb-2">
        <ol className="flex flex-wrap items-center gap-1 text-xs text-slate-600 dark:text-slate-400">
          {breadcrumbs.map((b, i) => (
            <li key={`${b}-${i}`} className="flex items-center gap-1">
              {i > 0 && <span aria-hidden>/</span>}
              <span aria-current={i === breadcrumbs.length - 1 ? 'page' : undefined}>{b}</span>
            </li>
          ))}
        </ol>
      </nav>
    )}
    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 max-w-3xl">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
    {toolbar && <div className="mt-4">{toolbar}</div>}
    <div className="mt-5">{state.kind === 'ready' ? children : <StateView state={state} />}</div>
  </div>
);

export default PageLayout;
