// ============================================================================
// SKANDA ENTERPRISE GRC: HIPAA SECURITY, PRIVACY & BREACH NOTIFICATION WORKBENCH
// Statutory Reference: 45 CFR Parts 160 & 164 (Omnibus Rule Consolidation)
// Path: src/components/hipaa/HIPAAComplianceModule.tsx
// ============================================================================

import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  HeartPulse,
  AlertTriangle,
  FileSignature,
  BellRing,
  Search,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  RefreshCw,
  FileWarning,
  ShieldAlert,
  ChevronRight
} from 'lucide-react';
import type {
  HipaaRuleCategory,
  HipaaSpecType
} from '../../data/hipaaMasterData';

type HipaaTab = 'overview' | 'safeguards' | 'risk_analysis' | 'baa_register' | 'breach_rule';
type SafeguardStatus = 'NOT_ASSESSED' | 'IMPLEMENTED' | 'ADDRESSABLE_EQUIVALENT' | 'PARTIAL' | 'GAP' | 'NOT_APPLICABLE';

interface SafeguardItem {
  id: string;
  citation: string;
  ruleCategory: HipaaRuleCategory;
  standardTitle: string;
  specTitle: string;
  specType: HipaaSpecType;
  description: string;
  ownerRole: string;
  evidenceRequired: string[];
  crosswalk: { iso27001?: string[]; nist80053?: string[]; soc2?: string[] };
  status: SafeguardStatus;
  addressableRationale: string;
  ownerName: string;
  evidenceRef: string;
  lastReviewedBy: string | null;
  updatedAt: string | null;
}

interface RiskAnalysisItem {
  id: string;
  assetSystem: string;
  ephiRepository: string;
  threatVulnerability: string;
  existingControls: string;
  likelihood: number;
  impact: number;
  riskScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  mitigationPlan: string;
  owner: string;
  targetDate: string;
  status: 'OPEN' | 'IN_MITIGATION' | 'ACCEPTED' | 'MITIGATED';
  updatedAt: string;
}

interface BaaItem {
  id: string;
  vendorName: string;
  serviceScope: string;
  subcontractorEphi: boolean;
  agreementStatus: 'DRAFT' | 'UNDER_REVIEW' | 'EXECUTED' | 'EXPIRED' | 'TERMINATED';
  executedDate: string | null;
  renewalDate: string | null;
  securityAddendumVerified: boolean;
  encryptionAtRestVerified: boolean;
  breachSlaHours: number;
  notes: string;
}

interface BreachItem {
  id: string;
  incidentTitle: string;
  discoveryDate: string;
  affectedIndividualsCount: number;
  ephiInvolvedCategories: string;
  factor1NatureProbability: string;
  factor2UnauthorizedRecipient: string;
  factor3ActuallyViewed: string;
  factor4MitigationExtent: string;
  lowProbabilityDetermination: 'PENDING_ASSESSMENT' | 'PRESUMED_BREACH' | 'LOW_PROBABILITY_DOCUMENTED';
  notificationDeadline60d: string;
  hhsOcrTier: 'IMMEDIATE_60D_GE_500' | 'ANNUAL_LOG_LT_500';
  mediaNoticeRequired: boolean;
  status: 'TRIAGE' | 'RISK_ASSESSED' | 'NOTIFIED' | 'CLOSED';
}

interface OverviewSummary {
  statutoryScope: string;
  totalSpecifications: number;
  requiredCount: number;
  addressableCount: number;
  completedCount: number;
  partialCount: number;
  gapCount: number;
  notAssessedCount: number;
  overallReadinessPercent: number;
  categoryBreakdown: Array<{
    category: HipaaRuleCategory;
    label: string;
    cfrSubpart: string;
    totalSpecs: number;
    completedSpecs: number;
    partialSpecs: number;
    gapSpecs: number;
    notAssessedSpecs: number;
    readinessPercent: number;
  }>;
  openHighOrCriticalRisks: number;
  totalRiskAnalyses: number;
  executedBaaCount: number;
  totalBaaCount: number;
  activeBreachCount: number;
  pendingImmediateHhsNotices: number;
  evaluatedAt: string;
}

