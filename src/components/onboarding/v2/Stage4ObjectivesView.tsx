// ============================================================================
// SKANDA TENANT ONBOARDING: STAGE 4 COMPLIANCE OBJECTIVES VIEW (ONB-3)
// Path: src/components/onboarding/v2/Stage4ObjectivesView.tsx
// ============================================================================

import React from 'react';
import { Target, CheckCircle, AlertCircle, Info } from 'lucide-react';

interface ObjectiveOption {
  code: string;
  titleKey: string;
  descriptionKey: string;
  frameworkType: boolean;
  isEntitled: boolean;
  entitlementNote: string;
}

interface Stage4ObjectivesViewProps {
  objectives: ObjectiveOption[];
  selectedObjectives: string[];
  onChange: (selected: string[]) => void;
}

export const Stage4ObjectivesView: React.FC<Stage4ObjectivesViewProps> = ({
  objectives,
  selectedObjectives,
  onChange,
}) => {
  const toggleObjective = (code: string) => {
    if (selectedObjectives.includes(code)) {
      onChange(selectedObjectives.filter((c) => c !== code));
    } else {
      onChange([...selectedObjectives, code]);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Target className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          Compliance & Governance Objectives
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Select the security standards and compliance goals that matter to your organization.
          Selecting an objective records your declared focus areas without automatically activating
          any framework.
        </p>
      </div>

      <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/20 flex items-start space-x-3 text-xs text-blue-800 dark:text-blue-300">
        <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <strong>Entitlement Transparency:</strong> Some enterprise frameworks (such as ISO 42001,
          SOC 2 Type II, or MAS TRM) require higher subscription tiers. You can select any objective
          as a declared goal; your workspace will initialize the tools within your current plan.
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {objectives.map((obj) => {
          const isSelected = selectedObjectives.includes(obj.code);

          return (
            <div
              key={obj.code}
              onClick={() => toggleObjective(obj.code)}
              className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30 shadow-sm ring-1 ring-indigo-500'
                  : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-gray-300 dark:hover:border-gray-700'
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                    {obj.code.replace(/_/g, ' ')}
                  </h3>
                  <div
                    className={`w-5 h-5 rounded-md border flex items-center justify-center text-xs ${
                      isSelected
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'border-gray-300 dark:border-gray-700'
                    }`}
                  >
                    {isSelected ? '✓' : ''}
                  </div>
                </div>

                <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
                  {obj.descriptionKey}
                </p>
              </div>

              {/* Entitlement Badge */}
              <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs">
                {obj.isEntitled ? (
                  <span className="inline-flex items-center text-emerald-600 dark:text-emerald-400 font-medium">
                    <CheckCircle className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
                    Within your current plan
                  </span>
                ) : (
                  <span className="inline-flex items-center text-amber-600 dark:text-amber-400 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
                    {obj.entitlementNote}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
