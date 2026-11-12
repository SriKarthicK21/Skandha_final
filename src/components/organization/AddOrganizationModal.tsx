import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Building2,
  X,
  Shield,
  Globe,
  Briefcase,
  FileCheck2,
  CheckCircle2,
  AlertCircle,
  Plus,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { useGRC } from '../../context/GRCContext';
import { useToast } from '../common/ToastContainer';

interface AddOrganizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOrganizationCreated?: (newOrg: any) => void;
  theme?: string;
}

const AVAILABLE_FRAMEWORKS = [
  { id: 'ISO/IEC 27001:2022', label: 'ISO/IEC 27001:2022 (ISMS)' },
  { id: 'MAS TRM 2021', label: 'MAS Technology Risk Management 2021' },
  { id: 'SOC 2 Type II', label: 'SOC 2 Type II (Trust Services Criteria)' },
  { id: 'ISO/IEC 42001:2023', label: 'ISO/IEC 42001:2023 (AI Governance)' },
  { id: 'India DPDP Act 2023', label: 'India Digital Personal Data Protection Act' },
  { id: 'EU GDPR', label: 'EU General Data Protection Regulation' },
  { id: 'ISO 27701:2019', label: 'ISO 27701:2019 (Privacy Information Management)' },
  { id: 'NIST CSF 2.0', label: 'NIST Cybersecurity Framework 2.0' },
  { id: 'PCI DSS 4.0', label: 'PCI Data Security Standard v4.0' }
];

const JURISDICTIONS = [
  { country: 'Singapore', code: 'SG', defaultRegulator: 'Monetary Authority of Singapore (MAS)' },
  { country: 'United Kingdom', code: 'GB', defaultRegulator: "Information Commissioner's Office (ICO) & FCA" },
  { country: 'United States', code: 'US', defaultRegulator: 'AICPA, HHS (HIPAA), SEC' },
  { country: 'India', code: 'IN', defaultRegulator: 'Data Protection Board of India (DPBI) & CERT-In' },
  { country: 'European Union', code: 'EU', defaultRegulator: 'European Data Protection Board & National DPAs' },
  { country: 'Australia', code: 'AU', defaultRegulator: 'OAIC & APRA' }
];

const INDUSTRIES = [
  'Banking, Financial Services & FinTech',
  'Technology & Software SaaS',
  'Healthcare & Life Sciences',
  'Critical Infrastructure & Energy',
  'E-Commerce & Digital Marketplaces',
  'Professional Services & Legal'
];

