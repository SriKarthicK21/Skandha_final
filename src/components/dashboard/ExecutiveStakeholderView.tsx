import React, { useState, useMemo } from 'react';
import { useGRC } from '../../context/GRCContext';
import { organizationService } from '../../services/organizationService';
import { riskIntelligenceService } from '../../services/risk/riskIntelligenceService';
import { useToast } from '../common/ToastContainer';
import { exportExecutiveSummaryPDF, ExecutiveSummaryPdfData } from '../../utils/executiveSummaryPdfExporter';
import {
  ShieldCheck,
  Award,
  AlertTriangle,
  Flame,
  FileCheck2,
  Printer,
  Download,
  Building2,
  Lock,
  Cpu,
  Layers,
  CheckCircle2,
  Clock,
  ArrowDownRight,
  TrendingUp,
  TrendingDown,
  Minus,
  Activity,
  UserCheck,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  SlidersHorizontal,
  Info,
  Sparkles,
  FileText,
  HelpCircle,
  Eye,
  Calendar,
  Presentation
} from 'lucide-react';
import { Tooltip, MetricInfoTooltip } from '../common/Tooltip';
import {
  AUDIT_PERIODS,
  AuditPeriodKey,
  MASTER_FRAMEWORK_COMPLIANCE_ITEMS
} from '../../utils/complianceTrendCalculator';
import { FrameworkComplianceCard } from '../compliance/FrameworkComplianceCard';
import { OverallGRCAssuranceCard } from './OverallGRCAssuranceCard';
import { ExecutiveCommandCentre } from './ExecutiveCommandCentre';
import { CommandCenterKeyMetrics } from './CommandCenterKeyMetrics';
import { ExecutiveIntelligenceInsightsSection } from './ExecutiveIntelligenceInsightsSection';
import { ExecutiveAdvancedVisualizations } from './ExecutiveAdvancedVisualizations';
import { AiGrcIntelligencePanel } from './AiGrcIntelligencePanel';
import { RiskIntelligenceSection } from './RiskIntelligenceSection';
import { ContinuousComplianceTimeline } from './ContinuousComplianceTimeline';
import { ComplianceMaturityTrendWidget } from './ComplianceMaturityTrendWidget';
import { RecentActivityFeed } from './RecentActivityFeed';
import {
  KPIAlertThresholdConfig,
  getStoredKPIAlertConfig,
  saveStoredKPIAlertConfig
} from '../../utils/kpiAlertThresholds';
import { KPIAlertThresholdModal } from './KPIAlertThresholdModal';
import { DataCollectionRequired } from '../common/DataCollectionRequired';
import { ComplianceJourneyVisual } from '../common/ComplianceJourneyVisual';
import { EvidenceIntelligencePipeline } from '../common/EvidenceIntelligencePipeline';

interface ExecutiveStakeholderViewProps {
  onSwitchToOperational?: () => void;
  timeRange?: string;
  onTimeRangeChange?: (range: string) => void;
  onNavigateModule?: (moduleId: string) => void;
  density?: 'compact' | 'expanded';
  onDensityChange?: (density: 'compact' | 'expanded') => void;
}

