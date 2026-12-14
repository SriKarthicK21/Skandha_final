// ============================================================================
// SKANDA ENTERPRISE GRC: DUAL TERMINOLOGY BADGE COMPONENT
// Path: src/components/common/DualTermBadge.tsx
// Governing Directive: AGX-MASTER-EXEC-001 (Section 5.1 & Section 11.3)
// ============================================================================

import * as React from 'react';
import { useState } from 'react';
import { TerminologyService } from '../../services/terminology/TerminologyService';
import { TerminologyDisplayMode } from '../../types/terminology';

export interface DualTermBadgeProps {
  termKey: string;
  mode?: TerminologyDisplayMode;
  showFrameworkReference?: boolean;
  className?: string;
}

export const DualTermBadge: React.FC<DualTermBadgeProps> = ({
  termKey,
  mode,
  showFrameworkReference = true,
  className = ''
}) => {
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const terminologyService = TerminologyService.getInstance();
  const resolution = terminologyService.resolveTerm(termKey, { mode });

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setIsPopoverOpen(prev => !prev);
    } else if (e.key === 'Escape' && isPopoverOpen) {
      setIsPopoverOpen(false);
    }
  };

  const ariaFullLabel = `${resolution.primaryLabel}${
    resolution.secondaryLabel ? `, also referred to as ${resolution.secondaryLabel}` : ''
  }. Definition: ${resolution.explanation}`;

  return (
    <div
      className={`inline-flex items-center gap-2 relative ${className}`}
      role="group"
      aria-label={ariaFullLabel}
    >
      <span className="font-semibold text-slate-900 dark:text-slate-100">
        {resolution.primaryLabel}
      </span>

      {resolution.secondaryLabel && (
        <span
          className="text-xs font-normal text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full"
          aria-hidden="true"
        >
          {resolution.secondaryLabel}
        </span>
      )}

      {resolution.isPendingReview && (
        <span
          className="text-xs uppercase tracking-wider font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 px-1.5 py-0.2 rounded"
          title="This plain-language wording is pending formal expert review"
        >
          Pending Review
        </span>
      )}

      <button
        type="button"
        onClick={() => setIsPopoverOpen(prev => !prev)}
        onKeyDown={handleKeyDown}
        aria-expanded={isPopoverOpen}
        aria-label={`View detailed definition for ${resolution.professionalTerm}`}
        className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 p-0.5 rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </button>

      {isPopoverOpen && (
        <div
          role="dialog"
          aria-label="Terminology Definition"
          className="absolute z-50 bottom-full left-0 mb-2 w-72 p-3 bg-white dark:bg-slate-900 rounded-lg shadow-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300"
        >
          <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
            {resolution.professionalTerm}
          </div>
          <p className="mb-2 text-slate-600 dark:text-slate-400 leading-relaxed">
            {resolution.explanation}
          </p>
          {showFrameworkReference && resolution.frameworkReference.clauseOrControl && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-indigo-600 dark:text-indigo-400 font-mono">
              {resolution.frameworkReference.standard} {resolution.frameworkReference.clauseOrControl}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
