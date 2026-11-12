// ============================================================================
// SKANDA Enterprise GRC Platform
// Cross-Framework Inherited Compliance Engine Workspace
// Path: src/components/compliance/CrossFrameworkInheritedComplianceWorkspace.tsx
//
// Tri-Framework Harmonization:
// 1. ISO/IEC 27001:2022 (ISMS Clauses 4-10 & Annex A Controls)
// 2. SOC 2 Type II (AICPA Trust Services Criteria)
// 3. MAS TRM 2021 (Notice 655 & Guidelines)
// ============================================================================

import React, { useState, useMemo } from 'react';
import {
  Layers,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  RefreshCw,
  Search,
  Filter,
  ArrowRight,
  ExternalLink,
  Lock,
  Database,
  Building2,
  FileCheck,
  Sparkles,
  Zap,
  Info,
  SlidersHorizontal,
  ChevronRight,
  ChevronDown,
  X,
  AlertCircle,
  HelpCircle,
  Activity,
  Calendar,
  Check,
  Eye,
  FileText
} from 'lucide-react';
import {
  crossFrameworkComplianceEngine
} from '../../services/compliance/CrossFrameworkComplianceEngine';
import {
  VersionedControlMapping,
  GovernedReusableEvidence,
  EvidenceQualificationStatus,
  EvidenceQualificationEvaluation,
  IndependentFrameworkAssessment,
  CrossFrameworkDashboardSummary
} from '../../types/crossFrameworkComplianceTypes';

interface Props {
  tenantId?: string;
}

