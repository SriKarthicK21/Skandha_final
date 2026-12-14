// ============================================================================
// SKANDA ENTERPRISE GRC: DUAL TERMINOLOGY INLINE ANNOTATION
// Path: src/components/common/DualTermInline.tsx
// Governing Directive: AGX-MASTER-EXEC-001 (Section 5.1 & Section 11.3)
// ============================================================================

import * as React from 'react';
import { useState } from 'react';
import { TerminologyService } from '../../services/terminology/TerminologyService';
import { TerminologyDisplayMode } from '../../types/terminology';

export interface DualTermInlineProps {
  termKey: string;
  mode?: TerminologyDisplayMode;
  className?: string;
}

export const DualTermInline: React.FC<DualTermInlineProps> = ({
  termKey,
  mode,
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const terminologyService = TerminologyService.getInstance();
  const resolution = terminologyService.resolveTerm(termKey, { mode });

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setIsOpen(prev => !prev);
    } else if (e.key === 'Escape' && isOpen) {
      setIsOpen(false);
    }
  };

  return (
    <span className={`relative inline-block ${className}`}>
      <span
        tabIndex={0}
        role="button"
        aria-expanded={isOpen}
        aria-label={`${resolution.primaryLabel} (Definition: ${resolution.explanation})`}
        onClick={() => setIsOpen(prev => !prev)}
        onKeyDown={handleKeyDown}
        className="border-b border-dotted border-indigo-500 dark:border-indigo-400 cursor-help focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded px-0.5"
      >
        {resolution.primaryLabel}
      </span>

      {isOpen && (
        <span
          role="tooltip"
          className="absolute z-50 left-1/2 -translate-x-1/2 bottom-full mb-1.5 w-64 p-2.5 bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-xs rounded shadow-lg pointer-events-auto"
        >
          <span className="font-bold block mb-1">
            {resolution.professionalTerm}
          </span>
          <span className="block text-xs opacity-90 leading-normal">
            {resolution.explanation}
          </span>
          {resolution.frameworkReference.clauseOrControl && (
            <span className="block mt-1 pt-1 border-t border-slate-700 dark:border-slate-300 text-xs text-indigo-300 dark:text-indigo-700 font-mono">
              {resolution.frameworkReference.standard} {resolution.frameworkReference.clauseOrControl}
            </span>
          )}
        </span>
      )}
    </span>
  );
};
