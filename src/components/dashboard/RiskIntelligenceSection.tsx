import React, { useState, useMemo } from 'react';
import {
  Flame,
  ShieldCheck,
  ShieldAlert,
  ArrowUpRight,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  SlidersHorizontal,
  ChevronRight,
  Building2,
  Layers,
  Filter,
  Search,
  ExternalLink,
  Sparkles
} from 'lucide-react';
import { useGRC } from '../../context/GRCContext';
import { riskIntelligenceService, RiskIntelligenceSummary } from '../../services/risk/riskIntelligenceService';
import { EnterpriseRiskWorkspaceModal } from './EnterpriseRiskWorkspaceModal';
import { RiskRecord } from '../../types';

interface RiskIntelligenceSectionProps {
  onNavigateModule?: (moduleId: string) => void;
  density?: 'compact' | 'expanded';
}

export const RiskIntelligenceSection: React.FC<RiskIntelligenceSectionProps> = ({
  onNavigateModule,
  density = 'expanded'
}) => {
  const { theme, currentTenant, risks } = useGRC();
  const isLight = theme === 'light';

  const [perspective, setPerspective] = useState<'residual' | 'inherent'>('residual');
  const [selectedCell, setSelectedCell] = useState<{ l: number; i: number } | null>(null);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isWorkspaceModalOpen, setIsWorkspaceModalOpen] = useState(false);
  const [modalInitialRiskId, setModalInitialRiskId] = useState<string | null>(null);

  // Authoritative tenant risks
  const tenantRisks = useMemo(() => {
    return riskIntelligenceService.getTenantRisks(risks, currentTenant?.id);
  }, [risks, currentTenant?.id]);

  // Authoritative 5x5 matrix
  const matrixData = useMemo(() => {
    return riskIntelligenceService.get5x5MatrixData(tenantRisks, perspective);
  }, [tenantRisks, perspective]);

  // Authoritative summary KPI
  const summary: RiskIntelligenceSummary = useMemo(() => {
    return riskIntelligenceService.getRiskSummary(tenantRisks, perspective);
  }, [tenantRisks, perspective]);

  // Selected cell threats
  const selectedCellRisks = useMemo(() => {
    if (!selectedCell) return [];
    return matrixData[`${selectedCell.l}-${selectedCell.i}`] || [];
  }, [selectedCell, matrixData]);

  // Categories list
  const categories = useMemo(() => {
    const set = new Set<string>();
    tenantRisks.forEach(r => {
      if (r.category) set.add(r.category);
    });
    return ['ALL', ...Array.from(set)];
  }, [tenantRisks]);

  // Filtered risks for watchlist table
  const filteredRisks = useMemo(() => {
    return tenantRisks.filter(r => {
      if (selectedCategoryFilter !== 'ALL' && r.category !== selectedCategoryFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchCode = r.riskCode.toLowerCase().includes(q);
        const matchTitle = r.title.toLowerCase().includes(q);
        const matchDept = r.department.toLowerCase().includes(q);
        if (!matchCode && !matchTitle && !matchDept) return false;
      }
      if (selectedCell) {
        const l = perspective === 'residual' ? (r.residualLikelihood || 1) : (r.likelihood || 3);
        const i = perspective === 'residual' ? (r.residualImpact || 2) : (r.impact || 3);
        if (l !== selectedCell.l || i !== selectedCell.i) return false;
      }
      return true;
    });
  }, [tenantRisks, selectedCategoryFilter, searchQuery, selectedCell, perspective]);

  // Cell coloring
  const getCellColor = (l: number, i: number, count: number) => {
    const score = l * i;
    const isSelected = selectedCell?.l === l && selectedCell?.i === i;

    let baseBg = '';
    if (score >= 17) {
      baseBg = isLight
        ? 'bg-rose-100 hover:bg-rose-200 text-rose-900 border-rose-300'
        : 'bg-rose-950/70 hover:bg-rose-900/80 text-rose-200 border-rose-800/80';
    } else if (score >= 10) {
      baseBg = isLight
        ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border-amber-300'
        : 'bg-amber-950/70 hover:bg-amber-900/80 text-amber-200 border-amber-800/80';
    } else if (score >= 5) {
      baseBg = isLight
        ? 'bg-yellow-100 hover:bg-yellow-200 text-yellow-900 border-yellow-300'
        : 'bg-yellow-950/60 hover:bg-yellow-900/70 text-yellow-200 border-yellow-800/80';
    } else {
      baseBg = isLight
        ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border-emerald-300'
        : 'bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-200 border-emerald-800/80';
    }

    if (isSelected) {
      baseBg += isLight
        ? ' ring-2 ring-indigo-600 scale-105 z-10 shadow-md font-bold'
        : ' ring-2 ring-white scale-105 z-10 shadow-md font-bold';
    }

    return baseBg;
  };

  const handleOpenWorkspace = (riskId?: string) => {
    setModalInitialRiskId(riskId || null);
    setIsWorkspaceModalOpen(true);
  };

  return (
    <>
      <div
        id="risk-intelligence-section"
        className={`p-4 sm:p-5 rounded-2xl border transition-all space-y-4 ${
          isLight ? 'bg-white border-slate-200/90 shadow-2xs' : 'bg-[#0C1222] border-[#1B2639] shadow-md'
        }`}
      >
        {/* Header: Title, Appetite Status & Perspective Toggle */}
        <div className={`flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b gap-3 ${
          isLight ? 'border-slate-200' : 'border-[#1B2639]'
        }`}>
          <div className="flex items-center space-x-2.5">
            <div className={`p-2 rounded-xl border ${
              isLight ? 'bg-rose-50 border-rose-200 text-rose-600' : 'bg-rose-500/15 border-rose-500/30 text-rose-400'
            }`}>
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-sm sm:text-base font-bold tracking-tight text-[var(--skanda-text-heading)]">
                  ENTERPRISE RISK INTELLIGENCE & HEATMAP
                </h2>
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                  summary.withinAppetite
                    ? isLight ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                }`}>
                  {summary.withinAppetite ? 'WITHIN APPETITE' : 'EXCEEDS APPETITE'}
                </span>
              </div>
              <p className="text-xs text-[var(--skanda-text-muted)]">
                Likelihood vs Impact 5x5 matrix evaluating inherent threats vs mitigated residual exposures for {currentTenant?.name || 'SKANDA Global Operations'}.
              </p>
            </div>
          </div>

          {/* Perspective toggle */}
          <div className="flex items-center space-x-2">
            <span className="text-xs font-medium text-[var(--skanda-text-muted)]">Perspective:</span>
            <div className={`flex items-center p-0.5 rounded-xl border text-xs font-semibold ${
              isLight ? 'bg-slate-100 border-slate-300' : 'bg-[#0B101E] border-[#1B2639]'
            }`}>
              <button
                type="button"
                onClick={() => {
                  setPerspective('residual');
                  setSelectedCell(null);
                }}
                className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                  perspective === 'residual'
                    ? isLight ? 'bg-indigo-600 text-white shadow-xs' : 'bg-[#7C3AED] text-white shadow-xs'
                    : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-[#A7B0C0] hover:text-white'
                }`}
              >
                Residual Risk (Active)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPerspective('inherent');
                  setSelectedCell(null);
                }}
                className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                  perspective === 'inherent'
                    ? isLight ? 'bg-indigo-600 text-white shadow-xs' : 'bg-[#7C3AED] text-white shadow-xs'
                    : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-[#A7B0C0] hover:text-white'
                }`}
              >
                Inherent Risk (Pre-Controls)
              </button>
            </div>
          </div>
        </div>

        {/* Reconciled Risk Metrics Quick Bar (6 Columns) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <div className={`p-3 rounded-xl border text-center ${
            isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0E1627] border-[#1B2639]'
          }`}>
            <span className="text-[10px] uppercase font-bold text-slate-500 block tracking-wider">In-Scope Risks</span>
            <span className="text-xl font-black font-mono text-[var(--skanda-text-heading)] mt-0.5 block">{summary.totalRisks}</span>
            <span className="text-[10px] text-[var(--skanda-text-muted)]">Active Register</span>
          </div>

          <div className={`p-3 rounded-xl border text-center ${
            isLight ? 'bg-rose-50/70 border-rose-200' : 'bg-[#0E1627] border-rose-500/30'
          }`}>
            <span className="text-[10px] uppercase font-bold text-rose-500 block tracking-wider">Critical (17-25)</span>
            <span className="text-xl font-black font-mono text-rose-600 dark:text-rose-400 mt-0.5 block">{summary.criticalCount}</span>
            <span className="text-[10px] font-medium text-emerald-500">
              {summary.criticalCount === 0 ? '0 Exceeds Appetite' : `${summary.criticalCount} Exceeds Appetite`}
            </span>
          </div>

          <div className={`p-3 rounded-xl border text-center ${
            isLight ? 'bg-amber-50/70 border-amber-200' : 'bg-[#0E1627] border-amber-500/30'
          }`}>
            <span className="text-[10px] uppercase font-bold text-amber-500 block tracking-wider">High (10-16)</span>
            <span className="text-xl font-black font-mono text-amber-600 dark:text-amber-400 mt-0.5 block">{summary.highCount}</span>
            <span className="text-[10px] text-amber-500/90 font-medium">Under Remediation</span>
          </div>

          <div className={`p-3 rounded-xl border text-center ${
            isLight ? 'bg-yellow-50/70 border-yellow-200' : 'bg-[#0E1627] border-yellow-500/30'
          }`}>
            <span className="text-[10px] uppercase font-bold text-yellow-500 block tracking-wider">Medium (5-9)</span>
            <span className="text-xl font-black font-mono text-yellow-600 dark:text-yellow-400 mt-0.5 block">{summary.mediumCount}</span>
            <span className="text-[10px] text-[var(--skanda-text-muted)]">Controls Operating</span>
          </div>

          <div className={`p-3 rounded-xl border text-center ${
            isLight ? 'bg-emerald-50/70 border-emerald-200' : 'bg-[#0E1627] border-emerald-500/30'
          }`}>
            <span className="text-[10px] uppercase font-bold text-emerald-500 block tracking-wider">Low (1-4)</span>
            <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400 mt-0.5 block">{summary.lowCount}</span>
            <span className="text-[10px] text-emerald-500/90 font-medium">Routine Monitoring</span>
          </div>

          <div className={`p-3 rounded-xl border text-center ${
            isLight ? 'bg-sky-50/70 border-sky-200' : 'bg-[#0E1627] border-sky-500/30'
          }`}>
            <span className="text-[10px] uppercase font-bold text-sky-500 block tracking-wider">Risk Reduction</span>
            <span className="text-xl font-black font-mono text-sky-600 dark:text-sky-400 mt-0.5 block">-{summary.riskReductionPercentage}%</span>
            <span className="text-[10px] text-sky-500 font-medium">Control ROI</span>
          </div>
        </div>

        {/* Main Section: 5x5 Matrix Grid (7 Columns) + Threat Inspector & Appetite (5 Columns) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* 5x5 Heat Map Visual Grid */}
          <div className={`lg:col-span-7 p-3.5 sm:p-4 rounded-xl border ${
            isLight ? 'bg-slate-50/70 border-slate-200' : 'bg-[#0E1627]/60 border-[#1B2639]'
          }`}>
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200 dark:border-slate-800">
              <span className="text-xs font-bold text-[var(--skanda-text-heading)]">
                {perspective === 'residual' ? 'Residual Risk Heat Matrix (5×5)' : 'Inherent Risk Heat Matrix (5×5)'}
              </span>
              {selectedCell && (
                <button
                  type="button"
                  onClick={() => setSelectedCell(null)}
                  className="text-[11px] font-semibold text-indigo-500 hover:underline cursor-pointer"
                >
                  Clear Selection (L:{selectedCell.l}, I:{selectedCell.i})
                </button>
              )}
            </div>

            <div className="flex">
              {/* Y-Axis Label */}
              <div className="flex flex-col justify-around pr-2 text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider -rotate-90 origin-center my-auto text-[var(--skanda-text-muted)]">
                  Likelihood
                </span>
              </div>

              {/* Rows (5 down to 1) */}
              <div className="flex-1 space-y-1.5">
                {[5, 4, 3, 2, 1].map(l => (
                  <div key={l} className="flex items-center space-x-1.5">
                    <span className="w-14 text-[10px] font-mono text-right shrink-0 text-[var(--skanda-text-muted)]">
                      {l === 5 ? '5-Almost' : l === 4 ? '4-Likely' : l === 3 ? '3-Mod' : l === 2 ? '2-Unlikely' : '1-Rare'}
                    </span>
                    <div className="grid grid-cols-5 gap-1.5 flex-1">
                      {[1, 2, 3, 4, 5].map(i => {
                        const count = (matrixData[`${l}-${i}`] || []).length;
                        const score = l * i;
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setSelectedCell(selectedCell?.l === l && selectedCell?.i === i ? null : { l, i })}
                            className={`h-11 sm:h-12 rounded-lg border p-1 flex flex-col items-center justify-center transition cursor-pointer ${getCellColor(
                              l,
                              i,
                              count
                            )}`}
                            title={`Likelihood: ${l}, Impact: ${i} (Score: ${score}) — ${count} Threats`}
                          >
                            <span className="text-sm sm:text-base font-black font-mono leading-none">
                              {count > 0 ? count : '·'}
                            </span>
                            <span className="text-[8px] sm:text-[9px] font-mono opacity-80 mt-0.5">
                              {l}×{i}={score}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {/* X-Axis Labels */}
                <div className="flex items-center space-x-1.5 pt-1.5">
                  <span className="w-14 shrink-0" />
                  <div className="grid grid-cols-5 gap-1.5 flex-1 text-center text-[9px] sm:text-[10px] font-mono text-[var(--skanda-text-muted)]">
                    <span>1-Insignif</span>
                    <span>2-Minor</span>
                    <span>3-Moderate</span>
                    <span>4-Major</span>
                    <span>5-Catastr</span>
                  </div>
                </div>
                <div className="text-center pt-1 text-[10px] font-bold uppercase tracking-wider text-[var(--skanda-text-muted)]">
                  Impact Severity
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: Threat Inspector & Board Risk Appetite Statement (5 Columns) */}
          <div className="lg:col-span-5 space-y-3 flex flex-col justify-between">
            {/* Threat Inspector Card */}
            <div className={`p-3.5 sm:p-4 rounded-xl border flex-1 space-y-3 ${
              isLight ? 'bg-slate-50/70 border-slate-200' : 'bg-[#0E1627] border-[#1B2639]'
            }`}>
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--skanda-text-heading)]">
                  {selectedCell
                    ? `Cell [L:${selectedCell.l}, I:${selectedCell.i}] Threats (${selectedCellRisks.length})`
                    : 'Threat Inspector'}
                </span>
                <span className="text-[10px] font-mono text-[var(--skanda-text-muted)]">
                  {perspective === 'residual' ? 'Residual Profile' : 'Inherent Profile'}
                </span>
              </div>

              {selectedCell ? (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {selectedCellRisks.length > 0 ? (
                    selectedCellRisks.map(r => (
                      <div
                        key={r.id}
                        onClick={() => handleOpenWorkspace(r.id)}
                        className={`p-2 rounded-lg border text-xs space-y-1 transition cursor-pointer hover:border-indigo-500/50 ${
                          isLight ? 'bg-white border-slate-200' : 'bg-[#0A0F1D] border-[#1E293B]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{r.riskCode}</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded font-semibold border border-emerald-500/30 text-emerald-500">
                            {r.treatmentOption || 'Mitigate'}
                          </span>
                        </div>
                        <p className="font-semibold text-[var(--skanda-text-heading)] truncate">{r.title}</p>
                        <p className="text-[11px] text-[var(--skanda-text-muted)]">{r.department} • {r.category}</p>
                      </div>
                    ))
                  ) : (
                    <div className="py-4 text-center text-xs text-[var(--skanda-text-muted)]">
                      Zero registered threats in this severity coordinate.
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5 text-xs">
                  <div className={`p-3 rounded-lg border ${
                    isLight ? 'bg-emerald-50/70 border-emerald-200 text-slate-800' : 'bg-emerald-500/5 border-emerald-500/20 text-slate-300'
                  }`}>
                    <h4 className="font-bold text-xs flex items-center space-x-1.5 text-emerald-500 mb-1">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>Board Risk Appetite Statement</span>
                    </h4>
                    <p className="text-[11px] leading-relaxed">
                      The Board Audit & Risk Committee mandates <strong>Zero Critical Residual Risks</strong> across financial, operational, and customer data environments. Current status: <strong>100% Within Appetite</strong>.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="flex items-center space-x-1.5">
                      <span className="w-2.5 h-2.5 rounded bg-rose-500 shrink-0" />
                      <span className="text-[var(--skanda-text-muted)]">Critical (17–25)</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <span className="w-2.5 h-2.5 rounded bg-amber-500 shrink-0" />
                      <span className="text-[var(--skanda-text-muted)]">High (10–16)</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <span className="w-2.5 h-2.5 rounded bg-yellow-500 shrink-0" />
                      <span className="text-[var(--skanda-text-muted)]">Medium (5–9)</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <span className="w-2.5 h-2.5 rounded bg-emerald-500 shrink-0" />
                      <span className="text-[var(--skanda-text-muted)]">Low (1–4)</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Action: Open Workspace */}
              <button
                type="button"
                onClick={() => handleOpenWorkspace()}
                className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold border transition flex items-center justify-center space-x-2 cursor-pointer shadow-xs ${
                  isLight
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-700'
                    : 'bg-[#1E293B] hover:bg-[#283852] text-white border-[#334155]'
                }`}
              >
                <span>Launch Enterprise Risk Heatmap Workspace</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Material Enterprise Risks Watchlist Table */}
        <div className={`space-y-3 pt-3 border-t ${isLight ? 'border-slate-200' : 'border-[#1B2639]'}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-2">
              <h3 className="text-xs sm:text-sm font-bold flex items-center space-x-2 text-[var(--skanda-text-heading)]">
                <Flame className={`w-4 h-4 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />
                <span>Material Enterprise Risks Watchlist ({filteredRisks.length})</span>
              </h3>
              {selectedCell && (
                <span className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                  isLight
                    ? 'text-indigo-800 bg-indigo-50 border-indigo-200 font-semibold'
                    : 'text-indigo-300 bg-indigo-500/10 border-indigo-500/30'
                }`}>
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
                  placeholder="Filter risks..."
                  className={`pl-8 pr-2.5 py-1 rounded-lg border text-xs outline-none transition w-36 sm:w-48 ${
                    isLight ? 'bg-white border-slate-300' : 'bg-[#0E1626] border-[#1E293B] text-slate-200'
                  }`}
                />
              </div>

              {/* Category Filter */}
              <select
                value={selectedCategoryFilter}
                onChange={e => setSelectedCategoryFilter(e.target.value)}
                className={`px-2.5 py-1 rounded-lg border text-xs outline-none cursor-pointer ${
                  isLight ? 'bg-white border-slate-300' : 'bg-[#0E1626] border-[#1E293B] text-slate-200'
                }`}
              >
                {categories.map(c => (
                  <option key={c} value={c}>{c === 'ALL' ? 'All Categories' : c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className={`overflow-x-auto rounded-xl border ${isLight ? 'border-slate-200 shadow-xs' : 'border-[#1B2639]'}`}>
            <table className={`w-full text-left text-xs ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              <thead className={`font-bold uppercase text-[10px] tracking-wider border-b ${
                isLight ? 'bg-slate-100 text-slate-700 border-slate-200' : 'bg-[#0E1626] text-slate-400 border-[#1B2639]'
              }`}>
                <tr>
                  <th className="py-2.5 px-3">Risk Code</th>
                  <th className="py-2.5 px-3">Title & Threat Vector</th>
                  <th className="py-2.5 px-3">Department</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3 text-center">Inherent</th>
                  <th className="py-2.5 px-3 text-center">Residual</th>
                  <th className="py-2.5 px-3">Treatment</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
                {filteredRisks.map(r => (
                  <tr
                    key={r.id}
                    className="hover:bg-indigo-50/40 dark:hover:bg-[#152033]/50 transition cursor-pointer"
                    onClick={() => handleOpenWorkspace(r.id)}
                  >
                    <td className="py-2.5 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {r.riskCode}
                    </td>
                    <td className="py-2.5 px-3 max-w-sm truncate font-semibold text-[var(--skanda-text-heading)]">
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
                    <td className="py-2.5 px-3">
                      <span className="text-[10px] font-medium text-emerald-400">
                        {r.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenWorkspace(r.id);
                        }}
                        className="text-[11px] font-bold text-indigo-500 hover:text-indigo-400 underline cursor-pointer"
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

      {/* Enterprise Risk Heatmap Workspace Modal */}
      <EnterpriseRiskWorkspaceModal
        isOpen={isWorkspaceModalOpen}
        onClose={() => setIsWorkspaceModalOpen(false)}
        initialPerspective={perspective}
        initialSelectedCell={selectedCell}
        initialSelectedRiskId={modalInitialRiskId}
      />
    </>
  );
};
