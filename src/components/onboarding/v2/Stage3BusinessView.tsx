// ============================================================================
// SKANDA TENANT ONBOARDING: STAGE 3 BUSINESS UNDERSTANDING VIEW (ONB-3)
// Path: src/components/onboarding/v2/Stage3BusinessView.tsx
// ============================================================================

import React from 'react';
import type { QuestionDefinitionDto } from '../../../services/onboarding/onboardingV2Api.js';
import { HelpCircle, Network } from 'lucide-react';

interface Stage3BusinessViewProps {
  questions: QuestionDefinitionDto[];
  responses: Record<string, any>;
  onChange: (questionId: string, value: any) => void;
}

export const Stage3BusinessView: React.FC<Stage3BusinessViewProps> = ({
  questions,
  responses,
  onChange,
}) => {
  // Pure condition evaluation on the client for responsive UX
  const isQuestionVisible = (q: QuestionDefinitionDto): boolean => {
    if (!q.condition) return true;
    const cond = q.condition;
    const parentVal = responses[cond.questionId];

    if (cond.operator === 'EQUALS') {
      return parentVal === cond.value;
    }
    if (cond.operator === 'IN' && Array.isArray(cond.value)) {
      return cond.value.includes(parentVal);
    }
    return true;
  };

  const visibleQuestions = questions.filter(isQuestionVisible);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Network className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          Business & Infrastructure Discovery
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Help us understand your technical infrastructure, data flows, and external dependencies.
          Answers are conversational statements and establish applicable framework scope.
        </p>
      </div>

      <div className="space-y-6">
        {visibleQuestions.map((q, idx) => {
          const currentVal = responses[q.id];

          return (
            <div
              key={q.id}
              className="p-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                    Item {idx + 1} of {visibleQuestions.length}
                  </span>
                  <h3 className="text-base font-medium text-gray-900 dark:text-white mt-0.5">
                    {q.textKey}
                  </h3>
                </div>

                {q.helpKey && (
                  <div className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                    <HelpCircle className="w-4 h-4" aria-label={q.helpKey} />
                  </div>
                )}
              </div>

              {/* SINGLE CHOICE (Yes / No / Not Sure) */}
              {q.answerType === 'SINGLE_CHOICE' && q.options && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                  {q.options.map((opt) => {
                    const isSelected = currentVal === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onChange(q.id, opt.value)}
                        className={`px-4 py-2.5 rounded-lg text-sm font-medium border text-center transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                          isSelected
                            ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 text-indigo-700 dark:text-indigo-300 font-semibold'
                            : 'border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        {opt.value.replace(/_/g, ' ')}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* MULTI CHOICE (e.g. AWS, Azure, GCP or Data types) */}
              {q.answerType === 'MULTI_CHOICE' && q.options && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  {q.options.map((opt) => {
                    const currentArray: string[] = Array.isArray(currentVal) ? currentVal : [];
                    const isSelected = currentArray.includes(opt.value);

                    const toggleOption = () => {
                      if (isSelected) {
                        onChange(
                          q.id,
                          currentArray.filter((v) => v !== opt.value)
                        );
                      } else {
                        onChange(q.id, [...currentArray, opt.value]);
                      }
                    };

                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={toggleOption}
                        className={`p-3 rounded-lg text-sm font-medium border text-left flex items-center justify-between transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                          isSelected
                            ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300 font-semibold'
                            : 'border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        <span>{opt.value.replace(/_/g, ' ')}</span>
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center text-xs ${
                            isSelected
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'border-gray-300 dark:border-gray-700'
                          }`}
                        >
                          {isSelected ? '✓' : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
