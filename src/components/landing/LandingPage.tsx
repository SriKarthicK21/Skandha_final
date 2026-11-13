import React from 'react';
import { ArrowRight, Building2, ListChecks, FolderCheck, ClipboardCheck, ShieldCheck, Users, Repeat } from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// Public landing page — the first thing a visitor sees at "/".
// Two actions only: "Get started" (new organisation → guided setup) and
// "Sign in" (existing account). No invented numbers, logos or testimonials.
// ─────────────────────────────────────────────────────────────────────────────

interface LandingPageProps {
  onGetStarted: () => void;
  onSignIn: () => void;
}

const STEPS = [
  { icon: Building2, title: 'Tell us about your company', body: 'Answer simple questions. If you are not sure, SKANDA explains each one.' },
  { icon: ListChecks, title: 'Get your step-by-step plan', body: 'SKANDA builds a plan for your standard and shows what to do first.' },
  { icon: FolderCheck, title: 'Do the tasks and add proof', body: 'Complete each task and upload evidence. A reviewer approves it.' },
  { icon: ClipboardCheck, title: 'Check yourself and stay ready', body: 'Run internal audits, fix problems, and keep everything up to date.' },
];

const AUDIENCES = [
  { icon: ShieldCheck, title: 'New to compliance', body: 'Plain language and a guided plan. No GRC experience needed.' },
  { icon: Users, title: 'GRC and security teams', body: 'Direct access to risks, controls, the Statement of Applicability and audits.' },
  { icon: Repeat, title: 'Already certified', body: 'Track evidence expiry, monitor controls and prepare for surveillance audits.' },
];

const FRAMEWORKS: Array<{ name: string; kind: string }> = [
  { name: 'ISO/IEC 27001', kind: 'Certification' },
  { name: 'ISO/IEC 27701', kind: 'Certification' },
  { name: 'ISO/IEC 42001', kind: 'Certification' },
  { name: 'SOC 2', kind: 'Attestation report' },
  { name: 'DPDP Act (India)', kind: 'Law' },
  { name: 'GDPR', kind: 'Law' },
  { name: 'MAS TRM (Singapore)', kind: 'Regulator guideline' },
  { name: 'NIST CSF', kind: 'Framework' },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted, onSignIn }) => {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <a href="#landing-main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:rounded-md focus:bg-white focus:text-slate-900 focus:ring-2 focus:ring-primary-500">
        Skip to content
      </a>

      <header className="border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span aria-hidden className="w-8 h-8 rounded-lg bg-primary-600 text-white flex items-center justify-center">
              <ShieldCheck className="w-4.5 h-4.5" />
            </span>
            <span className="text-base font-bold tracking-tight">SKANDA</span>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onSignIn} className="h-9 px-3 rounded-lg text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
              Sign in
            </button>
            <button type="button" onClick={onGetStarted} className="h-9 px-4 rounded-lg text-sm font-semibold bg-primary-600 hover:bg-primary-700 text-white">
              Get started
            </button>
          </div>
        </div>
      </header>

      <main id="landing-main">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-12 sm:pt-20 sm:pb-16">
          <p className="text-sm font-semibold text-primary-700 dark:text-primary-300">Governance, risk and compliance</p>
          <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight max-w-3xl leading-tight">
            Get compliant step by step — even if you have never done it before.
          </h1>
          <p className="mt-4 text-base sm:text-lg leading-7 text-slate-700 dark:text-slate-300 max-w-2xl">
            SKANDA guides your team from the first question to audit readiness, and keeps you compliant after that. Every step says what it is, why it matters and what to do next.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={onGetStarted}
              className="h-11 px-5 inline-flex items-center justify-center gap-2 rounded-lg text-base font-semibold bg-primary-600 hover:bg-primary-700 text-white"
            >
              Set up my organisation <ArrowRight aria-hidden className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onSignIn}
              className="h-11 px-5 inline-flex items-center justify-center rounded-lg text-base font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-900"
            >
              I already have an account
            </button>
          </div>
        </section>

        <section aria-labelledby="how-heading" className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
            <h2 id="how-heading" className="text-2xl font-bold tracking-tight">How it works</h2>
            <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-primary-50 dark:bg-primary-950 text-primary-700 dark:text-primary-300 text-sm font-bold flex items-center justify-center">{i + 1}</span>
                    <s.icon aria-hidden className="w-5 h-5 text-slate-500" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-700 dark:text-slate-300">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="who-heading" className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
          <h2 id="who-heading" className="text-2xl font-bold tracking-tight">Built for every stage</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {AUDIENCES.map((a) => (
              <div key={a.title} className="rounded-xl border border-slate-200 dark:border-slate-800 p-5">
                <a.icon aria-hidden className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                <h3 className="mt-3 text-base font-semibold">{a.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-slate-700 dark:text-slate-300">{a.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="fw-heading" className="border-t border-slate-200 dark:border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
            <h2 id="fw-heading" className="text-2xl font-bold tracking-tight">Standards and laws you can work on</h2>
            <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 max-w-2xl">
              Some are certifications, some are reports, and some are laws. SKANDA tells you which is which and asks you to confirm what applies to you.
            </p>
            <ul className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {FRAMEWORKS.map((f) => (
                <li key={f.name} className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2.5">
                  <span className="text-sm font-medium">{f.name}</span>
                  <span className="text-xs text-slate-600 dark:text-slate-400">{f.kind}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row gap-2 justify-between text-xs text-slate-600 dark:text-slate-400">
          <span>SKANDA — guided governance, risk and compliance</span>
          <span>AI suggestions are always reviewed by a person before they count.</span>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
