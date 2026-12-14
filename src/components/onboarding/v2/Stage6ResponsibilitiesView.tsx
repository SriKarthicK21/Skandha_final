// ============================================================================
// SKANDA TENANT ONBOARDING: STAGE 6 RESPONSIBILITIES VIEW (ONB-3)
// Path: src/components/onboarding/v2/Stage6ResponsibilitiesView.tsx
//
// Planned organizational responsibilities view.
// Invariants:
// 1. Descriptive job titles are not Skanda roles.
// 2. Planned assignments carry zero effective authority.
// 3. Single-admin completion supported (minimum 0 or 1 assignment).
// 4. In-app tokens for manual delivery only (zero real emails sent).
// ============================================================================

import React, { useState } from 'react';
import { UserCheck, Plus, Trash2, Key, Copy, Check, Shield } from 'lucide-react';

export interface PlannedAssignment {
  id: string;
  name: string;
  email?: string;
  jobTitle: string;
  department: string;
  intendedRole: string;
}

interface Stage6ResponsibilitiesViewProps {
  assignments: PlannedAssignment[];
  onChange: (assignments: PlannedAssignment[]) => void;
}

const GOVERNED_JOB_TITLES = [
  'Founder',
  'Business Owner',
  'IT Manager',
  'Information Security Manager',
  'Compliance Manager',
  'HR Manager',
  'Risk Manager',
  'Internal Auditor',
  'External Consultant',
  'Multiple Department Owners',
  'Not Yet Assigned',
];

const SKANDA_ROLES = [
  { code: 'ADMIN', label: 'Administrator' },
  { code: 'SECURITY_OFFICER', label: 'Security Officer' },
  { code: 'COMPLIANCE_MANAGER', label: 'Compliance Manager' },
  { code: 'AUDITOR', label: 'Auditor (Read-Only)' },
  { code: 'CONTRIBUTOR', label: 'Evidence Contributor' },
];

export const Stage6ResponsibilitiesView: React.FC<Stage6ResponsibilitiesViewProps> = ({
  assignments,
  onChange,
}) => {
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const addAssignment = () => {
    const newEntry: PlannedAssignment = {
      id: `assign-${Date.now()}`,
      name: '',
      email: '',
      jobTitle: 'Not Yet Assigned',
      department: 'Security & Compliance',
      intendedRole: 'CONTRIBUTOR',
    };
    onChange([...assignments, newEntry]);
  };

  const updateAssignment = (id: string, field: keyof PlannedAssignment, val: string) => {
    onChange(
      assignments.map((a) => (a.id === id ? { ...a, [field]: val } : a))
    );
  };

  const removeAssignment = (id: string) => {
    onChange(assignments.filter((a) => a.id !== id));
  };

  const generateManualToken = (assign: PlannedAssignment) => {
    // Generate simulated single-use cryptographic token for manual distribution
    const token = `skd-inv-${Buffer.from(`${assign.id}:${Date.now()}`).toString('base64').slice(0, 24)}`;
    navigator.clipboard?.writeText(token);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            Organisational Responsibilities & Team Roles
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Plan your team assignments. A single administrator can complete onboarding without
            adding team members now. Planned assignments carry no effective authority until verified.
          </p>
        </div>

        <button
          type="button"
          onClick={addAssignment}
          className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors self-start shrink-0"
        >
          <Plus className="w-4 h-4 mr-1.5" aria-hidden="true" />
          Add Planned Role
        </button>
      </div>

      <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/30 text-xs text-gray-600 dark:text-gray-400 flex items-start space-x-3">
        <Shield className="w-4 h-4 shrink-0 mt-0.5 text-blue-500" aria-hidden="true" />
        <span>
          <strong>Authority Invariant:</strong> Planned assignments are recorded as intent. Authority
          is granted exclusively through the platform role registry after workspace activation. Zero
          emails are sent by the onboarding wizard.
        </span>
      </div>

      {assignments.length === 0 ? (
        <div className="p-8 text-center rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900">
          <p className="text-sm text-gray-500">
            No team members added yet. You may proceed as the sole administrator and assign roles later.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {assignments.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Name / Identifier */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Name / Label</label>
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => updateAssignment(item.id, 'name', e.target.value)}
                    placeholder="e.g. Jane Doe"
                    className="w-full text-sm rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-1.5 bg-white dark:bg-gray-800 dark:text-white"
                  />
                </div>

                {/* Job Title */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Descriptive Job Title</label>
                  <select
                    value={item.jobTitle}
                    onChange={(e) => updateAssignment(item.id, 'jobTitle', e.target.value)}
                    className="w-full text-sm rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-1.5 bg-white dark:bg-gray-800 dark:text-white"
                  >
                    {GOVERNED_JOB_TITLES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Department */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Department</label>
                  <input
                    type="text"
                    value={item.department}
                    onChange={(e) => updateAssignment(item.id, 'department', e.target.value)}
                    placeholder="e.g. Security, Engineering"
                    className="w-full text-sm rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-1.5 bg-white dark:bg-gray-800 dark:text-white"
                  />
                </div>

                {/* Intended Skanda Role */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Intended Platform Role</label>
                  <select
                    value={item.intendedRole}
                    onChange={(e) => updateAssignment(item.id, 'intendedRole', e.target.value)}
                    className="w-full text-sm rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-1.5 bg-white dark:bg-gray-800 dark:text-white"
                  >
                    {SKANDA_ROLES.map((r) => (
                      <option key={r.code} value={r.code}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Action buttons (Copy manual invite token & delete) */}
              <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-800 text-xs">
                <button
                  type="button"
                  onClick={() => generateManualToken(item)}
                  className="inline-flex items-center text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 font-medium"
                >
                  {copiedToken ? (
                    <>
                      <Check className="w-3.5 h-3.5 mr-1 text-emerald-500" aria-hidden="true" />
                      <span>Token Copied!</span>
                    </>
                  ) : (
                    <>
                      <Key className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
                      <span>Generate In-App Token (Manual Delivery)</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => removeAssignment(item.id)}
                  className="text-gray-400 hover:text-rose-500 transition-colors p-1"
                  aria-label="Remove assignment"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