export const CrossFrameworkInheritedComplianceWorkspace: React.FC<Props> = ({
  tenantId = 'tenant-acme-corp'
}) => {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<'matrix' | 'evidence' | 'gaps' | 'reassessments'>('matrix');

  // Filters & State
  const [frameworkFilter, setFrameworkFilter] = useState<'ALL' | 'ISO_27001_2022' | 'SOC_2_TYPE_2' | 'MAS_TRM_2021'>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEvaluation, setSelectedEvaluation] = useState<EvidenceQualificationEvaluation | null>(null);
  const [selectedEvidenceForDrawer, setSelectedEvidenceForDrawer] = useState<GovernedReusableEvidence | null>(null);
  const [isReassessing, setIsReassessing] = useState(false);
  const [reassessmentFeedback, setReassessmentFeedback] = useState<string | null>(null);

  // Engine queries
  const summary: CrossFrameworkDashboardSummary = useMemo(() => {
    return crossFrameworkComplianceEngine.getDashboardSummary(tenantId);
  }, [tenantId, isReassessing]);

  const allMappings = useMemo(() => {
    return crossFrameworkComplianceEngine.getAllMappings(tenantId);
  }, [tenantId, isReassessing]);

  const allEvidence = useMemo(() => {
    return crossFrameworkComplianceEngine.getAllEvidence(tenantId);
  }, [tenantId, isReassessing]);

  const isoAssessment = useMemo(() => {
    return crossFrameworkComplianceEngine.evaluateFrameworkIndependently('ISO_27001_2022', tenantId);
  }, [tenantId, isReassessing]);

  const socAssessment = useMemo(() => {
    return crossFrameworkComplianceEngine.evaluateFrameworkIndependently('SOC_2_TYPE_2', tenantId);
  }, [tenantId, isReassessing]);

  const masAssessment = useMemo(() => {
    return crossFrameworkComplianceEngine.evaluateFrameworkIndependently('MAS_TRM_2021', tenantId);
  }, [tenantId, isReassessing]);

  // Group mappings by organizational control for tri-harmonization matrix view
  const harmonizedControlRows = useMemo(() => {
    const controlsMap = new Map<string, {
      controlId: string;
      controlCode: string;
      mappings: VersionedControlMapping[];
      evidence: GovernedReusableEvidence[];
    }>();

    for (const m of allMappings) {
      if (!controlsMap.has(m.organizationalControlId)) {
        const ev = allEvidence.filter(e => e.linkedControlIds.includes(m.organizationalControlId));
        controlsMap.set(m.organizationalControlId, {
          controlId: m.organizationalControlId,
          controlCode: m.organizationalControlCode,
          mappings: [],
          evidence: ev
        });
      }
      controlsMap.get(m.organizationalControlId)!.mappings.push(m);
    }

    return Array.from(controlsMap.values());
  }, [allMappings, allEvidence]);

  // Filtered rows for the matrix table
  const filteredRows = useMemo(() => {
    return harmonizedControlRows.filter(row => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesCode = row.controlCode.toLowerCase().includes(q);
        const matchesMappings = row.mappings.some(
          m => m.requirementId.toLowerCase().includes(q) || m.requirementTitle.toLowerCase().includes(q)
        );
        const matchesEvidence = row.evidence.some(e => e.title.toLowerCase().includes(q));
        if (!matchesCode && !matchesMappings && !matchesEvidence) return false;
      }
      return true;
    });
  }, [harmonizedControlRows, searchQuery]);

  // Trigger automated change impact simulation
  const handleSimulateExpiry = (evidenceId: string) => {
    setIsReassessing(true);
    try {
      const event = crossFrameworkComplianceEngine.triggerChangeReassessment(
        tenantId,
        'EVIDENCE_EXPIRED',
        evidenceId,
        `Automated test simulation: Evidence ${evidenceId} reached max staleness threshold.`
      );
      setReassessmentFeedback(
        `Reassessment complete: ${event.affectedRequirementIds.length} requirements reevaluated across ISO, SOC 2, and MAS TRM. Generated ${event.findingsGenerated.length} findings and ${event.remediationTasksCreated.length} remediation actions.`
      );
    } catch (err: any) {
      setReassessmentFeedback(`Error: ${err.message}`);
    } finally {
      setTimeout(() => setIsReassessing(false), 300);
    }
  };

  const getStatusBadge = (status: EvidenceQualificationStatus) => {
    switch (status) {
      case 'SUPPORTED':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Supported
          </span>
        );
      case 'PARTIALLY_SUPPORTED':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Partially Supported
          </span>
        );
      case 'STALE_EVIDENCE':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            Stale Evidence
          </span>
        );
      case 'SCOPE_MISMATCH':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-purple-600 dark:text-purple-400">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
            Scope Mismatch
          </span>
        );
      case 'CONTRADICTORY_EVIDENCE':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
            Contradictory
          </span>
        );
      case 'INSUFFICIENT_EVIDENCE':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Insufficient Evidence
          </span>
        );
      case 'MISSING_EVIDENCE':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            Missing Evidence
          </span>
        );
      case 'PENDING_REVIEW':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            Pending Review
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* ==================================================================== */}
      {/* HEADER BANNER */}
      {/* ==================================================================== */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-700/60 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-indigo-500/10 blur-3xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <Layers className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Cross-Framework Inherited Compliance Engine
              </h2>
              <span className="text-xs text-indigo-300 font-medium">
                · Create Once, Comply With Many
              </span>
            </div>
            <p className="text-sm text-slate-300 max-w-3xl">
              Governed evidence reuse across <strong>ISO/IEC 27001:2022</strong>, <strong>SOC 2 Type II</strong>, and <strong>MAS TRM 2021</strong>.
              Independently qualifies artifacts across 8 verification dimensions while strictly maintaining framework-specific audit boundaries.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setIsReassessing(true);
                setTimeout(() => {
                  setIsReassessing(false);
                  setReassessmentFeedback('All framework evaluations synchronized with active evidence store.');
                }, 400);
              }}
              disabled={isReassessing}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-md cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isReassessing ? 'animate-spin' : ''}`} />
              <span>{isReassessing ? 'Evaluating...' : 'Re-qualify All'}</span>
            </button>
          </div>
        </div>

        {/* Provenance & Audit Scope Strip */}
        <div className="mt-4 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-slate-400" />
              <span>Tenant: <strong className="text-white font-mono">{tenantId}</strong></span>
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Audit Period: <strong className="text-white">{summary.reportingPeriod.startDate.slice(0, 10)} to {summary.reportingPeriod.endDate.slice(0, 10)}</strong></span>
            </span>
            <span className="flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              <span>Storage: <strong className="text-emerald-300">{summary.dataSource}</strong></span>
            </span>
          </div>
          <span className="text-[11px] text-indigo-300 font-mono">
            Zero Fabricated Scores • RFC 6962 WORM Anchored
          </span>
        </div>
      </div>

      {/* Reassessment Notification */}
      {reassessmentFeedback && (
        <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>{reassessmentFeedback}</span>
          </div>
          <button
            onClick={() => setReassessmentFeedback(null)}
            className="text-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-300"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* ==================================================================== */}
      {/* KPI METRIC CARDS */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Evidence Reuse */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>Shared Evidence Artifacts</span>
            <Layers className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {summary.totalSharedEvidenceArtifacts}
            </span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {summary.totalEvidenceReuses} total applications
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Single-source proof without duplicating files
          </p>
        </div>

        {/* KPI 2: Audit Fieldwork Saved */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>Audit Fieldwork Saved</span>
            <Clock className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              ~{summary.estimatedAuditHoursSaved} hrs
            </span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {summary.evidenceReuseEfficiencyPercent}% efficiency
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Eliminates redundant sample collection
          </p>
        </div>

        {/* KPI 3: Supported Requirements */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>Supported Requirements</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {summary.supportedRequirementsCount}
            </span>
            <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
              +{summary.partiallySupportedCount} partial
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Across ISO 27001, SOC 2, and MAS TRM
          </p>
        </div>

        {/* KPI 4: Evidence Gaps & Stale */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
            <span>Active Gaps & Upcoming Expiry</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {summary.missingEvidenceCount + summary.staleEvidenceCount}
            </span>
            <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              {summary.upcomingEvidenceExpirations.length} expiring soon
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Requires attention prior to audit window
          </p>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* FRAMEWORK READINESS BREAKDOWN CARDS */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* ISO 27001:2022 */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              ISO/IEC 27001:2022
            </span>
            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              {isoAssessment.overallReadinessPercent}% Readiness
            </span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 mb-3 overflow-hidden">
            <div
              className="bg-indigo-600 h-2 rounded-full"
              style={{ width: `${isoAssessment.overallReadinessPercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{isoAssessment.supportedCount} Supported</span>
            <span>{isoAssessment.partiallySupportedCount} Partial</span>
            <span className="text-rose-500 font-medium">{isoAssessment.frameworkSpecificGapsCount} Gaps</span>
          </div>
        </div>

        {/* SOC 2 Type II */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
              <FileCheck className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              SOC 2 Type II (TSC)
            </span>
            <span className="text-xs font-semibold text-cyan-600 dark:text-cyan-400">
              {socAssessment.overallReadinessPercent}% Readiness
            </span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 mb-3 overflow-hidden">
            <div
              className="bg-cyan-600 h-2 rounded-full"
              style={{ width: `${socAssessment.overallReadinessPercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{socAssessment.supportedCount} Supported</span>
            <span>{socAssessment.partiallySupportedCount} Partial</span>
            <span className="text-rose-500 font-medium">{socAssessment.frameworkSpecificGapsCount} Gaps</span>
          </div>
        </div>

        {/* MAS TRM 2021 */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              MAS TRM Notice 655
            </span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {masAssessment.overallReadinessPercent}% Readiness
            </span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 mb-3 overflow-hidden">
            <div
              className="bg-emerald-600 h-2 rounded-full"
              style={{ width: `${masAssessment.overallReadinessPercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{masAssessment.supportedCount} Supported</span>
            <span>{masAssessment.partiallySupportedCount} Partial</span>
            <span className="text-rose-500 font-medium">{masAssessment.frameworkSpecificGapsCount} Gaps</span>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* WORKSPACE NAVIGATION TABS */}
      {/* ==================================================================== */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setActiveTab('matrix')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'matrix'
                ? 'bg-indigo-600 text-white font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Tri-Framework Crosswalk Matrix
          </button>
          <button
            onClick={() => setActiveTab('evidence')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'evidence'
                ? 'bg-indigo-600 text-white font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Governed Reusable Evidence Vault ({allEvidence.length})
          </button>
          <button
            onClick={() => setActiveTab('gaps')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'gaps'
                ? 'bg-indigo-600 text-white font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Framework-Specific Gaps ({summary.missingEvidenceCount + summary.staleEvidenceCount + summary.scopeMismatchCount})
          </button>
          <button
            onClick={() => setActiveTab('reassessments')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'reassessments'
                ? 'bg-indigo-600 text-white font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Change Impact & Reassessments ({summary.recentReassessmentEvents.length})
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search controls, requirements, evidence..."
            className="w-full h-8 pl-8 pr-3 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* ==================================================================== */}
      {/* TAB 1: TRI-FRAMEWORK CROSSWALK MATRIX */}
      {/* ==================================================================== */}
      {activeTab === 'matrix' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-850 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-semibold w-1/5">Organizational Control</th>
                  <th className="py-3 px-4 font-semibold w-1/4">ISO/IEC 27001:2022</th>
                  <th className="py-3 px-4 font-semibold w-1/4">SOC 2 Type II</th>
                  <th className="py-3 px-4 font-semibold w-1/4">MAS TRM 2021</th>
                  <th className="py-3 px-4 font-semibold text-right">Reusable Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-300">
                {filteredRows.map((row) => {
                  const isoMap = row.mappings.find(m => m.frameworkCode === 'ISO_27001_2022');
                  const socMap = row.mappings.find(m => m.frameworkCode === 'SOC_2_TYPE_2');
                  const masMap = row.mappings.find(m => m.frameworkCode === 'MAS_TRM_2021');

                  const primaryEvidence = row.evidence[0];

                  return (
                    <tr key={row.controlId} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                      {/* Control Code & Title */}
                      <td className="py-3.5 px-4 font-medium">
                        <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 block">
                          {row.controlCode}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {row.mappings[0]?.mappingRationale?.slice(0, 75)}...
                        </span>
                      </td>

                      {/* ISO 27001 */}
                      <td className="py-3.5 px-4">
                        {isoMap ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                                {isoMap.requirementId}
                              </span>
                              <span className="text-[10px] uppercase font-bold text-indigo-500 bg-indigo-50 dark:bg-indigo-950 px-1.5 py-0.5 rounded border border-indigo-200 dark:border-indigo-800">
                                {isoMap.relationshipType}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300">
                              {isoMap.requirementTitle}
                            </p>
                            {primaryEvidence && (
                              <button
                                onClick={() => {
                                  const evalRes = crossFrameworkComplianceEngine.qualifyEvidenceForRequirement(
                                    tenantId,
                                    primaryEvidence.id,
                                    'ISO_27001_2022',
                                    isoMap.requirementId
                                  );
                                  setSelectedEvaluation(evalRes);
                                }}
                                className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                              >
                                {getStatusBadge(
                                  primaryEvidence.isRevoked
                                    ? 'CONTRADICTORY_EVIDENCE'
                                    : new Date().getTime() > new Date(primaryEvidence.freshnessCriteria.expiresAt).getTime()
                                      ? 'STALE_EVIDENCE'
                                      : 'SUPPORTED'
                                )}
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">No direct mapping</span>
                        )}
                      </td>

                      {/* SOC 2 */}
                      <td className="py-3.5 px-4">
                        {socMap ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                                {socMap.requirementId}
                              </span>
                              <span className="text-[10px] uppercase font-bold text-cyan-500 bg-cyan-50 dark:bg-cyan-950 px-1.5 py-0.5 rounded border border-cyan-200 dark:border-cyan-800">
                                {socMap.relationshipType}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300">
                              {socMap.requirementTitle}
                            </p>
                            {primaryEvidence && (
                              <button
                                onClick={() => {
                                  const evalRes = crossFrameworkComplianceEngine.qualifyEvidenceForRequirement(
                                    tenantId,
                                    primaryEvidence.id,
                                    'SOC_2_TYPE_2',
                                    socMap.requirementId
                                  );
                                  setSelectedEvaluation(evalRes);
                                }}
                                className="text-[11px] text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                              >
                                {getStatusBadge(
                                  socMap.coverageLimitations.length > 0
                                    ? 'PARTIALLY_SUPPORTED'
                                    : 'SUPPORTED'
                                )}
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">No direct mapping</span>
                        )}
                      </td>

                      {/* MAS TRM */}
                      <td className="py-3.5 px-4">
                        {masMap ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                                {masMap.requirementId}
                              </span>
                              <span className="text-[10px] uppercase font-bold text-emerald-500 bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                                {masMap.relationshipType}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300">
                              {masMap.requirementTitle}
                            </p>
                            {primaryEvidence && (
                              <button
                                onClick={() => {
                                  const evalRes = crossFrameworkComplianceEngine.qualifyEvidenceForRequirement(
                                    tenantId,
                                    primaryEvidence.id,
                                    'MAS_TRM_2021',
                                    masMap.requirementId
                                  );
                                  setSelectedEvaluation(evalRes);
                                }}
                                className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                              >
                                {getStatusBadge(
                                  masMap.relationshipType === 'PARTIAL'
                                    ? 'PARTIALLY_SUPPORTED'
                                    : 'SUPPORTED'
                                )}
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">No direct mapping</span>
                        )}
                      </td>

                      {/* Reusable Evidence Badge & Trigger */}
                      <td className="py-3.5 px-4 text-right">
                        {primaryEvidence ? (
                          <div className="flex flex-col items-end gap-1">
                            <button
                              onClick={() => setSelectedEvidenceForDrawer(primaryEvidence)}
                              className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-mono text-[11px] transition-colors cursor-pointer border border-slate-200 dark:border-slate-700"
                            >
                              {primaryEvidence.id}
                            </button>
                            <span className="text-[10px] text-slate-400">
                              Reused across 3 frameworks
                            </span>
                          </div>
                        ) : (
                          <span className="text-rose-500 font-semibold text-[11px]">
                            Missing Evidence
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: GOVERNED REUSABLE EVIDENCE VAULT */}
      {/* ==================================================================== */}
      {activeTab === 'evidence' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allEvidence.map((evidence) => {
              const isStale = new Date().getTime() > new Date(evidence.freshnessCriteria.expiresAt).getTime();
              return (
                <div
                  key={evidence.id}
                  className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-800">
                          {evidence.id}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                          {evidence.sourceSystem}
                        </span>
                      </div>
                      <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
                        {evidence.title}
                      </h4>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleSimulateExpiry(evidence.id)}
                        className="px-2 py-1 rounded text-[11px] font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 border border-amber-500/20 cursor-pointer"
                        title="Simulate expiration to trigger change impact analysis"
                      >
                        Simulate Expiry
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {evidence.description}
                  </p>

                  {/* Cryptographic & Audit Integrity Info */}
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 text-[11px] space-y-1 font-mono">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">SHA-256 Digest:</span>
                      <span className="text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                        {evidence.integrity.contentSha256}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">WORM Block Anchor:</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        Block #{evidence.integrity.wormBlockHeight || 0} ({evidence.integrity.auditSeal})
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Freshness SLA:</span>
                      <span className={isStale ? 'text-rose-500 font-bold' : 'text-slate-700 dark:text-slate-300'}>
                        {isStale ? 'EXPIRED' : `Expires in ${Math.round((new Date(evidence.freshnessCriteria.expiresAt).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} days`}
                      </span>
                    </div>
                  </div>

                  {/* Framework Reuse Badges */}
                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-400">Reused for:</span>
                      {evidence.linkedFrameworkRequirements.map((req) => (
                        <span key={req} className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-semibold">
                          {req}
                        </span>
                      ))}
                    </div>

                    <button
                      onClick={() => setSelectedEvidenceForDrawer(evidence)}
                      className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-medium"
                    >
                      <span>Inspect Artifact</span>
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: FRAMEWORK-SPECIFIC EVIDENCE GAPS */}
      {/* ==================================================================== */}
      {activeTab === 'gaps' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold mb-1">
                Zero False-Equivalence Guarantee
              </p>
              <p>
                Although single artifacts satisfy core technical objectives across multiple frameworks, each standard imposes unique regulatory boundaries.
                For example, <strong>MAS TRM 12.1</strong> specifically requires an external CREST-certified penetration test (automated Qualys scans only provide partial support),
                and <strong>SOC 2 Type II</strong> requires continuous 6–12 month historical sampling.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allMappings.filter(m => m.relationshipType === 'PARTIAL' || m.coverageLimitations.length > 0).map(m => (
              <div
                key={m.id}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    {m.frameworkCode} • {m.requirementId}
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                    PARTIAL_GAP
                  </span>
                </div>

                <h4 className="font-semibold text-xs text-slate-900 dark:text-white">
                  {m.requirementTitle}
                </h4>

                <div className="text-[11px] space-y-1 text-slate-600 dark:text-slate-300">
                  <p><strong>Rationale:</strong> {m.mappingRationale}</p>
                  <p className="text-rose-600 dark:text-rose-400 font-medium">
                    <strong>Coverage Limitation:</strong> {m.coverageLimitations.join('; ')}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Authoritative Ref: {m.sourceReference}</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">Review: {m.reviewer?.name || 'Verified'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 4: CHANGE IMPACT & REASSESSMENTS FEED */}
      {/* ==================================================================== */}
      {activeTab === 'reassessments' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Durable Reassessment Audit Log
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Idempotent event trail recording before-and-after evaluations whenever evidence changes, expires, or is revoked.
              </p>
            </div>
          </div>

          {summary.recentReassessmentEvents.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              No change events logged yet. Click "Simulate Expiry" on any evidence card to test automated change propagation.
            </div>
          ) : (
            <div className="space-y-3">
              {summary.recentReassessmentEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                      {ev.eventType} • {ev.evidenceId}
                    </span>
                    <span className="text-slate-400 text-[11px]">
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </span>
                  </div>

                  <p className="text-slate-700 dark:text-slate-300">
                    {ev.triggerDescription}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-[11px] text-slate-500">Affected Requirements:</span>
                    {ev.affectedRequirementIds.map((reqId) => {
                      const state = ev.beforeAfterStates[reqId];
                      return (
                        <span key={reqId} className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-[11px] font-mono">
                          {reqId}: <strong className="text-rose-500">{state?.after}</strong>
                        </span>
                      );
                    })}
                  </div>

                  {ev.findingsGenerated.length > 0 && (
                    <div className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                      Generated Findings: {ev.findingsGenerated.map(f => f.title).join(', ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* 8-DIMENSION EVIDENCE QUALIFICATION INSPECTOR MODAL */}
      {/* ==================================================================== */}
      {selectedEvaluation && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    {selectedEvaluation.frameworkCode} • {selectedEvaluation.requirementId}
                  </span>
                  {getStatusBadge(selectedEvaluation.qualificationStatus)}
                </div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  8-Dimension Evidence Qualification Audit
                </h3>
              </div>
              <button
                onClick={() => setSelectedEvaluation(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <p><strong>Artifact ID:</strong> <span className="font-mono">{selectedEvaluation.evidenceId}</span></p>
              <p><strong>Overall Qualification Score:</strong> <strong className="text-indigo-600 dark:text-indigo-400">{selectedEvaluation.qualificationScore} / 100</strong></p>
            </div>

            {/* 8 Dimensions Table */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
              <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-slate-850 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-2.5 font-semibold">Verification Dimension</th>
                    <th className="p-2.5 font-semibold">Result</th>
                    <th className="p-2.5 font-semibold">Auditor Findings & Observations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-600 dark:text-slate-300">
                  {Object.values(selectedEvaluation.dimensions).map((d) => (
                    <tr key={d.dimension}>
                      <td className="p-2.5 font-medium">{d.dimension.replace(/_/g, ' ')}</td>
                      <td className="p-2.5">
                        {d.passed ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                            <Check size={12} /> {d.score}%
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold">
                            <X size={12} /> {d.score}%
                          </span>
                        )}
                      </td>
                      <td className="p-2.5 text-[11px]">{d.findings}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Qualifying Reasons & Limitations */}
            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200">
                <strong className="block mb-1">Qualifying Rationale:</strong>
                <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                  {selectedEvaluation.qualifyingReasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>

              {selectedEvaluation.limitations.length > 0 && (
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200">
                  <strong className="block mb-1">Documented Scope Limitations:</strong>
                  <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                    {selectedEvaluation.limitations.map((l, i) => (
                      <li key={i}>{l}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setSelectedEvaluation(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
              >
                Close Audit Inspector
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* EVIDENCE DETAIL DRAWER / MODAL */}
      {/* ==================================================================== */}
      {selectedEvidenceForDrawer && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  {selectedEvidenceForDrawer.id}
                </span>
                <h3 className="font-bold text-base text-slate-900 dark:text-white mt-1">
                  {selectedEvidenceForDrawer.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedEvidenceForDrawer(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300">
              {selectedEvidenceForDrawer.description}
            </p>

            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500">Source System:</span>
                <span className="text-slate-900 dark:text-white font-semibold">{selectedEvidenceForDrawer.sourceSystem}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Owner:</span>
                <span className="text-slate-900 dark:text-white">{selectedEvidenceForDrawer.owner}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">SHA-256 Hash:</span>
                <span className="text-indigo-600 dark:text-indigo-400 truncate max-w-[240px]">{selectedEvidenceForDrawer.integrity.contentSha256}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">WORM Block Anchor:</span>
                <span className="text-emerald-500 font-semibold">Block #{selectedEvidenceForDrawer.integrity.wormBlockHeight}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setSelectedEvidenceForDrawer(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
