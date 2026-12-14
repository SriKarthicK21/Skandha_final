// ============================================================================
// SKANDA TENANT ONBOARDING: STAGE 7 REVIEW & CONFIRMATION VIEW (ONB-3)
// Path: src/components/onboarding/v2/Stage7ReviewConfirmView.tsx
//
// Consolidated versioned profile review with visible provenance badges,
// practice distributions, and immutable approval basis confirmation.
// ============================================================================

import React from 'react';
import { ClipboardCheck, CheckCircle2, ShieldCheck, AlertCircle } from 'lucide-react';
import type { ReviewSummaryDto } from '../../../services/onboarding/onboardingV2Api.js';

interface Stage7ReviewConfirmViewProps {
  summary: ReviewSummaryDto | null;
  approvalBasis: string;
  onApprovalBasisChange: (basis: string) => void;
  onConfirm: () => void;
  isConfirming: boolean;
  onEditSection: (stageNumber: number) => void;
}

export const Stage7ReviewConfirmView: React.FC<Stage7ReviewConfirmViewProps> = ({
  summary,
  approvalBasis,
  onApprovalBasisChange,
  onConfirm,
  isConfirming,
  onEditSection,
}) => {
  if (!summary) {
    return (
      <div className="p-8 text-center text-gray-500">
        Loading consolidated review profile...
      </div>
    );
  }

  const { profile, objectives, practiceSummary } = summary;

  const renderProvenanceBadge = (prov?: string) => {
    switch (prov) {
      case 'CUSTOMER_DECLARED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
            Declared by Customer
          </span>
        );
      case 'CUSTOMER_CONFIRMED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            Confirmed
          </span>
        );
      case 'SYSTEM_DERIVED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
            System Derived
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300">
            Unknown
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <ClipboardCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          Review & Authorize Profile
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Review your declared profile, preliminary practice distributions, and compliance scope.
          Confirming will create an immutable, cryptographic version snapshot.
        </p>
      </div>

      {/* 1. Organization Summary */}
      <div className="p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">Organization Profile</h3>
          <button
            type="button"
            onClick={() => onEditSection(2)}
            className="text-xs text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
          >
            Edit
          </button>
        </div>

        {profile ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-xs text-gray-500">Legal Name:</span>
              <div className="flex items-center gap-2 font-medium text-gray-900 dark:text-white mt-0.5">
                {profile.legalName?.value || '—'}
                {renderProvenanceBadge(profile.legalName?.provenance)}
              </div>
            </div>

            <div>
              <span className="text-xs text-gray-500">Industry Sector:</span>
              <div className="flex items-center gap-2 font-medium text-gray-900 dark:text-white mt-0.5">
                {profile.industrySector?.value || '—'}
                {renderProvenanceBadge(profile.industrySector?.provenance)}
              </div>
            </div>

            <div>
              <span className="text-xs text-gray-500">Country of Incorporation:</span>
              <div className="flex items-center gap-2 font-medium text-gray-900 dark:text-white mt-0.5">
                {profile.countryOfIncorporation?.value || '—'}
                {renderProvenanceBadge(profile.countryOfIncorporation?.provenance)}
              </div>
            </div>

            <div>
              <span className="text-xs text-gray-500">Organization Scale:</span>
              <div className="flex items-center gap-2 font-medium text-gray-900 dark:text-white mt-0.5">
                {profile.derivedSizeBand?.value || '—'}
                {renderProvenanceBadge(profile.derivedSizeBand?.provenance)}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-gray-500">No profile declared yet.</p>
        )}
      </div>

      {/* 2. Objectives & Entitlements */}
      <div className="p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">Declared Objectives</h3>
          <button
            type="button"
            onClick={() => onEditSection(4)}
            className="text-xs text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
          >
            Edit
          </button>
        </div>

        {objectives && objectives.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {objectives.map((obj) => (
              <div
                key={obj.code}
                className="p-3 rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 flex items-center justify-between text-xs"
              >
                <span className="font-semibold text-gray-800 dark:text-gray-200">{obj.code}</span>
                <span
                  className={`font-medium ${
                    obj.isEntitled
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {obj.entitlementNote}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-500">No specific objectives declared.</p>
        )}
      </div>

      {/* 3. Practice Summary Breakdown */}
      <div className="p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">Security Practices Summary</h3>
          <button
            type="button"
            onClick={() => onEditSection(5)}
            className="text-xs text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
          >
            Edit
          </button>
        </div>

        <p className="text-xs text-gray-500 italic">{practiceSummary.disclaimer}</p>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
          <div className="p-2 rounded bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            <span className="font-bold block text-sm">{practiceSummary.answerCounts.yes}</span> Established
          </div>
          <div className="p-2 rounded bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            <span className="font-bold block text-sm">{practiceSummary.answerCounts.partially}</span> In Progress
          </div>
          <div className="p-2 rounded bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
            <span className="font-bold block text-sm">{practiceSummary.answerCounts.no}</span> Not Implemented
          </div>
          <div className="p-2 rounded bg-gray-50 text-gray-800 dark:bg-gray-800 dark:text-gray-300">
            <span className="font-bold block text-sm">{practiceSummary.answerCounts.notSure}</span> Not Sure
          </div>
          <div className="p-2 rounded bg-slate-50 text-slate-800 dark:bg-slate-800 dark:text-slate-300">
            <span className="font-bold block text-sm">{practiceSummary.answerCounts.notApplicable}</span> N/A
          </div>
        </div>
      </div>

      {/* 4. Approval Basis & Confirmation Action */}
      <div className="p-5 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-1">
            Governance Approval Basis (DEC-06)
          </label>
          <select
            value={approvalBasis}
            onChange={(e) => onApprovalBasisChange(e.target.value)}
            className="w-full text-sm rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 bg-white dark:bg-gray-800 dark:text-white"
          >
            <option value="single-person approval, no independent review">
              Single-person approval, no independent review (Standard Initial Setup)
            </option>
            <option value="independent review">
              Four-eyes independent review required prior to activation
            </option>
          </select>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onConfirm}
            disabled={isConfirming}
            className="inline-flex items-center px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-md transition-colors disabled:opacity-50"
          >
            <ShieldCheck className="w-4 h-4 mr-2" aria-hidden="true" />
            <span>{isConfirming ? 'Pinning Version...' : 'Confirm Profile & Pin Version'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
