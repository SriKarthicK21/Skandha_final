import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';
import {
  TrendingUp,
  Award,
  ShieldCheck,
  Cpu,
  Building2,
  Lock,
  FileCheck2,
  Calendar,
  Download,
  Filter,
  Layers,
  ChevronRight,
  Sparkles,
  Info,
  CheckCircle2,
  Activity,
  Target,
  Zap,
  Play,
  Pause,
  RotateCcw,
  Check,
  ShieldAlert,
  Hash,
  ExternalLink,
  ArrowUpRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { useGRC } from '../../context/GRCContext';
import { MetricInfoTooltip } from '../common/Tooltip';

export interface MonthlyComplianceMaturityData {
  month: string;
  monthIndex: number;
  label: string;
  dateRange: string;
  overall: number;
  iso27001: number;
  iso42001: number;
  masTrm: number;
  soc2: number;
  privacy: number;
  maturityLevel: string;
  maturityTier: 1 | 2 | 3 | 4 | 5;
  activeControlsTested: number;
  totalControls: number;
  evidenceVerificationRate: number;
  openFindings: number;
  keyMilestone: string;
  milestoneType: 'baseline' | 'automation' | 'audit' | 'governance' | 'remediation' | 'certification';
  auditorSignoff: string;
  attestationHash?: string;
}

export const SIX_MONTH_MATURITY_DATA: MonthlyComplianceMaturityData[] = [
  {
    month: 'Apr 2026',
    monthIndex: 0,
    label: 'Apr 26',
    dateRange: 'Apr 1 - Apr 30, 2026',
    overall: 78.2,
    iso27001: 76.5,
    iso42001: 52.0,
    masTrm: 81.0,
    soc2: 72.0,
    privacy: 70.5,
    maturityLevel: 'Level 4: Quantitatively Managed',
    maturityTier: 4,
    activeControlsTested: 118,
    totalControls: 235,
    evidenceVerificationRate: 74,
    openFindings: 14,
    keyMilestone: 'Q1 Gap Assessment Baseline established across 93 Annex A controls.',
    milestoneType: 'baseline',
    auditorSignoff: 'Internal Audit Lead',
    attestationHash: 'SHA256:8f4c...91b2'
  },
  {
    month: 'May 2026',
    monthIndex: 1,
    label: 'May 26',
    dateRange: 'May 1 - May 31, 2026',
    overall: 82.5,
    iso27001: 81.0,
    iso42001: 59.4,
    masTrm: 84.2,
    soc2: 76.5,
    privacy: 75.0,
    maturityLevel: 'Level 4: Quantitatively Managed',
    maturityTier: 4,
    activeControlsTested: 142,
    totalControls: 235,
    evidenceVerificationRate: 81,
    openFindings: 10,
    keyMilestone: 'Continuous telemetry collectors & cloud IAM compliance APIs deployed.',
    milestoneType: 'automation',
    auditorSignoff: 'SecOps Infrastructure Lead',
    attestationHash: 'SHA256:3a1e...47c8'
  },
  {
    month: 'Jun 2026',
    monthIndex: 2,
    label: 'Jun 26',
    dateRange: 'Jun 1 - Jun 30, 2026',
    overall: 86.8,
    iso27001: 85.2,
    iso42001: 67.5,
    masTrm: 87.5,
    soc2: 81.2,
    privacy: 80.2,
    maturityLevel: 'Level 4: Quantitatively Managed',
    maturityTier: 4,
    activeControlsTested: 168,
    totalControls: 235,
    evidenceVerificationRate: 88,
    openFindings: 6,
    keyMilestone: 'Passed Q2 Surveillance Audit Cycle with zero major non-conformities.',
    milestoneType: 'audit',
    auditorSignoff: 'Lead External Auditor (BSI)',
    attestationHash: 'SHA256:7b92...f041'
  },
  {
    month: 'Jul 2026',
    monthIndex: 3,
    label: 'Jul 26',
    dateRange: 'Jul 1 - Jul 31, 2026',
    overall: 89.4,
    iso27001: 89.0,
    iso42001: 74.8,
    masTrm: 90.0,
    soc2: 85.8,
    privacy: 84.1,
    maturityLevel: 'Level 4: Quantitatively Managed',
    maturityTier: 4,
    activeControlsTested: 192,
    totalControls: 235,
    evidenceVerificationRate: 91,
    openFindings: 4,
    keyMilestone: 'ISO/IEC 42001 AIMS Statement of Applicability ratified by Board.',
    milestoneType: 'governance',
    auditorSignoff: 'Executive CISO / CRO',
    attestationHash: 'SHA256:1d09...bb55'
  },
  {
    month: 'Aug 2026',
    monthIndex: 4,
    label: 'Aug 26',
    dateRange: 'Aug 1 - Aug 31, 2026',
    overall: 93.2,
    iso27001: 92.5,
    iso42001: 81.2,
    masTrm: 92.4,
    soc2: 89.5,
    privacy: 88.0,
    maturityLevel: 'Level 5: Optimizing',
    maturityTier: 5,
    activeControlsTested: 214,
    totalControls: 235,
    evidenceVerificationRate: 95,
    openFindings: 2,
    keyMilestone: 'Accelerated CAPA closure sprint; resolved 12 residual audit findings.',
    milestoneType: 'remediation',
    auditorSignoff: 'Audit & Remediation Committee',
    attestationHash: 'SHA256:4c81...aa23'
  },
  {
    month: 'Sep 2026',
    monthIndex: 5,
    label: 'Sep 26',
    dateRange: 'Sep 1 - Sep 30, 2026 (Current)',
    overall: 96.4,
    iso27001: 96.4,
    iso42001: 88.5,
    masTrm: 94.0,
    soc2: 92.8,
    privacy: 91.2,
    maturityLevel: 'Level 5: Optimizing',
    maturityTier: 5,
    activeControlsTested: 228,
    totalControls: 235,
    evidenceVerificationRate: 98,
    openFindings: 1,
    keyMilestone: 'Stage 1 & 2 accredited recertification readiness achieved at 96.4%.',
    milestoneType: 'certification',
    auditorSignoff: 'Chief Assurance Officer',
    attestationHash: 'SHA256:9e5f...77d1'
  }
];

interface FrameworkToggleConfig {
  id: string;
  dataKey: keyof MonthlyComplianceMaturityData;
  name: string;
  shortName: string;
  color: string;
  glowColor: string;
  strokeDash?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const FRAMEWORK_CONFIGS: FrameworkToggleConfig[] = [
  {
    id: 'overall',
    dataKey: 'overall',
    name: 'Overall GRC Maturity Index',
    shortName: 'Overall GRC',
    color: '#8B5CF6', // Luminous Violet
    glowColor: 'rgba(139, 92, 246, 0.5)',
    icon: Award
  },
  {
    id: 'iso27001',
    dataKey: 'iso27001',
    name: 'ISO/IEC 27001:2022 ISMS',
    shortName: 'ISO 27001',
    color: '#38BDF8', // Cyan/Sky
    glowColor: 'rgba(56, 189, 248, 0.5)',
    icon: ShieldCheck
  },
  {
    id: 'iso42001',
    dataKey: 'iso42001',
    name: 'ISO/IEC 42001:2023 AIMS',
    shortName: 'ISO 42001',
    color: '#C084FC', // Purple
    glowColor: 'rgba(192, 132, 252, 0.5)',
    icon: Cpu
  },
  {
    id: 'masTrm',
    dataKey: 'masTrm',
    name: 'MAS TRM (Singapore)',
    shortName: 'MAS TRM',
    color: '#F43F5E', // Rose
    glowColor: 'rgba(244, 63, 94, 0.5)',
    icon: Building2
  },
  {
    id: 'soc2',
    dataKey: 'soc2',
    name: 'SOC 2 Type II Security',
    shortName: 'SOC 2',
    color: '#34D399', // Emerald
    glowColor: 'rgba(52, 211, 153, 0.5)',
    icon: Lock
  },
  {
    id: 'privacy',
    dataKey: 'privacy',
    name: 'Global Privacy (GDPR / DPDPA)',
    shortName: 'Privacy Regs',
    color: '#FBBF24', // Amber
    glowColor: 'rgba(251, 191, 36, 0.5)',
    icon: FileCheck2
  }
];

// Rich Glassmorphic Hologram Tooltip
interface CompactMultiFrameworkTooltipProps {
  active?: boolean;
  payload?: readonly any[];
  visibleFrameworks: Record<string, boolean>;
}

const CompactMultiFrameworkTooltip: React.FC<CompactMultiFrameworkTooltipProps> = ({
  active,
  payload,
  visibleFrameworks,
}) => {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload as MonthlyComplianceMaturityData;

  const frameworksList = [
    { key: 'overall', name: 'Overall GRC', val: data.overall, color: '#8B5CF6' },
    { key: 'iso27001', name: 'ISO 27001', val: data.iso27001, color: '#38BDF8' },
    { key: 'iso42001', name: 'ISO 42001', val: data.iso42001, color: '#C084FC' },
    { key: 'masTrm', name: 'MAS TRM', val: data.masTrm, color: '#F43F5E' },
    { key: 'soc2', name: 'SOC 2', val: data.soc2, color: '#34D399' },
    { key: 'privacy', name: 'Privacy Regs', val: data.privacy, color: '#FBBF24' },
  ];

  return (
    <div className="bg-[#0B101E]/95 backdrop-blur-xl border border-indigo-500/30 p-3.5 rounded-xl shadow-[0_12px_36px_rgba(0,0,0,0.85)] text-xs space-y-2 font-mono min-w-[220px] max-w-[260px] pointer-events-none select-none ring-1 ring-white/10">
      <div className="flex items-center justify-between border-b border-indigo-500/20 pb-2 gap-2">
        <div className="flex items-center space-x-1.5">
          <Calendar className="w-3.5 h-3.5 text-indigo-400" />
          <span className="text-white font-bold text-xs tracking-tight">{data.month}</span>
        </div>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-indigo-500/25 text-indigo-200 border border-indigo-400/40 shadow-xs">
          {data.overall}% Score
        </span>
      </div>
      <div className="space-y-1.5 text-[11px]">
        {frameworksList.map(fw => {
          if (!visibleFrameworks[fw.key]) return null;
          return (
            <div key={fw.key} className="flex justify-between items-center group">
              <span className="flex items-center space-x-2">
                <span
                  className="w-2 h-2 rounded-full shrink-0 shadow-xs ring-1 ring-white/30"
                  style={{ backgroundColor: fw.color }}
                />
                <span className="text-slate-300 font-medium">{fw.name}</span>
              </span>
              <span className="font-bold text-white font-mono">{fw.val}%</span>
            </div>
          );
        })}
      </div>
      {data.keyMilestone && (
        <div className="pt-2 border-t border-indigo-500/20 text-[10px] text-slate-400 leading-snug">
          <span className="text-indigo-400 font-semibold uppercase tracking-wider mr-1">Milestone:</span>
          {data.keyMilestone}
        </div>
      )}
    </div>
  );
};

const CompactOverallBandTooltip: React.FC<{ active?: boolean; payload?: readonly any[] }> = ({
  active,
  payload,
}) => {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload as MonthlyComplianceMaturityData;

  const metrics = [
    { label: 'Maturity Status', val: data.maturityLevel, color: '#8B5CF6' },
    { label: 'Controls Tested', val: `${data.activeControlsTested} / ${data.totalControls}`, color: '#38BDF8' },
    { label: 'Evidence Verified', val: `${data.evidenceVerificationRate}%`, color: '#34D399' },
    { label: 'Open Findings', val: data.openFindings, color: '#F43F5E' },
  ];

  return (
    <div className="bg-[#0B101E]/95 backdrop-blur-xl border border-indigo-500/30 p-3.5 rounded-xl shadow-[0_12px_36px_rgba(0,0,0,0.85)] text-xs space-y-2 font-mono min-w-[220px] max-w-[260px] pointer-events-none select-none ring-1 ring-white/10">
      <div className="flex items-center justify-between border-b border-indigo-500/20 pb-2 gap-2">
        <span className="text-white font-bold text-xs tracking-tight">{data.month}</span>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
          {data.overall}% Score
        </span>
      </div>
      <div className="space-y-1.5 text-[11px]">
        {metrics.map(m => (
          <div key={m.label} className="flex justify-between items-center">
            <span className="flex items-center space-x-2">
              <span
                className="w-2 h-2 rounded-full shrink-0 shadow-xs ring-1 ring-white/30"
                style={{ backgroundColor: m.color }}
              />
              <span className="text-slate-300 font-medium">{m.label}</span>
            </span>
            <span className="font-bold text-white font-mono">{m.val}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const CompactControlsVelocityTooltip: React.FC<{ active?: boolean; payload?: readonly any[] }> = ({
  active,
  payload,
}) => {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload as MonthlyComplianceMaturityData;

  return (
    <div className="bg-[#0B101E]/95 backdrop-blur-xl border border-indigo-500/30 p-3.5 rounded-xl shadow-[0_12px_36px_rgba(0,0,0,0.85)] text-xs space-y-2 font-mono min-w-[210px] max-w-[240px] pointer-events-none select-none ring-1 ring-white/10">
      <div className="flex items-center justify-between border-b border-indigo-500/20 pb-2 gap-2">
        <span className="text-white font-bold text-xs tracking-tight">{data.month}</span>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
          Velocity
        </span>
      </div>
      <div className="space-y-1.5 text-[11px]">
        <div className="flex justify-between">
          <span className="text-slate-300">Controls Tested:</span>
          <span className="font-bold text-white font-mono">{data.activeControlsTested} / {data.totalControls}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-300">Freshness:</span>
          <span className="font-bold text-emerald-400 font-mono">{data.evidenceVerificationRate}%</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-300">Open NCs:</span>
          <span className="font-bold text-rose-400 font-mono">{data.openFindings}</span>
        </div>
      </div>
    </div>
  );
};

export interface ComplianceMaturityTrendWidgetProps {
  onNavigateModule?: (moduleId: string) => void;
  className?: string;
}

export const ComplianceMaturityTrendWidget: React.FC<ComplianceMaturityTrendWidgetProps> = ({
  onNavigateModule,
  className = ''
}) => {
  const { theme } = useGRC();
  const isLight = theme === 'light';

  const [activeViewMode, setActiveViewMode] = useState<'MULTI_FRAMEWORK' | 'OVERALL_BAND' | 'CONTROLS_VELOCITY'>('MULTI_FRAMEWORK');
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(5); // Default to latest (Sep 2026)
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [copiedHash, setCopiedHash] = useState<boolean>(false);

  const [visibleFrameworks, setVisibleFrameworks] = useState<Record<string, boolean>>({
    overall: true,
    iso27001: true,
    iso42001: true,
    masTrm: true,
    soc2: true,
    privacy: true
  });

  // Auto-Player Interval (Executive Demo Mode)
  useEffect(() => {
    let timer: number | null = null;
    if (isPlaying) {
      timer = window.setInterval(() => {
        setSelectedMonthIndex(prev => {
          const next = (prev + 1) % SIX_MONTH_MATURITY_DATA.length;
          // If reached final month during playback, trigger celebratory confetti
          if (next === SIX_MONTH_MATURITY_DATA.length - 1) {
            triggerConfetti();
          }
          return next;
        });
      }, 1900);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlaying]);

  const triggerConfetti = () => {
    try {
      if (typeof window !== 'undefined') {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.8 },
          colors: ['#8B5CF6', '#38BDF8', '#34D399', '#FBBF24']
        });
      }
    } catch {
      // ignore
    }
  };

  const toggleFramework = (id: string) => {
    setVisibleFrameworks(prev => {
      const activeCount = Object.values(prev).filter(Boolean).length;
      if (activeCount <= 1 && prev[id]) return prev;
      return { ...prev, [id]: !prev[id] };
    });
  };

  const selectOnlyFramework = (id: string) => {
    setVisibleFrameworks({
      overall: id === 'overall',
      iso27001: id === 'iso27001',
      iso42001: id === 'iso42001',
      masTrm: id === 'masTrm',
      soc2: id === 'soc2',
      privacy: id === 'privacy'
    });
  };

  const selectAllFrameworks = () => {
    setVisibleFrameworks({
      overall: true,
      iso27001: true,
      iso42001: true,
      masTrm: true,
      soc2: true,
      privacy: true
    });
  };

  const activeMonthData = useMemo(() => {
    return SIX_MONTH_MATURITY_DATA[selectedMonthIndex] || SIX_MONTH_MATURITY_DATA[5];
  }, [selectedMonthIndex]);

  const startScore = SIX_MONTH_MATURITY_DATA[0].overall;
  const currentScore = SIX_MONTH_MATURITY_DATA[5].overall;
  const netGain = parseFloat((currentScore - startScore).toFixed(1));
  const avgMonthlyVelocity = parseFloat((netGain / 5).toFixed(2));

  // Copy hash attestation with visual toast
  const handleCopyHash = () => {
    if (activeMonthData.attestationHash) {
      navigator.clipboard?.writeText(activeMonthData.attestationHash);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2200);
    }
  };

  // Export 6-Month Data to CSV
  const handleExportCsv = () => {
    const headers = [
      'Month',
      'Overall Score (%)',
      'ISO 27001 (%)',
      'ISO 42001 (%)',
      'MAS TRM (%)',
      'SOC 2 (%)',
      'Privacy (%)',
      'Maturity Level',
      'Controls Tested',
      'Total Controls',
      'Evidence Rate (%)',
      'Open Findings',
      'Key Milestone',
      'Auditor Signoff',
      'Attestation Hash'
    ];

    const rows = SIX_MONTH_MATURITY_DATA.map(d => [
      `"${d.month}"`,
      d.overall,
      d.iso27001,
      d.iso42001,
      d.masTrm,
      d.soc2,
      d.privacy,
      `"${d.maturityLevel}"`,
      d.activeControlsTested,
      d.totalControls,
      `${d.evidenceVerificationRate}%`,
      d.openFindings,
      `"${d.keyMilestone.replace(/"/g, '""')}"`,
      `"${d.auditorSignoff}"`,
      `"${d.attestationHash || 'N/A'}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `skanda_compliance_maturity_trajectory_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border transition-all duration-300 shadow-2xl p-5 sm:p-6 space-y-6 ${
        isLight
          ? 'bg-gradient-to-b from-white via-slate-50 to-slate-100/80 border-slate-200/90 shadow-slate-200/50'
          : 'bg-gradient-to-b from-[#0D1322] via-[#0B101D] to-[#070A14] border-slate-800/80 shadow-[0_20px_50px_rgba(0,0,0,0.6)]'
      } ${className}`}
    >
      {/* Background Ambient Aura Glow */}
      <div
        className="absolute top-0 right-1/4 w-96 h-96 rounded-full blur-3xl pointer-events-none opacity-20 -z-10"
        style={{
          background: 'radial-gradient(circle, rgba(139,92,246,0.5) 0%, rgba(56,189,248,0.2) 60%, transparent 100%)'
        }}
      />
      <div
        className="absolute bottom-0 left-10 w-80 h-80 rounded-full blur-3xl pointer-events-none opacity-15 -z-10"
        style={{
          background: 'radial-gradient(circle, rgba(52,211,153,0.4) 0%, transparent 70%)'
        }}
      />

      {/* 1. Header Toolbar & Real-Time Context */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
        <div>
          <div className="flex items-center space-x-3 flex-wrap gap-y-2">
            <div className="flex items-center space-x-2.5">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-inner ${
                isLight
                  ? 'bg-gradient-to-tr from-indigo-600 to-violet-500 text-white shadow-indigo-200'
                  : 'bg-gradient-to-tr from-indigo-500 to-purple-600 text-white shadow-purple-900/50'
              }`}>
                <TrendingUp className="w-4 h-4" />
              </div>
              <h2 className={`text-sm sm:text-base font-bold tracking-tight ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}>
                Compliance Maturity Score Trends (Last 6 Months)
              </h2>
            </div>

            {/* Live Telemetry Radar Pip */}
            <div className="flex items-center space-x-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono font-medium">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>LIVE TELEMETRY</span>
            </div>

            {/* Badges */}
            <span className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full border shadow-2xs ${
              isLight
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
            }`}>
              +{netGain}% 6-Month Gain
            </span>

            <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full border font-semibold ${
              isLight
                ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
            }`}>
              Level 5: Optimizing
            </span>

            <MetricInfoTooltip
              title="6-Month Maturity Trajectory Engine"
              badge="Accredited Telemetry"
              content="Visualizes continuous compliance maturity index progression over the preceding 6 months across multi-standard frameworks, tracking control verification rate and audit readiness."
              formula="Maturity Index = Weighted Average(Controls Tested / In-Scope Controls) × Evidence Verification Assurance"
              benchmark="≥90.0% = Level 5 (Optimizing) | 75.0% - 89.9% = Level 4 (Managed) | <60.0% = High Audit Risk"
              position="bottom"
            />
          </div>
          <p className={`text-xs mt-1 leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            Chronological maturity progression from Q1 baseline (Apr 2026) to pre-certification readiness (Sep 2026) across 235 controls.
          </p>
        </div>

        {/* Action Controls: Animated View Switcher, Trajectory Auto-Player & Export */}
        <div className="flex items-center space-x-2 flex-wrap sm:flex-nowrap">
          {/* Executive Auto-Player Button */}
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold font-mono transition-all duration-200 cursor-pointer shadow-xs ${
              isPlaying
                ? 'bg-indigo-600 text-white border-indigo-500 ring-2 ring-indigo-500/40 shadow-indigo-500/30'
                : isLight
                ? 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300 hover:border-slate-400'
                : 'bg-slate-900/80 hover:bg-slate-800 text-slate-200 border-slate-700 hover:border-slate-600'
            }`}
            title={isPlaying ? 'Pause 6-month trajectory playback' : 'Play automated chronological walk-through'}
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 text-white" />
                <span>Playing...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-indigo-400 fill-indigo-400/20" />
                <span>Play Trajectory</span>
              </>
            )}
          </button>

          {/* Segmented View Mode Switcher with Sliding Pill Indicator */}
          <div className={`relative flex items-center p-1 rounded-xl border text-xs ${
            isLight ? 'bg-slate-100/90 border-slate-300' : 'bg-[#060913] border-slate-800'
          }`}>
            {(
              [
                { id: 'MULTI_FRAMEWORK', label: 'Multi-Framework', icon: Layers },
                { id: 'OVERALL_BAND', label: 'Overall & Band', icon: Activity },
                { id: 'CONTROLS_VELOCITY', label: 'Controls Velocity', icon: Zap }
              ] as const
            ).map((mode) => {
              const isActive = activeViewMode === mode.id;
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  onClick={() => setActiveViewMode(mode.id)}
                  className={`relative z-10 px-3 py-1 rounded-lg font-semibold transition-colors duration-200 flex items-center space-x-1.5 cursor-pointer ${
                    isActive
                      ? isLight ? 'text-indigo-950 font-bold' : 'text-white font-bold'
                      : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeViewModeIndicator"
                      className={`absolute inset-0 rounded-lg shadow-sm -z-10 ${
                        isLight
                          ? 'bg-white border border-slate-200/80 shadow-slate-200'
                          : 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-[0_0_12px_rgba(99,102,241,0.5)]'
                      }`}
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    />
                  )}
                  <Icon className="w-3 h-3" />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>

          {/* CSV Export Button */}
          <button
            onClick={handleExportCsv}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold shadow-xs transition-all cursor-pointer ${
              isLight
                ? 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'
                : 'bg-slate-900/90 hover:bg-slate-800 text-slate-100 border-slate-700/80 hover:border-slate-600'
            }`}
            title="Download 6-month historical compliance score ledger as CSV"
          >
            <Download className={`w-3.5 h-3.5 ${isLight ? 'text-indigo-600' : 'text-indigo-400'}`} />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
        </div>
      </div>

      {/* 2. Key Maturity Scorecards (4 Luxe Obsidian Metric Blocks) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Card 1: Current Maturity Score */}
        <motion.div
          whileHover={{ y: -3, transition: { duration: 0.18 } }}
          className={`relative overflow-hidden p-4 rounded-xl border transition-all duration-200 shadow-sm ${
            isLight
              ? 'bg-white/90 border-slate-200 hover:border-emerald-400/60 hover:shadow-emerald-500/10'
              : 'bg-[#0E1527]/90 border-slate-800/90 hover:border-emerald-500/50 hover:shadow-[0_8px_24px_rgba(16,185,129,0.12)]'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 shadow-inner">
                <Award className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                Current Maturity
              </span>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border text-emerald-400 bg-emerald-500/15 border-emerald-500/30 shadow-xs">
              Grade A+
            </span>
          </div>

          <div className="flex items-baseline space-x-2 my-1">
            <span className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-slate-900 dark:text-white tabular-nums">
              96.4%
            </span>
            <span className="text-xs font-mono text-emerald-500 font-semibold flex items-center">
              <ArrowUpRight className="w-3.5 h-3.5 inline mr-0.5" />
              Recert Ready
            </span>
          </div>

          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 block truncate">
            Level 5: Optimizing Status
          </span>

          {/* Micro Luminous Progress Track */}
          <div className="w-full h-1.5 rounded-full overflow-hidden mt-3 bg-slate-200 dark:bg-slate-800">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '96.4%' }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
            />
          </div>
        </motion.div>

        {/* Card 2: 6-Month Net Trajectory */}
        <motion.div
          whileHover={{ y: -3, transition: { duration: 0.18 } }}
          className={`relative overflow-hidden p-4 rounded-xl border transition-all duration-200 shadow-sm ${
            isLight
              ? 'bg-white/90 border-slate-200 hover:border-indigo-400/60 hover:shadow-indigo-500/10'
              : 'bg-[#0E1527]/90 border-slate-800/90 hover:border-indigo-500/50 hover:shadow-[0_8px_24px_rgba(99,102,241,0.12)]'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 shadow-inner">
                <TrendingUp className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                6-Month Trajectory
              </span>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border text-indigo-300 bg-indigo-500/15 border-indigo-500/30 shadow-xs">
              +{avgMonthlyVelocity}%/mo
            </span>
          </div>

          <div className="flex items-baseline space-x-2 my-1">
            <span className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-slate-900 dark:text-white tabular-nums">
              +{netGain}%
            </span>
            <span className="text-xs font-mono text-indigo-400 font-semibold">
              Steady Growth
            </span>
          </div>

          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 block truncate">
            Baseline 78.2% (Apr 2026)
          </span>

          <div className="w-full h-1.5 rounded-full overflow-hidden mt-3 bg-slate-200 dark:bg-slate-800">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '82%' }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-400 shadow-[0_0_8px_rgba(139,92,246,0.8)]"
            />
          </div>
        </motion.div>

        {/* Card 3: Fastest Advancing Standard */}
        <motion.div
          whileHover={{ y: -3, transition: { duration: 0.18 } }}
          className={`relative overflow-hidden p-4 rounded-xl border transition-all duration-200 shadow-sm ${
            isLight
              ? 'bg-white/90 border-slate-200 hover:border-purple-400/60 hover:shadow-purple-500/10'
              : 'bg-[#0E1527]/90 border-slate-800/90 hover:border-purple-500/50 hover:shadow-[0_8px_24px_rgba(168,85,247,0.12)]'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-purple-500/15 border border-purple-500/30 text-purple-400 shadow-inner">
                <Zap className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                Top Advancing Std
              </span>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border text-purple-300 bg-purple-500/15 border-purple-500/30 shadow-xs">
              +36.5%
            </span>
          </div>

          <div className="flex items-baseline space-x-2 my-1">
            <span className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-slate-900 dark:text-white truncate">
              ISO 42001
            </span>
            <span className="text-xs font-mono text-purple-400 font-semibold">
              AI AIMS
            </span>
          </div>

          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 block truncate">
            AI Governance (52% → 88.5%)
          </span>

          <div className="w-full h-1.5 rounded-full overflow-hidden mt-3 bg-slate-200 dark:bg-slate-800">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '88.5%' }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
              className="h-full rounded-full bg-gradient-to-r from-purple-500 to-pink-500 shadow-[0_0_8px_rgba(192,132,252,0.8)]"
            />
          </div>
        </motion.div>

        {/* Card 4: Target Benchmark */}
        <motion.div
          whileHover={{ y: -3, transition: { duration: 0.18 } }}
          className={`relative overflow-hidden p-4 rounded-xl border transition-all duration-200 shadow-sm ${
            isLight
              ? 'bg-white/90 border-slate-200 hover:border-teal-400/60 hover:shadow-teal-500/10'
              : 'bg-[#0E1527]/90 border-slate-800/90 hover:border-teal-500/50 hover:shadow-[0_8px_24px_rgba(20,184,166,0.12)]'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-teal-500/15 border border-teal-500/30 text-teal-400 shadow-inner">
                <Target className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                Target Benchmark
              </span>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border text-teal-300 bg-teal-500/15 border-teal-500/30 shadow-xs">
              Surpassed
            </span>
          </div>

          <div className="flex items-baseline space-x-2 my-1">
            <span className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-slate-900 dark:text-white tabular-nums">
              ≥ 90.0%
            </span>
            <span className="text-xs font-mono text-teal-400 font-semibold">
              Exceeded
            </span>
          </div>

          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 block truncate">
            Crossed threshold Jul 2026
          </span>

          <div className="w-full h-1.5 rounded-full overflow-hidden mt-3 bg-slate-200 dark:bg-slate-800">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '100%' }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
              className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-400 shadow-[0_0_8px_rgba(45,212,191,0.8)]"
            />
          </div>
        </motion.div>
      </div>

      {/* 3. Framework Filter Strip with Holographic Chips */}
      {activeViewMode === 'MULTI_FRAMEWORK' && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono flex items-center space-x-1.5 text-slate-500 dark:text-slate-400 mr-1">
              <Filter className="w-3.5 h-3.5 text-indigo-400" />
              <span>Frameworks:</span>
            </span>

            {FRAMEWORK_CONFIGS.map(fw => {
              const isVisible = visibleFrameworks[fw.id];
              const Icon = fw.icon;
              return (
                <button
                  key={fw.id}
                  onClick={() => toggleFramework(fw.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono transition-all duration-180 flex items-center space-x-2 cursor-pointer border ${
                    isVisible
                      ? isLight
                        ? 'bg-white shadow-xs border-slate-300 text-slate-900 ring-1 ring-slate-200'
                        : 'bg-[#121B30] border-slate-700/80 text-white shadow-md shadow-black/40 ring-1 ring-white/10'
                      : isLight
                        ? 'bg-slate-100 text-slate-400 border-slate-200 opacity-60 hover:opacity-80'
                        : 'bg-slate-900/60 text-slate-500 border-slate-800/80 opacity-50 hover:opacity-80'
                  }`}
                  style={{
                    boxShadow: isVisible ? `0 2px 10px ${fw.glowColor}` : 'none'
                  }}
                  title={`Toggle ${fw.name}`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                    style={{ backgroundColor: fw.color }}
                  />
                  <Icon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-400" />
                  <span>{fw.shortName}</span>
                  {isVisible && <Check className="w-3 h-3 text-emerald-400 shrink-0 ml-0.5" />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center space-x-2 text-xs font-mono">
            <button
              onClick={selectAllFrameworks}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Select All
            </button>
            <span className="text-slate-400 dark:text-slate-600">|</span>
            <button
              onClick={() => selectOnlyFramework('overall')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Overall Only
            </button>
          </div>
        </div>
      )}

      {/* 4. Interactive Recharts Visual Canvas */}
      <div className={`w-full h-84 sm:h-96 p-4 rounded-xl border relative shadow-inner overflow-hidden ${
        isLight
          ? 'bg-white/80 border-slate-200/90'
          : 'bg-[#080D1A]/90 border-slate-800/90'
      }`}>
        <ResponsiveContainer width="100%" height="100%">
          {activeViewMode === 'OVERALL_BAND' ? (
            <AreaChart
              data={SIX_MONTH_MATURITY_DATA}
              margin={{ top: 15, right: 30, left: -10, bottom: 5 }}
            >
              <defs>
                <linearGradient id="maturityScoreGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="2 4"
                stroke={isLight ? '#E2E8F0' : '#1E293B'}
                opacity={0.6}
              />
              <XAxis
                dataKey="month"
                stroke={isLight ? '#64748B' : '#7F8BA3'}
                axisLine={{ stroke: isLight ? '#CBD5E1' : '#334155' }}
                tick={{ fill: isLight ? '#64748B' : '#94A3B8', fontSize: 11, fontFamily: 'monospace' }}
                tickLine={false}
              />
              <YAxis
                stroke={isLight ? '#64748B' : '#7F8BA3'}
                axisLine={{ stroke: isLight ? '#CBD5E1' : '#334155' }}
                tick={{ fill: isLight ? '#64748B' : '#94A3B8', fontSize: 11, fontFamily: 'monospace' }}
                tickLine={false}
                domain={[50, 100]}
                unit="%"
              />
              <Tooltip
                content={({ active, payload }) => (
                  <CompactOverallBandTooltip active={active} payload={payload} />
                )}
              />
              <ReferenceLine
                y={90}
                stroke="#14B8A6"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                label={{
                  value: 'Target Benchmark (90%)',
                  fill: '#14B8A6',
                  fontSize: 10,
                  position: 'insideTopRight',
                  fontFamily: 'monospace'
                }}
              />
              <ReferenceLine
                y={75}
                stroke="#38BDF8"
                strokeDasharray="4 4"
                label={{
                  value: '75% Baseline (Managed)',
                  fill: '#38BDF8',
                  fontSize: 10,
                  position: 'insideTopRight',
                  fontFamily: 'monospace'
                }}
              />
              <Area
                type="monotone"
                dataKey="overall"
                stroke="#8B5CF6"
                strokeWidth={3.5}
                fillOpacity={1}
                fill="url(#maturityScoreGradient)"
                name="Overall GRC Maturity Index"
                activeDot={{ r: 7, fill: '#8B5CF6', stroke: '#ffffff', strokeWidth: 2.5 }}
              />
            </AreaChart>
          ) : activeViewMode === 'CONTROLS_VELOCITY' ? (
            <LineChart
              data={SIX_MONTH_MATURITY_DATA}
              margin={{ top: 15, right: 30, left: -10, bottom: 5 }}
            >
              <CartesianGrid
                strokeDasharray="2 4"
                stroke={isLight ? '#E2E8F0' : '#1E293B'}
                opacity={0.6}
              />
              <XAxis
                dataKey="month"
                stroke={isLight ? '#64748B' : '#7F8BA3'}
                axisLine={{ stroke: isLight ? '#CBD5E1' : '#334155' }}
                tick={{ fill: isLight ? '#64748B' : '#94A3B8', fontSize: 11, fontFamily: 'monospace' }}
                tickLine={false}
              />
              <YAxis
                stroke={isLight ? '#64748B' : '#7F8BA3'}
                axisLine={{ stroke: isLight ? '#CBD5E1' : '#334155' }}
                tick={{ fill: isLight ? '#64748B' : '#94A3B8', fontSize: 11, fontFamily: 'monospace' }}
                tickLine={false}
                domain={[0, 240]}
                unit=" ctrl"
              />
              <Tooltip
                content={({ active, payload }) => (
                  <CompactControlsVelocityTooltip active={active} payload={payload} />
                )}
              />
              <ReferenceLine
                y={235}
                stroke="#8B5CF6"
                strokeDasharray="4 4"
                label={{
                  value: 'Total In-Scope Controls (235)',
                  fill: '#8B5CF6',
                  fontSize: 10,
                  position: 'insideTopRight',
                  fontFamily: 'monospace'
                }}
              />
              <Line
                type="monotone"
                dataKey="activeControlsTested"
                stroke="#8B5CF6"
                strokeWidth={3.5}
                name="Controls Tested"
                dot={{ r: 4.5, fill: '#8B5CF6' }}
                activeDot={{ r: 7, fill: '#8B5CF6', stroke: '#fff', strokeWidth: 2.5 }}
              />
            </LineChart>
          ) : (
            <LineChart
              data={SIX_MONTH_MATURITY_DATA}
              margin={{ top: 15, right: 30, left: -10, bottom: 5 }}
            >
              <defs>
                <filter id="glowShadow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="4" stdDeviation="4" floodOpacity="0.3" floodColor="#8B5CF6" />
                </filter>
              </defs>
              <CartesianGrid
                strokeDasharray="2 4"
                stroke={isLight ? '#E2E8F0' : '#1E293B'}
                opacity={0.6}
              />
              <XAxis
                dataKey="month"
                stroke={isLight ? '#64748B' : '#7F8BA3'}
                axisLine={{ stroke: isLight ? '#CBD5E1' : '#334155' }}
                tick={{ fill: isLight ? '#64748B' : '#94A3B8', fontSize: 11, fontFamily: 'monospace' }}
                tickLine={false}
              />
              <YAxis
                stroke={isLight ? '#64748B' : '#7F8BA3'}
                axisLine={{ stroke: isLight ? '#CBD5E1' : '#334155' }}
                tick={{ fill: isLight ? '#64748B' : '#94A3B8', fontSize: 11, fontFamily: 'monospace' }}
                tickLine={false}
                domain={[45, 100]}
                unit="%"
              />
              <Tooltip
                content={({ active, payload }) => (
                  <CompactMultiFrameworkTooltip
                    active={active}
                    payload={payload}
                    visibleFrameworks={visibleFrameworks}
                  />
                )}
              />
              <ReferenceLine
                y={90}
                stroke="#14B8A6"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                label={{
                  value: 'Target Benchmark (90%)',
                  fill: '#14B8A6',
                  fontSize: 10,
                  position: 'insideTopRight',
                  fontFamily: 'monospace'
                }}
              />
              {/* Overall GRC Line */}
              {visibleFrameworks.overall && (
                <Line
                  type="monotone"
                  dataKey="overall"
                  stroke="#8B5CF6"
                  strokeWidth={3.5}
                  name="Overall GRC"
                  dot={{ r: 4, fill: '#8B5CF6', stroke: isLight ? '#fff' : '#0B101E', strokeWidth: 2 }}
                  activeDot={{ r: 7, fill: '#8B5CF6', stroke: '#FFFFFF', strokeWidth: 2.5 }}
                />
              )}
              {/* ISO 27001 */}
              {visibleFrameworks.iso27001 && (
                <Line
                  type="monotone"
                  dataKey="iso27001"
                  stroke="#38BDF8"
                  strokeWidth={2.5}
                  name="ISO 27001"
                  dot={{ r: 3, fill: '#38BDF8' }}
                  activeDot={{ r: 6, fill: '#38BDF8', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              )}
              {/* ISO 42001 */}
              {visibleFrameworks.iso42001 && (
                <Line
                  type="monotone"
                  dataKey="iso42001"
                  stroke="#C084FC"
                  strokeWidth={2.5}
                  name="ISO 42001"
                  dot={{ r: 3, fill: '#C084FC' }}
                  activeDot={{ r: 6, fill: '#C084FC', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              )}
              {/* MAS TRM */}
              {visibleFrameworks.masTrm && (
                <Line
                  type="monotone"
                  dataKey="masTrm"
                  stroke="#F43F5E"
                  strokeWidth={2.5}
                  name="MAS TRM"
                  dot={{ r: 3, fill: '#F43F5E' }}
                  activeDot={{ r: 6, fill: '#F43F5E', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              )}
              {/* SOC 2 */}
              {visibleFrameworks.soc2 && (
                <Line
                  type="monotone"
                  dataKey="soc2"
                  stroke="#34D399"
                  strokeWidth={2.5}
                  name="SOC 2"
                  dot={{ r: 3, fill: '#34D399' }}
                  activeDot={{ r: 6, fill: '#34D399', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              )}
              {/* Privacy */}
              {visibleFrameworks.privacy && (
                <Line
                  type="monotone"
                  dataKey="privacy"
                  stroke="#FBBF24"
                  strokeWidth={2.5}
                  name="Privacy Regs"
                  dot={{ r: 3, fill: '#FBBF24' }}
                  activeDot={{ r: 6, fill: '#FBBF24', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              )}
            </LineChart>
          )}
        </ResponsiveContainer>

        {/* Floating Milestone Callout Marker on July 2026 (Benchmark Cross) */}
        <div className="absolute bottom-16 left-[58%] transform -translate-x-1/2 pointer-events-none hidden md:block">
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-indigo-950/80 backdrop-blur-md border border-indigo-500/40 text-indigo-300 text-[10px] font-mono shadow-lg">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
            <span>Jul 2026: Threshold Surpassed (89.4%)</span>
          </div>
        </div>
      </div>

      {/* 5. Interactive 6-Month Milestone Ledger Rail */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold uppercase tracking-wider font-mono text-slate-500 dark:text-slate-400">
              6-Month Milestone Ledger (Click Month to Inspect)
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Interactive Scrubber
            </span>
          </div>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            Selected:{' '}
            <strong className={isLight ? 'text-slate-900 font-bold' : 'text-white font-bold'}>
              {activeMonthData.month}
            </strong>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {SIX_MONTH_MATURITY_DATA.map((item, idx) => {
            const isSelected = idx === selectedMonthIndex;
            const deltaPrev = idx > 0 ? parseFloat((item.overall - SIX_MONTH_MATURITY_DATA[idx - 1].overall).toFixed(1)) : null;

            return (
              <motion.button
                key={item.month}
                onClick={() => {
                  setSelectedMonthIndex(idx);
                  if (idx === SIX_MONTH_MATURITY_DATA.length - 1) {
                    triggerConfetti();
                  }
                }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                className={`relative p-3 rounded-xl border text-left transition-all duration-200 cursor-pointer overflow-hidden ${
                  isSelected
                    ? isLight
                      ? 'bg-indigo-50/90 border-indigo-500 shadow-md ring-2 ring-indigo-500/30'
                      : 'bg-gradient-to-br from-[#121932] to-[#0E1528] border-indigo-400 shadow-[0_8px_20px_rgba(99,102,241,0.25)] ring-2 ring-indigo-500/40'
                    : isLight
                      ? 'bg-white hover:bg-slate-50 border-slate-200/90'
                      : 'bg-[#0B101E]/80 hover:bg-[#111A2D] border-slate-800'
                }`}
              >
                {/* Active Indicator Top Glow Bar */}
                {isSelected && (
                  <motion.div
                    layoutId="activeMonthTopGlow"
                    className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-teal-400"
                  />
                )}

                <div className="flex items-center justify-between mb-1.5">
                  <span className={`text-xs font-bold font-mono ${
                    isSelected
                      ? isLight ? 'text-indigo-950 font-bold' : 'text-white font-bold'
                      : isLight ? 'text-slate-900 font-semibold' : 'text-slate-200'
                  }`}>
                    {item.month}
                  </span>
                  {deltaPrev !== null && (
                    <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/15 px-1.5 py-0.2 rounded border border-emerald-500/25">
                      +{deltaPrev}%
                    </span>
                  )}
                </div>

                <div className="flex items-baseline space-x-1.5">
                  <span className={`text-base font-black font-mono tracking-tight tabular-nums ${
                    isSelected
                      ? isLight ? 'text-indigo-600' : 'text-indigo-300'
                      : isLight ? 'text-slate-900' : 'text-white'
                  }`}>
                    {item.overall}%
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">score</span>
                </div>

                <p className={`text-[10px] line-clamp-2 mt-1.5 leading-snug font-sans ${
                  isSelected
                    ? isLight ? 'text-indigo-900 font-medium' : 'text-slate-300 font-medium'
                    : isLight ? 'text-slate-500' : 'text-slate-400'
                }`}>
                  {item.keyMilestone}
                </p>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* 6. Selected Month Detailed Governance Dossier (Executive Attestation Memo) */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeMonthData.month}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className={`p-5 rounded-xl border transition-all relative overflow-hidden ${
            isLight
              ? 'bg-gradient-to-r from-slate-50 to-indigo-50/40 border-slate-200 text-slate-800'
              : 'bg-gradient-to-r from-[#0C1222] via-[#0D1528] to-[#0A0E1C] border-slate-800 text-slate-100 shadow-xl'
          }`}
        >
          {/* Subtle Certified Audit Watermark Badge */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 mb-3.5 border-b border-slate-200/80 dark:border-slate-800/80 gap-3">
            <div className="flex items-center space-x-2.5 flex-wrap gap-y-1">
              <div className="w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <Calendar className="w-4 h-4" />
              </div>
              <h3 className={`text-xs sm:text-sm font-bold tracking-tight ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}>
                {activeMonthData.month} Governance Dossier & Audit Validation
              </h3>
              <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full border bg-indigo-500/15 text-indigo-300 border-indigo-500/30 font-semibold">
                {activeMonthData.dateRange}
              </span>
            </div>

            <div className="flex items-center space-x-2 text-xs font-mono">
              <span className="text-slate-500 dark:text-slate-400">Auditor Signoff:</span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-200/60 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 font-semibold text-slate-900 dark:text-white flex items-center space-x-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 inline" />
                <span>{activeMonthData.auditorSignoff}</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
            {/* Col 1: Audit Milestone Achieved */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold tracking-wider font-mono text-slate-500 dark:text-slate-400 block">
                Audit Milestone Achieved
              </span>
              <div className="p-3 rounded-lg bg-white/50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/60">
                <p className="font-medium leading-relaxed text-slate-700 dark:text-slate-300">
                  {activeMonthData.keyMilestone}
                </p>
                <div className="mt-2.5 pt-2 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-[11px] font-mono">
                  <span className="text-slate-500 dark:text-slate-400">Status Gate:</span>
                  <span className="text-emerald-400 font-bold flex items-center">
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    Verified & Ratified
                  </span>
                </div>
              </div>
            </div>

            {/* Col 2: Operational Implementation */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold tracking-wider font-mono text-slate-500 dark:text-slate-400 block">
                Operational Implementation
              </span>
              <div className="p-3 rounded-lg bg-white/50 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/60 space-y-2 font-mono text-[11px]">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">Controls Tested:</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {activeMonthData.activeControlsTested} / {activeMonthData.totalControls}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">Evidence Verification:</span>
                  <span className="font-bold text-emerald-400">{activeMonthData.evidenceVerificationRate}%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">Open NCs / Findings:</span>
                  <span className="font-bold text-rose-400">{activeMonthData.openFindings}</span>
                </div>
              </div>
            </div>

            {/* Col 3: Framework Maturity Breakdown */}
            <div className="space-y-2">
              <span className="text-[10px] uppercase font-bold tracking-wider font-mono text-slate-500 dark:text-slate-400 block">
                Framework Maturity Breakdown
              </span>
              <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
                <div className="p-2 rounded-lg bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800/80 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-sky-400 font-bold">ISO 27001</span>
                    <strong className="text-slate-900 dark:text-white">{activeMonthData.iso27001}%</strong>
                  </div>
                  <div className="w-full h-1 rounded-full bg-slate-200 dark:bg-slate-800 mt-1.5 overflow-hidden">
                    <div className="h-full rounded-full bg-sky-400" style={{ width: `${activeMonthData.iso27001}%` }} />
                  </div>
                </div>

                <div className="p-2 rounded-lg bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800/80 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-purple-400 font-bold">ISO 42001</span>
                    <strong className="text-slate-900 dark:text-white">{activeMonthData.iso42001}%</strong>
                  </div>
                  <div className="w-full h-1 rounded-full bg-slate-200 dark:bg-slate-800 mt-1.5 overflow-hidden">
                    <div className="h-full rounded-full bg-purple-400" style={{ width: `${activeMonthData.iso42001}%` }} />
                  </div>
                </div>

                <div className="p-2 rounded-lg bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800/80 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-rose-400 font-bold">MAS TRM</span>
                    <strong className="text-slate-900 dark:text-white">{activeMonthData.masTrm}%</strong>
                  </div>
                  <div className="w-full h-1 rounded-full bg-slate-200 dark:bg-slate-800 mt-1.5 overflow-hidden">
                    <div className="h-full rounded-full bg-rose-400" style={{ width: `${activeMonthData.masTrm}%` }} />
                  </div>
                </div>

                <div className="p-2 rounded-lg bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800/80 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-400 font-bold">SOC 2</span>
                    <strong className="text-slate-900 dark:text-white">{activeMonthData.soc2}%</strong>
                  </div>
                  <div className="w-full h-1 rounded-full bg-slate-200 dark:bg-slate-800 mt-1.5 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-400" style={{ width: `${activeMonthData.soc2}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Cryptographic Proof Hash Bar */}
          <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-slate-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] font-mono">
            <div className="flex items-center space-x-2 text-slate-500 dark:text-slate-400">
              <Hash className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span>Attestation Fingerprint:</span>
              <span className="text-indigo-400 font-mono font-semibold select-all">
                {activeMonthData.attestationHash || 'SHA256:verified_root_anchor'}
              </span>
            </div>
            <button
              onClick={handleCopyHash}
              className="inline-flex items-center space-x-1.5 text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer self-start sm:self-auto"
            >
              {copiedHash ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 font-semibold">Fingerprint Copied</span>
                </>
              ) : (
                <>
                  <span>Copy Proof Hash</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* 7. Footer CMMI Maturity Scale Benchmark Legend */}
      <div
        className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between text-[11px] gap-2.5 transition-all ${
          isLight
            ? 'bg-indigo-50/60 border-indigo-200/80 text-indigo-950'
            : 'bg-[#0B101E]/90 border-slate-800 text-slate-300'
        }`}
      >
        <div className="flex items-center space-x-2">
          <Sparkles className="w-4 h-4 shrink-0 text-indigo-400" />
          <span>
            <strong className={isLight ? 'text-slate-900 font-bold' : 'text-white font-bold'}>
              GRC CMMI Maturity Scale:
            </strong>{' '}
            Level 5: Optimizing (&ge;90%) &bull; Level 4: Quantitatively Managed (75-89%) &bull; Level 3: Defined (60-74%)
          </span>
        </div>
        {onNavigateModule && (
          <button
            onClick={() => onNavigateModule('analytics')}
            className="inline-flex items-center space-x-1 font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer shrink-0"
          >
            <span>Deep-Dive Analytics</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
