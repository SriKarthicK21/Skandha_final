// ============================================================================
// SKANDA TENANT ONBOARDING: DYNAMIC QUESTIONNAIRE RENDERER (ONB-10)
// Path: src/components/onboarding/v2/DynamicQuestionnaireRenderer.tsx
//
// Dynamic, condition-aware questionnaire component supporting Beginner and
// Professional mode wording variants, inactive response notices, skipped question
// explanations, and WCAG 2.2 AA accessibility.
// ============================================================================

import React, { useState } from 'react';
import type { QuestionDefinitionDto } from '../../../services/onboarding/onboardingV2Api.js';
import {
  HelpCircle,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Tag,
  Info,
} from 'lucide-react';

export type ExperienceMode = 'BEGINNER' | 'PROFESSIONAL';

interface DynamicQuestionnaireRendererProps {
  questions: QuestionDefinitionDto[];
  responses: Record<string, any>;
  experienceMode?: ExperienceMode;
  onExperienceModeChange?: (mode: ExperienceMode) => void;
  onChange: (questionId: string, value: any) => void;
}

export const DynamicQuestionnaireRenderer: React.FC<DynamicQuestionnaireRendererProps> = ({
  questions,
  responses,
  experienceMode = 'BEGINNER',
  onExperienceModeChange,
  onChange,
}) => {
  const [showSkipped, setShowSkipped] = useState<boolean>(false);
  const [inactiveNotice, setInactiveNotice] = useState<string | null>(null);
  const [expandedWhy, setExpandedWhy] = useState<Record<string, boolean>>({});

  // Client-side condition evaluation mirroring server rules
  const evaluateClientCondition = (q: QuestionDefinitionDto): boolean => {
    if (!q.condition) return true;
    const cond = q.condition;
    const parentVal = responses[cond.questionId];

    if (cond.operator === 'EQUALS') {
      return parentVal === cond.value;
    }
    if (cond.operator === 'NOT_EQUALS') {
      return parentVal !== cond.value && parentVal !== undefined;
    }
    if (cond.operator === 'IN' && Array.isArray(cond.value)) {
      return cond.value.includes(parentVal);
    }
    if (cond.operator === 'CONTAINS') {
      if (Array.isArray(parentVal)) return parentVal.includes(cond.value);
      if (typeof parentVal === 'string') return parentVal.includes(String(cond.value));
      return false;
    }
    return true;
  };

  const visibleQuestions = questions.filter(evaluateClientCondition);
  const skippedQuestions = questions.filter((q) => !evaluateClientCondition(q));

  const handleAnswerChange = (questionId: string, newValue: any) => {
    const previousValue = responses[questionId];
    if (previousValue !== newValue) {
      // Check if any dependent question has an existing response that might become inactive
      const affectedDependents = questions.filter((child) => {
        if (!child.condition) return false;
        const refId = child.condition.questionId;
        return refId === questionId && responses[child.id] !== undefined;
      });

      if (affectedDependents.length > 0) {
        setInactiveNotice(
          `Modifying this answer has transitioned ${affectedDependents.length} dependent response(s) to INACTIVE. Their values are retained and will be restored automatically if this option is reselected.`
        );
      }
    }
    onChange(questionId, newValue);
  };

  const toggleWhy = (id: string) => {
    setExpandedWhy((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Wording Experience:{' '}
            <strong className="text-gray-900 dark:text-white">
              {experienceMode === 'BEGINNER' ? 'Plain Language (Beginner)' : 'GRC Professional'}
            </strong>
          </span>
        </div>

        {onExperienceModeChange && (
          <div className="flex items-center gap-1 bg-white dark:bg-gray-900 p-1 rounded-lg border border-gray-200 dark:border-gray-700 text-xs">
            <button
              type="button"
              onClick={() => onExperienceModeChange('BEGINNER')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                experienceMode === 'BEGINNER'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Plain Language
            </button>
            <button
              type="button"
              onClick={() => onExperienceModeChange('PROFESSIONAL')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                experienceMode === 'PROFESSIONAL'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Professional
            </button>
          </div>
        )}
      </div>

      {/* Inactive Branch Alert Notice */}
      {inactiveNotice && (
        <div
          role="status"
          aria-live="polite"
          className="p-4 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/30 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1 text-sm text-amber-900 dark:text-amber-200">
            {inactiveNotice}
          </div>
          <button
            type="button"
            onClick={() => setInactiveNotice(null)}
            className="text-amber-700 dark:text-amber-400 hover:underline text-xs"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Question List */}
      <div className="space-y-6">
        {visibleQuestions.map((q, idx) => {
          const currentVal = responses[q.id];
          const questionText =
            experienceMode === 'PROFESSIONAL' && q.professionalWording
              ? q.professionalWording
              : q.plainLanguageWording || q.textKey;

          return (
            <div
              key={q.id}
              className="p-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm space-y-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                      Item {idx + 1} of {visibleQuestions.length}
                    </span>
                    {q.required && (
                      <span className="text-xs font-medium bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400 px-1.5 py-0.5 rounded">
                        Required
                      </span>
                    )}
                    {experienceMode === 'PROFESSIONAL' && q.questionKey && (
                      <span className="text-xs font-mono bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 px-1.5 py-0.5 rounded flex items-center gap-1">
                        <Tag className="w-2.5 h-2.5" />
                        {q.questionKey}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-medium text-gray-900 dark:text-white">
                    {questionText}
                  </h3>
                </div>

                {q.whyAmIBeingAsked && (
                  <button
                    type="button"
                    onClick={() => toggleWhy(q.id)}
                    className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 shrink-0"
                    aria-expanded={expandedWhy[q.id] || false}
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>Why ask?</span>
                  </button>
                )}
              </div>

              {/* Contextual Explanation Accordion */}
              {q.whyAmIBeingAsked && expandedWhy[q.id] && (
                <div className="p-3 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 text-xs text-indigo-950 dark:text-indigo-200">
                  <strong>Why we ask this:</strong> {q.whyAmIBeingAsked}
                </div>
              )}

              {/* Framework Mappings (Professional Mode Only) */}
              {experienceMode === 'PROFESSIONAL' &&
                q.frameworkMappings &&
                q.frameworkMappings.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {q.frameworkMappings.map((m, mIdx) => (
                      <span
                        key={mIdx}
                        className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded flex items-center gap-1"
                      >
                        <ShieldCheck className="w-3 h-3 text-slate-500" />
                        <span>{m.framework}</span>
                        <span className="font-semibold">{m.clauseOrControl}</span>
                        <span className="text-xs text-amber-600 dark:text-amber-400 font-mono">
                          ({m.verificationStatus})
                        </span>
                      </span>
                    ))}
                  </div>
                )}

              {/* INPUT CONTROLS */}
              {/* TRI_STATE */}
              {q.answerType === 'TRI_STATE' && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
                  {[
                    { val: 'YES', label: 'Yes' },
                    { val: 'PARTIALLY', label: 'Partially' },
                    { val: 'NO', label: 'No' },
                    { val: 'NOT_SURE', label: 'Not Sure' },
                    { val: 'NOT_APPLICABLE', label: 'N/A' },
                  ].map((btn) => (
                    <button
                      key={btn.val}
                      type="button"
                      onClick={() => handleAnswerChange(q.id, btn.val)}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border text-center transition-all ${
                        currentVal === btn.val
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/20'
                          : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              )}

              {/* SINGLE CHOICE / DROPDOWN */}
              {(q.answerType === 'SINGLE_CHOICE' || q.answerType === 'DROPDOWN') &&
                q.options && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {q.options.map((opt) => {
                      const optLabel =
                        experienceMode === 'PROFESSIONAL' && opt.labelProfessional
                          ? opt.labelProfessional
                          : opt.labelPlain || opt.labelKey;

                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleAnswerChange(q.id, opt.value)}
                          className={`p-3 text-left text-xs font-medium rounded-lg border transition-all ${
                            currentVal === opt.value
                              ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/20'
                              : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                          }`}
                        >
                          <div>{optLabel}</div>
                          {experienceMode === 'PROFESSIONAL' &&
                            typeof opt.maturityLevel === 'number' && (
                              <span className="text-xs text-gray-400 mt-0.5 inline-block">
                                Practice Level: {opt.maturityLevel}
                              </span>
                            )}
                        </button>
                      );
                    })}
                  </div>
                )}

              {/* MULTI CHOICE */}
              {q.answerType === 'MULTI_CHOICE' && q.options && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {q.options.map((opt) => {
                    const selected = Array.isArray(currentVal) && currentVal.includes(opt.value);
                    const optLabel =
                      experienceMode === 'PROFESSIONAL' && opt.labelProfessional
                        ? opt.labelProfessional
                        : opt.labelPlain || opt.labelKey;

                    return (
                      <label
                        key={opt.value}
                        className={`flex items-center gap-3 p-3 rounded-lg border text-xs cursor-pointer transition-all ${
                          selected
                            ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200'
                            : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={(e) => {
                            const cur = Array.isArray(currentVal) ? [...currentVal] : [];
                            if (e.target.checked) {
                              cur.push(opt.value);
                            } else {
                              const pos = cur.indexOf(opt.value);
                              if (pos >= 0) cur.splice(pos, 1);
                            }
                            handleAnswerChange(q.id, cur);
                          }}
                          className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                        />
                        <span>{optLabel}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {/* TEXT / LONG TEXT */}
              {(q.answerType === 'TEXT' || q.answerType === 'LONG_TEXT') && (
                <div className="pt-1">
                  <input
                    type="text"
                    value={currentVal || ''}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    placeholder="Enter response..."
                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    Free-text warning: Please avoid entering confidential passwords or personal data.
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Collapsed Skipped Questions Register */}
      {skippedQuestions.length > 0 && (
        <div className="pt-2 border-t border-gray-200 dark:border-gray-800">
          <button
            type="button"
            onClick={() => setShowSkipped(!showSkipped)}
            className="flex items-center gap-2 text-xs font-semibold text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          >
            {showSkipped ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            <span>Skipped / Non-Applicable Questions ({skippedQuestions.length})</span>
          </button>

          {showSkipped && (
            <div className="mt-3 space-y-2">
              {skippedQuestions.map((q) => (
                <div
                  key={q.id}
                  className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/40 text-xs text-gray-500 space-y-1"
                >
                  <div className="font-medium text-gray-700 dark:text-gray-300">
                    {q.plainLanguageWording || q.textKey}
                  </div>
                  <div className="text-xs text-gray-400 italic">
                    Reason: Not applicable based on the organization's confirmed response.
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
