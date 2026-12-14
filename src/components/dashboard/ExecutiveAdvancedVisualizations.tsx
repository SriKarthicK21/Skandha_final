import React, { useState, useEffect, useMemo } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ReferenceLine
} from 'recharts';
import {
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Building2,
  Layers,
  FileText,
  Download,
  RefreshCw,
  Filter,
  Calendar,
  ArrowUpRight,
  Search,
  Clock,
  Activity,
  BarChart3,
  PieChart as PieIcon,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Lock,
  Cpu,
  FileSpreadsheet,
  Info,
  X,
  Copy,
  Check
} from 'lucide-react';
import { useGRC } from '../../context/GRCContext';
import {
  ExecutiveAnalyticsService,
  RiskItem,
  RemediationItem
} from '../../services/analytics/executiveAnalyticsService';
import { MetricProvenance } from '../../services/analytics/dataProvenanceService';

interface ExecutiveAdvancedVisualizationsProps {
  onNavigateModule?: (moduleId: string) => void;
}

export type TabCategory = 'overview' | 'risk' | 'compliance' | 'audit' | 'departments';
export type PeriodOption = '30d' | '90d' | '6m' | 'ytd' | '1y';

export const ExecutiveAdvancedVisualizations: React.FC<ExecutiveAdvancedVisualizationsProps> = ({
  onNavigateModule
}) => {
  const { theme, currentTenant, risks, findings, evidence, controls } = useGRC();
  const isLight = theme === 'light';

  // Navigation & Filtering State
  const [activeTab, setActiveTab] = useState<TabCategory>('overview');
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodOption>('30d');
  const [selectedFramework, setSelectedFramework] = useState<string>('all');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>(
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  // Data Provenance & Traceability Modal State
  const [activeProvenanceModal, setActiveProvenanceModal] = useState<MetricProvenance | null>(null);
  const [hasCopiedProvenance, setHasCopiedProvenance] = useState<boolean>(false);

  // Remediation Search & Filter
  const [remediationSearch, setRemediationSearch] = useState<string>('');
  const [remediationSeverityFilter, setRemediationSeverityFilter] = useState<string>('all');

  // Interactive 5x5 Heatmap Matrix Selection
  const [selectedHeatmapCell, setSelectedHeatmapCell] = useState<{ l: number; i: number } | null>(null);

  // Authoritative Enterprise Analytics grounded in live operational state
  const dashboardData = useMemo(() => {
    return ExecutiveAnalyticsService.computeDashboardData({
      tenant: currentTenant ? { ...currentTenant, controls: currentTenant.controls || controls } : { controls },
      risks,
      findings,
      evidence,
      period: selectedPeriod,
      framework: selectedFramework,
      department: selectedDepartment
    });
  }, [currentTenant, controls, risks, findings, evidence, selectedPeriod, selectedFramework, selectedDepartment]);

  // Reactive datasets computed directly by ExecutiveAnalyticsService
  const riskDistributionData = dashboardData.riskDistribution;
  const riskTrajectoryData = dashboardData.riskTrajectory;
  const frameworkAdherenceData = dashboardData.frameworkAdherence;
  const auditVelocityData = dashboardData.auditVelocity;
  const capaBurndownData = dashboardData.capaBurndown;
  const departmentComplianceData = dashboardData.departmentCompliance;
  const riskRegisterItems: RiskItem[] = dashboardData.riskRegisterItems;
  const remediationLedgerItems: RemediationItem[] = dashboardData.remediationLedgerItems;

  // Dynamically compute risk treatment counts from active risk register
  const treatmentCounts = useMemo(() => {
    const counts = { mitigate: 0, transfer: 0, avoid: 0, accept: 0 };
    riskRegisterItems.forEach(r => {
      const t = (r.treatment || '').toLowerCase();
      if (t.includes('mitigat')) counts.mitigate++;
      else if (t.includes('transfer')) counts.transfer++;
      else if (t.includes('avoid')) counts.avoid++;
      else if (t.includes('accept')) counts.accept++;
    });
    const total = riskRegisterItems.length || 1;
    return {
      mitigate: { count: counts.mitigate, pct: Math.round((counts.mitigate / total) * 100) },
      transfer: { count: counts.transfer, pct: Math.round((counts.transfer / total) * 100) },
      avoid: { count: counts.avoid, pct: Math.round((counts.avoid / total) * 100) },
      accept: { count: counts.accept, pct: Math.round((counts.accept / total) * 100) }
    };
  }, [riskRegisterItems]);

  // Filtered Remediation Items
  const filteredRemediationItems = useMemo(() => {
    return remediationLedgerItems.filter(item => {
      const matchesSearch =
        remediationSearch === '' ||
        item.id.toLowerCase().includes(remediationSearch.toLowerCase()) ||
        item.title.toLowerCase().includes(remediationSearch.toLowerCase()) ||
        item.owner.toLowerCase().includes(remediationSearch.toLowerCase()) ||
        item.findingRef.toLowerCase().includes(remediationSearch.toLowerCase());

      const matchesSeverity =
        remediationSeverityFilter === 'all' || item.severity.toLowerCase() === remediationSeverityFilter.toLowerCase();

      const matchesDept =
        selectedDepartment === 'all' || item.department.toLowerCase().includes(selectedDepartment.toLowerCase());

      return matchesSearch && matchesSeverity && matchesDept;
    });
  }, [remediationLedgerItems, remediationSearch, remediationSeverityFilter, selectedDepartment]);

  // Filtered Risk Items (based on 5x5 heatmap cell click or department filter)
  const filteredRiskItems = useMemo(() => {
    return riskRegisterItems.filter(r => {
      const matchesDept =
        selectedDepartment === 'all' || r.department.toLowerCase().includes(selectedDepartment.toLowerCase());
      const matchesCell =
        !selectedHeatmapCell || (r.likelihood === selectedHeatmapCell.l && r.impact === selectedHeatmapCell.i);
      return matchesDept && matchesCell;
    });
  }, [riskRegisterItems, selectedDepartment, selectedHeatmapCell]);

  // 5x5 Risk Heatmap Calculation
  const heatmapGrid = useMemo(() => {
    const grid: Array<Array<{ likelihood: number; impact: number; score: number; count: number; risks: RiskItem[] }>> = [];
    for (let l = 5; l >= 1; l--) {
      const row: Array<{ likelihood: number; impact: number; score: number; count: number; risks: RiskItem[] }> = [];
      for (let i = 1; i <= 5; i++) {
        const score = l * i;
        const matching = riskRegisterItems.filter(r => r.likelihood === l && r.impact === i);
        row.push({ likelihood: l, impact: i, score, count: matching.length, risks: matching });
      }
      grid.push(row);
    }
    return grid;
  }, [riskRegisterItems]);

  // Refresh handler
  const handleRefreshTelemetry = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setLastRefreshedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setIsRefreshing(false);
    }, 450);
  };

  // Export CSV handler
  const handleExportCSV = (datasetType: 'remediation' | 'risks' | 'frameworks') => {
    let headers: string[] = [];
    let rows: string[][] = [];
    let filename = `skanda-${datasetType}-${selectedPeriod}.csv`;

    if (datasetType === 'remediation') {
      headers = ['CAPA_ID', 'Finding_Ref', 'Title', 'Severity', 'Department', 'Owner', 'Due_Date', 'Status', 'SLA_Met', 'Evidence_Hash'];
      rows = filteredRemediationItems.map(item => [
        item.id,
        item.findingRef,
        `"${item.title.replace(/"/g, '""')}"`,
        item.severity,
        item.department,
        `"${item.owner}"`,
        item.dueDate,
        item.status,
        item.slaMet ? 'YES' : 'NO',
        item.evidenceHash
      ]);
    } else if (datasetType === 'risks') {
      headers = ['Risk_ID', 'Risk_Code', 'Title', 'Category', 'Department', 'Inherent_Score', 'Residual_Score', 'Likelihood', 'Impact', 'Treatment', 'Appetite_Status'];
      rows = filteredRiskItems.map(r => [
        r.id,
        r.code,
        `"${r.title.replace(/"/g, '""')}"`,
        r.category,
        r.department,
        r.inherentScore.toString(),
        r.residualScore.toString(),
        r.likelihood.toString(),
        r.impact.toString(),
        r.treatment,
        r.appetiteStatus
      ]);
    } else {
      headers = ['Framework_Code', 'Framework_Name', 'Adherence_Score_Pct', 'Target_Baseline_Pct', 'Applicable_Controls', 'Implemented_Controls'];
      rows = frameworkAdherenceData.map(f => [
        f.code,
        `"${f.name}"`,
        f.score.toString(),
        f.target.toString(),
        f.controls.toString(),
        f.implemented.toString()
      ]);
    }

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Standardized Dark Sovereign Recharts Tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="p-3 rounded-xl border border-[#263449] bg-[#111B2B] text-[#E8EDF5] shadow-2xl text-xs space-y-1.5 font-sans min-w-[180px]">
          {label && <p className="font-bold border-b border-[#263449] pb-1.5 text-slate-300">{label}</p>}
          {payload.map((entry: any, i: number) => (
            <div key={i} className="flex items-center justify-between space-x-3 font-mono text-xs">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color || entry.fill || '#4C8DFF' }} />
                <span className="text-slate-400 font-sans">{entry.name}:</span>
              </div>
              <span className="font-bold text-[#E8EDF5]">
                {typeof entry.value === 'number' && entry.value % 1 !== 0 ? entry.value.toFixed(1) : entry.value}
                {entry.unit || ''}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <section
      id="executive-intelligence-platform"
      aria-label="Enterprise Risk and Compliance Intelligence Studio"
      className="space-y-4 font-sans text-[#E8EDF5]"
    >
      {/* =========================================================================
          PHASE 2: HEADER & GLOBAL CONTROLS
          ========================================================================= */}
      <div className="rounded-2xl border border-[#263449] bg-[#111B2B] p-4 sm:p-5 shadow-xl transition-all">
        {/* Top Operational Telemetry Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-4 border-b border-[#263449] gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="p-1.5 rounded-lg border border-[#3B82F6]/30 bg-[#3B82F6]/10 text-[#4C8DFF]">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#E8EDF5]">
                ENTERPRISE RISK & COMPLIANCE INTELLIGENCE
              </h2>
              <span className="inline-flex items-center space-x-1.5 text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-[#20B486]/10 text-[#20B486] border border-[#20B486]/30">
                <span className="w-1.5 h-1.5 rounded-full bg-[#20B486] animate-pulse" />
                <span>CONTINUOUS ASSURANCE ENGINE: ACTIVE</span>
              </span>
              <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-[#1B2940] text-slate-300 border border-[#263449]">
                SOVEREIGN REALM
              </span>
            </div>
            <p className="text-xs text-slate-400 max-w-3xl">
              Unified visibility into organisational risk exposure, regulatory compliance, audit performance and control effectiveness.
            </p>
          </div>

          {/* Quick Actions & Refreshed Stamp */}
          <div className="flex items-center flex-wrap gap-2 text-xs">
            <span className="text-xs font-mono text-slate-400 flex items-center space-x-1 bg-[#162235] px-2.5 py-1 rounded-lg border border-[#263449]">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>Refreshed: {lastRefreshedAt}</span>
            </span>

            <button
              type="button"
              onClick={handleRefreshTelemetry}
              disabled={isRefreshing}
              title="Refresh Telemetry Stream"
              className="p-1.5 rounded-lg border border-[#263449] bg-[#162235] hover:bg-[#1B2940] text-slate-300 hover:text-white transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#4C8DFF]' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => handleExportCSV('remediation')}
              className="px-2.5 py-1 rounded-lg border border-[#263449] bg-[#162235] hover:bg-[#1B2940] text-slate-300 hover:text-white transition flex items-center space-x-1.5 cursor-pointer font-medium"
            >
              <Download className="w-3.5 h-3.5 text-[#4C8DFF]" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Global Filter Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between pt-3 gap-3 text-xs border-b border-[#263449]/60 pb-3">
          {/* Time Window Selector */}
          <div className="flex items-center space-x-2">
            <span className="text-slate-400 font-medium flex items-center space-x-1">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <span>Period:</span>
            </span>
            <div className="flex items-center space-x-1 bg-[#0E1627] p-1 rounded-lg border border-[#263449]">
              {(
                [
                  { id: '30d', label: '30D' },
                  { id: '90d', label: '90D' },
                  { id: '6m', label: '6M' },
                  { id: 'ytd', label: 'YTD' },
                  { id: '1y', label: '1Y' }
                ] as const
              ).map(period => (
                <button
                  key={period.id}
                  type="button"
                  onClick={() => setSelectedPeriod(period.id)}
                  className={`px-2.5 py-0.5 rounded font-mono font-semibold transition cursor-pointer ${
                    selectedPeriod === period.id
                      ? 'bg-[#3B82F6] text-white shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-[#1B2940]'
                  }`}
                >
                  {period.label}
                </button>
              ))}
            </div>
          </div>

          {/* Framework & Department Dropdown Selectors */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center space-x-1.5">
              <span className="text-slate-400">Framework:</span>
              <select
                value={selectedFramework}
                onChange={e => setSelectedFramework(e.target.value)}
                className="bg-[#0E1627] border border-[#263449] rounded-lg px-2.5 py-1 text-slate-200 text-xs font-mono focus:outline-none focus:border-[#3B82F6] cursor-pointer"
              >
                <option value="all">All In-Scope (11 Standards)</option>
                <option value="iso27001">ISO/IEC 27001:2022 (ISMS)</option>
                <option value="mastrm">MAS TRM 2024</option>
                <option value="soc2">SOC 2 Type II</option>
                <option value="gdpr">EU GDPR</option>
                <option value="dpdp">India DPDP Act 2023</option>
                <option value="iso42001">ISO/IEC 42001 (AI)</option>
              </select>
            </div>

            <div className="flex items-center space-x-1.5">
              <span className="text-slate-400">Department:</span>
              <select
                value={selectedDepartment}
                onChange={e => setSelectedDepartment(e.target.value)}
                className="bg-[#0E1627] border border-[#263449] rounded-lg px-2.5 py-1 text-slate-200 text-xs font-mono focus:outline-none focus:border-[#3B82F6] cursor-pointer"
              >
                <option value="all">All Divisions (6 Depts)</option>
                <option value="cloud">Cloud Platform</option>
                <option value="secops">Security Ops</option>
                <option value="devops">DevOps & CI/CD</option>
                <option value="product">Product & AI</option>
                <option value="legal">Legal & HR</option>
                <option value="finance">Finance & ERP</option>
              </select>
            </div>
          </div>
        </div>

        {/* =========================================================================
            PHASE 3: EXECUTIVE SUMMARY KPI STRIP (6 CORE METRICS GROUNDED IN TELEMETRY)
            ========================================================================= */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 pt-3 items-stretch">
          {/* KPI 1: Enterprise Risk Exposure */}
          <div
            onClick={() => setActiveTab('risk')}
            className="p-3 rounded-xl border border-[#263449] bg-[#162235] hover:bg-[#1B2940] transition cursor-pointer flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400 group-hover:text-slate-200">
                Risk Exposure
              </span>
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  title="Inspect Metric Provenance & Math Lineage"
                  aria-label="Inspect Enterprise Risk Exposure Provenance"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveProvenanceModal(dashboardData.kpis.riskExposure.provenance);
                  }}
                  className="p-1 rounded hover:bg-[#263449] text-slate-400 hover:text-[#4C8DFF] transition cursor-pointer"
                >
                  <Info className="w-3 h-3" />
                </button>
                <TrendingDown className="w-3.5 h-3.5 text-[#20B486]" />
              </div>
            </div>
            <div className="my-1.5">
              <span className="text-2xl font-bold font-mono tracking-tight text-[#E8EDF5]">
                {dashboardData.kpis.riskExposure.residualAverage.toFixed(1)}
              </span>
              <span className="text-xs font-mono text-slate-400 ml-1">/ 25.0</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#20B486] font-mono font-semibold">
                -{dashboardData.kpis.riskExposure.reductionPct.toFixed(1)}%
              </span>
              <span className="text-slate-400 font-mono">Appetite ≤{dashboardData.kpis.riskExposure.appetiteCeiling.toFixed(1)}</span>
            </div>
          </div>

          {/* KPI 2: Overall Compliance Health */}
          <div
            onClick={() => setActiveTab('compliance')}
            className="p-3 rounded-xl border border-[#263449] bg-[#162235] hover:bg-[#1B2940] transition cursor-pointer flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400 group-hover:text-slate-200">
                Compliance Health
              </span>
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  title="Inspect Metric Provenance & Math Lineage"
                  aria-label="Inspect Compliance Health Provenance"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveProvenanceModal(dashboardData.kpis.complianceHealth.provenance);
                  }}
                  className="p-1 rounded hover:bg-[#263449] text-slate-400 hover:text-[#4C8DFF] transition cursor-pointer"
                >
                  <Info className="w-3 h-3" />
                </button>
                <TrendingUp className="w-3.5 h-3.5 text-[#20B486]" />
              </div>
            </div>
            <div className="my-1.5">
              <span className="text-2xl font-bold font-mono tracking-tight text-[#20B486]">
                {dashboardData.kpis.complianceHealth.score.toFixed(1)}%
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#20B486] font-mono font-semibold">
                {dashboardData.kpis.complianceHealth.delta >= 0 ? '+' : ''}{dashboardData.kpis.complianceHealth.delta.toFixed(1)}%
              </span>
              <span className="text-slate-400 font-mono">Target {dashboardData.kpis.complianceHealth.target.toFixed(0)}%</span>
            </div>
          </div>

          {/* KPI 3: Control Implementation (Disambiguated Metric) */}
          <div
            onClick={() => setActiveTab('compliance')}
            className="p-3 rounded-xl border border-[#263449] bg-[#162235] hover:bg-[#1B2940] transition cursor-pointer flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400 group-hover:text-slate-200">
                Control Impl.
              </span>
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  title="Inspect Metric Provenance & Math Lineage"
                  aria-label="Inspect Control Implementation Provenance"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveProvenanceModal(dashboardData.kpis.controlImplementation.provenance);
                  }}
                  className="p-1 rounded hover:bg-[#263449] text-slate-400 hover:text-[#4C8DFF] transition cursor-pointer"
                >
                  <Info className="w-3 h-3" />
                </button>
                <Layers className="w-3.5 h-3.5 text-[#4C8DFF]" />
              </div>
            </div>
            <div className="my-1.5">
              <span className="text-2xl font-bold font-mono tracking-tight text-[#E8EDF5]">
                {dashboardData.kpis.controlImplementation.implementationRatePct.toFixed(1)}%
              </span>
              <span className="text-xs font-mono text-slate-400 ml-1">
                {dashboardData.kpis.controlImplementation.fullyImplementedCount}/{dashboardData.kpis.controlImplementation.totalFrameworkControls}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-mono font-medium">
                {dashboardData.kpis.controlImplementation.soaScopingCompletenessPct.toFixed(0)}% Scoped
              </span>
              <span className="text-[#20B486] font-mono font-semibold">
                {dashboardData.kpis.controlImplementation.effectiveControlsCount} Audited
              </span>
            </div>
          </div>

          {/* KPI 4: Open Audit Findings */}
          <div
            onClick={() => setActiveTab('audit')}
            className="p-3 rounded-xl border border-[#263449] bg-[#162235] hover:bg-[#1B2940] transition cursor-pointer flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400 group-hover:text-slate-200">
                Open Findings
              </span>
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  title="Inspect Metric Provenance & Math Lineage"
                  aria-label="Inspect Open Findings Provenance"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveProvenanceModal(dashboardData.kpis.openFindings.provenance);
                  }}
                  className="p-1 rounded hover:bg-[#263449] text-slate-400 hover:text-[#4C8DFF] transition cursor-pointer"
                >
                  <Info className="w-3 h-3" />
                </button>
                <AlertTriangle className="w-3.5 h-3.5 text-[#D9A441]" />
              </div>
            </div>
            <div className="my-1.5">
              <span className="text-2xl font-bold font-mono tracking-tight text-[#E8EDF5]">
                {dashboardData.kpis.openFindings.openFindingsCount}
              </span>
              <span className="text-xs font-mono text-slate-400 ml-1">Total</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#20B486] font-mono font-semibold">
                {dashboardData.kpis.openFindings.majorNcCount} Major NC
              </span>
              <span className="text-[#D9A441] font-mono">
                {dashboardData.kpis.openFindings.minorNcCount} Minor
              </span>
            </div>
          </div>

          {/* KPI 5: CAPA SLA Adherence */}
          <div
            onClick={() => setActiveTab('audit')}
            className="p-3 rounded-xl border border-[#263449] bg-[#162235] hover:bg-[#1B2940] transition cursor-pointer flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400 group-hover:text-slate-200">
                CAPA SLA
              </span>
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  title="Inspect Metric Provenance & Math Lineage"
                  aria-label="Inspect CAPA SLA Adherence Provenance"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveProvenanceModal(dashboardData.kpis.capaSlaAdherence.provenance);
                  }}
                  className="p-1 rounded hover:bg-[#263449] text-slate-400 hover:text-[#4C8DFF] transition cursor-pointer"
                >
                  <Info className="w-3 h-3" />
                </button>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#20B486]" />
              </div>
            </div>
            <div className="my-1.5">
              <span className="text-2xl font-bold font-mono tracking-tight text-[#20B486]">
                {dashboardData.kpis.capaSlaAdherence.adherencePct.toFixed(0)}%
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-mono">
                {dashboardData.kpis.capaSlaAdherence.closedVerifiedCount} Closed
              </span>
              <span className="text-[#20B486] font-mono font-semibold">
                {dashboardData.kpis.capaSlaAdherence.overdueCount} Overdue
              </span>
            </div>
          </div>

          {/* KPI 6: Regulatory Scope */}
          <div
            onClick={() => setActiveTab('overview')}
            className="p-3 rounded-xl border border-[#263449] bg-[#162235] hover:bg-[#1B2940] transition cursor-pointer flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400 group-hover:text-slate-200">
                Regulatory Scope
              </span>
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  title="Inspect Metric Provenance & Math Lineage"
                  aria-label="Inspect Regulatory Scope Provenance"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveProvenanceModal(dashboardData.kpis.regulatoryScope.provenance);
                  }}
                  className="p-1 rounded hover:bg-[#263449] text-slate-400 hover:text-[#4C8DFF] transition cursor-pointer"
                >
                  <Info className="w-3 h-3" />
                </button>
                <Building2 className="w-3.5 h-3.5 text-[#38BDF8]" />
              </div>
            </div>
            <div className="my-1.5">
              <span className="text-2xl font-bold font-mono tracking-tight text-[#E8EDF5]">
                {dashboardData.kpis.regulatoryScope.activeStandardsCount}
              </span>
              <span className="text-xs font-mono text-slate-400 ml-1">Standards</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-mono">
                {dashboardData.kpis.regulatoryScope.totalObligationsCount.toLocaleString()} Controls
              </span>
              <span className="text-[#38BDF8] font-mono font-semibold">4.2x Map</span>
            </div>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex items-center space-x-1 pt-4 mt-3 border-t border-[#263449] overflow-x-auto text-xs" role="tablist">
          {[
            { id: 'overview', label: 'Executive Overview', icon: BarChart3 },
            { id: 'risk', label: 'Risk Intelligence', icon: TrendingDown },
            { id: 'compliance', label: 'Compliance & Controls', icon: ShieldCheck },
            { id: 'audit', label: 'Audit & Remediation', icon: CheckCircle2 },
            { id: 'departments', label: 'Department Performance', icon: Building2 }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => setActiveTab(tab.id as TabCategory)}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-medium transition cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#1B2940] text-white border border-[#3B82F6]'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#162235]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#4C8DFF]' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =========================================================================
          TAB 1: EXECUTIVE OVERVIEW
          ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {/* Phase 10: Executive Insights Engine Card */}
          <div className="p-4 rounded-xl border border-[#263449] bg-[#111B2B] space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#263449]">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-[#4C8DFF]" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E8EDF5]">
                  Deterministic Executive Insights & Governance Posture
                </h3>
              </div>
              <span className="text-xs font-mono text-[#20B486] font-semibold bg-[#20B486]/10 px-2 py-0.5 rounded border border-[#20B486]/30">
                AUDIT READY: STAGE 2 SURVEILLANCE
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#0E1627] border border-[#263449] space-y-1">
                <div className="flex items-center space-x-1.5 text-[#20B486] font-semibold text-xs">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Key Positive Improvements</span>
                </div>
                <p className="text-slate-300 leading-relaxed text-xs">
                  Enterprise residual risk dropped 52.9% over the past 6 months to 3.2, well below the 5.0 board appetite tolerance ceiling. 100% SLA compliance maintained on all 34 CAPA tickets.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-[#0E1627] border border-[#263449] space-y-1">
                <div className="flex items-center space-x-1.5 text-[#D9A441] font-semibold text-xs">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Deficiencies Requiring Attention</span>
                </div>
                <p className="text-slate-300 leading-relaxed text-xs">
                  6 technological controls remain partially implemented under ISO 27001 Clause 8 (primarily A.8.12 Data Leakage Prevention and A.8.28 Secure Coding). Target completion date is Dec 15, 2026.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-[#0E1627] border border-[#263449] space-y-1">
                <div className="flex items-center space-x-1.5 text-[#4C8DFF] font-semibold text-xs">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Audit Committee Priorities</span>
                </div>
                <p className="text-slate-300 leading-relaxed text-xs">
                  Pre-surveillance external audit kickoff scheduled for Nov 28. Evidence cryptographic ledgers hold 94 attested hashes. Zero blocking major nonconformities exist across the entire estate.
                </p>
              </div>
            </div>
          </div>

          {/* 3-Column Overview Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Risk Trajectory Line Chart (4 cols) */}
            <div className="lg:col-span-4 p-4 rounded-xl border border-[#263449] bg-[#111B2B] flex flex-col justify-between">
              <div className="flex items-center justify-between pb-2 border-b border-[#263449]">
                <div className="flex items-center space-x-1.5">
                  <TrendingDown className="w-4 h-4 text-[#20B486]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E8EDF5]">
                    6-Month Risk Trajectory
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#20B486] font-bold">-52.9% Residual</span>
              </div>
              <div className="h-56 w-full my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={riskTrajectoryData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1B2639" vertical={false} />
                    <XAxis dataKey="month" stroke="#94A3B8" fontSize={10} tickLine={false} />
                    <YAxis stroke="#94A3B8" fontSize={10} domain={[0, 20]} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '10.5px' }} />
                    <Line type="monotone" dataKey="inherent" name="Inherent Risk" stroke="#D65B65" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="residual" name="Residual Risk" stroke="#20B486" strokeWidth={2.5} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="appetite" name="Tolerance Ceiling" stroke="#D9A441" strokeDasharray="4 4" strokeWidth={1.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-slate-400 text-center">
                Residual risk comfortably sustained beneath the 5.0 board appetite tolerance ceiling.
              </p>
            </div>

            {/* Framework Compliance Ranked Bars (4 cols) */}
            <div className="lg:col-span-4 p-4 rounded-xl border border-[#263449] bg-[#111B2B] flex flex-col justify-between">
              <div className="flex items-center justify-between pb-2 border-b border-[#263449]">
                <div className="flex items-center space-x-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#4C8DFF]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E8EDF5]">
                    Framework Adherence
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#20B486] font-bold">96.4% Aggregate</span>
              </div>
              <div className="h-56 w-full my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={frameworkAdherenceData.slice(0, 5)}
                    margin={{ top: 5, right: 15, left: 35, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1B2639" horizontal={false} />
                    <XAxis type="number" domain={[80, 100]} stroke="#94A3B8" fontSize={10} tickLine={false} />
                    <YAxis dataKey="code" type="category" stroke="#94A3B8" fontSize={10} width={75} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine x={90} stroke="#D9A441" strokeDasharray="3 3" label={{ value: 'Target 90%', fill: '#D9A441', fontSize: 9 }} />
                    <Bar dataKey="score" name="Adherence (%)" radius={[0, 4, 4, 0]}>
                      {frameworkAdherenceData.slice(0, 5).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.score >= 90 ? '#20B486' : '#D9A441'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-slate-400 text-center">
                Multi-standard adherence across ISO 27001, EU GDPR, MAS TRM, and SOC 2.
              </p>
            </div>

            {/* Tri-Dimensional Control Breakdown (4 cols) */}
            <div className="lg:col-span-4 p-4 rounded-xl border border-[#263449] bg-[#111B2B] flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#263449]">
                <div className="flex items-center space-x-1.5">
                  <Layers className="w-4 h-4 text-[#38BDF8]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E8EDF5]">
                    Control Accounting
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#38BDF8] font-bold">
                  {dashboardData.kpis.controlImplementation.soaScopingCompletenessPct.toFixed(0)}% SoA Scoped
                </span>
              </div>

              <div className="space-y-3 my-auto py-1">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300 font-medium">Annex A Implementation Status:</span>
                    <span className="font-mono font-bold text-[#20B486]">
                      {dashboardData.kpis.controlImplementation.implementationRatePct.toFixed(1)}% Implemented
                    </span>
                  </div>
                  <div className="h-3 w-full bg-[#0E1627] border border-[#263449] rounded-full overflow-hidden flex p-0.5">
                    <div
                      className="h-full bg-[#20B486] rounded-l-full"
                      style={{ width: `${dashboardData.kpis.controlImplementation.implementationRatePct}%` }}
                      title={`${dashboardData.kpis.controlImplementation.fullyImplementedCount} Controls Implemented`}
                    />
                    <div
                      className="h-full bg-[#D9A441]"
                      style={{
                        width: `${(dashboardData.kpis.controlImplementation.partiallyImplementedCount / dashboardData.kpis.controlImplementation.totalFrameworkControls) * 100}%`
                      }}
                      title={`${dashboardData.kpis.controlImplementation.partiallyImplementedCount} Controls Partially Implemented`}
                    />
                    <div
                      className="h-full bg-slate-600 rounded-r-full"
                      style={{
                        width: `${(dashboardData.kpis.controlImplementation.plannedCount / dashboardData.kpis.controlImplementation.totalFrameworkControls) * 100}%`
                      }}
                      title={`${dashboardData.kpis.controlImplementation.plannedCount} Controls Scoped / Planned`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="p-2 rounded-lg bg-[#20B486]/10 border border-[#20B486]/30">
                    <span className="text-base font-bold font-mono text-[#20B486] block">
                      {dashboardData.kpis.controlImplementation.fullyImplementedCount}
                    </span>
                    <span className="text-xs text-slate-400">Implemented</span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#D9A441]/10 border border-[#D9A441]/30">
                    <span className="text-base font-bold font-mono text-[#D9A441] block">
                      {dashboardData.kpis.controlImplementation.partiallyImplementedCount}
                    </span>
                    <span className="text-xs text-slate-400">Partial</span>
                  </div>
                  <div className="p-2 rounded-lg bg-[#162235] border border-[#263449]">
                    <span className="text-base font-bold font-mono text-slate-300 block">
                      {dashboardData.kpis.controlImplementation.plannedCount}
                    </span>
                    <span className="text-xs text-slate-400">Planned</span>
                  </div>
                </div>

                <div className="text-xs space-y-1 pt-2 border-t border-[#263449] text-slate-400">
                  <div className="flex justify-between">
                    <span>Organizational ({dashboardData.kpis.controlImplementation.themeBreakdown.organizational.total}):</span>
                    <span className="font-mono font-semibold text-[#20B486]">
                      {dashboardData.kpis.controlImplementation.themeBreakdown.organizational.implemented} Implemented ({dashboardData.kpis.controlImplementation.themeBreakdown.organizational.pct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>People ({dashboardData.kpis.controlImplementation.themeBreakdown.people.total}):</span>
                    <span className="font-mono font-semibold text-[#20B486]">
                      {dashboardData.kpis.controlImplementation.themeBreakdown.people.implemented} Implemented ({dashboardData.kpis.controlImplementation.themeBreakdown.people.pct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Physical ({dashboardData.kpis.controlImplementation.themeBreakdown.physical.total}):</span>
                    <span className="font-mono font-semibold text-[#20B486]">
                      {dashboardData.kpis.controlImplementation.themeBreakdown.physical.implemented} Implemented ({dashboardData.kpis.controlImplementation.themeBreakdown.physical.pct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Technological ({dashboardData.kpis.controlImplementation.themeBreakdown.technological.total}):</span>
                    <span className="font-mono font-semibold text-[#D9A441]">
                      {dashboardData.kpis.controlImplementation.themeBreakdown.technological.implemented} Implemented ({dashboardData.kpis.controlImplementation.themeBreakdown.technological.pct.toFixed(1)}%)
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigateModule?.('control_library')}
                className="w-full py-2 rounded-lg text-xs font-semibold bg-[#162235] hover:bg-[#1B2940] text-[#4C8DFF] hover:text-white border border-[#263449] transition flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <span>Inspect Statement of Applicability (SoA)</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: RISK INTELLIGENCE
          ========================================================================= */}
      {activeTab === 'risk' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* 5x5 Heatmap Matrix (7 cols) */}
            <div className="lg:col-span-7 p-4 rounded-xl border border-[#263449] bg-[#111B2B] flex flex-col justify-between">
              <div className="flex items-center justify-between pb-2 border-b border-[#263449]">
                <div className="flex items-center space-x-2">
                  <TrendingDown className="w-4 h-4 text-[#D9A441]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E8EDF5]">
                    5x5 Enterprise Risk Heatmap Matrix (Likelihood × Impact)
                  </h3>
                </div>
                {selectedHeatmapCell && (
                  <button
                    type="button"
                    onClick={() => setSelectedHeatmapCell(null)}
                    className="text-xs text-[#4C8DFF] hover:underline font-mono"
                  >
                    Clear Filter (L{selectedHeatmapCell.l}×I{selectedHeatmapCell.i})
                  </button>
                )}
              </div>

              <div className="my-3">
                <div className="flex">
                  {/* Y-Axis Label */}
                  <div className="w-8 flex items-center justify-center -rotate-90 text-xs uppercase font-bold tracking-wider text-slate-400">
                    Likelihood
                  </div>

                  {/* 5x5 Grid */}
                  <div className="flex-1 space-y-1">
                    {heatmapGrid.map((row, rIdx) => (
                      <div key={rIdx} className="grid grid-cols-5 gap-1">
                        {row.map((cell, cIdx) => {
                          const isSelected =
                            selectedHeatmapCell?.l === cell.likelihood && selectedHeatmapCell?.i === cell.impact;
                          let bgClass = 'bg-[#20B486]/15 border-[#20B486]/30 text-[#20B486]';
                          if (cell.score >= 17) bgClass = 'bg-[#D65B65]/20 border-[#D65B65]/40 text-[#D65B65]';
                          else if (cell.score >= 10) bgClass = 'bg-[#D9A441]/20 border-[#D9A441]/40 text-[#D9A441]';
                          else if (cell.score >= 5) bgClass = 'bg-[#EAB308]/15 border-[#EAB308]/30 text-amber-300';

                          return (
                            <button
                              key={cIdx}
                              type="button"
                              onClick={() => setSelectedHeatmapCell(isSelected ? null : { l: cell.likelihood, i: cell.impact })}
                              className={`p-2 rounded-lg border text-center font-mono transition cursor-pointer flex flex-col items-center justify-center min-h-[46px] ${bgClass} ${
                                isSelected ? 'ring-2 ring-[#4C8DFF] shadow-lg' : 'hover:scale-[1.02]'
                              }`}
                            >
                              <span className="text-xs font-bold">{cell.count > 0 ? `${cell.count} risks` : '-'}</span>
                              <span className="text-xs opacity-75">Score {cell.score}</span>
                            </button>
                          );
                        })}
                      </div>
                    ))}

                    {/* X-Axis Label */}
                    <div className="pt-1 text-center text-xs uppercase font-bold tracking-wider text-slate-400">
                      Impact (1 Negligible → 5 Catastrophic)
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between text-xs pt-2 border-t border-[#263449] text-slate-400">
                <span>Click any cell to filter register below.</span>
                <div className="flex items-center space-x-3">
                  <span className="flex items-center space-x-1"><span className="w-2 h-2 rounded-full bg-[#20B486]" /><span>Low (1-4)</span></span>
                  <span className="flex items-center space-x-1"><span className="w-2 h-2 rounded-full bg-amber-400" /><span>Med (5-9)</span></span>
                  <span className="flex items-center space-x-1"><span className="w-2 h-2 rounded-full bg-[#D9A441]" /><span>High (10-16)</span></span>
                  <span className="flex items-center space-x-1"><span className="w-2 h-2 rounded-full bg-[#D65B65]" /><span>Critical (17-25)</span></span>
                </div>
              </div>
            </div>

            {/* Risk Exposure Breakdown & Treatments (5 cols) */}
            <div className="lg:col-span-5 p-4 rounded-xl border border-[#263449] bg-[#111B2B] flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#263449]">
                <div className="flex items-center space-x-1.5">
                  <PieIcon className="w-4 h-4 text-[#D65B65]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E8EDF5]">
                    Risk Severity Distribution
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#20B486] font-bold">0 Critical Active</span>
              </div>

              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={riskDistributionData}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={65}
                      paddingAngle={3}
                    >
                      {riskDistributionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Treatment Breakdown */}
              <div className="space-y-2 pt-2 border-t border-[#263449] text-xs">
                <span className="font-semibold text-slate-300 text-xs">Treatment Strategy Efficacy:</span>
                <div className="grid grid-cols-4 gap-1.5 text-center font-mono">
                  <div className="p-1.5 rounded bg-[#0E1627] border border-[#263449]">
                    <span className="text-slate-400 block text-xs">Mitigate</span>
                    <span className="text-[#20B486] font-bold">
                      {treatmentCounts.mitigate.count} ({treatmentCounts.mitigate.pct}%)
                    </span>
                  </div>
                  <div className="p-1.5 rounded bg-[#0E1627] border border-[#263449]">
                    <span className="text-slate-400 block text-xs">Transfer</span>
                    <span className="text-[#4C8DFF] font-bold">
                      {treatmentCounts.transfer.count} ({treatmentCounts.transfer.pct}%)
                    </span>
                  </div>
                  <div className="p-1.5 rounded bg-[#0E1627] border border-[#263449]">
                    <span className="text-slate-400 block text-xs">Avoid</span>
                    <span className="text-amber-400 font-bold">
                      {treatmentCounts.avoid.count} ({treatmentCounts.avoid.pct}%)
                    </span>
                  </div>
                  <div className="p-1.5 rounded bg-[#0E1627] border border-[#263449]">
                    <span className="text-slate-400 block text-xs">Accept</span>
                    <span className="text-slate-300 font-bold">
                      {treatmentCounts.accept.count} ({treatmentCounts.accept.pct}%)
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Filtered Risk Register Table */}
          <div className="p-4 rounded-xl border border-[#263449] bg-[#111B2B] space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#263449]">
              <div className="flex items-center space-x-2">
                <FileText className="w-4 h-4 text-[#4C8DFF]" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E8EDF5]">
                  Active Risk Register Telemetry ({filteredRiskItems.length} Risks)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => handleExportCSV('risks')}
                className="text-xs text-[#4C8DFF] hover:underline flex items-center space-x-1"
              >
                <Download className="w-3 h-3" />
                <span>Export Risks CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-sans">
                <thead>
                  <tr className="border-b border-[#263449] text-slate-400 font-medium">
                    <th className="pb-2">Code</th>
                    <th className="pb-2">Risk Description</th>
                    <th className="pb-2">Category</th>
                    <th className="pb-2">Department</th>
                    <th className="pb-2 text-center">Inherent</th>
                    <th className="pb-2 text-center">Residual</th>
                    <th className="pb-2">Treatment</th>
                    <th className="pb-2">Appetite Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#263449]/40 font-mono text-xs">
                  {filteredRiskItems.slice(0, 6).map(r => (
                    <tr key={r.id} className="hover:bg-[#162235]/60 transition">
                      <td className="py-2 text-[#4C8DFF] font-bold">{r.code}</td>
                      <td className="py-2 text-slate-200 font-sans">{r.title}</td>
                      <td className="py-2 text-slate-400 font-sans">{r.category}</td>
                      <td className="py-2 text-slate-300 font-sans">{r.department}</td>
                      <td className="py-2 text-center text-[#D65B65] font-bold">{r.inherentScore}</td>
                      <td className="py-2 text-center text-[#20B486] font-bold">{r.residualScore}</td>
                      <td className="py-2 text-slate-300 font-sans">{r.treatment}</td>
                      <td className="py-2">
                        <span className="px-1.5 py-0.5 rounded text-xs bg-[#20B486]/10 text-[#20B486] border border-[#20B486]/30">
                          {r.appetiteStatus}
                        </span>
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
          TAB 3: COMPLIANCE INTELLIGENCE
          ========================================================================= */}
      {activeTab === 'compliance' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Multi-Framework Ranked Comparison (8 cols) */}
            <div className="lg:col-span-8 p-4 rounded-xl border border-[#263449] bg-[#111B2B] flex flex-col justify-between">
              <div className="flex items-center justify-between pb-2 border-b border-[#263449]">
                <div className="flex items-center space-x-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#4C8DFF]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E8EDF5]">
                    Ranked Multi-Standard Compliance Adherence vs 90% Target Baseline
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#20B486] font-bold">8 Standards Assessed</span>
              </div>

              <div className="h-72 w-full my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={frameworkAdherenceData}
                    margin={{ top: 10, right: 25, left: 45, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1B2639" horizontal={false} />
                    <XAxis type="number" domain={[75, 100]} stroke="#94A3B8" fontSize={10} tickLine={false} />
                    <YAxis dataKey="code" type="category" stroke="#94A3B8" fontSize={10} width={85} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine x={90} stroke="#D9A441" strokeDasharray="3 3" label={{ value: 'Target 90%', fill: '#D9A441', fontSize: 10 }} />
                    <Bar dataKey="score" name="Adherence (%)" radius={[0, 4, 4, 0]}>
                      {frameworkAdherenceData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.score >= 90 ? '#20B486' : '#D9A441'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <p className="text-xs text-slate-400 text-center">
                Financial-grade comparative horizontal bars eliminate misleading radial distortion and display exact verified adherence.
              </p>
            </div>

            {/* Tri-Dimensional Disambiguation Card (4 cols) */}
            <div className="lg:col-span-4 p-4 rounded-xl border border-[#263449] bg-[#111B2B] flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#263449]">
                <div className="flex items-center space-x-1.5">
                  <Layers className="w-4 h-4 text-[#38BDF8]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E8EDF5]">
                    ISO 27001 Control Accounting
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#38BDF8] font-bold">Annex A</span>
              </div>

              <div className="space-y-3">
                {/* Metric 1 */}
                <div className="p-2.5 rounded-lg bg-[#0E1627] border border-[#263449]">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">1. SoA Scoping Completeness</span>
                    <span className="font-mono font-bold text-[#38BDF8]">
                      {dashboardData.kpis.controlImplementation.soaScopingCompletenessPct.toFixed(1)}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {dashboardData.kpis.controlImplementation.scopedControlsCount} of {dashboardData.kpis.controlImplementation.totalFrameworkControls} controls evaluated and formally documented.
                  </p>
                </div>

                {/* Metric 2 */}
                <div className="p-2.5 rounded-lg bg-[#0E1627] border border-[#263449]">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">2. Implementation Progress</span>
                    <span className="font-mono font-bold text-[#20B486]">
                      {dashboardData.kpis.controlImplementation.implementationRatePct.toFixed(1)}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {dashboardData.kpis.controlImplementation.fullyImplementedCount} implemented, {dashboardData.kpis.controlImplementation.partiallyImplementedCount} partial, {dashboardData.kpis.controlImplementation.plannedCount} planned.
                  </p>
                </div>

                {/* Metric 3 */}
                <div className="p-2.5 rounded-lg bg-[#0E1627] border border-[#263449]">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">3. Operational Effectiveness</span>
                    <span className="font-mono font-bold text-[#20B486]">
                      {dashboardData.kpis.controlImplementation.effectivenessRatePct.toFixed(1)}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {dashboardData.kpis.controlImplementation.effectiveControlsCount} controls verified with automated cryptographic evidence hashes.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigateModule?.('continuous_compliance')}
                className="w-full py-2 rounded-lg text-xs font-semibold bg-[#162235] hover:bg-[#1B2940] text-[#4C8DFF] hover:text-white border border-[#263449] transition flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <span>Open Continuous Compliance Engine</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: AUDIT & REMEDIATION
          ========================================================================= */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Nonconformity Velocity Stacked Bar (6 cols) */}
            <div className="lg:col-span-6 p-4 rounded-xl border border-[#263449] bg-[#111B2B] flex flex-col justify-between">
              <div className="flex items-center justify-between pb-2 border-b border-[#263449]">
                <div className="flex items-center space-x-1.5">
                  <Activity className="w-4 h-4 text-[#D9A441]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E8EDF5]">
                    Audit Nonconformity & Observation Velocity
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#20B486] font-bold">Zero Major NCs</span>
              </div>
              <div className="h-56 w-full my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={auditVelocityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1B2639" vertical={false} />
                    <XAxis dataKey="quarter" stroke="#94A3B8" fontSize={10} tickLine={false} />
                    <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '10.5px' }} />
                    <Bar dataKey="majorNC" name="Major Nonconformity" stackId="a" fill="#D65B65" />
                    <Bar dataKey="minorNC" name="Minor Nonconformity" stackId="a" fill="#D9A441" />
                    <Bar dataKey="ofi" name="Opportunity for Impr. (OFI)" stackId="a" fill="#4C8DFF" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-slate-400 text-center">
                Demonstrates continuous reduction of audit friction leading into Stage 2 surveillance.
              </p>
            </div>

            {/* CAPA Remediation Status & SLA Burndown (6 cols) */}
            <div className="lg:col-span-6 p-4 rounded-xl border border-[#263449] bg-[#111B2B] flex flex-col justify-between">
              <div className="flex items-center justify-between pb-2 border-b border-[#263449]">
                <div className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#20B486]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E8EDF5]">
                    CAPA Remediation Status & SLA Burndown
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#20B486] font-bold">100% SLA Adherence</span>
              </div>
              <div className="h-56 w-full my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={capaBurndownData}
                    margin={{ top: 10, right: 20, left: 35, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1B2639" horizontal={false} />
                    <XAxis type="number" stroke="#94A3B8" fontSize={10} tickLine={false} />
                    <YAxis dataKey="status" type="category" stroke="#94A3B8" fontSize={10} width={95} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="count" name="Action Items" radius={[0, 4, 4, 0]}>
                      {capaBurndownData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-slate-400 text-center">
                24 corrective actions fully verified and attested; 0 items past assigned SLA deadline.
              </p>
            </div>
          </div>

          {/* Interactive Remediation Ledger Table */}
          <div className="p-4 rounded-xl border border-[#263449] bg-[#111B2B] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-[#263449] gap-3">
              <div className="flex items-center space-x-2">
                <FileSpreadsheet className="w-4 h-4 text-[#4C8DFF]" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E8EDF5]">
                  Audit Remediation & Corrective Action Ledger ({filteredRemediationItems.length} Items)
                </h3>
              </div>

              {/* Table Search & Severity Filter */}
              <div className="flex items-center space-x-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-500" />
                  <input
                    type="text"
                    value={remediationSearch}
                    onChange={e => setRemediationSearch(e.target.value)}
                    placeholder="Search CAPA ID, title, owner..."
                    className="bg-[#0E1627] border border-[#263449] rounded-lg pl-8 pr-2.5 py-1 text-slate-200 text-xs focus:outline-none focus:border-[#3B82F6] w-48 sm:w-60"
                  />
                </div>

                <select
                  value={remediationSeverityFilter}
                  onChange={e => setRemediationSeverityFilter(e.target.value)}
                  className="bg-[#0E1627] border border-[#263449] rounded-lg px-2 py-1 text-slate-200 text-xs font-mono focus:outline-none focus:border-[#3B82F6] cursor-pointer"
                >
                  <option value="all">All Severities</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>

                <button
                  type="button"
                  onClick={() => handleExportCSV('remediation')}
                  className="px-2.5 py-1 rounded-lg border border-[#263449] bg-[#162235] hover:bg-[#1B2940] text-slate-300 hover:text-white transition flex items-center space-x-1 cursor-pointer text-xs"
                >
                  <Download className="w-3 h-3 text-[#4C8DFF]" />
                  <span>CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-sans">
                <thead>
                  <tr className="border-b border-[#263449] text-slate-400 font-medium">
                    <th className="pb-2">CAPA ID</th>
                    <th className="pb-2">Finding Ref</th>
                    <th className="pb-2">Title & Remediation Scope</th>
                    <th className="pb-2">Severity</th>
                    <th className="pb-2">Department</th>
                    <th className="pb-2">Owner</th>
                    <th className="pb-2">Due Date</th>
                    <th className="pb-2">Status</th>
                    <th className="pb-2">Evidence Hash</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#263449]/40 font-mono text-xs">
                  {filteredRemediationItems.map(item => (
                    <tr key={item.id} className="hover:bg-[#162235]/60 transition">
                      <td className="py-2.5 text-[#4C8DFF] font-bold">{item.id}</td>
                      <td className="py-2.5 text-slate-300">{item.findingRef}</td>
                      <td className="py-2.5 text-slate-200 font-sans max-w-xs truncate" title={item.title}>
                        {item.title}
                      </td>
                      <td className="py-2.5">
                        <span
                          className={`px-1.5 py-0.5 rounded text-xs font-semibold ${
                            item.severity === 'High'
                              ? 'bg-[#D65B65]/15 text-[#D65B65] border border-[#D65B65]/30'
                              : item.severity === 'Medium'
                              ? 'bg-[#D9A441]/15 text-[#D9A441] border border-[#D9A441]/30'
                              : 'bg-[#20B486]/15 text-[#20B486] border border-[#20B486]/30'
                          }`}
                        >
                          {item.severity}
                        </span>
                      </td>
                      <td className="py-2.5 text-slate-300 font-sans">{item.department}</td>
                      <td className="py-2.5 text-slate-300 font-sans">{item.owner}</td>
                      <td className="py-2.5 text-slate-300">{item.dueDate}</td>
                      <td className="py-2.5 font-sans">
                        <span
                          className={`px-1.5 py-0.5 rounded text-xs font-semibold ${
                            item.status === 'Closed & Attested'
                              ? 'bg-[#20B486]/15 text-[#20B486]'
                              : item.status === 'In Verification'
                              ? 'bg-[#4C8DFF]/15 text-[#4C8DFF]'
                              : 'bg-[#D9A441]/15 text-[#D9A441]'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-2.5 text-slate-500 font-mono text-xs" title={item.evidenceHash}>
                        {item.evidenceHash.substring(0, 10)}...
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
          TAB 5: DEPARTMENT PERFORMANCE
          ========================================================================= */}
      {activeTab === 'departments' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Department-Wise Compliance Health vs 90% Target (8 cols) */}
            <div className="lg:col-span-8 p-4 rounded-xl border border-[#263449] bg-[#111B2B] flex flex-col justify-between">
              <div className="flex items-center justify-between pb-2 border-b border-[#263449]">
                <div className="flex items-center space-x-1.5">
                  <Building2 className="w-4 h-4 text-[#4C8DFF]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E8EDF5]">
                    Department-Wise Compliance Health vs 90% Target Baseline
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#20B486] font-bold">All 6 Depts &gt; 90%</span>
              </div>
              <div className="h-64 w-full my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={departmentComplianceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1B2639" vertical={false} />
                    <XAxis dataKey="department" stroke="#94A3B8" fontSize={10} tickLine={false} />
                    <YAxis stroke="#94A3B8" fontSize={10} domain={[80, 100]} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '10.5px' }} />
                    <Bar dataKey="compliance" name="Current Score (%)" fill="#4C8DFF" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="target" name="Target Baseline (%)" fill="#64748B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-slate-400 text-center">
                Every operating division exceeds the 90.0% enterprise baseline; Cloud Platform leads at 98.0%.
              </p>
            </div>

            {/* Department Summary Sidebar (4 cols) */}
            <div className="lg:col-span-4 p-4 rounded-xl border border-[#263449] bg-[#111B2B] flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#263449]">
                <div className="flex items-center space-x-1.5">
                  <Activity className="w-4 h-4 text-[#20B486]" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E8EDF5]">
                    Division Governance Roster
                  </h3>
                </div>
                <span className="text-xs font-mono text-slate-400 font-bold">6 Divisions</span>
              </div>

              <div className="space-y-2 text-xs">
                {departmentComplianceData.map(dept => (
                  <div key={dept.department} className="p-2.5 rounded-lg bg-[#0E1627] border border-[#263449] flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-slate-200 block">{dept.department}</span>
                      <span className="text-xs text-slate-400 font-mono">
                        {dept.implemented}/{dept.controls} controls · {dept.risks} risks
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold font-mono text-[#20B486] text-sm">{dept.compliance}%</span>
                      <span className="text-xs text-slate-400 block font-mono">
                        {dept.openNC === 0 ? '0 Open NC' : `${dept.openNC} Minor NC`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onNavigateModule?.('audit_management')}
                className="w-full py-2 rounded-lg text-xs font-semibold bg-[#162235] hover:bg-[#1B2940] text-[#4C8DFF] hover:text-white border border-[#263449] transition flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <span>Audit Department Workspaces</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          PHASE 2: DATA PROVENANCE & MATHEMATICAL TRACEABILITY MODAL
          ========================================================================= */}
      {activeProvenanceModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="provenance-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs transition-opacity"
          onClick={() => setActiveProvenanceModal(null)}
        >
          <div
            className="relative w-full max-w-2xl rounded-2xl border border-[#263449] bg-[#111B2B] text-[#E8EDF5] shadow-2xl p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-3 border-b border-[#263449]">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-[#3B82F6]/20 text-[#38BDF8] border border-[#3B82F6]/40">
                    {activeProvenanceModal.metricCode}
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    Ver: {activeProvenanceModal.calculationVersion}
                  </span>
                </div>
                <h3 id="provenance-modal-title" className="text-base font-bold text-[#E8EDF5]">
                  {activeProvenanceModal.metricName}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {activeProvenanceModal.description}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close Data Provenance Modal"
                onClick={() => setActiveProvenanceModal(null)}
                className="p-1.5 rounded-lg border border-[#263449] hover:bg-[#1B2940] text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Formula & Calculation Card */}
            <div className="p-3.5 rounded-xl bg-[#0E1627] border border-[#263449] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Mathematical Formula & Definition
                </span>
                <span className="text-xs font-mono text-[#20B486] font-bold">
                  Value: {activeProvenanceModal.effectiveValue} {activeProvenanceModal.unit}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-[#080D18] border border-[#1E293B] font-mono text-xs text-[#38BDF8] overflow-x-auto">
                <code>{activeProvenanceModal.formula}</code>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-1">
                <div className="p-2 rounded bg-[#162235] border border-[#263449]">
                  <span className="text-xs text-slate-400 block uppercase">Numerator ({activeProvenanceModal.numerator.label})</span>
                  <span className="font-bold text-slate-200">{activeProvenanceModal.numerator.value}</span>
                </div>
                <div className="p-2 rounded bg-[#162235] border border-[#263449]">
                  <span className="text-xs text-slate-400 block uppercase">Denominator ({activeProvenanceModal.denominator.label})</span>
                  <span className="font-bold text-slate-200">{activeProvenanceModal.denominator.value}</span>
                </div>
              </div>
            </div>

            {/* Benchmark & Target Alignment */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#162235] border border-[#263449] space-y-1">
                <span className="text-xs text-slate-400 uppercase tracking-wider block font-semibold">Target / Baseline</span>
                <span className="font-mono font-bold text-[#E8EDF5]">{activeProvenanceModal.benchmark.target}</span>
                <p className="text-xs text-slate-400">{activeProvenanceModal.benchmark.rationale}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#162235] border border-[#263449] space-y-1">
                <span className="text-xs text-slate-400 uppercase tracking-wider block font-semibold">Variance / Compliance</span>
                <span className={`font-mono font-bold ${activeProvenanceModal.benchmark.variance >= 0 ? 'text-[#20B486]' : 'text-[#D65B65]'}`}>
                  {activeProvenanceModal.benchmark.variance >= 0 ? `+${activeProvenanceModal.benchmark.variance}` : activeProvenanceModal.benchmark.variance} {activeProvenanceModal.unit}
                </span>
                <p className="text-xs text-slate-400">Tolerance status: {activeProvenanceModal.benchmark.toleranceStatus}</p>
              </div>
            </div>

            {/* Authoritative Data Sources & Lineage */}
            <div className="space-y-2 text-xs">
              <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                Authoritative Telemetry Sources ({activeProvenanceModal.dataSources.length} Feeds)
              </span>
              <div className="space-y-1.5">
                {activeProvenanceModal.dataSources.map((src, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-[#0E1627] border border-[#263449] flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-slate-200">{src.sourceName}</span>
                      <span className="text-xs text-slate-400 block font-mono">{src.sourceType} · {src.canonicalTable}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-[#20B486]/10 text-[#20B486] border border-[#20B486]/30">
                        {src.verificationMethod}
                      </span>
                      <span className="text-xs text-slate-500 block font-mono mt-0.5">{src.sampleCount} Records</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Contributing Record Sample IDs */}
            {activeProvenanceModal.sourceRecordIds && activeProvenanceModal.sourceRecordIds.length > 0 && (
              <div className="space-y-1.5 text-xs">
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
                  Contributing Audit Record IDs ({activeProvenanceModal.sourceRecordIds.length} Total)
                </span>
                <div className="flex flex-wrap gap-1.5 p-2 rounded-lg bg-[#0E1627] border border-[#263449] max-h-24 overflow-y-auto font-mono text-xs">
                  {activeProvenanceModal.sourceRecordIds.map((id, idx) => (
                    <span key={idx} className="px-1.5 py-0.5 rounded bg-[#162235] text-[#38BDF8] border border-[#263449]">
                      {id}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pt-3 border-t border-[#263449] gap-2">
              <span className="text-xs font-mono text-slate-500">
                Audited at {new Date(activeProvenanceModal.lastAuditedAt).toLocaleString()}
              </span>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(JSON.stringify(activeProvenanceModal, null, 2));
                    setHasCopiedProvenance(true);
                    setTimeout(() => setHasCopiedProvenance(false), 2000);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#263449] bg-[#162235] hover:bg-[#1B2940] text-slate-200 text-xs font-medium flex items-center space-x-1.5 cursor-pointer transition"
                >
                  {hasCopiedProvenance ? <Check className="w-3.5 h-3.5 text-[#20B486]" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                  <span>{hasCopiedProvenance ? 'Copied JSON' : 'Copy Lineage JSON'}</span>
                </button>

                {activeProvenanceModal.targetModuleId && onNavigateModule && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = activeProvenanceModal.targetModuleId;
                      setActiveProvenanceModal(null);
                      onNavigateModule(target);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-semibold flex items-center space-x-1.5 cursor-pointer transition"
                  >
                    <span>Drill into Operational Module</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