export const AddOrganizationModal: React.FC<AddOrganizationModalProps> = ({
  isOpen,
  onClose,
  onOrganizationCreated,
  theme = 'dark'
}) => {
  const { registerOrganization, switchTenant, tenants } = useGRC();
  const { showToast } = useToast();

  const [legalName, setLegalName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [country, setCountry] = useState('Singapore');
  const [industry, setIndustry] = useState(INDUSTRIES[0]);
  const [contactEmail, setContactEmail] = useState('');
  const [scopeStatement, setScopeStatement] = useState('');
  const [selectedFrameworks, setSelectedFrameworks] = useState<string[]>([
    'ISO/IEC 27001:2022',
    'SOC 2 Type II'
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleFramework = (fId: string) => {
    setSelectedFrameworks(prev =>
      prev.includes(fId)
        ? prev.length > 1
          ? prev.filter(f => f !== fId)
          : prev
        : [...prev, fId]
    );
  };

  const fillSampleData = () => {
    setLegalName('SingaTech Cloud Enterprise Pte Ltd');
    setDisplayName('SingaTech Cloud');
    setCountry('Singapore');
    setIndustry('Technology & Software SaaS');
    setContactEmail('ciso@singatech.io');
    setSelectedFrameworks(['ISO/IEC 27001:2022', 'MAS TRM 2021', 'SOC 2 Type II']);
    setScopeStatement(
      'Cloud SaaS microservices, customer identity portal, and high-frequency transaction API gateway infrastructure across APAC.'
    );
    setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedLegal = legalName.trim();
    const trimmedDisplay = displayName.trim() || trimmedLegal.replace(/ (Pte Ltd|Ltd|Corp|Inc|LLC)/gi, '');

    if (!trimmedLegal && !trimmedDisplay) {
      setErrorMessage('Full Legal Entity Name or Display Name is required.');
      return;
    }

    if (selectedFrameworks.length === 0) {
      setErrorMessage('Please select at least one compliance framework.');
      return;
    }

    setIsSubmitting(true);

    try {
      const email =
        contactEmail.trim() ||
        `compliance@${trimmedDisplay.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;
      const scope =
        scopeStatement.trim() ||
        `${trimmedDisplay} Enterprise Cloud Operations and Data Processing Scope`;

      // 1. Invoke first-class registration engine in GRCContext
      const result = await registerOrganization({
        legalName: trimmedLegal || trimmedDisplay,
        displayName: trimmedDisplay,
        country,
        industry,
        contactEmail: email,
        scopeStatement: scope,
        selectedFrameworks
      });

      // 2. Notify user with toast confirmation
      showToast({
        title: 'Organization Registered',
        message: `${trimmedDisplay} registered with clean 0% baseline in SKANDA Command Center.`,
        type: 'success'
      });

      // 3. Callback hook for parent
      if (onOrganizationCreated) {
        onOrganizationCreated(result.organization);
      }

      // 4. Close modal
      onClose();
    } catch (err: any) {
      console.error('Registration failed:', err);
      setErrorMessage(err.message || 'Error creating persistent organization record.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLight = theme === 'light';

  const modalContent = (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xs overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 0 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className={`relative w-full max-w-2xl my-auto rounded-2xl border shadow-2xl flex flex-col max-h-[85vh] overflow-hidden ${
            isLight
              ? 'bg-white border-slate-200 text-slate-900 shadow-slate-300/50'
              : 'bg-[#0B1321] border-[#1E2E48] text-[#F8FAFC]'
          }`}
        >
          {/* 1. Modal Header (Sticky) */}
          <div
            className={`flex items-center justify-between px-6 py-4 border-b shrink-0 ${
              isLight ? 'border-slate-200 bg-slate-50' : 'border-[#1E2E48] bg-[#080E1A]'
            }`}
          >
            <div className="flex items-center space-x-3 min-w-0">
              <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <h3 className="text-sm sm:text-base font-bold tracking-tight truncate">
                    Register Enterprise Organization
                  </h3>
                  <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                    Multi-Tenant
                  </span>
                </div>
                <p className="text-xs text-slate-400 truncate">
                  Add an authenticated, persistent organization entity with deterministic compliance baseline
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              <button
                type="button"
                onClick={fillSampleData}
                className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10 transition cursor-pointer"
                title="Populate test data"
              >
                <Sparkles className="w-3 h-3" />
                <span>Fill Example</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 2. Scrollable Form Content */}
          <form
            id="add-organization-form"
            onSubmit={handleSubmit}
            className="p-6 space-y-4 overflow-y-auto flex-1 min-h-0"
          >
            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="font-medium">{errorMessage}</span>
              </div>
            )}

            {/* Legal Name & Trading Name */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Full Legal Entity Name <span className="text-indigo-400">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Apex FinTech Solutions Pte Ltd"
                  value={legalName}
                  onChange={e => {
                    setLegalName(e.target.value);
                    if (!displayName) {
                      setDisplayName(
                        e.target.value.replace(/ (Pte Ltd|Ltd|Corp|Inc|LLC)/gi, '')
                      );
                    }
                  }}
                  className={`w-full px-3.5 py-2 rounded-xl text-xs border transition focus:outline-none focus:ring-2 focus:ring-indigo-500/50 ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400'
                      : 'bg-[#121B2C] border-[#22334E] text-slate-100 placeholder-slate-500'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Display / Trading Name <span className="text-indigo-400">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Apex FinTech"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  className={`w-full px-3.5 py-2 rounded-xl text-xs border transition focus:outline-none focus:ring-2 focus:ring-indigo-500/50 ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400'
                      : 'bg-[#121B2C] border-[#22334E] text-slate-100 placeholder-slate-500'
                  }`}
                />
              </div>
            </div>

            {/* Jurisdiction & Industry */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Jurisdiction & Country <span className="text-indigo-400">*</span>
                </label>
                <select
                  value={country}
                  onChange={e => setCountry(e.target.value)}
                  className={`w-full px-3.5 py-2 rounded-xl text-xs border transition focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-[#121B2C] border-[#22334E] text-slate-100'
                  }`}
                >
                  {JURISDICTIONS.map(j => (
                    <option key={j.code} value={j.country}>
                      {j.country} ({j.defaultRegulator})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Industry Classification <span className="text-indigo-400">*</span>
                </label>
                <select
                  value={industry}
                  onChange={e => setIndustry(e.target.value)}
                  className={`w-full px-3.5 py-2 rounded-xl text-xs border transition focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-[#121B2C] border-[#22334E] text-slate-100'
                  }`}
                >
                  {INDUSTRIES.map(ind => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Compliance Email */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Official Compliance Contact Email
              </label>
              <input
                type="email"
                placeholder="compliance@yourcompany.com"
                value={contactEmail}
                onChange={e => setContactEmail(e.target.value)}
                className={`w-full px-3.5 py-2 rounded-xl text-xs border transition focus:outline-none focus:ring-2 focus:ring-indigo-500/50 ${
                  isLight
                    ? 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400'
                    : 'bg-[#121B2C] border-[#22334E] text-slate-100 placeholder-slate-500'
                }`}
              />
            </div>

            {/* Mandated Compliance Frameworks */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Mandated Compliance Frameworks{' '}
                  <span className="text-indigo-400">({selectedFrameworks.length} selected)</span>
                </label>
                <span className="text-[10px] text-slate-400">Click to toggle frameworks</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {AVAILABLE_FRAMEWORKS.map(fw => {
                  const selected = selectedFrameworks.includes(fw.id);
                  return (
                    <button
                      key={fw.id}
                      type="button"
                      onClick={() => toggleFramework(fw.id)}
                      className={`text-left px-3 py-2.5 rounded-xl text-xs border transition-all flex items-center justify-between cursor-pointer min-h-[44px] ${
                        selected
                          ? 'border-indigo-500/70 bg-indigo-500/20 text-indigo-100 font-semibold shadow-xs shadow-indigo-500/20'
                          : isLight
                          ? 'border-slate-200 bg-slate-100/70 text-slate-600 hover:border-slate-300'
                          : 'border-[#1E2E48] bg-[#0E1726]/60 text-slate-400 hover:border-slate-700 hover:text-slate-300'
                      }`}
                    >
                      <span className="text-xs leading-snug break-words pr-1.5">{fw.label}</span>
                      {selected && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0 ml-1.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Operational Scope Statement */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Operational Scope Statement
              </label>
              <textarea
                rows={2}
                placeholder="e.g. Scope covers cloud-hosted core microservices, customer onboarding portal, and payment API gateway operations."
                value={scopeStatement}
                onChange={e => setScopeStatement(e.target.value)}
                className={`w-full px-3.5 py-2 rounded-xl text-xs border transition focus:outline-none focus:ring-2 focus:ring-indigo-500/50 ${
                  isLight
                    ? 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400'
                    : 'bg-[#121B2C] border-[#22334E] text-slate-100 placeholder-slate-500'
                }`}
              />
            </div>

            {/* Zero Fake Data Protocol Callout */}
            <div
              className={`p-3.5 rounded-xl border text-[11px] space-y-1 ${
                isLight
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-amber-500/5 border-amber-500/20 text-amber-300/90'
              }`}
            >
              <div className="font-semibold flex items-center space-x-1.5 text-amber-400">
                <Shield className="w-3.5 h-3.5" />
                <span>Zero Fake Data Protocol</span>
              </div>
              <p className="opacity-90 leading-relaxed">
                New organizations start in a clean <strong>&quot;Compliance assessment not yet initialized&quot;</strong> state (0% baseline).
                Scores are dynamically derived only as your team locks Statement of Applicability (SoA) and verifies controls.
              </p>
            </div>
          </form>

          {/* 3. Sticky Modal Actions Footer */}
          <div
            className={`px-6 py-3.5 border-t shrink-0 flex items-center justify-between ${
              isLight ? 'border-slate-200 bg-slate-50' : 'border-[#1E2E48] bg-[#080E1A]'
            }`}
          >
            <div className="flex items-center space-x-2 text-xs text-slate-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>{selectedFrameworks.length} Framework(s) Configured</span>
            </div>

            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                form="add-organization-form"
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] text-white transition flex items-center space-x-1.5 shadow-lg shadow-indigo-600/30 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
                    <span>Registering...</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Register Organization</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
};