const STATUS_STYLE: Record<SafeguardStatus, { label: string; badge: string }> = {
  NOT_ASSESSED: {
    label: 'Not Assessed',
    badge: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
  },
  IMPLEMENTED: {
    label: 'Implemented',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
  },
  ADDRESSABLE_EQUIVALENT: {
    label: 'Addressable Equivalent',
    badge: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800'
  },
  PARTIAL: {
    label: 'Partial',
    badge: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
  },
  GAP: {
    label: 'Gap Identified',
    badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
  },
  NOT_APPLICABLE: {
    label: 'Not Applicable (Addressable)',
    badge: 'bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
  }
};

export interface HIPAAComplianceModuleProps {
  initialTab?: HipaaTab;
}

export const HIPAAComplianceModule: React.FC<HIPAAComplianceModuleProps> = ({ initialTab = 'overview' }) => {
  const [activeTab, setActiveTab] = useState<HipaaTab>(initialTab);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const [overview, setOverview] = useState<OverviewSummary | null>(null);
  const [safeguards, setSafeguards] = useState<SafeguardItem[]>([]);
  const [risks, setRisks] = useState<RiskAnalysisItem[]>([]);
  const [baas, setBaas] = useState<BaaItem[]>([]);
  const [breaches, setBreaches] = useState<BreachItem[]>([]);

  // Safeguards filtering & inline editor
  const [catFilter, setCatFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingSpec, setEditingSpec] = useState<SafeguardItem | null>(null);
  const [editStatus, setEditStatus] = useState<SafeguardStatus>('IMPLEMENTED');
  const [editRationale, setEditRationale] = useState('');
  const [editOwner, setEditOwner] = useState('');
  const [editEvidence, setEditEvidence] = useState('');
  const [saving, setSaving] = useState(false);

  // Risk form
  const [showRiskForm, setShowRiskForm] = useState(false);
  const [riskForm, setRiskForm] = useState({
    assetSystem: '',
    ephiRepository: '',
    threatVulnerability: '',
    existingControls: '',
    likelihood: 3,
    impact: 4,
    mitigationPlan: '',
    owner: '',
    targetDate: ''
  });

  // BAA form
  const [showBaaForm, setShowBaaForm] = useState(false);
  const [baaForm, setBaaForm] = useState({
    vendorName: '',
    serviceScope: '',
    subcontractorEphi: false,
    agreementStatus: 'UNDER_REVIEW' as BaaItem['agreementStatus'],
    executedDate: '',
    securityAddendumVerified: false,
    encryptionAtRestVerified: false,
    breachSlaHours: 48,
    notes: ''
  });

  // Breach form
  const [showBreachForm, setShowBreachForm] = useState(false);
  const [breachForm, setBreachForm] = useState({
    incidentTitle: '',
    discoveryDate: new Date().toISOString().split('T')[0],
    affectedIndividualsCount: 0,
    ephiInvolvedCategories: '',
    factor1NatureProbability: '',
    factor2UnauthorizedRecipient: '',
    factor3ActuallyViewed: '',
    factor4MitigationExtent: '',
    lowProbabilityDetermination: 'PENDING_ASSESSMENT' as BreachItem['lowProbabilityDetermination']
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [ovRes, sgRes, rkRes, baaRes, brRes] = await Promise.all([
        fetch('/api/v1/hipaa/overview'),
        fetch('/api/v1/hipaa/safeguards'),
        fetch('/api/v1/hipaa/risk-analyses'),
        fetch('/api/v1/hipaa/baas'),
        fetch('/api/v1/hipaa/breaches')
      ]);

      const [ovJson, sgJson, rkJson, baaJson, brJson] = await Promise.all([
        ovRes.json(),
        sgRes.json(),
        rkRes.json(),
        baaRes.json(),
        brRes.json()
      ]);

      if (!ovRes.ok) throw new Error(ovJson?.error || `HTTP ${ovRes.status}`);
      setOverview(ovJson.data);
      if (sgRes.ok) setSafeguards(sgJson.data || []);
      if (rkRes.ok) setRisks(rkJson.data || []);
      if (baaRes.ok) setBaas(baaJson.data || []);
      if (brRes.ok) setBreaches(brJson.data || []);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to load HIPAA compliance data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openEditor = (spec: SafeguardItem) => {
    setEditingSpec(spec);
    setEditStatus(spec.status);
    setEditRationale(spec.addressableRationale || '');
    setEditOwner(spec.ownerName || spec.ownerRole);
    setEditEvidence(spec.evidenceRef || '');
    setErrorMsg(null);
  };

  const handleSaveSafeguard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSpec) return;
    setSaving(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const res = await fetch(`/api/v1/hipaa/safeguards/${editingSpec.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: editStatus,
          addressableRationale: editRationale,
          ownerName: editOwner,
          evidenceRef: editEvidence
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Update failed');
      setEditingSpec(null);
      setNoticeMsg(`Saved ${editingSpec.citation} (${editStatus}).`);
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not update safeguard.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRisk = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/v1/hipaa/risk-analyses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(riskForm)
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed to create ePHI risk analysis');
      setShowRiskForm(false);
      setRiskForm({
        assetSystem: '',
        ephiRepository: '',
        threatVulnerability: '',
        existingControls: '',
        likelihood: 3,
        impact: 4,
        mitigationPlan: '',
        owner: '',
        targetDate: ''
      });
      setNoticeMsg('ePHI Security Risk Analysis entry recorded.');
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error recording ePHI risk.');
    } finally {
      setSaving(false);
    }
  };

  const handleRiskStatusChange = async (id: string, status: RiskAnalysisItem['status']) => {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/v1/hipaa/risk-analyses/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed updating risk');
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message);
    }
  };

  const handleCreateBaa = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/v1/hipaa/baas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(baaForm)
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed to add BAA');
      setShowBaaForm(false);
      setBaaForm({
        vendorName: '',
        serviceScope: '',
        subcontractorEphi: false,
        agreementStatus: 'UNDER_REVIEW',
        executedDate: '',
        securityAddendumVerified: false,
        encryptionAtRestVerified: false,
        breachSlaHours: 48,
        notes: ''
      });
      setNoticeMsg('Business Associate Agreement (BAA) record added.');
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message);
    } finally {
      setSaving(false);
    }
  };

  const handleBaaStatusChange = async (id: string, agreementStatus: BaaItem['agreementStatus']) => {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/v1/hipaa/baas/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agreementStatus })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed updating BAA');
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message);
    }
  };

  const handleCreateBreach = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/v1/hipaa/breaches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(breachForm)
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed to log incident');
      setShowBreachForm(false);
      setNoticeMsg('4-Factor HIPAA Breach Assessment logged with statutory 60-day SLA.');
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message);
    } finally {
      setSaving(false);
    }
  };

  const handleBreachUpdate = async (
    id: string,
    patch: Partial<Pick<BreachItem, 'status' | 'lowProbabilityDetermination'>>
  ) => {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/v1/hipaa/breaches/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch)
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed to update breach record');
      await loadAll();
    } catch (err: any) {
      setErrorMsg(err?.message);
    }
  };

  const filteredSafeguards = safeguards.filter((s) => {
    if (catFilter !== 'ALL' && s.ruleCategory !== catFilter) return false;
    if (typeFilter !== 'ALL' && s.specType !== typeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        s.citation.toLowerCase().includes(q) ||
        s.standardTitle.toLowerCase().includes(q) ||
        s.specTitle.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-3 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800 text-cyan-700 dark:text-cyan-300 shrink-0">
              <HeartPulse className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  HIPAA Security, Privacy & Breach Notification Compliance
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
                  45 CFR Parts 160 & 164
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl">
                Statutory safeguard implementation ({overview?.totalSpecifications ?? 54} specifications), NIST SP 800-66 ePHI Risk Analysis, Business Associate Agreement (BAA) governance, and 45 CFR § 164.402 4-factor Breach SLA tracking. Metadata only — raw PHI identifiers (SSN/MRN) are blocked server-side.
              </p>
            </div>
          </div>

          <button
            onClick={loadAll}
            disabled={loading}
            className="self-start lg:self-center inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Posture</span>
          </button>
        </div>

        {/* Live KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-200/70 dark:border-slate-700/70">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Readiness Score</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {overview ? `${overview.overallReadinessPercent}%` : '—'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {overview ? `${overview.completedCount} / ${overview.totalSpecifications} satisfied` : loading ? 'Loading...' : 'Unavailable'}
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-200/70 dark:border-slate-700/70">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Required vs Addressable</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {overview ? `${overview.requiredCount}R / ${overview.addressableCount}A` : '—'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {overview ? `${overview.gapCount} gaps flagged` : '45 CFR Subpart C/D/E'}
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-200/70 dark:border-slate-700/70">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Open High/Crit ePHI Risks</div>
            <div className="text-xl font-bold text-amber-600 dark:text-amber-400 mt-0.5">
              {overview ? overview.openHighOrCriticalRisks : '—'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {overview ? `${overview.totalRiskAnalyses} total scenarios` : '§ 164.308(a)(1)(ii)(A)'}
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-200/70 dark:border-slate-700/70">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Executed BAAs</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {overview ? `${overview.executedBaaCount} / ${overview.totalBaaCount}` : '—'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">§ 164.308(b) Business Associates</div>
          </div>

          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-200/70 dark:border-slate-700/70">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Active Breach Assessments</div>
            <div className="text-xl font-bold text-rose-600 dark:text-rose-400 mt-0.5">
              {overview ? overview.activeBreachCount : '—'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {overview ? `${overview.pendingImmediateHhsNotices} pending HHS 60d (>=500)` : '§§ 164.402–408'}
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Alerts */}
      {errorMsg && (
        <div className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-sm text-rose-800 dark:text-rose-200 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {noticeMsg && (
        <div className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{noticeMsg}</span>
        </div>
      )}

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        {[
          { id: 'overview', label: 'Overview & CFR Posture', icon: ShieldCheck },
          { id: 'safeguards', label: `Safeguards (${safeguards.length})`, icon: Lock },
          { id: 'risk_analysis', label: `ePHI Risk Analysis (${risks.length})`, icon: AlertTriangle },
          { id: 'baa_register', label: `BAA Register (${baas.length})`, icon: FileSignature },
          { id: 'breach_rule', label: `Breach & 4-Factor SLA (${breaches.length})`, icon: BellRing }
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as HipaaTab)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition cursor-pointer ${
                active
                  ? 'bg-cyan-700 !text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && overview && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {overview.categoryBreakdown.map((cat) => (
            <div
              key={cat.category}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-semibold text-cyan-700 dark:text-cyan-400">
                    {cat.cfrSubpart}
                  </span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {cat.readinessPercent}%
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">{cat.label}</h3>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 mt-3 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-cyan-600 transition-all duration-300"
                    style={{ width: `${Math.min(100, cat.readinessPercent)}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span>
                  {cat.completedSpecs}/{cat.totalSpecs} Complete · {cat.partialSpecs} Partial · {cat.gapSpecs} Gaps
                </span>
                <button
                  onClick={() => {
                    setCatFilter(cat.category);
                    setActiveTab('safeguards');
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
                >
                  <span>Assess</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: SAFEGUARDS CHECKLIST */}
      {activeTab === 'safeguards' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search 45 CFR citation, safeguard, or keyword..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="ALL">All Rule Pillars</option>
              <option value="ADMINISTRATIVE">Administrative Safeguards (§ 164.308)</option>
              <option value="PHYSICAL">Physical Safeguards (§ 164.310)</option>
              <option value="TECHNICAL">Technical Safeguards (§ 164.312)</option>
              <option value="ORGANIZATIONAL_DOCS">BAA & Documentation (§§ 164.314/316)</option>
              <option value="PRIVACY">Privacy Rule Core (Subpart E)</option>
              <option value="BREACH">Breach Notification (Subpart D)</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="ALL">Required & Addressable</option>
              <option value="REQUIRED">Required (R) Only</option>
              <option value="ADDRESSABLE">Addressable (A) Only</option>
            </select>
          </div>

          <div className="space-y-3">
            {filteredSafeguards.map((spec) => (
              <div
                key={spec.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {spec.citation}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold border ${
                        spec.specType === 'REQUIRED'
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
                          : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                      }`}
                    >
                      {spec.specType}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_STYLE[spec.status].badge}`}>
                      {STATUS_STYLE[spec.status].label}
                    </span>
                  </div>

                  <button
                    onClick={() => openEditor(spec)}
                    className="self-start sm:self-auto px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-700 hover:bg-cyan-800 !text-white transition cursor-pointer"
                  >
                    Assess / Update
                  </button>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{spec.standardTitle}</div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{spec.specTitle}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{spec.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
                  <span>Owner: <strong className="text-slate-700 dark:text-slate-300">{spec.ownerName}</strong></span>
                  {spec.evidenceRef && (
                    <span>· Evidence: <strong className="text-slate-700 dark:text-slate-300">{spec.evidenceRef}</strong></span>
                  )}
                  {spec.addressableRationale && (
                    <span>· Rationale: <em className="text-slate-700 dark:text-slate-300">{spec.addressableRationale}</em></span>
                  )}
                  {spec.crosswalk.iso27001 && (
                    <span className="ml-auto font-mono text-slate-500 dark:text-slate-400">
                      ISO: {spec.crosswalk.iso27001.join(', ')}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Inline Safeguard Assessment Modal */}
          {editingSpec && (
            <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
              <form
                onSubmit={handleSaveSafeguard}
                className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-2xl"
              >
                <div>
                  <div className="text-xs font-mono text-cyan-600 dark:text-cyan-400 font-semibold">
                    {editingSpec.citation} ({editingSpec.specType})
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">{editingSpec.specTitle}</h3>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Implementation Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as SafeguardStatus)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="NOT_ASSESSED">Not Assessed</option>
                    <option value="IMPLEMENTED">Implemented</option>
                    {editingSpec.specType === 'ADDRESSABLE' && (
                      <option value="ADDRESSABLE_EQUIVALENT">Addressable Equivalent (§ 164.306(d)(3))</option>
                    )}
                    <option value="PARTIAL">Partial</option>
                    <option value="GAP">Gap Identified</option>
                    {editingSpec.specType === 'ADDRESSABLE' && (
                      <option value="NOT_APPLICABLE">Not Applicable (Documented Rationale)</option>
                    )}
                  </select>
                </div>

                {(editStatus === 'ADDRESSABLE_EQUIVALENT' || editStatus === 'NOT_APPLICABLE') && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Mandatory Addressable Determination Rationale (§ 164.306(d)(3))
                    </label>
                    <textarea
                      required
                      minLength={10}
                      rows={3}
                      value={editRationale}
                      onChange={(e) => setEditRationale(e.target.value)}
                      placeholder="Document why equivalent compensating controls satisfy the specification or why it is unreasonable/inappropriate..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Control Owner</label>
                    <input
                      type="text"
                      value={editOwner}
                      onChange={(e) => setEditOwner(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Evidence Reference / Vault ID</label>
                    <input
                      type="text"
                      value={editEvidence}
                      onChange={(e) => setEditEvidence(e.target.value)}
                      placeholder="e.g. evd-kms-encryption-2026"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingSpec(null)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-700 hover:bg-cyan-800 !text-white cursor-pointer"
                  >
                    {saving ? 'Saving...' : 'Save Assessment'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ePHI RISK ANALYSIS */}
      {activeTab === 'risk_analysis' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Enterprise ePHI Security Risk Analysis (§ 164.308(a)(1)(ii)(A))
            </h3>
            <button
              onClick={() => setShowRiskForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-cyan-700 hover:bg-cyan-800 !text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add ePHI Risk Scenario</span>
            </button>
          </div>

          {showRiskForm && (
            <form
              onSubmit={handleCreateRisk}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 md:grid-cols-2 gap-3"
            >
              <input
                required
                placeholder="Information System / Asset (e.g., Clinical EHR Portal)"
                value={riskForm.assetSystem}
                onChange={(e) => setRiskForm({ ...riskForm, assetSystem: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <input
                required
                placeholder="ePHI Storage / Transmission Vector"
                value={riskForm.ephiRepository}
                onChange={(e) => setRiskForm({ ...riskForm, ephiRepository: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <input
                required
                placeholder="Threat & Vulnerability Pair"
                value={riskForm.threatVulnerability}
                onChange={(e) => setRiskForm({ ...riskForm, threatVulnerability: e.target.value })}
                className="md:col-span-2 px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <div className="flex items-center gap-3 text-xs">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Likelihood (1–5):
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={riskForm.likelihood}
                    onChange={(e) => setRiskForm({ ...riskForm, likelihood: Number(e.target.value) })}
                    className="ml-2 w-16 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </label>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Impact (1–5):
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={riskForm.impact}
                    onChange={(e) => setRiskForm({ ...riskForm, impact: Number(e.target.value) })}
                    className="ml-2 w-16 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </label>
                <span className="font-bold text-cyan-700 dark:text-cyan-400">
                  Score: {riskForm.likelihood * riskForm.impact}
                </span>
              </div>
              <input
                placeholder="Mitigation Plan / Target Control"
                value={riskForm.mitigationPlan}
                onChange={(e) => setRiskForm({ ...riskForm, mitigationPlan: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <div className="md:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-700 hover:bg-cyan-800 !text-white cursor-pointer"
                >
                  Save Risk Analysis
                </button>
              </div>
            </form>
          )}

          {risks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No ePHI Risk Analysis records logged yet for this tenant. Add your first system assessment above.
            </div>
          ) : (
            <div className="space-y-2.5">
              {risks.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">{r.assetSystem}</span>
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                        {r.riskLevel} ({r.riskScore}/25)
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      ePHI Vector: {r.ephiRepository} · Threat: {r.threatVulnerability}
                    </div>
                    {r.mitigationPlan && (
                      <div className="text-xs text-slate-500 dark:text-slate-400">Plan: {r.mitigationPlan}</div>
                    )}
                  </div>

                  <select
                    value={r.status}
                    onChange={(e) => handleRiskStatusChange(r.id, e.target.value as RiskAnalysisItem['status'])}
                    className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="IN_MITIGATION">IN MITIGATION</option>
                    <option value="ACCEPTED">ACCEPTED</option>
                    <option value="MITIGATED">MITIGATED</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: BAA REGISTER */}
      {activeTab === 'baa_register' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Business Associate Agreements (45 CFR § 164.308(b) & § 164.504(e))
            </h3>
            <button
              onClick={() => setShowBaaForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-cyan-700 hover:bg-cyan-800 !text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Register Business Associate</span>
            </button>
          </div>

          {showBaaForm && (
            <form
              onSubmit={handleCreateBaa}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 md:grid-cols-2 gap-3"
            >
              <input
                required
                placeholder="Business Associate / Vendor Legal Name"
                value={baaForm.vendorName}
                onChange={(e) => setBaaForm({ ...baaForm, vendorName: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <input
                required
                placeholder="Contracted ePHI Services Scope"
                value={baaForm.serviceScope}
                onChange={(e) => setBaaForm({ ...baaForm, serviceScope: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <select
                value={baaForm.agreementStatus}
                onChange={(e) => setBaaForm({ ...baaForm, agreementStatus: e.target.value as BaaItem['agreementStatus'] })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="DRAFT">DRAFT</option>
                <option value="UNDER_REVIEW">UNDER REVIEW</option>
                <option value="EXECUTED">EXECUTED</option>
                <option value="EXPIRED">EXPIRED</option>
              </select>
              <div className="flex items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={baaForm.securityAddendumVerified}
                    onChange={(e) => setBaaForm({ ...baaForm, securityAddendumVerified: e.target.checked })}
                  />
                  Security Addendum
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={baaForm.encryptionAtRestVerified}
                    onChange={(e) => setBaaForm({ ...baaForm, encryptionAtRestVerified: e.target.checked })}
                  />
                  Encryption Verified
                </label>
              </div>
              <div className="md:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-700 hover:bg-cyan-800 !text-white cursor-pointer"
                >
                  Save BAA Record
                </button>
              </div>
            </form>
          )}

          {baas.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No Business Associate Agreements registered for this tenant.
            </div>
          ) : (
            <div className="space-y-2.5">
              {baas.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{b.vendorName}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-400">{b.serviceScope}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Breach SLA: {b.breachSlaHours}h · Security Addendum: {b.securityAddendumVerified ? 'Yes' : 'Pending'} · Encryption: {b.encryptionAtRestVerified ? 'Verified' : 'Unverified'}
                    </div>
                  </div>
                  <select
                    value={b.agreementStatus}
                    onChange={(e) => handleBaaStatusChange(b.id, e.target.value as BaaItem['agreementStatus'])}
                    className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="UNDER_REVIEW">UNDER REVIEW</option>
                    <option value="EXECUTED">EXECUTED</option>
                    <option value="EXPIRED">EXPIRED</option>
                    <option value="TERMINATED">TERMINATED</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: BREACH NOTIFICATION & 4-FACTOR SLA */}
      {activeTab === 'breach_rule' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Breach Notification & 4-Factor Compromise Assessment (45 CFR §§ 164.402–164.408)
            </h3>
            <button
              onClick={() => setShowBreachForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 !text-white cursor-pointer"
            >
              <FileWarning className="w-3.5 h-3.5" />
              <span>Log Security/Privacy Incident</span>
            </button>
          </div>

          {showBreachForm && (
            <form
              onSubmit={handleCreateBreach}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 md:grid-cols-2 gap-3"
            >
              <input
                required
                placeholder="Incident Title (no patient PII/SSN/MRN)"
                value={breachForm.incidentTitle}
                onChange={(e) => setBreachForm({ ...breachForm, incidentTitle: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <div className="flex gap-2">
                <input
                  required
                  type="date"
                  value={breachForm.discoveryDate}
                  onChange={(e) => setBreachForm({ ...breachForm, discoveryDate: e.target.value })}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Affected Count"
                  value={breachForm.affectedIndividualsCount}
                  onChange={(e) => setBreachForm({ ...breachForm, affectedIndividualsCount: Number(e.target.value) })}
                  className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <input
                placeholder="Factor 1: Nature & extent of PHI involved (de-identified categories)"
                value={breachForm.factor1NatureProbability}
                onChange={(e) => setBreachForm({ ...breachForm, factor1NatureProbability: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <input
                placeholder="Factor 2: Unauthorized person who used/received PHI"
                value={breachForm.factor2UnauthorizedRecipient}
                onChange={(e) => setBreachForm({ ...breachForm, factor2UnauthorizedRecipient: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <input
                placeholder="Factor 3: Whether PHI was actually acquired or viewed"
                value={breachForm.factor3ActuallyViewed}
                onChange={(e) => setBreachForm({ ...breachForm, factor3ActuallyViewed: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <input
                placeholder="Factor 4: Extent to which risk to PHI has been mitigated"
                value={breachForm.factor4MitigationExtent}
                onChange={(e) => setBreachForm({ ...breachForm, factor4MitigationExtent: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <div className="md:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 !text-white cursor-pointer"
                >
                  Submit 4-Factor Assessment
                </button>
              </div>
            </form>
          )}

          {breaches.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No HIPAA breach assessments recorded for this tenant.
            </div>
          ) : (
            <div className="space-y-2.5">
              {breaches.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">{b.incidentTitle}</span>
                      <span className="px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        60d SLA Due: {b.notificationDeadline60d}
                      </span>
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {b.hhsOcrTier === 'IMMEDIATE_60D_GE_500'
                          ? `HHS OCR <=60d + Media (${b.affectedIndividualsCount} affected)`
                          : `Annual OCR Log (${b.affectedIndividualsCount} affected)`}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Discovered: {b.discoveryDate} · Determination: {b.lowProbabilityDetermination}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={b.lowProbabilityDetermination}
                      onChange={(e) =>
                        handleBreachUpdate(b.id, {
                          lowProbabilityDetermination: e.target.value as BreachItem['lowProbabilityDetermination']
                        })
                      }
                      className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      <option value="PENDING_ASSESSMENT">PENDING ASSESSMENT</option>
                      <option value="PRESUMED_BREACH">PRESUMED BREACH (NOTIFY)</option>
                      <option value="LOW_PROBABILITY_DOCUMENTED">LOW PROBABILITY DOCUMENTED</option>
                    </select>
                    <select
                      value={b.status}
                      onChange={(e) => handleBreachUpdate(b.id, { status: e.target.value as BreachItem['status'] })}
                      className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      <option value="TRIAGE">TRIAGE</option>
                      <option value="RISK_ASSESSED">RISK ASSESSED</option>
                      <option value="NOTIFIED">NOTIFIED</option>
                      <option value="CLOSED">CLOSED</option>
                    </select>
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

export default HIPAAComplianceModule;
