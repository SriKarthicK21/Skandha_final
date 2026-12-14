// ============================================================================
// SKANDA TENANT ONBOARDING: STAGE 5 SECURITY PRACTICES VIEW (ONB-3)
// Path: src/components/onboarding/v2/Stage5SecurityPracticesView.tsx
//
// Stage 5 Preliminary Self-Assessment with live practice distribution preview.
// INVARIANT (DEC-02): Zero numeric scores, zero maturity levels, zero claims.
// ============================================================================

import React, { useMemo } from 'react';
import { ShieldAlert, Info } from 'lucide-react';
import type { QuestionDefinitionDto } from '../../../services/onboarding/onboardingV2Api.js';

interface Stage5SecurityPracticesViewProps {
  questions: QuestionDefinitionDto[];
  responses: Record<string, any>;
  onChange: (questionId: string, value: string) => void;
}

const TRISTATE_OPTIONS = [
  { value: 'YES', label: 'Yes', color: 'text-emerald-700 bg-emerald-50 border-emerald-300 dark:bg-emerald-950/40 dark:border-emerald-700 dark:text-emerald-300' },
  { value: 'PARTIALLY', label: 'Partially', color: 'text-amber-700 bg-amber-50 border-amber-300 dark:bg-amber-950/40 dark:border-amber-700 dark:text-amber-300' },
  { value: 'NO', label: 'No', color: 'text-rose-700 bg-rose-50 border-rose-300 dark:bg-rose-950/40 dark:border-rose-700 dark:text-rose-300' },
  { value: 'NOT_SURE', label: 'Not Sure', color: 'text-gray-700 bg-gray-50 border-gray-300 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-300' },
  { value: 'NOT_APPLICABLE', label: 'N/A', color: 'text-slate-600 bg-slate-50 border-slate-300 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400' },
];

export const Stage5SecurityPracticesView: React.FC<Stage5SecurityPracticesViewProps> = ({
  questions,
  responses,
  onChange,
}) => {
  // Live distribution computation
  const summary = useMemo(() => {
    let yes = 0;
    let partially = 0;
    let no = 0;
    let notSure = 0;
    let notApplicable = 0;

    for (const q of questions) {
      const ans = responses[q.id] || 'NOT_SURE';
      if (ans === 'YES') yes++;
      else if (ans === 'PARTIALLY') partially++;
      else if (ans === 'NO') no++;
      else if (ans === 'NOT_APPLICABLE') notApplicable++;
      else notSure++;
    }

    // Gaps strictly exclude 'not sure' and 'not applicable' per Directive 5.5
    const gapCount = partially + no;

    return { yes, partially, no, notSure, notApplicable, gapCount };
  }, [questions, responses]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          Preliminary Security Practices Self-Assessment
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Provide an honest snapshot of your current operating controls across core security domains.
        </p>
      </div>

      {/* Mandatory Regulatory Disclaimer (DEC-02) */}
      <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 text-xs text-amber-900 dark:text-amber-300 flex items-start space-x-3">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        <div>
          <strong>Preliminary self-assessment based on your answers.</strong> This is not an audit and
          does not show whether you meet any standard. Unknown or not-sure answers remain unknown and
          are excluded from gap calculations.
        </div>
      </div>

      {/* Live Qualitative Practice Summary Widget */}
      <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/40 grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
        <div className="p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{summary.yes}</div>
          <div className="text-xs text-gray-500">Established (Yes)</div>
        </div>
        <div className="p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
          <div className="text-xl font-bold text-amber-600 dark:text-amber-400">{summary.partially}</div>
          <div className="text-xs text-gray-500">In Progress (Partial)</div>
        </div>
        <div className="p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
          <div className="text-xl font-bold text-rose-600 dark:text-rose-400">{summary.no}</div>
          <div className="text-xs text-gray-500">Not Implemented (No)</div>
        </div>
        <div className="p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
          <div className="text-xl font-bold text-gray-600 dark:text-gray-400">{summary.notSure}</div>
          <div className="text-xs text-gray-500">Not Sure (Unknown)</div>
        </div>
        <div className="p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
          <div className="text-xl font-bold text-slate-600 dark:text-slate-400">{summary.notApplicable}</div>
          <div className="text-xs text-gray-500">Not Applicable</div>
        </div>
      </div>

      {/* 8 Core Security Areas */}
      <div className="space-y-4">
        {questions.map((q, idx) => {
          const currentVal = responses[q.id] || '';

          return (
            <div
              key={q.id}
              className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <div className="max-w-md">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  Practice Area {idx + 1}
                </span>
                <h3 className="text-sm font-medium text-gray-900 dark:text-white mt-0.5">
                  {q.textKey}
                </h3>
              </div>

              {/* 5-state response buttons */}
              <div className="flex flex-wrap gap-1.5 shrink-0">
                {TRISTATE_OPTIONS.map((opt) => {
                  const isSelected = currentVal === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChange(q.id, opt.value)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                        isSelected
                          ? `${opt.color} font-semibold ring-1 ring-current`
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
