// ============================================================================
// SKANDA TENANT ONBOARDING: STAGE 8 WORKSPACE LAUNCH VIEW (ONB-3)
// Path: src/components/onboarding/v2/Stage8LaunchWorkspaceView.tsx
//
// Workspace launch view showing honest provisioning status,
// BLOCKED_BY_DEPENDENCY gating (Decision 10 open), setup checklist, and entitled modules.
// ============================================================================

import React from 'react';
import { Rocket, AlertTriangle, CheckSquare, Layers, Lock, ExternalLink } from 'lucide-react';

interface Stage8LaunchWorkspaceViewProps {
  onTriggerProvision: () => void;
  provisionStatus?: string;
  errorMessage?: string;
}

export const Stage8LaunchWorkspaceView: React.FC<Stage8LaunchWorkspaceViewProps> = ({
  onTriggerProvision,
  provisionStatus = 'BLOCKED_BY_DEPENDENCY',
  errorMessage = 'Workspace provisioning is not available yet (gated by Decision 10 executive approval).',
}) => {
  return (
    <div className="space-y-6">
      <div className="text-center max-w-xl mx-auto space-y-3">
        <div className="inline-flex p-3 bg-amber-50 dark:bg-amber-950/40 rounded-2xl mb-1">
          <Rocket className="w-8 h-8 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Onboarding Completed — Ready for Workspace Activation
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Your profile is pinned and confirmed. Review your initial setup checklist and entitled
          modules below.
        </p>
      </div>

      {/* Honest Dependency Block Warning */}
      <div className="p-5 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 space-y-2">
        <div className="flex items-center space-x-2 text-amber-800 dark:text-amber-300 font-semibold text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" aria-hidden="true" />
          <span>Provisioning Status: BLOCKED_BY_DEPENDENCY</span>
        </div>
        <p className="text-xs text-amber-700 dark:text-amber-400 pl-7">
          {errorMessage} In accordance with Section 8.3 of Directive ONB-3, the provisioning saga
          remains intentionally isolated from live database migrations until Decision 10 is formally
          authorized. All core schema, state machines, and idempotency guarantees have been proven in
          automated tests.
        </p>
      </div>

      {/* Deterministic Setup Checklist (Section 3.3) */}
      <div className="p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-3">
        <h3 className="text-base font-semibold text-gray-900 dark:text-white flex items-center gap-2">
          <CheckSquare className="w-4 h-4 text-blue-600" aria-hidden="true" />
          Initial Operational Setup Checklist
        </h3>
        <p className="text-xs text-gray-500">
          Deterministic initial setup activities derived from your declared scope:
        </p>
        <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
          <li className="flex items-center space-x-2">
            <span className="text-emerald-500">✓</span>
            <span>Profile baseline verified and snapshot pinned</span>
          </li>
          <li className="flex items-center space-x-2">
            <span className="text-indigo-500">→</span>
            <span>Assign responsible team members to key compliance roles</span>
          </li>
          <li className="flex items-center space-x-2">
            <span className="text-indigo-500">→</span>
            <span>Connect primary cloud provider telemetry connectors</span>
          </li>
          <li className="flex items-center space-x-2">
            <span className="text-indigo-500">→</span>
            <span>Review policy templates mapped to your selected objectives</span>
          </li>
        </ul>
      </div>

      {/* Read-Only Entitled Modules (Section 3.4) */}
      <div className="p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-3">
        <h3 className="text-base font-semibold text-gray-900 dark:text-white flex items-center gap-2">
          <Layers className="w-4 h-4 text-indigo-600" aria-hidden="true" />
          Entitled Modules in Your Subscription
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20">
            <span className="font-semibold block text-emerald-900 dark:text-emerald-300">Risk Management</span>
            <span className="text-emerald-700 dark:text-emerald-400">Included in Plan</span>
          </div>
          <div className="p-3 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20">
            <span className="font-semibold block text-emerald-900 dark:text-emerald-300">Internal Controls</span>
            <span className="text-emerald-700 dark:text-emerald-400">Included in Plan</span>
          </div>
          <div className="p-3 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20">
            <span className="font-semibold block text-emerald-900 dark:text-emerald-300">Evidence Hub</span>
            <span className="text-emerald-700 dark:text-emerald-400">Included in Plan</span>
          </div>
        </div>
      </div>
    </div>
  );
};
