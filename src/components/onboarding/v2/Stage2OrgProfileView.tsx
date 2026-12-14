// ============================================================================
// SKANDA TENANT ONBOARDING: STAGE 2 ORGANIZATION PROFILE VIEW (ONB-3)
// Path: src/components/onboarding/v2/Stage2OrgProfileView.tsx
// ============================================================================

import React, { useMemo } from 'react';
import { Building2, Globe, Users, FileText } from 'lucide-react';

interface Stage2OrgProfileViewProps {
  data: {
    legalName: string;
    displayName: string;
    websiteUrl?: string;
    industrySector: string;
    industryOtherText?: string;
    countryOfIncorporation: string;
    countriesOfOperation: string[];
    employeeCount: number;
    organizationType: string;
    typeOtherText?: string;
    businessDescription?: string;
    primaryBusinessActivities: string[];
  };
  industries: string[];
  organizationTypes: string[];
  errors: Record<string, string>;
  onChange: (field: string, value: any) => void;
}

export const Stage2OrgProfileView: React.FC<Stage2OrgProfileViewProps> = ({
  data,
  industries,
  organizationTypes,
  errors,
  onChange,
}) => {
  // Derive size band dynamically for immediate visual feedback
  const derivedSizeBand = useMemo(() => {
    const emp = Number(data.employeeCount) || 1;
    if (emp <= 10) return { band: 'MICRO', label: 'Micro Enterprise (1–10 employees)' };
    if (emp <= 50) return { band: 'SMALL', label: 'Small Business (11–50 employees)' };
    if (emp <= 250) return { band: 'MEDIUM', label: 'Medium Enterprise (51–250 employees)' };
    if (emp <= 1000) return { band: 'MID_MARKET', label: 'Mid-Market (251–1,000 employees)' };
    return { band: 'ENTERPRISE', label: 'Large Enterprise (1,000+ employees)' };
  }, [data.employeeCount]);

  // Derive international operations
  const operatesInternationally = useMemo(() => {
    const countries = Array.isArray(data.countriesOfOperation) ? data.countriesOfOperation : [];
    return (
      countries.length > 1 ||
      (countries.length === 1 && countries[0] !== data.countryOfIncorporation?.toUpperCase())
    );
  }, [data.countriesOfOperation, data.countryOfIncorporation]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          Organization Profile
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Tell us about your organization. All information declared here establishes your compliance perimeter.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Legal Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Legal Organization Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={data.legalName}
            onChange={(e) => onChange('legalName', e.target.value)}
            placeholder="e.g. Acme Corporation Ltd."
            className={`mt-1 block w-full rounded-lg border px-3 py-2 text-sm bg-white dark:bg-gray-900 dark:text-white focus:outline-none focus:ring-2 ${
              errors.legalName
                ? 'border-red-500 focus:ring-red-500'
                : 'border-gray-300 dark:border-gray-700 focus:ring-blue-500'
            }`}
          />
          {errors.legalName && <p className="text-xs text-red-500 mt-1">{errors.legalName}</p>}
        </div>

        {/* Display / Brand Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Brand / Trading Name
          </label>
          <input
            type="text"
            value={data.displayName}
            onChange={(e) => onChange('displayName', e.target.value)}
            placeholder="e.g. Acme Tech"
            className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 text-sm bg-white dark:bg-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Website URL */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Corporate Website (http/https)
          </label>
          <input
            type="url"
            value={data.websiteUrl || ''}
            onChange={(e) => onChange('websiteUrl', e.target.value)}
            placeholder="https://acme.example.com"
            className={`mt-1 block w-full rounded-lg border px-3 py-2 text-sm bg-white dark:bg-gray-900 dark:text-white focus:outline-none focus:ring-2 ${
              errors.websiteUrl
                ? 'border-red-500 focus:ring-red-500'
                : 'border-gray-300 dark:border-gray-700 focus:ring-blue-500'
            }`}
          />
          {errors.websiteUrl && <p className="text-xs text-red-500 mt-1">{errors.websiteUrl}</p>}
        </div>

        {/* Industry Sector */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Industry Sector <span className="text-red-500">*</span>
          </label>
          <select
            value={data.industrySector}
            onChange={(e) => onChange('industrySector', e.target.value)}
            className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 text-sm bg-white dark:bg-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Select industry sector</option>
            {industries.map((ind) => (
              <option key={ind} value={ind}>
                {ind.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
          {errors.industrySector && <p className="text-xs text-red-500 mt-1">{errors.industrySector}</p>}

          {data.industrySector === 'OTHER' && (
            <input
              type="text"
              value={data.industryOtherText || ''}
              onChange={(e) => onChange('industryOtherText', e.target.value)}
              placeholder="Specify your industry sector"
              className="mt-2 block w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-1.5 text-xs bg-white dark:bg-gray-900 dark:text-white"
            />
          )}
        </div>

        {/* Country of Incorporation */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Country of Incorporation (ISO 3166-1 alpha-2) <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            maxLength={2}
            value={data.countryOfIncorporation}
            onChange={(e) => onChange('countryOfIncorporation', e.target.value.toUpperCase())}
            placeholder="e.g. US, GB, DE, SG, IN"
            className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 text-sm uppercase bg-white dark:bg-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {errors.countryOfIncorporation && (
            <p className="text-xs text-red-500 mt-1">{errors.countryOfIncorporation}</p>
          )}
        </div>

        {/* Countries of Operation */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Operating Countries (Comma-separated 2-letter codes)
          </label>
          <input
            type="text"
            value={(data.countriesOfOperation || []).join(', ')}
            onChange={(e) =>
              onChange(
                'countriesOfOperation',
                e.target.value
                  .split(',')
                  .map((c) => c.trim().toUpperCase())
                  .filter(Boolean)
              )
            }
            placeholder="e.g. US, DE, SG"
            className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 text-sm bg-white dark:bg-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {errors.countriesOfOperation && (
            <p className="text-xs text-red-500 mt-1">{errors.countriesOfOperation}</p>
          )}
        </div>

        {/* Employee Count */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Total Employee Count <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            min={1}
            max={5000000}
            value={data.employeeCount || ''}
            onChange={(e) => onChange('employeeCount', parseInt(e.target.value, 10) || 0)}
            placeholder="e.g. 50"
            className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 text-sm bg-white dark:bg-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {errors.employeeCount && <p className="text-xs text-red-500 mt-1">{errors.employeeCount}</p>}
        </div>

        {/* Organization Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Organization Type
          </label>
          <select
            value={data.organizationType}
            onChange={(e) => onChange('organizationType', e.target.value)}
            className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 text-sm bg-white dark:bg-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {organizationTypes.map((t) => (
              <option key={t} value={t}>
                {t.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Derived System Invariants Card (Duplication Prevention) */}
      <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/40 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex items-center space-x-3">
          <Users className="w-5 h-5 text-indigo-500 shrink-0" aria-hidden="true" />
          <div>
            <div className="text-xs text-gray-500 dark:text-gray-400">Derived Organization Scale</div>
            <div className="text-sm font-semibold text-gray-900 dark:text-white">
              {derivedSizeBand.label}
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <Globe className="w-5 h-5 text-emerald-500 shrink-0" aria-hidden="true" />
          <div>
            <div className="text-xs text-gray-500 dark:text-gray-400">International Operations</div>
            <div className="text-sm font-semibold text-gray-900 dark:text-white">
              {operatesInternationally ? 'Yes (Multiple Countries Active)' : 'Domestic Single-Country'}
            </div>
          </div>
        </div>
      </div>

      {/* Business Description */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center justify-between">
          <span>Brief Business Description</span>
          <span className="text-xs text-gray-400">Your own words; never auto-interpreted</span>
        </label>
        <textarea
          rows={3}
          maxLength={2000}
          value={data.businessDescription || ''}
          onChange={(e) => onChange('businessDescription', e.target.value)}
          placeholder="Describe your primary services, customer offerings, or mission..."
          className="mt-1 block w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 text-sm bg-white dark:bg-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>
    </div>
  );
};
