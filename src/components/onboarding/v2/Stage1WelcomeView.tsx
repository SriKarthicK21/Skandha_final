// ============================================================================
// SKANDA TENANT ONBOARDING: STAGE 1 WELCOME VIEW (ONB-3)
// Path: src/components/onboarding/v2/Stage1WelcomeView.tsx
//
// Stage 1 Welcome View with governed copy, dynamic estimate,
// verified transport data-handling statement, and start/resume actions.
// ============================================================================

import React from 'react';
import { ShieldCheck, Clock, ArrowRight, CheckCircle2, Lock } from 'lucide-react';

interface Stage1WelcomeViewProps {
  organizationName?: string;
  hasExistingSession: boolean;
  estimatedMinutes: number;
  onStart: () => void;
}

export const Stage1WelcomeView: React.FC<Stage1WelcomeViewProps> = ({
  organizationName,
  hasExistingSession,
  estimatedMinutes,
  onStart,
}) => {
  return (
    <div className="max-w-3xl mx-auto py-8 px-4 sm:px-6">
      <div className="text-center space-y-4 mb-8">
        <div className="inline-flex items-center justify-center p-3 bg-blue-50 dark:bg-blue-950/40 rounded-2xl mb-2">
          <ShieldCheck className="w-10 h-10 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 dark:text-white">
          Welcome to Skanda GRC
          {organizationName ? `, ${organizationName}` : ''}
        </h1>

        <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
          Establish your enterprise compliance baseline in plain business terms. Our guided experience
          discovers your operational scope, maps applicable security practices, and prepares your
          governed workspace.
        </p>
      </div>

      {/* Dynamic estimate & verified data handling indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/60 shadow-sm flex items-start space-x-3">
          <Clock className="w-6 h-6 text-indigo-500 mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
              Estimated Completion: ~{estimatedMinutes} Minutes
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Dynamic estimate based on applicable questions. You can save your progress and resume anytime.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/60 shadow-sm flex items-start space-x-3">
          <Lock className="w-6 h-6 text-emerald-500 mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
              Verified Data-Handling Statement
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              TLS 1.3 transport encryption. Zero raw prompt persistence. Multi-tenant cryptographic isolation.
            </p>
          </div>
        </div>
      </div>

      {/* What we will cover */}
      <div className="bg-gray-50 dark:bg-gray-800/40 rounded-2xl p-6 border border-gray-200/80 dark:border-gray-800 mb-8">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">
          What we will establish together:
        </h2>
        <ul className="space-y-3">
          {[
            'Your organisation profile and international operating footprints',
            'Business infrastructure, technology stack, and personal data boundaries',
            'Key compliance objectives (ISO 27001, SOC 2, GDPR, DPDP) aligned to your subscription plan',
            'Preliminary self-assessment of your existing security policies and controls',
            'Planned governance responsibilities and workspace administrative roles',
          ].map((item, idx) => (
            <li key={idx} className="flex items-start space-x-3 text-sm text-gray-600 dark:text-gray-300">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Primary Action Button */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={onStart}
          className="inline-flex items-center px-8 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-md shadow-blue-500/20 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          <span>{hasExistingSession ? 'Resume Onboarding' : 'Begin Guided Setup'}</span>
          <ArrowRight className="w-5 h-5 ml-2" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
