import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// ProductTour — a short, step-by-step "how to use SKANDA" walkthrough.
//
// • Each step points at a real control on screen through a `data-tour="…"`
//   attribute. If that control is not visible (small screen, collapsed menu),
//   the step is shown in the centre of the screen instead — it never breaks.
// • Plain language, one idea per step.
// • Keyboard: → / Enter next, ← back, Esc closes. Focus moves into the card and
//   returns to where it was when the tour closes.
// • Starts automatically once after onboarding; can be replayed any time from
//   the sidebar ("How to use SKANDA") or Help menu (event `skanda:start-tour`).
// ─────────────────────────────────────────────────────────────────────────────

export const TOUR_STORAGE_KEY = 'skanda_tour_completed_v1';

export interface TourStep {
  target?: string; // value of data-tour attribute
  title: string;
  body: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    title: 'Welcome to SKANDA',
    body: 'SKANDA helps your company show customers and auditors that you keep information safe. This short tour shows you where everything is. It takes about one minute.',
  },
  {
    target: 'sidebar',
    title: 'The menu on the left',
    body: 'Everything lives in this menu. The places are in the order most companies work: set up, find risks, protect, prove it, then check it.',
  },
  {
    target: 'nav-home',
    title: '1. Home',
    body: 'Start here every day. Home tells you where you stand and the next thing to do.',
  },
  {
    target: 'nav-compliance',
    title: '2. My Compliance',
    body: 'Pick the standard you want to meet (for example ISO 27001) and follow the step-by-step plan.',
  },
  {
    target: 'nav-organisation',
    title: '3. Organisation',
    body: 'Describe your company: teams, systems, data and suppliers. SKANDA uses this to suggest what you need.',
  },
  {
    target: 'nav-risks_controls',
    title: '4. Risks & Controls',
    body: 'Write down what could go wrong, then the protections (controls) and policies you use to stop it.',
  },
  {
    target: 'nav-evidence',
    title: '5. Evidence',
    body: 'Upload proof that a control works, like a screenshot or report. Uploading is not the end: a reviewer must approve it before it counts.',
  },
  {
    target: 'nav-audits',
    title: '6. Audits',
    body: 'Check yourself before the real auditor does. Problems you find become tasks to fix.',
  },
  {
    target: 'header-search',
    title: 'Can’t find something?',
    body: 'Use search (or press Ctrl + K) to jump to any page by name.',
  },
  {
    target: 'header-copilot',
    title: 'Ask the assistant',
    body: 'The AI assistant explains terms and drafts text for you. It never approves anything — a person always decides.',
  },
  {
    target: 'header-help',
    title: 'Need help later?',
    body: 'Replay this tour any time from Help, or from “How to use SKANDA” at the bottom of the menu.',
  },
];

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function findVisibleTarget(name?: string): HTMLElement | null {
  if (!name) return null;
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`));
  return (
    nodes.find((n) => {
      const r = n.getBoundingClientRect();
      const s = getComputedStyle(n);
      return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
    }) || null
  );
}

export interface ProductTourProps {
  open: boolean;
  onClose: (completed: boolean) => void;
  steps?: TourStep[];
}

export const ProductTour: React.FC<ProductTourProps> = ({ open, onClose, steps = TOUR_STEPS }) => {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const step = steps[index];
  const isLast = index === steps.length - 1;

  useEffect(() => {
    if (open) {
      setIndex(0);
      returnFocus.current = document.activeElement as HTMLElement | null;
    }
  }, [open]);

  const measure = useCallback(() => {
    if (!open) return;
    const el = findVisibleTarget(step?.target);
    if (!el) {
      setRect(null);
      return;
    }
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const r = el.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [open, step]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    if (!open) return;
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [open, measure]);

  useEffect(() => {
    if (open) cardRef.current?.focus();
  }, [open, index]);

  const close = useCallback(
    (completed: boolean) => {
      onClose(completed);
      returnFocus.current?.focus?.();
    },
    [onClose],
  );

  const next = useCallback(() => (isLast ? close(true) : setIndex((i) => i + 1)), [isLast, close]);
  const back = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close(false);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      next();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      back();
    } else if (e.key === 'Tab') {
      // keep focus inside the card
      const f = cardRef.current?.querySelectorAll<HTMLElement>('button');
      if (!f || f.length === 0) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  if (!open || !step) return null;

  // Card position: next to the target when there is room, otherwise centred.
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const cardW = Math.min(360, vw - 24);
  let style: React.CSSProperties = { left: (vw - cardW) / 2, top: Math.max(16, vh / 2 - 140), width: cardW };
  if (rect) {
    const pad = 12;
    if (rect.left + rect.width + pad + cardW < vw) {
      style = { left: rect.left + rect.width + pad, top: Math.min(Math.max(12, rect.top), vh - 260), width: cardW };
    } else if (rect.top + rect.height + pad + 220 < vh) {
      style = { left: Math.min(Math.max(12, rect.left + rect.width - cardW), vw - cardW - 12), top: rect.top + rect.height + pad, width: cardW };
    } else {
      style = { left: Math.min(Math.max(12, rect.left), vw - cardW - 12), top: Math.max(12, rect.top - 240), width: cardW };
    }
  }

  const titleId = 'skanda-tour-title';
  const bodyId = 'skanda-tour-body';

  return (
    <div className="fixed inset-0 z-[200]" aria-live="polite">
      {/* Dim the page; leave a clear window around the highlighted control */}
      {rect ? (
        <div
          aria-hidden="true"
          className="fixed rounded-lg pointer-events-none ring-2 ring-primary-500 motion-safe:transition-all motion-safe:duration-200"
          style={{
            top: rect.top - 4,
            left: rect.left - 4,
            width: rect.width + 8,
            height: rect.height + 8,
            boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.55)',
          }}
        />
      ) : (
        <div aria-hidden="true" className="fixed inset-0 bg-slate-900/55" />
      )}

      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="fixed rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xl p-5 outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        style={style}
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-semibold text-primary-700 dark:text-primary-300">
            Step {index + 1} of {steps.length}
          </p>
          <button
            type="button"
            onClick={() => close(false)}
            className="-mt-1 -mr-1 w-8 h-8 flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close tour"
          >
            <X aria-hidden className="w-4 h-4" />
          </button>
        </div>
        <h2 id={titleId} className="mt-1 text-base font-semibold">
          {step.title}
        </h2>
        <p id={bodyId} className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
          {step.body}
        </p>
        {step.target && !rect && (
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">Tip: on small screens, open the menu with the ☰ button at the top left.</p>
        )}

        <div className="mt-4 flex items-center gap-1" aria-hidden="true">
          {steps.map((_, i) => (
            <span key={i} className={`h-1.5 rounded-full ${i === index ? 'w-4 bg-primary-600' : 'w-1.5 bg-slate-300 dark:bg-slate-700'}`} />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button type="button" onClick={() => close(false)} className="h-9 px-3 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
            Skip tour
          </button>
          <div className="flex items-center gap-2">
            {index > 0 && (
              <button
                type="button"
                onClick={back}
                className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ArrowLeft aria-hidden className="w-4 h-4" /> Back
              </button>
            )}
            <button
              type="button"
              onClick={next}
              className="h-9 px-4 inline-flex items-center gap-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold"
            >
              {isLast ? 'Finish' : 'Next'} {!isLast && <ArrowRight aria-hidden className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export function hasCompletedTour(): boolean {
  try {
    return localStorage.getItem(TOUR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function markTourCompleted(): void {
  try {
    localStorage.setItem(TOUR_STORAGE_KEY, 'true');
  } catch {
    /* storage unavailable — the tour simply shows again next time */
  }
}

export default ProductTour;
