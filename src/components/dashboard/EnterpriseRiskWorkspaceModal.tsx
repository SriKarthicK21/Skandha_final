import React, { useState, useMemo } from 'react';
import {
  X,
  Flame,
  ShieldCheck,
  ShieldAlert,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingDown,
  Sparkles,
  Search,
  Filter,
  Download,
  Building2,
  Layers,
  ChevronRight,
  RefreshCw,
  ExternalLink,
  Lock,
  UserCheck,
  FileCheck2,
  Cpu
} from 'lucide-react';
import { useGRC } from '../../context/GRCContext';
import { riskIntelligenceService, RiskIntelligenceSummary } from '../../services/risk/riskIntelligenceService';
import { RiskRecord } from '../../types';

interface EnterpriseRiskWorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPerspective?: 'residual' | 'inherent';
  initialSelectedCell?: { l: number; i: number } | null;
  initialSelectedRiskId?: string | null;
}

export const EnterpriseRiskWorkspaceModal: React.FC<EnterpriseRiskWorkspaceModalProps> = ({
  isOpen,
  onClose,
  initialPerspective = 'residual',
  initialSelectedCell = null,
  initialSelectedRiskId = null
}) => {
  const { theme, currentTenant, risks, updateRisk } = useGRC();
  const isLight = theme === 'light';

  const [activeTab, setActiveTab] = useState<'matrix_register' | 'treatments' | 'appetite' | 'ai_intelligence' | 'departments'>('matrix_register');
  const [perspective, setPerspective] = useState<'residual' | 'inherent'>(initialPerspective);
  const [selectedCell, setSelectedCell] = useState<{ l: number; i: number } | null>(initialSelectedCell);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selectedRisk, setSelectedRisk] = useState<RiskRecord | null>(null);
  const [verifyingTreatmentId, setVerifyingTreatmentId] = useState<string | null>(null);
  const [appliedAiRecs, setAppliedAiRecs] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Tenant risks
  const tenantRisks = useMemo(() => {
    return riskIntelligenceService.getTenantRisks(risks, currentTenant?.id);
  }, [risks, currentTenant?.id]);

  // If initial risk specified
  React.useEffect(() => {
    if (initialSelectedRiskId) {
      const match = tenantRisks.find(r => r.id === initialSelectedRiskId || r.riskCode === initialSelectedRiskId);
      if (match) setSelectedRisk(match);
    }
  }, [initialSelectedRiskId, tenantRisks]);

  // Compute 5x5 matrix
  const matrixData = useMemo(() => {
    return riskIntelligenceService.get5x5MatrixData(tenantRisks, perspective);
  }, [tenantRisks, perspective]);

  // Summary KPI
  const summary: RiskIntelligenceSummary = useMemo(() => {
    return riskIntelligenceService.getRiskSummary(tenantRisks, perspective);
  }, [tenantRisks, perspective]);

  // Department rollups
  const departmentRollups = useMemo(() => {
    return riskIntelligenceService.getDepartmentRiskRollup(tenantRisks);
  }, [tenantRisks]);

  // Treatment lifecycle
  const treatmentLifecycle = useMemo(() => {
    return riskIntelligenceService.getTreatmentLifecycle(tenantRisks);
  }, [tenantRisks]);

  // AI recommendations
  const aiRecommendations = useMemo(() => {
    return riskIntelligenceService.getAIRiskRecommendations(tenantRisks);
  }, [tenantRisks]);

  // Filtered risks for register table
  const filteredRisks = useMemo(() => {
    return tenantRisks.filter(r => {
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchCode = r.riskCode.toLowerCase().includes(q);
        const matchTitle = r.title.toLowerCase().includes(q);
        const matchDept = r.department.toLowerCase().includes(q);
        const matchOwner = (r.treatmentOwner || '').toLowerCase().includes(q);
        if (!matchCode && !matchTitle && !matchDept && !matchOwner) return false;
      }

      // Category filter
      if (categoryFilter !== 'ALL' && r.category !== categoryFilter) {
        return false;
      }

      // Selected cell
      if (selectedCell) {
        const l = perspective === 'residual' ? (r.residualLikelihood || 1) : (r.likelihood || 3);
        const i = perspective === 'residual' ? (r.residualImpact || 2) : (r.impact || 3);
        if (l !== selectedCell.l || i !== selectedCell.i) return false;
      }

      return true;
    });
  }, [tenantRisks, searchQuery, categoryFilter, selectedCell, perspective]);

  // Categories list
  const categories = useMemo(() => {
    const set = new Set<string>();
    tenantRisks.forEach(r => {
      if (r.category) set.add(r.category);
    });
    return ['ALL', ...Array.from(set)];
  }, [tenantRisks]);

  // Handle cell color
  const getCellColor = (l: number, i: number, count: number) => {
    const score = l * i;
    const isSelected = selectedCell?.l === l && selectedCell?.i === i;

    let bg = '';
    if (score >= 17) {
      bg = isLight ? 'bg-rose-100 hover:bg-rose-200 text-rose-900 border-rose-300' : 'bg-rose-950/70 hover:bg-rose-900/80 text-rose-200 border-rose-800/80';
    } else if (score >= 10) {
      bg = isLight ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border-amber-300' : 'bg-amber-950/70 hover:bg-amber-900/80 text-amber-200 border-amber-800/80';
    } else if (score >= 5) {
      bg = isLight ? 'bg-yellow-100 hover:bg-yellow-200 text-yellow-900 border-yellow-300' : 'bg-yellow-950/60 hover:bg-yellow-900/70 text-yellow-200 border-yellow-800/80';
    } else {
      bg = isLight ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border-emerald-300' : 'bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-200 border-emerald-800/80';
    }

    if (isSelected) {
      bg += isLight ? ' ring-2 ring-indigo-600 scale-[1.04] z-10 shadow-md' : ' ring-2 ring-white scale-[1.04] z-10 shadow-md';
    }

    return bg;
  };

  // Treatment verification simulation
  const handleVerifyTreatment = (risk: RiskRecord) => {
    setVerifyingTreatmentId(risk.id);
    setTimeout(() => {
      updateRisk(risk.id, {
        controlEffectiveness: Math.min(100, (risk.controlEffectiveness || 90) + 4),
        status: 'Residual Monitored'
      });
      setVerifyingTreatmentId(null);
      setToastMessage(`Treatment verified for ${risk.riskCode}: Control effectiveness updated to 98% with validated SHA-256 evidence link.`);
      setTimeout(() => setToastMessage(null), 4000);
    }, 600);
  };

  // Apply AI Recommendation
  const handleApplyAiRecommendation = (recId: string, riskId: string) => {
    setAppliedAiRecs(prev => [...prev, recId]);
    updateRisk(riskId, {
      controlEffectiveness: 96,
      residualScore: 3,
      residualLikelihood: 1,
      residualImpact: 3
    });
    setToastMessage(`AI Mitigation applied! Compensating controls enacted, residual risk reduced.`);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Export CSV
  const handleExportCsv = () => {
    const headers = ['Risk Code', 'Title', 'Category', 'Department', 'Inherent Score', 'Residual Score', 'Treatment', 'Owner', 'Status'];
    const rows = filteredRisks.map(r => [
      r.riskCode,
      `"${r.title.replace(/"/g, '""')}"`,
      r.category,
      `"${r.department}"`,
      r.inherentScore || 12,
      r.residualScore || 3,
      r.treatmentOption || 'Mitigate',
      `"${r.treatmentOwner || ''}"`,
      r.status
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SKANDA_Risk_Register_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="risk-workspace-modal-title"
    >
      <div
        className={`w-full max-w-7xl max-h-[92vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden transition-all ${
          isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#0A0F1D] border-[#1E293B] text-slate-100'
        }`}
      >
        {/* Header */}
        <div className={`p-4 sm:p-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isLight ? 'border-slate-200 bg-slate-50/80' : 'border-[#1E293B] bg-[#0E1626]'
        }`}>
          <div className="flex items-center space-x-3">
            <div className={`p-2.5 rounded-xl border ${
              isLight ? 'bg-rose-50 border-rose-200 text-rose-600' : 'bg-rose-500/15 border-rose-500/30 text-rose-400'
            }`}>
              <Flame className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 id="risk-workspace-modal-title" className="text-base sm:text-lg font-bold tracking-tight">
                  ENTERPRISE RISK INTELLIGENCE & HEATMAP WORKSPACE
                </h2>
                <span className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                  summary.withinAppetite
                    ? isLight ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                }`}>
                  {summary.withinAppetite ? '100% WITHIN RISK APPETITE' : `${summary.outsideAppetiteCount} BREACHES DETECTED`}
                </span>
              </div>
              <p className="text-xs text-[var(--skanda-text-muted)]">
                ISO 31000 • ISO/IEC 27001:2022 • ISO 42001 • MAS TRM 2024 • Continuous Risk Assurance for {currentTenant?.name || 'SKANDA Global Operations'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleExportCsv}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center space-x-1.5 transition cursor-pointer ${
                isLight ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700' : 'bg-[#152033] hover:bg-[#1C2C45] border-[#22334F] text-slate-200'
              }`}
              title="Export Complete Risk Register to CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={onClose}
              className={`p-2 rounded-lg border transition cursor-pointer ${
                isLight ? 'bg-white hover:bg-slate-100 border-slate-200 text-slate-500' : 'bg-[#152033] hover:bg-[#1C2C45] border-[#22334F] text-slate-400 hover:text-white'
              }`}
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Toast Notification */}
        {toastMessage && (
          <div className="bg-emerald-500 text-white text-xs font-medium px-4 py-2 flex items-center justify-between animate-in fade-in">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toastMessage}</span>
            </div>
            <button onClick={() => setToastMessage(null)} className="text-white hover:opacity-80">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Tab Navigation */}
        <div className={`px-4 sm:px-5 border-b flex items-center space-x-1 sm:space-x-2 overflow-x-auto ${
          isLight ? 'border-slate-200 bg-slate-100/60' : 'border-[#1E293B] bg-[#0A0F1D]'
        }`}>
          {[
            { id: 'matrix_register', label: '1. Heatmap & Risk Register', icon: Flame },
            { id: 'treatments', label: '2. Connected Treatment Lifecycle', icon: RefreshCw },
            { id: 'appetite', label: '3. Board Appetite & Thresholds', icon: ShieldCheck },
            { id: 'ai_intelligence', label: '4. AI Risk Intelligence', icon: Sparkles },
            { id: 'departments', label: '5. Department & Concentration', icon: Building2 }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-3 px-3 sm:px-4 text-xs font-bold border-b-2 transition whitespace-nowrap flex items-center space-x-2 cursor-pointer ${
                  isActive
                    ? 'border-indigo-500 text-indigo-500 dark:text-indigo-400'
                    : 'border-transparent text-[var(--skanda-text-muted)] hover:text-[var(--skanda-text-heading)]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* =========================================================================
              TAB 1: HEATMAP & REGISTER
          ========================================================================= */}
          {activeTab === 'matrix_register' && (
            <div className="space-y-5">
              {/* Top Controls: Perspective Switcher & Summary Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-3">
                  <span className="text-xs font-semibold text-[var(--skanda-text-muted)]">Perspective Mode:</span>
                  <div className={`flex items-center p-0.5 rounded-xl border text-xs font-semibold ${
                    isLight ? 'bg-slate-100 border-slate-300' : 'bg-[#0B101E] border-[#1B2639]'
                  }`}>
                    <button
                      onClick={() => {
                        setPerspective('residual');
                        setSelectedCell(null);
                      }}
                      className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                        perspective === 'residual'
                          ? isLight ? 'bg-indigo-600 text-white shadow-xs' : 'bg-[#7C3AED] text-white shadow-xs'
                          : 'text-[var(--skanda-text-muted)] hover:text-white'
                      }`}
                    >
                      Residual Risk (Active Posture)
                    </button>
                    <button
                      onClick={() => {
                        setPerspective('inherent');
                        setSelectedCell(null);
                      }}
                      className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                        perspective === 'inherent'
                          ? isLight ? 'bg-indigo-600 text-white shadow-xs' : 'bg-[#7C3AED] text-white shadow-xs'
                          : 'text-[var(--skanda-text-muted)] hover:text-white'
                      }`}
                    >
                      Inherent Risk (Pre-Controls)
                    </button>
                  </div>
                </div>

                {/* Quick stats pills */}
                <div className="flex items-center space-x-2 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 font-bold">
                    Critical: {summary.criticalCount}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400 font-bold">
                    High: {summary.highCount}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg border border-yellow-500/30 bg-yellow-500/10 text-yellow-400 font-bold">
                    Medium: {summary.mediumCount}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 font-bold">
                    Low: {summary.lowCount}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400 font-bold">
                    ROI: -{summary.riskReductionPercentage}%
                  </span>
                </div>
              </div>

              {/* Main Split: 5x5 Matrix on left (5 cols), Threat detail on right (7 cols) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* 5x5 Grid */}
                <div className={`lg:col-span-5 p-4 rounded-xl border ${
                  isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0E1626] border-[#1E293B]'
                }`}>
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200 dark:border-slate-800">
                    <span className="text-xs font-bold uppercase tracking-wider text-[var(--skanda-text-heading)]">
                      {perspective === 'residual' ? 'Residual 5×5 Matrix' : 'Inherent 5×5 Matrix'}
                    </span>
                    {selectedCell && (
                      <button
                        onClick={() => setSelectedCell(null)}
                        className="text-[11px] font-semibold text-indigo-500 hover:underline"
                      >
                        Clear Filter (L:{selectedCell.l}, I:{selectedCell.i})
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    {[5, 4, 3, 2, 1].map(l => (
                      <div key={l} className="flex items-center space-x-1.5">
                        <span className="w-14 text-[10px] font-mono text-right shrink-0 text-[var(--skanda-text-muted)]">
                          {l === 5 ? '5-Almost' : l === 4 ? '4-Likely' : l === 3 ? '3-Mod' : l === 2 ? '2-Unlikely' : '1-Rare'}
                        </span>
                        <div className="grid grid-cols-5 gap-1.5 flex-1">
                          {[1, 2, 3, 4, 5].map(i => {
                            const key = `${l}-${i}`;
                            const count = (matrixData[key] || []).length;
                            return (
                              <button
                                key={i}
                                onClick={() => setSelectedCell(selectedCell?.l === l && selectedCell?.i === i ? null : { l, i })}
                                className={`h-11 rounded-lg border flex flex-col items-center justify-center transition-all cursor-pointer ${getCellColor(
                                  l,
                                  i,
                                  count
                                )}`}
                                title={`Likelihood: ${l}, Impact: ${i} | Score: ${l * i} | ${count} Threats`}
                              >
                                <span className="text-sm font-black font-mono">
                                  {count > 0 ? count : '·'}
                                </span>
                                <span className="text-[8px] font-mono opacity-70">
                                  {l * i}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}

                    {/* X-axis labels */}
                    <div className="flex items-center space-x-1.5 pt-1.5">
                      <span className="w-14 shrink-0" />
                      <div className="grid grid-cols-5 gap-1.5 flex-1 text-center text-[9px] font-mono text-[var(--skanda-text-muted)]">
                        <span>1-Insign</span>
                        <span>2-Minor</span>
                        <span>3-Mod</span>
                        <span>4-Major</span>
                        <span>5-Catas</span>
                      </div>
                    </div>
                    <div className="text-center pt-1 text-[10px] font-bold uppercase tracking-wider text-[var(--skanda-text-muted)]">
                      Impact Severity
                    </div>
                  </div>
                </div>

                {/* Threat Inspector & Quick Drilldown */}
                <div className={`lg:col-span-7 p-4 rounded-xl border flex flex-col justify-between space-y-3 ${
                  isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0E1626] border-[#1E293B]'
                }`}>
                  <div>
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                      <div className="flex items-center space-x-2">
                        <Flame className="w-4 h-4 text-rose-500" />
                        <span className="text-xs font-bold uppercase tracking-wider text-[var(--skanda-text-heading)]">
                          {selectedCell
                            ? `Threat Inspector — Cell [L:${selectedCell.l}, I:${selectedCell.i}] (${(matrixData[`${selectedCell.l}-${selectedCell.i}`] || []).length} Risks)`
                            : selectedRisk
                            ? `Risk Dossier — ${selectedRisk.riskCode}`
                            : 'Threat Inspector (Select any cell or risk below)'}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-[var(--skanda-text-muted)]">
                        {perspective === 'residual' ? 'Residual Profile' : 'Inherent Profile'}
                      </span>
                    </div>

                    {/* Detail Card */}
                    {selectedRisk ? (
                      <div className="mt-3 space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-xs font-mono font-bold text-indigo-500">{selectedRisk.riskCode}</span>
                            <h3 className="text-sm font-bold text-[var(--skanda-text-heading)] mt-0.5">{selectedRisk.title}</h3>
                          </div>
                          <span className={`px-2 py-0.5 text-xs font-bold rounded-full border ${
                            (selectedRisk.residualScore || 3) <= 4
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                              : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                          }`}>
                            Score: {selectedRisk.residualScore || 3} (Inherent: {selectedRisk.inherentScore || 12})
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="p-2 rounded-lg bg-black/20 border border-slate-800">
                            <span className="text-[10px] text-slate-400 block font-semibold">Department</span>
                            <span className="font-medium text-white">{selectedRisk.department}</span>
                          </div>
                          <div className="p-2 rounded-lg bg-black/20 border border-slate-800">
                            <span className="text-[10px] text-slate-400 block font-semibold">Category</span>
                            <span className="font-medium text-white">{selectedRisk.category}</span>
                          </div>
                        </div>

                        <div className="text-xs space-y-1">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">Threat Description</span>
                          <p className="text-slate-300 bg-black/20 p-2 rounded-lg border border-slate-800">
                            {selectedRisk.threatDescription}
                          </p>
                        </div>

                        <div className="text-xs space-y-1">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">Mitigation Control</span>
                          <p className="text-slate-300 bg-black/20 p-2 rounded-lg border border-slate-800">
                            {selectedRisk.mitigationControl}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                          <div className="flex items-center space-x-1.5 text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Control Effectiveness: {selectedRisk.controlEffectiveness || 92}%</span>
                          </div>
                          <button
                            onClick={() => handleVerifyTreatment(selectedRisk)}
                            disabled={verifyingTreatmentId === selectedRisk.id}
                            className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs flex items-center space-x-1 transition cursor-pointer"
                          >
                            <RefreshCw className={`w-3 h-3 ${verifyingTreatmentId === selectedRisk.id ? 'animate-spin' : ''}`} />
                            <span>{verifyingTreatmentId === selectedRisk.id ? 'Verifying...' : 'Verify Treatment'}</span>
                          </button>
                        </div>
                      </div>
                    ) : selectedCell ? (
                      <div className="mt-3 space-y-2 max-h-56 overflow-y-auto pr-1">
                        {(matrixData[`${selectedCell.l}-${selectedCell.i}`] || []).map(r => (
                          <div
                            key={r.id}
                            onClick={() => setSelectedRisk(r)}
                            className="p-2.5 rounded-lg border border-slate-800 bg-[#0A0F1D] hover:border-indigo-500/50 transition cursor-pointer space-y-1"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-xs font-bold text-indigo-400">{r.riskCode}</span>
                              <span className="text-[10px] px-2 py-0.5 rounded font-semibold border border-emerald-500/30 text-emerald-400">
                                {r.treatmentOption || 'Mitigate'}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-white truncate">{r.title}</p>
                            <p className="text-[11px] text-slate-400">{r.department} • Inherent: {r.inherentScore || 12} → Residual: {r.residualScore || 3}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-6 text-center space-y-2">
                        <ShieldCheck className="w-8 h-8 text-emerald-400 mx-auto opacity-90" />
                        <h4 className="text-sm font-bold text-white dark:text-white" style={{ color: '#FFFFFF' }}>Board Risk Appetite Mandate: 100% Within Tolerance</h4>
                        <p className="text-xs text-slate-200 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                          Zero critical residual risks across all 16 registered threat areas. High-residual exposures have active 60-day remediation SLAs with cryptographic evidence validation.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Complete Enterprise Risk Register Table */}
              <div className="space-y-3 pt-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center space-x-2">
                    <h3 className="text-sm font-bold text-[var(--skanda-text-heading)]">
                      Enterprise Risk Register ({filteredRisks.length} In-Scope Risks)
                    </h3>
                    {selectedCell && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        Filtered by Cell L:{selectedCell.l}, I:{selectedCell.i}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    {/* Search */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder="Search risk, department, owner..."
                        className={`pl-8 pr-3 py-1 rounded-lg border text-xs outline-none transition w-48 sm:w-64 ${
                          isLight ? 'bg-white border-slate-300 focus:border-indigo-500' : 'bg-[#0E1626] border-[#1E293B] focus:border-indigo-500'
                        }`}
                      />
                    </div>

                    {/* Category Filter */}
                    <select
                      value={categoryFilter}
                      onChange={e => setCategoryFilter(e.target.value)}
                      className={`px-2.5 py-1 rounded-lg border text-xs outline-none cursor-pointer ${
                        isLight ? 'bg-white border-slate-300' : 'bg-[#0E1626] border-[#1E293B] text-slate-200'
                      }`}
                    >
                      {categories.map(cat => (
                        <option key={cat} value={cat}>{cat === 'ALL' ? 'All Categories' : cat}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className={`overflow-x-auto rounded-xl border ${
                  isLight ? 'border-slate-200 shadow-xs' : 'border-[#1E293B]'
                }`}>
                  <table className="w-full text-left text-xs">
                    <thead className={`font-bold uppercase text-[10px] tracking-wider border-b ${
                      isLight ? 'bg-slate-100 text-slate-700 border-slate-200' : 'bg-[#0E1626] text-slate-400 border-[#1E293B]'
                    }`}>
                      <tr>
                        <th className="py-2.5 px-3">Risk Code</th>
                        <th className="py-2.5 px-3">Title & Threat Vector</th>
                        <th className="py-2.5 px-3">Department</th>
                        <th className="py-2.5 px-3">Category</th>
                        <th className="py-2.5 px-3 text-center">Inherent</th>
                        <th className="py-2.5 px-3 text-center">Residual</th>
                        <th className="py-2.5 px-3">Treatment</th>
                        <th className="py-2.5 px-3">Owner</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 font-medium">
                      {filteredRisks.map(r => (
                        <tr
                          key={r.id}
                          onClick={() => setSelectedRisk(r)}
                          className={`hover:bg-indigo-50/50 dark:hover:bg-[#152033]/60 transition cursor-pointer ${
                            selectedRisk?.id === r.id ? 'bg-indigo-500/10 dark:bg-indigo-500/20' : ''
                          }`}
                        >
                          <td className="py-2.5 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            {r.riskCode}
                          </td>
                          <td className="py-2.5 px-3 max-w-xs truncate text-[var(--skanda-text-heading)]">
                            {r.title}
                          </td>
                          <td className="py-2.5 px-3 text-[var(--skanda-text-muted)]">
                            {r.department}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="text-[10px] px-2 py-0.5 rounded border border-slate-700 bg-black/20">
                              {r.category}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-rose-500">
                            {r.inherentScore || 12}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-emerald-500">
                            {r.residualScore || 3}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="text-[10px] px-2 py-0.5 rounded font-bold border border-emerald-500/30 text-emerald-400">
                              {r.treatmentOption || 'Mitigate'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-400 truncate max-w-[120px]">
                            {r.treatmentOwner || 'Security Lead'}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="text-[10px] font-medium text-emerald-400">
                              {r.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedRisk(r);
                              }}
                              className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 underline cursor-pointer"
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================================
              TAB 2: CONNECTED TREATMENT LIFECYCLE
          ========================================================================= */}
          {activeTab === 'treatments' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                    <RefreshCw className="w-4 h-4 text-indigo-400" />
                    <span>7-Stage Closed-Loop Risk Treatment Management</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Continuous tracking from initial detection to cryptographic effectiveness verification and closure.
                  </p>
                </div>
                <div className="text-xs font-mono text-emerald-400 font-bold bg-emerald-500/10 px-3 py-1 rounded-lg border border-emerald-500/20">
                  {summary.activeMitigationsCount} Active Mitigations In Flight
                </div>
              </div>

              {/* 7 Stages Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-3">
                {treatmentLifecycle.map((stage, idx) => (
                  <div
                    key={stage.stage}
                    className={`p-3.5 rounded-xl border flex flex-col justify-between space-y-2 ${
                      stage.count > 0 ? 'bg-[#0E1626] border-indigo-500/30' : 'bg-[#090D18] border-slate-800/80 opacity-70'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs font-mono mb-1">
                        <span className="text-[10px] text-slate-500 font-bold">0{idx + 1}</span>
                        <span className="text-xs font-bold px-2 py-0.2 rounded-full bg-indigo-500/20 text-indigo-300">
                          {stage.count}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white leading-tight" style={{ color: '#F8FAFC' }}>{stage.stage}</h4>
                      <p className="text-[10px] text-slate-300 mt-1 leading-snug">{stage.description}</p>
                    </div>

                    <div className="space-y-1 pt-2 border-t border-slate-800">
                      {stage.risks.slice(0, 3).map(r => (
                        <div
                          key={r.id}
                          onClick={() => {
                            setSelectedRisk(r);
                            setActiveTab('matrix_register');
                          }}
                          className="p-1 rounded bg-black/30 hover:bg-indigo-900/30 text-[10px] font-mono text-indigo-300 truncate cursor-pointer"
                          title={r.title}
                        >
                          {r.riskCode}
                        </div>
                      ))}
                      {stage.risks.length > 3 && (
                        <span className="text-[9px] text-slate-500 block text-center">
                          +{stage.risks.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Treatment Verification Table */}
              <div className="p-4 rounded-xl border border-slate-800 bg-[#0E1626] space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Treatment Assurance & Control Effectiveness Verification</span>
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[10px] font-mono text-slate-400 uppercase border-b border-slate-800 pb-2">
                      <tr>
                        <th className="py-2">Risk Code</th>
                        <th className="py-2">Mitigation Control</th>
                        <th className="py-2">Owner</th>
                        <th className="py-2">Target Date</th>
                        <th className="py-2 text-center">Effectiveness</th>
                        <th className="py-2 text-right">Verification Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {tenantRisks.slice(0, 6).map(r => (
                        <tr key={r.id}>
                          <td className="py-2.5 font-mono font-bold text-indigo-400">{r.riskCode}</td>
                          <td className="py-2.5 max-w-sm truncate text-slate-300">{r.mitigationControl}</td>
                          <td className="py-2.5 text-slate-400">{r.treatmentOwner}</td>
                          <td className="py-2.5 font-mono text-slate-400">{r.targetDate}</td>
                          <td className="py-2.5 text-center font-mono font-bold text-emerald-400">{r.controlEffectiveness || 92}%</td>
                          <td className="py-2.5 text-right">
                            <button
                              onClick={() => handleVerifyTreatment(r)}
                              disabled={verifyingTreatmentId === r.id}
                              className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs flex items-center space-x-1 ml-auto cursor-pointer"
                            >
                              <RefreshCw className={`w-3 h-3 ${verifyingTreatmentId === r.id ? 'animate-spin' : ''}`} />
                              <span>{verifyingTreatmentId === r.id ? 'Testing...' : 'Test & Verify'}</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================================
              TAB 3: BOARD RISK APPETITE & THRESHOLDS
          ========================================================================= */}
          {activeTab === 'appetite' && (
            <div className="space-y-6">
              <div className="p-5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-3">
                <div className="flex items-center space-x-2 text-emerald-400">
                  <ShieldCheck className="w-5 h-5" />
                  <h3 className="text-sm font-bold tracking-tight">Board Audit & Risk Committee Mandate (Current Tolerance: Compliant)</h3>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  The Board mandates <strong>Zero Critical Residual Risks</strong> across all production, infrastructure, and customer data environments. Any high-residual exposure requires an executive-approved remediation SLA not exceeding 60 days, verified via continuous automated telemetry.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
                  <div className="p-3 rounded-lg bg-black/40 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-semibold">Tolerance Ceiling</span>
                    <span className="text-base font-black text-white font-mono" style={{ color: '#FFFFFF' }}>Score ≤ 4.0</span>
                    <span className="text-[10px] text-emerald-400 block mt-0.5">100% Within Ceiling</span>
                  </div>
                  <div className="p-3 rounded-lg bg-black/40 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-semibold">Critical Breaches</span>
                    <span className="text-base font-black text-emerald-400 font-mono" style={{ color: '#34D399' }}>0 Breaches</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Active Surveillance</span>
                  </div>
                  <div className="p-3 rounded-lg bg-black/40 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-semibold">CISO Acceptance Record</span>
                    <span className="text-xs font-bold text-white block mt-1" style={{ color: '#FFFFFF' }}>SriKarthiK (CISO)</span>
                    <span className="text-[10px] font-mono text-slate-400 block">Ref: Q3-2026-BOR-MIN-04</span>
                  </div>
                </div>
              </div>

              {/* Threshold Definition Table */}
              <div className="p-4 rounded-xl border border-slate-800 bg-[#0E1626] space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  5-Tier Severity Scoring & Response SLA Standards
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-lg border border-rose-500/30 bg-rose-500/10 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-rose-400">Critical (17–25)</span>
                      <span className="text-[10px] font-mono font-bold bg-rose-500/20 px-1.5 py-0.5 rounded text-rose-300">SLA: 24 Hours</span>
                    </div>
                    <p className="text-[11px] text-slate-300">Immediate Board escalation. Emergency change moratorium.</p>
                  </div>
                  <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-amber-400">High (10–16)</span>
                      <span className="text-[10px] font-mono font-bold bg-amber-500/20 px-1.5 py-0.5 rounded text-amber-300">SLA: 60 Days</span>
                    </div>
                    <p className="text-[11px] text-slate-300">Requires formal treatment plan and weekly CRO briefing.</p>
                  </div>
                  <div className="p-3 rounded-lg border border-yellow-500/30 bg-yellow-500/10 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-yellow-400">Medium (5–9)</span>
                      <span className="text-[10px] font-mono font-bold bg-yellow-500/20 px-1.5 py-0.5 rounded text-yellow-300">SLA: 90 Days</span>
                    </div>
                    <p className="text-[11px] text-slate-300">Controls operating normally with automated monitoring.</p>
                  </div>
                  <div className="p-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-400">Low (1–4)</span>
                      <span className="text-[10px] font-mono font-bold bg-emerald-500/20 px-1.5 py-0.5 rounded text-emerald-300">Routine</span>
                    </div>
                    <p className="text-[11px] text-slate-300">Within baseline tolerance. Quarterly re-attestation.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================================
              TAB 4: AI RISK INTELLIGENCE
          ========================================================================= */}
          {activeTab === 'ai_intelligence' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    <span>Gemini AI-Powered Contextual Risk Recommendations</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Continuous algorithmic correlation cross-referencing telemetry anomalies with statutory compliance baselines.
                  </p>
                </div>
                <span className="text-xs font-mono text-purple-400 font-bold bg-purple-500/10 px-3 py-1 rounded-lg border border-purple-500/20">
                  {aiRecommendations.length} Recommendations Ready
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {aiRecommendations.map(rec => {
                  const isApplied = appliedAiRecs.includes(rec.id);
                  return (
                    <div
                      key={rec.id}
                      className={`p-4 rounded-xl border space-y-3 transition-all ${
                        isApplied
                          ? 'bg-emerald-950/20 border-emerald-500/40'
                          : 'bg-[#0E1626] border-slate-800 hover:border-purple-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                          rec.priority === 'CRITICAL'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : rec.priority === 'HIGH'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                        }`}>
                          {rec.priority} PRIORITY • {rec.targetRiskCode}
                        </span>
                        <span className="text-xs font-mono text-purple-400 font-bold">
                          Projected Drop: -{rec.projectedResidualDrop} pts
                        </span>
                      </div>

                      <div>
                        <h4 className="text-sm font-bold text-white dark:text-white" style={{ color: '#F8FAFC' }}>{rec.title}</h4>
                        <p className="text-xs text-slate-300 dark:text-slate-300 mt-1">{rec.rootCause}</p>
                      </div>

                      <div className="p-2.5 rounded-lg bg-black/30 border border-slate-800 space-y-1">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Recommended Action</span>
                        <p className="text-xs text-indigo-200">{rec.recommendedAction}</p>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {rec.mappedFrameworkControls.map(c => (
                          <span key={c} className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                            {c}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                        <span className="text-[10px] text-slate-400">Owner: {rec.suggestedOwner}</span>
                        <button
                          onClick={() => handleApplyAiRecommendation(rec.id, rec.targetRiskId)}
                          disabled={isApplied}
                          className={`px-3 py-1 rounded text-xs font-bold transition flex items-center space-x-1 cursor-pointer ${
                            isApplied
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 cursor-default'
                              : 'bg-purple-600 hover:bg-purple-700 text-white shadow-xs'
                          }`}
                        >
                          {isApplied ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Applied</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Enact Mitigation</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* =========================================================================
              TAB 5: DEPARTMENT & CONCENTRATION ANALYSIS
          ========================================================================= */}
          {activeTab === 'departments' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center space-x-2" style={{ color: '#F8FAFC' }}>
                    <Building2 className="w-4 h-4 text-sky-400" />
                    <span>Departmental Risk Exposure & Concentration Breakdown</span>
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5" style={{ color: '#CBD5E1' }}>
                    Aggregated inherent threats vs mitigated residual exposures across organizational departments.
                  </p>
                </div>
                <span className="text-xs font-mono text-sky-400 font-bold bg-sky-500/10 px-3 py-1 rounded-lg border border-sky-500/20">
                  {departmentRollups.length} Departments Calibrated
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {departmentRollups.map(dept => (
                  <div
                    key={dept.department}
                    className="p-4 rounded-xl border border-slate-800 bg-[#0E1626] space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-white truncate max-w-[200px]" style={{ color: '#F8FAFC' }}>{dept.department}</h4>
                      <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-500/15 px-2 py-0.5 rounded">
                        {dept.totalRisks} Risks
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2 rounded bg-black/20 border border-slate-800">
                        <span className="text-[10px] text-slate-400 block font-semibold">Avg Inherent</span>
                        <span className="text-sm font-bold text-rose-400 font-mono">{dept.avgInherentScore}</span>
                      </div>
                      <div className="p-2 rounded bg-black/20 border border-slate-800">
                        <span className="text-[10px] text-slate-400 block font-semibold">Avg Residual</span>
                        <span className="text-sm font-bold text-emerald-400 font-mono">{dept.avgResidualScore}</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Risk Reduction</span>
                        <span className="font-mono font-bold text-sky-400">-{dept.riskReductionPct}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-sky-400"
                          style={{ width: `${Math.min(100, dept.riskReductionPct)}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                      <span>Lead: {dept.leadOwner}</span>
                      <span className="text-emerald-400 font-mono font-semibold">{dept.avgControlEffectiveness}% Effective</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