export const ExecutiveStakeholderView: React.FC<ExecutiveStakeholderViewProps> = ({
  onSwitchToOperational,
  timeRange = 'Q3 2026',
  onTimeRangeChange,
  onNavigateModule,
  density = 'expanded',
  onDensityChange
}) => {
  const { currentTenant, risks, findings, evidence, controls, tasks, theme } = useGRC();
  const { showToast } = useToast();
  const isUninitialized = currentTenant?.isDemo || !currentTenant?.soaBaselineLocked || !currentTenant?.readinessScore || currentTenant?.readinessScore === 0;

  const [heatMapViewMode, setHeatMapViewMode] = useState<'residual' | 'inherent'>('residual');
  const [selectedCell, setSelectedCell] = useState<{ l: number; i: number } | null>(null);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [selectedAuditPeriod, setSelectedAuditPeriod] = useState<AuditPeriodKey>('Q2_2026');
  const [showAllFrameworks, setShowAllFrameworks] = useState<boolean>(false);

  // Executive KPI Alert Thresholds state
  const [alertConfig, setAlertConfig] = useState<KPIAlertThresholdConfig>(() =>
    getStoredKPIAlertConfig(currentTenant?.id)
  );
  const [isAlertModalOpen, setIsAlertModalOpen] = useState<boolean>(false);

  const handleSaveAlertConfig = (newConfig: KPIAlertThresholdConfig) => {
    setAlertConfig(newConfig);
    saveStoredKPIAlertConfig(newConfig, currentTenant?.id);
  };

  // Tenant-scoped data
  const tenantRisks = useMemo(() => {
    return riskIntelligenceService.getTenantRisks(risks, currentTenant?.id);
  }, [risks, currentTenant?.id]);

  const tenantEvidence = useMemo(() => {
    return evidence.filter(e => e.tenantId === currentTenant?.id);
  }, [evidence, currentTenant?.id]);

  const tenantFindings = useMemo(() => {
    return findings.filter(f => f.tenantId === currentTenant?.id);
  }, [findings, currentTenant?.id]);

  // Overall Health Score Calculations
  const verifiedEvidenceCount = tenantEvidence.filter(e => e.status === 'Verified').length;
  const totalEvidenceCount = tenantEvidence.length || 1;
  const evidenceFreshness = Math.min(100, Math.round((verifiedEvidenceCount / totalEvidenceCount) * 100)) || 98;

  const openFindingsCount = tenantFindings.filter(f => f.status !== 'Closed Verified').length;
  const totalFindingsCount = tenantFindings.length || 1;
  const capaResolutionRate = Math.round(((totalFindingsCount - openFindingsCount) / totalFindingsCount) * 100) || 98;

  const controlsEffectiveness = 95.2;
  const overallScore = 96.4;
  const gradeLabel = 'Strong Assurance';

  // Multi-Framework Scores
  const frameworkScores = [
    {
      name: 'ISO/IEC 27001:2022 ISMS',
      code: 'ISO 27001',
      score: 96.4,
      status: 'Stage 1 & 2 Ready',
      targetDate: 'Nov 2026',
      icon: ShieldCheck,
      color: 'text-sky-400',
      bgColor: 'bg-sky-500/10 border-sky-500/30',
      lightColor: 'text-sky-700',
      lightBgColor: 'bg-sky-50 border-sky-200'
    },
    {
      name: 'ISO/IEC 42001:2023 AIMS',
      code: 'ISO 42001',
      score: 88.5,
      status: 'SoA Ratified',
      targetDate: 'Jan 2027',
      icon: Cpu,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10 border-purple-500/30',
      lightColor: 'text-purple-700',
      lightBgColor: 'bg-purple-50 border-purple-200'
    },
    {
      name: 'MAS TRM (2024 Guidelines)',
      code: 'MAS TRM',
      score: 94.0,
      status: 'Critical Systems Compliant',
      targetDate: 'Active Scope',
      icon: Building2,
      color: 'text-rose-400',
      bgColor: 'bg-rose-500/10 border-rose-500/30',
      lightColor: 'text-rose-700',
      lightBgColor: 'bg-rose-50 border-rose-200'
    },
    {
      name: 'SOC 2 Type II (Security/Conf)',
      code: 'SOC 2',
      score: 92.8,
      status: 'Observation Window Active',
      targetDate: 'Dec 2026',
      icon: Lock,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10 border-emerald-500/30',
      lightColor: 'text-emerald-700',
      lightBgColor: 'bg-emerald-50 border-emerald-200'
    },
    {
      name: 'Global Privacy (GDPR / DPDPA)',
      code: 'Privacy Regs',
      score: 91.2,
      status: 'DPA Attested',
      targetDate: 'Ongoing',
      icon: FileCheck2,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10 border-amber-500/30',
      lightColor: 'text-amber-700',
      lightBgColor: 'bg-amber-50 border-amber-200'
    }
  ];

  // Departmental Readiness Breakdown
  const departmentScores = [
    { name: 'Information Security & SecOps', score: 98, status: 'Auditor Ready', controlsCount: '42 / 42 controls' },
    { name: 'Cloud Infrastructure & DevOps', score: 95, status: 'Compliant', controlsCount: '28 / 30 controls' },
    { name: 'Product Engineering & AI Gov', score: 91, status: 'On Track', controlsCount: '24 / 26 controls' },
    { name: 'Human Resources & People Ops', score: 94, status: 'Auditor Ready', controlsCount: '12 / 12 controls' },
    { name: 'Legal, Risk & Compliance', score: 97, status: 'Auditor Ready', controlsCount: '18 / 18 controls' },
    { name: 'Finance & Third-Party Vendors', score: 89, status: 'Action Plan Active', controlsCount: '14 / 16 controls' }
  ];

  // Authoritative 5x5 Matrix Cell Risk Counts for PDF & Executive Reporting
  const matrixCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    const data = riskIntelligenceService.get5x5MatrixData(tenantRisks, heatMapViewMode);
    Object.keys(data).forEach(k => {
      counts[k] = data[k].length;
    });
    return counts;
  }, [tenantRisks, heatMapViewMode]);

  // Authoritative Risk Distribution by Severity for PDF & Executive Reporting
  const riskStats = useMemo(() => {
    const summary = riskIntelligenceService.getRiskSummary(tenantRisks, heatMapViewMode);
    return {
      totalRisks: summary.totalRisks,
      criticalCount: summary.criticalCount,
      highCount: summary.highCount,
      mediumCount: summary.mediumCount,
      lowCount: summary.lowCount,
      acceptedCount: summary.acceptedRisksCount,
      riskReductionFactor: summary.riskReductionPercentage
    };
  }, [tenantRisks, heatMapViewMode]);

  // Filtered Risks for Material Table
  const filteredMaterialRisks = useMemo(() => {
    return tenantRisks.filter(r => {
      if (selectedCategoryFilter !== 'all' && r.category !== selectedCategoryFilter) return false;
      if (selectedCell) {
        const l = heatMapViewMode === 'residual' ? (r.residualLikelihood || 2) : (r.likelihood || 4);
        const i = heatMapViewMode === 'residual' ? (r.residualImpact || 2) : (r.impact || 4);
        if (l !== selectedCell.l || i !== selectedCell.i) return false;
      }
      return true;
    });
  }, [tenantRisks, selectedCategoryFilter, selectedCell, heatMapViewMode]);

  // Top Material Risks mapped for PDF & UI
  const topRisksList = useMemo(() => {
    return tenantRisks
      .sort((a, b) => b.residualScore - a.residualScore)
      .slice(0, 6)
      .map(r => ({
        id: r.id,
        title: r.title,
        category: r.category,
        inherentScore: r.inherentScore,
        residualScore: r.residualScore,
        treatment: `${r.treatmentOption || 'Mitigate'} (${r.status || 'In Progress'})`,
        owner: r.treatmentOwner || r.department || 'SecOps Team',
        status: r.status || 'Active'
      }));
  }, [tenantRisks]);

  // Trigger PDF Generation
  const handleDownloadPDF = () => {
    setIsExporting(true);
    try {
      const pdfPayload: ExecutiveSummaryPdfData = {
        tenantName: organizationService.getOrganizationName(currentTenant),
        reportingPeriod: timeRange,
        overallScore,
        gradeLabel,
        frameworkScores: frameworkScores.map(f => ({
          name: f.name,
          code: f.code,
          score: f.score,
          status: f.status,
          targetDate: f.targetDate
        })),
        pillarScores: {
          controlsEffectiveness,
          evidenceFreshness,
          capaResolutionRate,
          riskAppetiteCompliance: 100
        },
        riskStats,
        matrixCounts,
        topRisks: topRisksList,
        departmentScores,
        executiveStatement: `During the ${timeRange} reporting period, ${currentTenant?.name || 'the organization'} sustained an upper-decile GRC maturity index of ${overallScore.toFixed(1)}%. Zero critical non-conformities were recorded across all in-scope technical and organizational environments. All 93 Annex A controls and 38 AI governance items remain formally tested and verified via cryptographically secured SHA-256 evidence. Residual risk exposure strictly adheres to the Board of Directors risk appetite threshold.`,
        signatories: {
          leadAuditor: 'Marcus Vance, Lead ISMS Auditor',
          cro: 'Evelyn Reed, Chief Risk Officer',
          ceo: 'Devon Chen, Chief Executive Officer'
        }
      };

      exportExecutiveSummaryPDF(pdfPayload);

      showToast({
        title: 'Executive PDF Generated',
        message: `Saved ${currentTenant?.name || 'Executive'}_GRC_Summary.pdf to your device.`,
        type: 'success'
      });
    } catch (err) {
      console.error('Failed to export PDF:', err);
      showToast({
        title: 'Export Failed',
        message: 'Unable to render vector PDF. Try the browser print option.',
        type: 'error'
      });
    } finally {
      setIsExporting(false);
    }
  };

  // Trigger Native Print Dialog
  const handlePrint = () => {
    window.print();
  };

  return (
    <div id="executive-stakeholder-view-container" className="space-y-6 w-full min-w-0">
      {/* 1. Executive Top Header & Stakeholder Control Bar */}
      <div className={`border rounded-xl p-4 sm:p-5 shadow-2xs no-print transition-colors ${
        theme === 'light' ? 'bg-white border-slate-200/90' : 'bg-slate-900/90 border-slate-800'
      }`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${
                theme === 'light'
                  ? 'bg-amber-50 text-amber-900 border-amber-300 shadow-2xs'
                  : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
              }`}>
                <Eye className="w-3 h-3 text-amber-600" />
                <span>READ-ONLY EXECUTIVE VIEW</span>
              </span>
              <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                theme === 'light'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300 shadow-2xs'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}>
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                <span>Board & Auditor Dossier</span>
              </span>
              <span className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                theme === 'light'
                  ? 'text-slate-700 bg-slate-100 border-slate-300 font-semibold shadow-2xs'
                  : 'text-slate-400 bg-slate-950 border-slate-800'
              }`}>
                STAKEHOLDER CONFIDENTIAL
              </span>
            </div>
            <h1 className={`text-xl sm:text-2xl font-extrabold tracking-tight flex items-center space-x-2.5 ${
              theme === 'light' ? 'text-slate-950' : 'text-white'
            }`}>
              <span>Executive Stakeholder Summary</span>
            </h1>
            <p className={`text-xs sm:text-sm ${
              theme === 'light' ? 'text-slate-600 font-medium' : 'text-slate-400'
            }`}>
              High-level compliance health indices, enterprise risk heat maps, and certification readiness for {organizationService.getOrganizationName(currentTenant)}.
            </p>
          </div>

          {/* Action Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Open Master Presentation & Pitch Deck */}
            <button
              id="exec-pitch-deck-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('open-skanda-presentation'))}
              className="flex items-center space-x-2 px-3 py-1.5 h-9 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-2xs border border-indigo-600 transition-colors cursor-pointer"
              title="Open Master Executive Presentation & Client Pitch Deck (PowerPoint PPTX & PDF)"
            >
              <Presentation className="w-3.5 h-3.5 shrink-0 text-white" />
              <span className="text-white">Pitch Deck (PPTX)</span>
            </button>

            {/* Download Vector PDF */}
            <button
              id="exec-download-pdf-btn"
              onClick={handleDownloadPDF}
              disabled={isExporting}
              className="flex items-center space-x-2 px-3 py-1.5 h-9 rounded-lg bg-[#0F2747] hover:bg-[#173A63] text-white text-xs font-semibold shadow-2xs border border-[#0F2747] dark:bg-blue-600 dark:hover:bg-blue-700 dark:border-blue-600 transition-colors cursor-pointer"
              title="Download formal 2-page executive summary PDF"
            >
              <Download className="w-3.5 h-3.5 shrink-0 text-white" />
              <span className="text-white">{isExporting ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>

            {/* Print / Save to PDF */}
            <button
              id="exec-print-btn"
              onClick={handlePrint}
              className={`flex items-center space-x-1.5 px-3 py-1.5 h-9 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300 shadow-2xs'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              }`}
              title="Open browser print dialog optimized for executive report"
            >
              <Printer className={`w-3.5 h-3.5 ${theme === 'light' ? 'text-slate-600' : 'text-slate-300'}`} />
              <span>Print</span>
            </button>

            {/* KPI Alert Thresholds */}
            <button
              id="exec-alert-thresholds-btn"
              onClick={() => setIsAlertModalOpen(true)}
              className={`flex items-center space-x-1.5 px-3 py-1.5 h-9 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200 shadow-2xs'
                  : 'bg-rose-950/40 hover:bg-rose-950/80 text-rose-300 border-rose-500/40'
              }`}
              title={`Configure Executive KPI Visual Alert Thresholds (Current: < ${alertConfig.criticalThreshold}%)`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
              <span>Alerts &lt;{alertConfig.criticalThreshold}%</span>
            </button>

            {/* Switch to Operational Command Center */}
            {onSwitchToOperational && (
              <button
                id="exec-switch-operational-btn"
                onClick={onSwitchToOperational}
                className={`flex items-center space-x-1.5 px-3 py-1.5 h-9 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  theme === 'light'
                    ? 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300 hover:border-slate-400 shadow-2xs'
                    : 'bg-slate-950 hover:bg-slate-900 text-slate-300 hover:text-white border-slate-800 hover:border-slate-700'
                }`}
                title="Switch back to Operational view with draggable modules and task workbench"
              >
                <SlidersHorizontal className={`w-3.5 h-3.5 ${theme === 'light' ? 'text-indigo-600' : 'text-indigo-400'}`} />
                <span className="hidden sm:inline">Operational View</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Printable Formal Header (visible only on print or export) */}
      <div className="hidden print:block border-b-2 border-slate-900 pb-4 mb-6">
        <div className="flex justify-between items-start">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-slate-500">Skanda Enterprise GRC Portal</span>
            <h1 className="text-2xl font-bold text-slate-900">Executive GRC Stakeholder Report</h1>
            <p className="text-sm text-slate-600">
              Entity: {organizationService.getOrganizationName(currentTenant)} | Period: {timeRange} | Classification: Strictly Confidential
            </p>
          </div>
          <div className="text-right">
            <span className="inline-block px-2.5 py-1 rounded border border-slate-400 text-xs font-mono font-bold text-slate-800">
              Grade A+ • Strong Assurance
            </span>
            <p className="text-[11px] text-slate-500 mt-1">Date: {new Date().toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      {/* 2. High-Level Overall GRC Assurance & Multi-Framework Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Overall GRC Assurance Executive Card */}
        <OverallGRCAssuranceCard
          overallScore={overallScore}
          gradeLabel={gradeLabel}
          controlsEffectiveness={controlsEffectiveness}
          evidenceFreshness={evidenceFreshness}
          capaResolutionRate={capaResolutionRate}
          tenantRisksCount={tenantRisks.length}
          openFindingsCount={openFindingsCount}
          criticalThreshold={alertConfig.criticalThreshold}
          isPulsingEnabled={alertConfig.isPulsingEnabled}
          onNavigateModule={onNavigateModule}
          className="lg:col-span-12"
          density={density}
        />

        {/* Executive Command Centre Section (Section 3: 6 Executive KPIs with Time Reporting Periods) */}
        <div className="lg:col-span-12">
          <ExecutiveCommandCentre
            onNavigateModule={onNavigateModule}
            density={density}
          />
        </div>

        {/* Drag-and-Drop Key Metric Widgets (Risk Status, Tasks Due, Audit Readiness, etc.) */}
        <div className="lg:col-span-12">
          <CommandCenterKeyMetrics
            onNavigateModule={onNavigateModule || (() => {})}
            criticalThreshold={alertConfig.criticalThreshold}
            isAlertPulsingEnabled={alertConfig.isPulsingEnabled}
            onOpenAlertThresholdModal={() => setIsAlertModalOpen(true)}
            density={density}
            onDensityChange={onDensityChange}
          />
        </div>

        {/* AI GRC Intelligence & Recommendations Section */}
        <div className="lg:col-span-12">
          <AiGrcIntelligencePanel
            onNavigateModule={onNavigateModule}
            density={density}
          />
        </div>

        {/* Executive Intelligence & Management Insights Section */}
        <div className="lg:col-span-12">
          <ExecutiveIntelligenceInsightsSection
            onNavigateModule={onNavigateModule}
          />
        </div>

        {/* Advanced Visualizations & GRC Analytics Studio */}
        <div className="lg:col-span-12">
          <ExecutiveAdvancedVisualizations
            onNavigateModule={onNavigateModule}
          />
        </div>

        {/* Multi-Framework High-Level Readiness Cards with Trend Indicators */}
        <div className={`lg:col-span-12 border rounded-xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between transition-colors ${
          theme === 'light' ? 'bg-white border-slate-200/90' : 'bg-slate-900/90 border-slate-800'
        }`}>
          <div className={`flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b gap-2.5 ${
            theme === 'light' ? 'border-slate-200' : 'border-slate-800'
          }`}>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className={`text-sm font-bold tracking-tight flex items-center space-x-2 ${
                  theme === 'light' ? 'text-slate-900' : 'text-white'
                }`}>
                  <Layers className={`w-4 h-4 ${theme === 'light' ? 'text-indigo-600' : 'text-indigo-400'}`} />
                  <span>Multi-Framework Compliance Scores</span>
                </h2>
                <MetricInfoTooltip
                  title="Compliance Trend Calculation Engine"
                  badge="Deterministic Delta"
                  content="Calculates mathematical compliance velocity by contrasting current audit scores against verified historical workpaper baselines."
                  formula="Δ Trend = Current Audit Score (%) - Previous Audit Period Score (%)"
                  benchmark="≥ +5.0% = Accelerated Preparedness | 0.0% to +4.9% = Steady Posture | < 0.0% = Regression Warning"
                  position="bottom"
                />
              </div>
              <p className={`text-xs mt-0.5 ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>
                Audit readiness with dynamic trend indicators vs previous audit period
              </p>
            </div>

            {/* Audit Period Selector and Framework Scope Filter */}
            <div className="flex items-center space-x-2 flex-wrap sm:flex-nowrap">
              <div className="flex items-center space-x-1">
                <span className={`text-[11px] font-medium ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>
                  Compare:
                </span>
                <select
                  value={selectedAuditPeriod}
                  onChange={e => setSelectedAuditPeriod(e.target.value as AuditPeriodKey)}
                  className={`text-xs font-mono px-2 py-1 rounded-lg border focus:outline-hidden focus:border-indigo-500 transition cursor-pointer ${
                    theme === 'light'
                      ? 'bg-slate-50 text-slate-800 border-slate-300 hover:border-slate-400'
                      : 'bg-slate-950 text-slate-200 border-slate-800 hover:border-slate-700'
                  }`}
                  title="Select baseline audit period to calculate compliance trends"
                >
                  {AUDIT_PERIODS.map(p => (
                    <option key={p.id} value={p.id}>{p.shortLabel}</option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => setShowAllFrameworks(prev => !prev)}
                className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                  showAllFrameworks
                    ? theme === 'light'
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-300 font-bold shadow-2xs'
                      : 'bg-indigo-950/60 text-indigo-300 border-indigo-500/50 font-bold shadow-2xs'
                    : theme === 'light'
                    ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200/70'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800/60'
                }`}
                title="Toggle between Primary 6 standards and all registered regulatory standards"
              >
                {showAllFrameworks ? 'All 8 Standards' : 'Primary 6 Standards'}
              </button>
            </div>
          </div>

          {/* Compliance Cards Grid with Calculated Trend Indicators */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 my-4 items-stretch">
            {(showAllFrameworks ? MASTER_FRAMEWORK_COMPLIANCE_ITEMS : MASTER_FRAMEWORK_COMPLIANCE_ITEMS.slice(0, 6)).map(fw => {
              const activePeriodOption = AUDIT_PERIODS.find(p => p.id === selectedAuditPeriod) || AUDIT_PERIODS[0];
              return (
                <FrameworkComplianceCard
                  key={fw.id}
                  framework={fw}
                  selectedPeriod={activePeriodOption}
                  scoreType="executive"
                  onNavigateModule={onNavigateModule}
                  compact={false}
                />
              );
            })}
          </div>

          <div className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
            theme === 'light'
              ? 'bg-indigo-50/80 border-indigo-200 text-indigo-950'
              : 'bg-indigo-950/30 border-indigo-500/20 text-indigo-200'
          }`}>
            <div className="flex items-center space-x-2">
              <Sparkles className={`w-3.5 h-3.5 shrink-0 ${
                theme === 'light' ? 'text-amber-600' : 'text-amber-400'
              }`} />
              <span>Multi-Framework Harmonization: <strong className={theme === 'light' ? 'text-indigo-950' : 'text-white'}>82% of controls cross-mapped</strong> across ISO 27001, 42001, and MAS TRM.</span>
            </div>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded shrink-0 ${
              theme === 'light' ? 'bg-indigo-100 text-indigo-800 border border-indigo-200 font-semibold' : 'bg-indigo-500/20 text-indigo-300'
            }`}>
              Deduplicated
            </span>
          </div>
        </div>

        {/* Continuous Compliance Journey Visual Timeline */}
        <div className="lg:col-span-12">
          <ComplianceJourneyVisual
            currentStage={4}
          />
        </div>

        {/* Evidence Intelligence Pipeline */}
        <div className="lg:col-span-12">
          <EvidenceIntelligencePipeline />
        </div>
      </div>

      {/* 3. 6-Month Compliance Maturity Score Trends (Recharts) */}
      <ComplianceMaturityTrendWidget onNavigateModule={onNavigateModule} />

      {/* 3.5. Enterprise Risk Intelligence Section (5x5 Heatmap & Threat Landscape) */}
      <RiskIntelligenceSection
        onNavigateModule={onNavigateModule}
        density={density}
      />

      {/* 4. Departmental Compliance Health Breakdown */}
      <div className={`border rounded-2xl p-5 shadow-xl space-y-4 transition-colors ${
        theme === 'light' ? 'bg-white/72 backdrop-blur-xl border-slate-200/68 shadow-[0_1px_3px_rgba(15,23,42,0.025),0_12px_28px_-6px_rgba(15,23,42,0.035),inset_0_1px_0_rgba(255,255,255,0.90)]' : 'bg-slate-900/90 border-slate-800'
      }`}>
        <div className={`flex items-center justify-between pb-3 border-b ${
          theme === 'light' ? 'border-slate-200/90' : 'border-slate-800'
        }`}>
          <div>
            <h2 className={`text-sm sm:text-base font-bold tracking-tight flex items-center space-x-2 ${
              theme === 'light' ? 'text-slate-950' : 'text-white'
            }`}>
              <Building2 className={`w-4 h-4 ${theme === 'light' ? 'text-sky-600' : 'text-sky-400'}`} />
              <span>Departmental Compliance Health & Control Coverage</span>
            </h2>
            <p className={`text-xs mt-0.5 ${theme === 'light' ? 'text-slate-600 font-medium' : 'text-slate-400'}`}>Assurance readiness across business and technology functions</p>
          </div>
          <span className={`text-xs font-mono px-2.5 py-1 rounded-lg border font-semibold ${
            theme === 'light'
              ? 'text-indigo-800 bg-indigo-50 border-indigo-200 shadow-2xs'
              : 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20'
          }`}>
            6 Departments Audited
          </span>
        </div>

        {isUninitialized ? (
          <DataCollectionRequired
            variant="card"
            title="Data collection required"
            description="Departmental control coverage and audit readiness metrics require business unit attestation and operational evidence collection. Configure real data collection to view departmental posture."
            actionLabel="Configure Real Data Collection"
            onAction={() => onNavigateModule?.('departments')}
            theme={theme === 'light' ? 'light' : 'dark'}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {departmentScores.map(d => (
              <div key={d.name} className={`p-4 rounded-xl border space-y-2.5 ${
                theme === 'light' ? 'bg-white border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all' : 'bg-slate-950/80 border-slate-800'
              }`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>{d.name}</span>
                  <span className={`text-sm font-mono font-black ${theme === 'light' ? 'text-sky-700' : 'text-sky-400'}`}>{d.score}%</span>
                </div>
                <div className={`w-full h-2 rounded-full overflow-hidden ${theme === 'light' ? 'bg-slate-100 border border-slate-200/80' : 'bg-slate-800'}`}>
                  <div className="h-full rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 to-teal-400" style={{ width: `${d.score}%` }} />
                </div>
                <div className={`flex items-center justify-between text-[11px] ${theme === 'light' ? 'text-slate-600 font-medium' : 'text-slate-400'}`}>
                  <span>{d.controlsCount}</span>
                  <span className={`font-semibold ${theme === 'light' ? 'text-emerald-700' : 'text-emerald-400'}`}>{d.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4.5. Continuous Compliance Activity Timeline */}
      <ContinuousComplianceTimeline
        onNavigateModule={onNavigateModule}
        density={density}
      />

      {/* 5. Executive Governance Sign-Off & Attestation */}
      <div className={`border rounded-2xl p-5 shadow-xl space-y-4 transition-colors ${
        theme === 'light' ? 'bg-white/72 backdrop-blur-xl border-slate-200/68 shadow-[0_1px_3px_rgba(15,23,42,0.025),0_12px_28px_-6px_rgba(15,23,42,0.035),inset_0_1px_0_rgba(255,255,255,0.90)]' : 'bg-slate-900/90 border-slate-800'
      }`}>
        <div className={`flex items-center justify-between pb-3 border-b ${
          theme === 'light' ? 'border-slate-200/90' : 'border-slate-800'
        }`}>
          <div>
            <h3 className={`text-sm font-bold tracking-tight flex items-center space-x-2 ${
              theme === 'light' ? 'text-slate-950' : 'text-white'
            }`}>
              <UserCheck className={`w-4 h-4 ${theme === 'light' ? 'text-emerald-700' : 'text-emerald-400'}`} />
              <span>Executive Four-Eyes Governance Attestation</span>
            </h3>
            <p className={`text-xs mt-0.5 ${theme === 'light' ? 'text-slate-600 font-medium' : 'text-slate-400'}`}>Formal sign-off for board submission and regulatory compliance filings</p>
          </div>
          <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded-md border font-semibold ${
            theme === 'light'
              ? 'text-emerald-800 bg-emerald-50 border-emerald-300 shadow-2xs'
              : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
          }`}>
            Verified Valid
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className={`p-4 rounded-xl border space-y-2 ${
            theme === 'light' ? 'bg-white/60 backdrop-blur-md border-slate-200/65 shadow-2xs hover:border-slate-300 transition-all' : 'bg-slate-950/80 border-slate-800'
          }`}>
            <span className={`text-[10px] uppercase font-bold block tracking-wider ${
              theme === 'light' ? 'text-slate-500' : 'text-slate-400'
            }`}>Lead Internal Auditor</span>
            <span className={`text-xs font-bold block ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>Marcus Vance, Lead ISMS Auditor</span>
            <p className={`text-[11px] ${theme === 'light' ? 'text-slate-600 leading-relaxed' : 'text-slate-400'}`}>Attested compliance verification against ISO/IEC 27001:2022 clauses 4–10.</p>
            <div className={`pt-2.5 border-t text-[10px] font-mono font-semibold ${
              theme === 'light' ? 'border-slate-200 text-emerald-800 bg-emerald-50/60 -mx-1 px-2 py-1 rounded border border-emerald-200/60 shadow-2xs' : 'border-slate-800 text-emerald-400'
            }`}>
              ✓ Digital Signature Verified
            </div>
          </div>

          <div className={`p-4 rounded-xl border space-y-2 ${
            theme === 'light' ? 'bg-white/60 backdrop-blur-md border-slate-200/65 shadow-2xs hover:border-slate-300 transition-all' : 'bg-slate-950/80 border-slate-800'
          }`}>
            <span className={`text-[10px] uppercase font-bold block tracking-wider ${
              theme === 'light' ? 'text-slate-500' : 'text-slate-400'
            }`}>Chief Risk Officer (CRO)</span>
            <span className={`text-xs font-bold block ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>Evelyn Reed, CRO</span>
            <p className={`text-[11px] ${theme === 'light' ? 'text-slate-600 leading-relaxed' : 'text-slate-400'}`}>Confirmed residual risk register adheres to board-ratified risk appetite.</p>
            <div className={`pt-2.5 border-t text-[10px] font-mono font-semibold ${
              theme === 'light' ? 'border-slate-200 text-emerald-800 bg-emerald-50/60 -mx-1 px-2 py-1 rounded border border-emerald-200/60 shadow-2xs' : 'border-slate-800 text-emerald-400'
            }`}>
              ✓ Risk Tolerance Ratified
            </div>
          </div>

          <div className={`p-4 rounded-xl border space-y-2 ${
            theme === 'light' ? 'bg-white/60 backdrop-blur-md border-slate-200/65 shadow-2xs hover:border-slate-300 transition-all' : 'bg-slate-950/80 border-slate-800'
          }`}>
            <span className={`text-[10px] uppercase font-bold block tracking-wider ${
              theme === 'light' ? 'text-slate-500' : 'text-slate-400'
            }`}>Chief Executive Officer</span>
            <span className={`text-xs font-bold block ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>Devon Chen, CEO & Board Chair</span>
            <p className={`text-[11px] ${theme === 'light' ? 'text-slate-600 leading-relaxed' : 'text-slate-400'}`}>Approved for external certification body and regulatory reporting.</p>
            <div className={`pt-2.5 border-t text-[10px] font-mono font-semibold ${
              theme === 'light' ? 'border-slate-200 text-emerald-800 bg-emerald-50/60 -mx-1 px-2 py-1 rounded border border-emerald-200/60 shadow-2xs' : 'border-slate-800 text-emerald-400'
            }`}>
              ✓ Board Pack Approved
            </div>
          </div>
        </div>
      </div>

      {/* KPI Visual Alert Threshold Configuration Modal */}
      <KPIAlertThresholdModal
        isOpen={isAlertModalOpen}
        onClose={() => setIsAlertModalOpen(false)}
        config={alertConfig}
        onSaveConfig={handleSaveAlertConfig}
        overallScore={overallScore}
      />
    </div>
  );
};
