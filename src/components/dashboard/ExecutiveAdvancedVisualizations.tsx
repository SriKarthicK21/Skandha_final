import React, { useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  BarChart,
  Bar,
  RadialBarChart,
  RadialBar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  PolarAngleAxis
} from 'recharts';
import {
  BarChart3,
  PieChart as PieIcon,
  TrendingUp,
  Activity,
  Layers,
  ShieldCheck,
  Building2,
  Calendar,
  Sparkles,
  ArrowUpRight
} from 'lucide-react';
import { useGRC } from '../../context/GRCContext';

interface ExecutiveAdvancedVisualizationsProps {
  onNavigateModule?: (moduleId: string) => void;
}

export const ExecutiveAdvancedVisualizations: React.FC<ExecutiveAdvancedVisualizationsProps> = ({
  onNavigateModule
}) => {
  const { theme, currentTenant } = useGRC();
  const isLight = theme === 'light';

  const [activeChartCategory, setActiveChartCategory] = useState<'all' | 'risk' | 'compliance' | 'audit'>('all');

  // 1. Risk Distribution (Donut Chart)
  const riskDistributionData = [
    { name: 'Critical (Score 17-25)', value: 0, color: '#FF5263' },
    { name: 'High (Score 10-16)', value: 2, color: '#F5B942' },
    { name: 'Medium (Score 5-9)', value: 4, color: '#EAB308' },
    { name: 'Low (Score 1-4)', value: 6, color: '#10D6A0' }
  ];

  // 2. Compliance Multi-Framework Performance (Radial Progress Chart)
  const complianceRadialData = [
    { name: 'ISO 27001:2022', score: 96, fill: '#873BFF' },
    { name: 'MAS TRM 2024', score: 94, fill: '#3B82F6' },
    { name: 'SOC 2 Type II', score: 92, fill: '#10D6A0' },
    { name: 'ISO 27701 Privacy', score: 90, fill: '#F5B942' },
    { name: 'ISO 42001 AI', score: 88, fill: '#EC4899' }
  ];

  // 3. 6-Month Risk Trends (Line Chart: Inherent vs Residual vs Appetite)
  const riskTrendData = [
    { month: 'Jun 2026', inherent: 18.5, residual: 6.8, appetite: 5.0 },
    { month: 'Jul 2026', inherent: 17.8, residual: 5.9, appetite: 5.0 },
    { month: 'Aug 2026', inherent: 18.0, residual: 5.2, appetite: 5.0 },
    { month: 'Sep 2026', inherent: 17.2, residual: 4.4, appetite: 5.0 },
    { month: 'Oct 2026', inherent: 16.8, residual: 3.8, appetite: 5.0 },
    { month: 'Nov 2026', inherent: 16.0, residual: 3.2, appetite: 5.0 }
  ];

  // 4. Audit Findings Stacked Bar (Major NC, Minor NC, OFI across Quarters)
  const auditFindingsData = [
    { quarter: 'Q4 2025', majorNC: 2, minorNC: 5, ofi: 8 },
    { quarter: 'Q1 2026', majorNC: 1, minorNC: 3, ofi: 7 },
    { quarter: 'Q2 2026', majorNC: 0, minorNC: 2, ofi: 5 },
    { quarter: 'Q3 2026', majorNC: 0, minorNC: 1, ofi: 4 }
  ];

  // 5. Corrective Action Status (Horizontal Bar Chart)
  const capaStatusData = [
    { status: 'Closed & Attested', count: 24, fill: '#10D6A0' },
    { status: 'In Verification', count: 6, fill: '#3B82F6' },
    { status: 'Active In-Progress', count: 4, fill: '#F5B942' },
    { status: 'Overdue SLA', count: 0, fill: '#FF5263' }
  ];

  // 6. Department-Wise Compliance Health (Comparative Bar Chart)
  const departmentComplianceData = [
    { department: 'Cloud Platform', compliance: 98, target: 90 },
    { department: 'DevOps & CI/CD', compliance: 95, target: 90 },
    { department: 'Product & AI', compliance: 92, target: 90 },
    { department: 'Security Ops', compliance: 97, target: 90 },
    { department: 'Legal & HR', compliance: 91, target: 90 },
    { department: 'Finance & ERP', compliance: 94, target: 90 }
  ];

  // Custom Dark Tooltip Formatter
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className={`p-2.5 rounded-xl border shadow-xl text-xs space-y-1 font-sans ${
          isLight ? 'bg-white border-slate-200 text-slate-800' : 'bg-[#0E1627] border-[#1E2B40] text-slate-200'
        }`}>
          {label && <p className="font-bold border-b border-slate-700/40 pb-1">{label}</p>}
          {payload.map((entry: any, i: number) => (
            <p key={i} className="flex items-center space-x-2 font-mono">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color || entry.fill || '#873BFF' }} />
              <span>{entry.name}:</span>
              <span className="font-bold">{entry.value}</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <section id="executive-advanced-visualizations-deck" className="space-y-4">
      <div className={`p-4 sm:p-5 rounded-2xl border transition-all ${
        isLight
          ? 'bg-white border-slate-200/90 shadow-2xs'
          : 'bg-[#0C1222] border-[#1B2639] shadow-md'
      }`}>
        {/* Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 gap-3">
          <div className="space-y-1">
            <div className="flex items-center space-x-2.5">
              <span className={`p-1.5 rounded-lg border ${
                isLight ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-[#8B5CF6]/15 border-[#8B5CF6]/30 text-[#A78BFA]'
              }`}>
                <BarChart3 className="w-4 h-4" />
              </span>
              <div className="flex items-center space-x-2">
                <h2 className="text-base sm:text-lg font-black tracking-tight text-[var(--skanda-text-heading)]">
                  ADVANCED GRC ANALYTICS & VISUALIZATIONS STUDIO
                </h2>
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                  isLight ? 'bg-indigo-50 text-indigo-700 border-indigo-300' : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                }`}>
                  RECHARTS 3.10
                </span>
              </div>
            </div>
            <p className="text-xs text-[var(--skanda-text-muted)]">
              Interactive multi-dimensional telemetry: Risk distributions, compliance velocity, audit nonconformities, and departmental benchmarks.
            </p>
          </div>

          {/* View Filter Buttons */}
          <div className="flex items-center space-x-1.5 text-xs">
            {[
              { id: 'all', label: 'All Analytics' },
              { id: 'risk', label: 'Risk Analytics' },
              { id: 'compliance', label: 'Compliance & Controls' },
              { id: 'audit', label: 'Audit & Remediation' }
            ].map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveChartCategory(cat.id as any)}
                className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                  activeChartCategory === cat.id
                    ? isLight
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-[#7C3AED] text-white shadow-xs'
                    : isLight
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    : 'bg-[#152035] hover:bg-[#1B2639] text-[#A7B0C0] hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* 7 Interactive Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 pt-4 items-stretch">
          {/* CHART 1: Risk Distribution (Donut Chart - 4 Cols) */}
          {(activeChartCategory === 'all' || activeChartCategory === 'risk') && (
            <div className="lg:col-span-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0E1627] flex flex-col justify-between">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center space-x-1.5">
                  <PieIcon className="w-4 h-4 text-rose-500" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--skanda-text-heading)]">
                    Risk Distribution
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 font-bold">0 Critical Active</span>
              </div>
              <div className="h-56 w-full my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={riskDistributionData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={3}
                    >
                      {riskDistributionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[11px] text-[var(--skanda-text-muted)] text-center">
                12 active register risks safely distributed within board appetite limits.
              </p>
            </div>
          )}

          {/* CHART 2: Compliance Multi-Framework Radial Progress (4 Cols) */}
          {(activeChartCategory === 'all' || activeChartCategory === 'compliance') && (
            <div className="lg:col-span-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0E1627] flex flex-col justify-between">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center space-x-1.5">
                  <Activity className="w-4 h-4 text-indigo-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--skanda-text-heading)]">
                    Framework Compliance
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-purple-400 font-bold">96.4% Aggregate</span>
              </div>
              <div className="h-56 w-full my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart
                    innerRadius="20%"
                    outerRadius="95%"
                    data={complianceRadialData}
                    startAngle={180}
                    endAngle={0}
                  >
                    <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                    <RadialBar
                      background
                      dataKey="score"
                      cornerRadius={6}
                      label={{ fill: '#fff', fontSize: 10, position: 'insideStart' }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend
                      iconSize={8}
                      layout="horizontal"
                      verticalAlign="bottom"
                      wrapperStyle={{ fontSize: '10.5px', paddingTop: '4px' }}
                    />
                  </RadialBarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[11px] text-[var(--skanda-text-muted)] text-center">
                Multi-standard adherence across ISO 27001, 42001, MAS TRM, and SOC 2.
              </p>
            </div>
          )}

          {/* CHART 3: 6-Month Risk Trend Analysis (Line Chart - 4 Cols) */}
          {(activeChartCategory === 'all' || activeChartCategory === 'risk') && (
            <div className="lg:col-span-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0E1627] flex flex-col justify-between">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center space-x-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--skanda-text-heading)]">
                    6-Month Risk Trajectory
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 font-bold">-52.9% Exposure</span>
              </div>
              <div className="h-56 w-full my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={riskTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#E2E8F0' : '#1E293B'} />
                    <XAxis dataKey="month" stroke="#94A3B8" fontSize={10} />
                    <YAxis stroke="#94A3B8" fontSize={10} domain={[0, 20]} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '10.5px' }} />
                    <Line type="monotone" dataKey="inherent" name="Inherent Risk" stroke="#FF5263" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="residual" name="Residual Risk" stroke="#10D6A0" strokeWidth={2.5} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="appetite" name="Tolerance Ceiling" stroke="#F5B942" strokeDasharray="4 4" strokeWidth={1.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[11px] text-[var(--skanda-text-muted)] text-center">
                Residual risk comfortably sustained beneath the 5.0 board appetite tolerance ceiling.
              </p>
            </div>
          )}

          {/* CHART 4: Audit Findings by Quarter (Stacked Bar - 6 Cols) */}
          {(activeChartCategory === 'all' || activeChartCategory === 'audit') && (
            <div className="lg:col-span-6 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0E1627] flex flex-col justify-between">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center space-x-1.5">
                  <ShieldCheck className="w-4 h-4 text-purple-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--skanda-text-heading)]">
                    Audit Findings & Nonconformity Velocity
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-purple-400 font-bold">Zero Major NCs</span>
              </div>
              <div className="h-56 w-full my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={auditFindingsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#E2E8F0' : '#1E293B'} />
                    <XAxis dataKey="quarter" stroke="#94A3B8" fontSize={10} />
                    <YAxis stroke="#94A3B8" fontSize={10} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="majorNC" name="Major Nonconformity" stackId="a" fill="#FF5263" />
                    <Bar dataKey="minorNC" name="Minor Nonconformity" stackId="a" fill="#F5B942" />
                    <Bar dataKey="ofi" name="Opportunity for Improvement (OFI)" stackId="a" fill="#3B82F6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[11px] text-[var(--skanda-text-muted)] text-center">
                Demonstrates continuous reduction of audit friction leading into Stage 2 surveillance.
              </p>
            </div>
          )}

          {/* CHART 5: Corrective Action Status (Horizontal Bar - 6 Cols) */}
          {(activeChartCategory === 'all' || activeChartCategory === 'audit') && (
            <div className="lg:col-span-6 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0E1627] flex flex-col justify-between">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center space-x-1.5">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--skanda-text-heading)]">
                    CAPA Remediation Status & SLA Burndown
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 font-bold">100% SLA Adherence</span>
              </div>
              <div className="h-56 w-full my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={capaStatusData}
                    margin={{ top: 10, right: 20, left: 35, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#E2E8F0' : '#1E293B'} />
                    <XAxis type="number" stroke="#94A3B8" fontSize={10} />
                    <YAxis dataKey="status" type="category" stroke="#94A3B8" fontSize={10} width={90} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="count" name="Action Items" radius={[0, 4, 4, 0]}>
                      {capaStatusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[11px] text-[var(--skanda-text-muted)] text-center">
                24 corrective actions fully verified and attested; 0 items past assigned SLA deadline.
              </p>
            </div>
          )}

          {/* CHART 6: Department-Wise Compliance Health (Comparative Bar - 8 Cols) */}
          {(activeChartCategory === 'all' || activeChartCategory === 'compliance') && (
            <div className="lg:col-span-8 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0E1627] flex flex-col justify-between">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center space-x-1.5">
                  <Building2 className="w-4 h-4 text-indigo-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--skanda-text-heading)]">
                    Department-Wise Compliance Health vs 90% Target
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 font-bold">All 6 Depts &gt; 90%</span>
              </div>
              <div className="h-56 w-full my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={departmentComplianceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#E2E8F0' : '#1E293B'} />
                    <XAxis dataKey="department" stroke="#94A3B8" fontSize={10} />
                    <YAxis stroke="#94A3B8" fontSize={10} domain={[80, 100]} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="compliance" name="Current Score (%)" fill="#873BFF" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="target" name="Target Baseline (%)" fill="#64748B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[11px] text-[var(--skanda-text-muted)] text-center">
                Every operating division exceeds the 90.0% enterprise baseline; Cloud Platform leads at 98%.
              </p>
            </div>
          )}

          {/* CHART 7: Annex A Control Implementation Progress (4 Cols) */}
          {(activeChartCategory === 'all' || activeChartCategory === 'compliance') && (
            <div className="lg:col-span-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0E1627] flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center space-x-1.5">
                  <Layers className="w-4 h-4 text-sky-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--skanda-text-heading)]">
                    Control Implementation
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 font-bold">93 Controls (100%)</span>
              </div>

              {/* Multi-tier progress bar */}
              <div className="space-y-3 my-auto py-2">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-300">Annex A Controls Breakdown:</span>
                    <span className="font-mono font-bold text-emerald-400">91.4% Implemented</span>
                  </div>
                  <div className="h-4 w-full bg-slate-800 rounded-full overflow-hidden flex p-0.5">
                    <div className="h-full bg-emerald-500 rounded-l-full w-[91.4%]" title="85 Controls Implemented" />
                    <div className="h-full bg-amber-400 w-[5.4%]" title="5 Controls Partially Implemented" />
                    <div className="h-full bg-slate-600 rounded-r-full w-[3.2%]" title="3 Controls Scoped / Not Implemented" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                    <span className="text-lg font-black font-mono text-emerald-400 block">85</span>
                    <span className="text-[10px] text-slate-400">Implemented</span>
                  </div>
                  <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                    <span className="text-lg font-black font-mono text-amber-400 block">5</span>
                    <span className="text-[10px] text-slate-400">Partial</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-800 border border-slate-700">
                    <span className="text-lg font-black font-mono text-slate-300 block">3</span>
                    <span className="text-[10px] text-slate-400">Not Impl.</span>
                  </div>
                </div>

                <div className="text-xs space-y-1 pt-2 border-t border-slate-800 text-[var(--skanda-text-muted)]">
                  <div className="flex justify-between">
                    <span>Organizational (37):</span>
                    <span className="font-mono font-bold text-emerald-400">35 Implemented</span>
                  </div>
                  <div className="flex justify-between">
                    <span>People (8):</span>
                    <span className="font-mono font-bold text-emerald-400">8 Implemented (100%)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Physical (14):</span>
                    <span className="font-mono font-bold text-emerald-400">14 Implemented (100%)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Technological (34):</span>
                    <span className="font-mono font-bold text-emerald-400">28 Implemented</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigateModule?.('control_library')}
                className="w-full py-2 rounded-lg text-xs font-bold bg-[#152035] hover:bg-[#1B2639] text-indigo-400 hover:text-white border border-[#22324B] transition flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <span>Inspect Statement of Applicability (SoA)</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
