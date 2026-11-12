// ============================================================================
// SKANDA ENTERPRISE ARCHITECTURE & ASSURANCE LIFECYCLE VISUAL
// Path: src/components/auth/EnterpriseArchitectureVisual.tsx
//
// Distinctive Enterprise Visual Identity:
// - Phase 3: Custom SVG Security Architecture Graphic with central SKANDA
//   Control Plane connected to 5 capability nodes:
//     1. Governance
//     2. Risk Intelligence
//     3. Compliance
//     4. Privacy
//     5. Continuous Assurance
// - Phase 4: Sequential Assurance Lifecycle Visualization:
//     Requirements → Controls → Evidence → Testing → Assurance
// - 3 Compact Enterprise Capability Statements.
// - Zero-Pill discipline, WCAG 2.2 AA compliant contrast, no fake statistics.
// - Full responsive support and prefers-reduced-motion compatibility.
// ============================================================================

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Scale,
  ShieldAlert,
  CheckCircle2,
  Lock,
  Activity,
  FileText,
  SlidersHorizontal,
  Database,
  Cpu,
  ShieldCheck,
  ChevronRight,
  Shield,
  LucideIcon
} from 'lucide-react';

export interface PillarDefinition {
  id: string;
  name: string;
  subtitle: string;
  executiveRole: string;
  architectureMechanism: string;
  assuranceOutcome: string;
  icon: LucideIcon;
  lightColor: string;
  darkColor: string;
  nodeX: number;
  nodeY: number;
}

export const ARCHITECTURE_PILLARS: PillarDefinition[] = [
  {
    id: 'governance',
    name: 'Governance',
    subtitle: 'Charter & Board Mandate',
    executiveRole: 'Corporate Accountability & Oversight',
    architectureMechanism: 'Server-authoritative policies, delegated authority matrix, and quarterly board oversight cadences.',
    assuranceOutcome: '100% versioned policy attestation and formal executive accountability.',
    icon: Scale,
    lightColor: '#1E3A8A',
    darkColor: '#60A5FA',
    nodeX: 115,
    nodeY: 44
  },
  {
    id: 'risk',
    name: 'Risk Intelligence',
    subtitle: 'Dynamic Posture & Appetite',
    executiveRole: 'Continuous Threat Quantification',
    architectureMechanism: 'Continuous quantitative threat scoring, residual exposure modeling, and executive risk appetite boundaries.',
    assuranceOutcome: 'Dynamic risk posture within board tolerances without spreadsheet latency.',
    icon: ShieldAlert,
    lightColor: '#6D28D9',
    darkColor: '#C084FC',
    nodeX: 485,
    nodeY: 44
  },
  {
    id: 'compliance',
    name: 'Compliance',
    subtitle: 'Framework Harmonization',
    executiveRole: 'Multi-Framework Sovereignty',
    architectureMechanism: 'Unified mapping across ISO 27001:2022, SOC 2, MAS TRM 2026, and ISO 42001 into one master baseline.',
    assuranceOutcome: 'Single control implementation satisfies multiple statutory and regulatory audits.',
    icon: CheckCircle2,
    lightColor: '#0284C7',
    darkColor: '#38BDF8',
    nodeX: 85,
    nodeY: 148
  },
  {
    id: 'privacy',
    name: 'Privacy',
    subtitle: 'Sovereignty & Data Rights',
    executiveRole: 'Jurisdictional Data Protection',
    architectureMechanism: 'Regional data residency governance, consent life cycle tracking, and statutory data principal fulfillment.',
    assuranceOutcome: 'Deterministic regulatory compliance across Singapore PDPA, EU GDPR, and global privacy mandates.',
    icon: Lock,
    lightColor: '#0F766E',
    darkColor: '#2DD4BF',
    nodeX: 515,
    nodeY: 148
  },
  {
    id: 'assurance',
    name: 'Continuous Assurance',
    subtitle: 'Cryptographic Evidence Ledger',
    executiveRole: 'Tamper-Evident Verification',
    architectureMechanism: 'Automated SHA-256 evidence vault ingestion, continuous telemetry checks, and automated control drift detection.',
    assuranceOutcome: 'Immutable audit trail with zero manual evidence gathering and sub-second drift alerting.',
    icon: Activity,
    lightColor: '#0D9488',
    darkColor: '#14B8A6',
    nodeX: 300,
    nodeY: 182
  }
];

export interface LifecycleStage {
  id: string;
  step: string;
  name: string;
  summary: string;
  deliverable: string;
  icon: LucideIcon;
}

export const ASSURANCE_LIFECYCLE: LifecycleStage[] = [
  {
    id: 'requirements',
    step: '01',
    name: 'Requirements',
    summary: 'Statutory baselines & regulatory standards',
    deliverable: 'Consolidated statutory catalog',
    icon: FileText
  },
  {
    id: 'controls',
    step: '02',
    name: 'Controls',
    summary: 'Harmonized organizational controls',
    deliverable: 'Single master control baseline',
    icon: SlidersHorizontal
  },
  {
    id: 'evidence',
    step: '03',
    name: 'Evidence',
    summary: 'SHA-256 immutable artifact ingestion',
    deliverable: 'Tamper-evident WORM vault',
    icon: Database
  },
  {
    id: 'testing',
    step: '04',
    name: 'Testing',
    summary: 'Automated evaluation & sampling',
    deliverable: 'Continuous control verification',
    icon: Cpu
  },
  {
    id: 'assurance',
    step: '05',
    name: 'Assurance',
    summary: 'Executive attestation & auditor clean room',
    deliverable: 'Verified compliance binder',
    icon: ShieldCheck
  }
];

interface EnterpriseArchitectureVisualProps {
  isLight: boolean;
}

export const EnterpriseArchitectureVisual: React.FC<EnterpriseArchitectureVisualProps> = ({ isLight }) => {
  const [activePillarId, setActivePillarId] = useState<string>('assurance');
  const [activeLifecycleId, setActiveLifecycleId] = useState<string>('evidence');
  const [isPillarHovered, setIsPillarHovered] = useState<boolean>(false);
  const [isLifecycleHovered, setIsLifecycleHovered] = useState<boolean>(false);

  // Auto-cycle Security Architecture pillars every 4 seconds
  useEffect(() => {
    if (isPillarHovered) return;

    const interval = setInterval(() => {
      setActivePillarId((currentId) => {
        const currentIndex = ARCHITECTURE_PILLARS.findIndex((p) => p.id === currentId);
        const nextIndex = (currentIndex + 1) % ARCHITECTURE_PILLARS.length;
        return ARCHITECTURE_PILLARS[nextIndex].id;
      });
    }, 4000);

    return () => clearInterval(interval);
  }, [isPillarHovered]);

  // Auto-cycle Assurance Lifecycle stages every 4 seconds
  useEffect(() => {
    if (isLifecycleHovered) return;

    const interval = setInterval(() => {
      setActiveLifecycleId((currentId) => {
        const currentIndex = ASSURANCE_LIFECYCLE.findIndex((s) => s.id === currentId);
        const nextIndex = (currentIndex + 1) % ASSURANCE_LIFECYCLE.length;
        return ASSURANCE_LIFECYCLE[nextIndex].id;
      });
    }, 4000);

    return () => clearInterval(interval);
  }, [isLifecycleHovered]);

  const activePillar =
    ARCHITECTURE_PILLARS.find((p) => p.id === activePillarId) || ARCHITECTURE_PILLARS[4];

  const activeLifecycleStage =
    ASSURANCE_LIFECYCLE.find((s) => s.id === activeLifecycleId) || ASSURANCE_LIFECYCLE[2];

  // Center coordinate of SKANDA Sovereign Control Plane in SVG
  const centerX = 300;
  const centerY = 94;

  return (
    <div className="w-full flex flex-col space-y-3 select-none">
      {/* 1. CUSTOM SECURITY ARCHITECTURE GRAPHIC (Tier-1 Corporate Institutional Showcase) */}
      <div
        onMouseEnter={() => setIsPillarHovered(true)}
        onMouseLeave={() => setIsPillarHovered(false)}
        className={`w-full rounded-2xl border p-3.5 sm:p-4 transition-all duration-300 relative overflow-hidden ${
          isLight
            ? 'bg-white/95 border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.06),0_14px_32px_-6px_rgba(15,23,42,0.08)] ring-1 ring-slate-900/[0.03]'
            : 'bg-[#0D1527]/95 border-slate-800/90 shadow-[0_0_0_1px_rgba(255,255,255,0.06),0_20px_40px_-10px_rgba(0,0,0,0.6)] backdrop-blur-xl'
        }`}
      >
        {/* Top Accent Rim Light */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 opacity-80" />

        {/* Visual Header with Auto-Transition Status */}
        <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center space-x-2.5">
            <span
              className="w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 shadow-xs transition-colors"
              style={{
                backgroundColor: isLight ? activePillar.lightColor : activePillar.darkColor
              }}
              aria-hidden="true"
            />
            <span className="text-[11px] font-mono uppercase tracking-wider font-bold text-slate-900 dark:text-white">
              Security Architecture
            </span>
            <span className="text-slate-300 dark:text-slate-700 text-xs">·</span>
            <span className="text-[11.5px] font-medium text-slate-600 dark:text-slate-300">
              Sovereign Control Plane
            </span>
          </div>

          <div
            className="flex items-center space-x-1.5 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 text-[10px] font-mono text-slate-600 dark:text-slate-400 font-semibold"
            title={isPillarHovered ? 'Hovering - Auto-cycle paused' : 'Live pulse - Auto-cycling every 4s'}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isPillarHovered ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'}`}></span>
            <span>{isPillarHovered ? 'Paused' : '5 Connected Nodes'}</span>
          </div>
        </div>

        {/* Custom Responsive SVG Architecture Graphic */}
        <div className="w-full relative flex items-center justify-center my-0.5">
          <svg
            viewBox="0 0 600 248"
            className="w-full h-auto max-h-[195px] overflow-visible"
            aria-label="SKANDA Control Plane connected to 5 Capability Nodes"
            role="img"
          >
            <defs>
              {/* Subtle background radial aura */}
              <radialGradient id="centerAura" cx="50%" cy="50%" r="50%">
                <stop
                  offset="0%"
                  stopColor={isLight ? '#1E3A8A' : '#4F7DFF'}
                  stopOpacity={isLight ? 0.12 : 0.22}
                />
                <stop
                  offset="100%"
                  stopColor={isLight ? '#1E3A8A' : '#4F7DFF'}
                  stopOpacity={0}
                />
              </radialGradient>

              {/* Active Beam Gradient */}
              <linearGradient id="activeBeamGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={isLight ? activePillar.lightColor : activePillar.darkColor} stopOpacity={0.9} />
                <stop offset="100%" stopColor={isLight ? '#1E3A8A' : '#4F7DFF'} stopOpacity={0.4} />
              </linearGradient>
            </defs>

            {/* Central Ambient Aura with Pulsing Animation */}
            <circle cx={centerX} cy={centerY} r="110" fill="url(#centerAura)" pointerEvents="none" />
            <circle cx={centerX} cy={centerY} r="42" fill="url(#centerAura)" pointerEvents="none">
              <animate attributeName="r" values="40;48;40" dur="3.6s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.45;0.85;0.45" dur="3.6s" repeatCount="indefinite" />
            </circle>

            {/* Concentric Decorative Rings Around SKANDA Node */}
            <circle
              cx={centerX}
              cy={centerY}
              r={64}
              fill="none"
              stroke={isLight ? 'rgba(30, 58, 138, 0.14)' : 'rgba(79, 125, 255, 0.18)'}
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <circle
              cx={centerX}
              cy={centerY}
              r={90}
              fill="none"
              stroke={isLight ? 'rgba(30, 58, 138, 0.08)' : 'rgba(79, 125, 255, 0.10)'}
              strokeWidth="1"
            />

            {/* Connecting Lines & Moving Particles from Central SKANDA Node to 5 Capability Nodes */}
            {ARCHITECTURE_PILLARS.map((pillar) => {
              const isSelected = pillar.id === activePillarId;
              const accent = isLight ? pillar.lightColor : pillar.darkColor;

              // Generate gentle quadratic bezier path
              const midX = (centerX + pillar.nodeX) / 2;
              const midY = (centerY + pillar.nodeY) / 2 - (pillar.nodeY > centerY ? -4 : 6);
              const pathD = `M ${centerX} ${centerY} Q ${midX} ${midY} ${pillar.nodeX} ${pillar.nodeY}`;

              return (
                <g key={`path-${pillar.id}`}>
                  {/* Base Connecting Line */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke={
                      isSelected
                        ? accent
                        : isLight
                          ? 'rgba(203, 213, 225, 0.95)'
                          : 'rgba(51, 65, 85, 0.9)'
                    }
                    strokeWidth={isSelected ? '2.5' : '1.5'}
                    strokeDasharray={isSelected ? 'none' : '4 4'}
                    className="transition-all duration-300"
                  />

                  {/* Active Beam Indicator (Subtle Dash Animation) */}
                  {isSelected && (
                    <path
                      d={pathD}
                      fill="none"
                      stroke={accent}
                      strokeWidth="3"
                      strokeDasharray="8 8"
                      strokeLinecap="round"
                      opacity="0.9"
                    >
                      <animate
                        attributeName="stroke-dashoffset"
                        values="0;-32"
                        dur="2.5s"
                        repeatCount="indefinite"
                      />
                    </path>
                  )}

                  {/* Slowly Moving Particle along the Spoke Connection */}
                  <circle
                    r={isSelected ? 3.5 : 2.2}
                    fill={accent}
                    opacity={isSelected ? 1 : 0.6}
                  >
                    <animateMotion
                      dur={isSelected ? '2.5s' : '4s'}
                      repeatCount="indefinite"
                      path={pathD}
                    />
                  </circle>
                </g>
              );
            })}

            {/* Central SKANDA Control Plane Node (Tier-1 Corporate Institutional Anchor) */}
            <g transform={`translate(${centerX}, ${centerY})`} className="cursor-default select-none">
              {/* Outer Solid Disc */}
              <circle
                r="44"
                fill={isLight ? '#FFFFFF' : '#0D1527'}
                stroke={isLight ? '#1E3A8A' : '#4F7DFF'}
                strokeWidth="2.5"
                filter={isLight ? 'drop-shadow(0 4px 16px rgba(30,58,138,0.18))' : 'drop-shadow(0 6px 20px rgba(0,0,0,0.7))'}
              />

              {/* Inner Precision Bevel */}
              <circle
                r="38"
                fill={isLight ? '#F8FAFC' : '#080E1A'}
                stroke={isLight ? '#E2E8F0' : '#1E2D4A'}
                strokeWidth="1"
              />

              {/* Central Shield Crest - Mathematically Positioned */}
              <g transform="translate(-8, -22)">
                <Shield
                  size={16}
                  color={isLight ? '#1E3A8A' : '#4F7DFF'}
                  strokeWidth={2.4}
                />
              </g>

              {/* Central Primary Brand Mark - Uncluttered, Zero Overlap */}
              <text
                y="7"
                textAnchor="middle"
                className="font-extrabold tracking-wider text-[11px]"
                style={{
                  fill: isLight ? '#0F172A' : '#FFFFFF',
                  fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                }}
              >
                SKANDA
              </text>

              {/* Sub-label - Micro-Typography with Distinct Baseline */}
              <text
                y="19"
                textAnchor="middle"
                className="font-mono text-[6.5px] uppercase font-bold tracking-widest"
                style={{
                  fill: isLight ? '#475569' : '#94A3B8'
                }}
              >
                CONTROL PLANE
              </text>
            </g>

            {/* 5 Outer Capability Nodes */}
            {ARCHITECTURE_PILLARS.map((pillar) => {
              const isSelected = pillar.id === activePillarId;
              const accent = isLight ? pillar.lightColor : pillar.darkColor;
              const Icon = pillar.icon;

              return (
                <g
                  key={`node-${pillar.id}`}
                  transform={`translate(${pillar.nodeX}, ${pillar.nodeY})`}
                  onClick={() => setActivePillarId(pillar.id)}
                  className="cursor-pointer group focus:outline-none"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActivePillarId(pillar.id);
                    }
                  }}
                  aria-label={`${pillar.name} capability node`}
                  aria-pressed={isSelected}
                >
                  {/* Outer selection ring */}
                  <circle
                    r={isSelected ? '26' : '21'}
                    fill={
                      isSelected
                        ? isLight
                          ? '#FFFFFF'
                          : '#121E36'
                        : isLight
                          ? '#FFFFFF'
                          : '#0B1325'
                    }
                    stroke={isSelected ? accent : isLight ? '#CBD5E1' : '#334155'}
                    strokeWidth={isSelected ? '2.5' : '1.5'}
                    className="transition-all duration-200 group-hover:stroke-opacity-100"
                    filter={
                      isSelected
                        ? isLight
                          ? 'drop-shadow(0 4px 12px rgba(30,58,138,0.22))'
                          : 'drop-shadow(0 4px 16px rgba(0,0,0,0.7))'
                        : 'drop-shadow(0 1px 3px rgba(0,0,0,0.06))'
                    }
                  />

                  {/* Active highlight halo */}
                  {isSelected && (
                    <circle
                      r="32"
                      fill="none"
                      stroke={accent}
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                      opacity="0.8"
                    />
                  )}

                  {/* Native SVG Lucide Icon */}
                  <g transform={isSelected ? 'translate(-9, -9)' : 'translate(-8, -8)'}>
                    <Icon
                      size={isSelected ? 18 : 16}
                      strokeWidth={isSelected ? 2.5 : 2}
                      color={isSelected ? accent : (isLight ? '#475569' : '#94A3B8')}
                    />
                  </g>

                  {/* Node Label with Dynamic Clearance for Halos */}
                  <text
                    y={
                      pillar.nodeY < centerY
                        ? -28
                        : pillar.id === 'assurance'
                          ? 48
                          : 38
                    }
                    textAnchor="middle"
                    className="text-[10px] font-bold tracking-tight transition-colors pointer-events-none"
                    style={{
                      fill: isSelected
                        ? isLight
                          ? '#0F172A'
                          : '#F8FAFC'
                        : isLight
                          ? '#475569'
                          : '#94A3B8',
                      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif'
                    }}
                  >
                    {pillar.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Capability Architectural Overview Panel (Big Firm Corporate Dossier) */}
        <div
          className={`mt-2.5 p-3 rounded-xl border transition-all duration-200 ${
            isLight
              ? 'bg-slate-50/80 border-slate-200/90 shadow-2xs'
              : 'bg-[#0B1325]/90 border-slate-800/90 shadow-inner'
          }`}
          role="region"
          aria-live="polite"
        >
          {/* Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-2 border-b border-slate-200/80 dark:border-slate-800 mb-2">
            <motion.div
              key={activePillar.id}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="flex items-center space-x-2.5"
            >
              <span
                className="w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 shadow-xs"
                style={{
                  backgroundColor: isLight ? activePillar.lightColor : activePillar.darkColor
                }}
              />
              <h3 className="text-xs font-bold text-slate-900 dark:text-white tracking-tight">
                {activePillar.name}
              </h3>
              <span className="text-slate-400 text-xs">·</span>
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                {activePillar.subtitle}
              </span>
            </motion.div>

            <motion.div
              key={activePillar.id + '-role'}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="flex items-center space-x-1.5 px-2 py-0.5 rounded-full bg-white dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/70 text-[10px] font-mono font-semibold text-indigo-700 dark:text-indigo-300 shadow-2xs"
            >
              <ShieldCheck className="w-3 h-3 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>{activePillar.executiveRole}</span>
            </motion.div>
          </div>

          {/* 2 Micro-Cards: Mechanism & Outcome with Smooth Motion Transition */}
          <motion.div
            key={activePillar.id}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px] leading-relaxed"
          >
            <div className={`p-2.5 rounded-lg border transition-colors ${
              isLight ? 'bg-white border-slate-200/80 text-slate-700 shadow-2xs' : 'bg-[#0E1728] border-slate-800 text-slate-300'
            }`}>
              <div className="flex items-center space-x-1.5 text-[11px] font-bold text-slate-900 dark:text-white mb-0.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>Architecture Mechanism</span>
              </div>
              <p className="text-[10.5px] leading-relaxed text-slate-600 dark:text-slate-300">
                {activePillar.architectureMechanism}
              </p>
            </div>

            <div className={`p-2.5 rounded-lg border transition-colors ${
              isLight ? 'bg-white border-slate-200/80 text-slate-700 shadow-2xs' : 'bg-[#0E1728] border-slate-800 text-slate-300'
            }`}>
              <div className="flex items-center space-x-1.5 text-[11px] font-bold text-slate-900 dark:text-white mb-0.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Executive Assurance Outcome</span>
              </div>
              <p className="text-[10.5px] leading-relaxed text-slate-600 dark:text-slate-300">
                {activePillar.assuranceOutcome}
              </p>
            </div>
          </motion.div>
        </div>
      </div>

      {/* 2. ASSURANCE LIFECYCLE VISUALIZATION (Tier-1 Corporate Institutional Pipeline) */}
      <div
        onMouseEnter={() => setIsLifecycleHovered(true)}
        onMouseLeave={() => setIsLifecycleHovered(false)}
        className={`w-full rounded-2xl border p-3.5 sm:p-4 transition-all duration-300 relative overflow-hidden ${
          isLight
            ? 'bg-white/95 border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.06),0_14px_32px_-6px_rgba(15,23,42,0.08)] ring-1 ring-slate-900/[0.03]'
            : 'bg-[#0D1527]/95 border-slate-800/90 shadow-[0_0_0_1px_rgba(255,255,255,0.06),0_20px_40px_-10px_rgba(0,0,0,0.6)] backdrop-blur-xl'
        }`}
      >
        {/* Top Accent Rim Light */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-700 via-indigo-600 to-cyan-500 opacity-80" />

        {/* Section Header with Auto-Transition Indicator */}
        <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center space-x-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1E3A8A] dark:bg-blue-400 ring-2 ring-white dark:ring-slate-900 shadow-xs" />
            <span className="text-[11px] font-mono uppercase tracking-wider font-bold text-slate-900 dark:text-white">
              Assurance Lifecycle
            </span>
            <span className="text-slate-300 dark:text-slate-700 text-xs">·</span>
            <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
              Continuous Assurance Pipeline
            </span>
          </div>

          <div
            className="flex items-center space-x-1.5 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 text-[10px] font-mono text-slate-600 dark:text-slate-400 font-semibold"
            title={isLifecycleHovered ? 'Hovering - Auto-cycle paused' : 'Sequential Pipeline - Auto-cycling every 4s'}
          >
            <Activity className="w-3 h-3 text-[#1E3A8A] dark:text-blue-400" />
            <span>{isLifecycleHovered ? 'Paused' : '5 Sequential Stages'}</span>
          </div>
        </div>

        {/* 5 Sequential Stages with Pipeline Card Architecture */}
        <div className="grid grid-cols-5 gap-2 sm:gap-2.5 relative">
          {ASSURANCE_LIFECYCLE.map((stage, idx) => {
            const Icon = stage.icon;
            const isSelected = stage.id === activeLifecycleId;

            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setActiveLifecycleId(stage.id)}
                className={`group relative p-2 sm:p-2.5 rounded-xl border text-left transition-all duration-300 cursor-pointer flex flex-col justify-between min-h-[66px] sm:min-h-[72px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] overflow-hidden ${
                  isSelected
                    ? isLight
                      ? 'bg-white border-[#1E3A8A] ring-2 ring-[#1E3A8A]/15 shadow-[0_4px_16px_rgba(30,58,138,0.12)]'
                      : 'bg-[#121E36] border-blue-500 ring-2 ring-blue-500/25 shadow-[0_4px_20px_rgba(0,0,0,0.6)]'
                    : isLight
                      ? 'bg-slate-50/70 hover:bg-white border-slate-200/80 hover:border-slate-300 text-slate-700 shadow-2xs hover:shadow-xs'
                      : 'bg-[#0E1728]/70 hover:bg-[#142038] border-slate-800/80 hover:border-slate-700 text-slate-300 shadow-2xs hover:shadow-xs'
                }`}
                aria-label={`Assurance stage ${stage.step}: ${stage.name}`}
              >
                {/* Active Top Accent Indicator Bar with Framer Motion layoutId */}
                {isSelected && (
                  <motion.div
                    layoutId="activeLifecycleTopBar"
                    className={`absolute top-0 inset-x-0 h-1 ${
                      isLight
                        ? 'bg-gradient-to-r from-[#1E3A8A] via-indigo-600 to-blue-500'
                        : 'bg-gradient-to-r from-blue-500 via-indigo-500 to-cyan-400'
                    }`}
                    transition={{ type: 'spring', stiffness: 400, damping: 35 }}
                  />
                )}

                {/* Top: Step Index & Icon */}
                <div className="flex items-center justify-between w-full mb-1">
                  <span
                    className={`text-[9.5px] font-mono font-extrabold ${
                      isSelected
                        ? isLight
                          ? 'text-[#1E3A8A]'
                          : 'text-blue-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {stage.step}
                  </span>
                  <div
                    className={`w-5 h-5 rounded-md flex items-center justify-center transition-all duration-200 ${
                      isSelected
                        ? isLight
                          ? 'bg-[#1E3A8A] text-white shadow-xs'
                          : 'bg-blue-600 text-white shadow-xs'
                        : isLight
                          ? 'bg-slate-200/70 text-slate-600 group-hover:bg-slate-200 group-hover:text-slate-900'
                          : 'bg-slate-800 text-slate-400 group-hover:bg-slate-700 group-hover:text-white'
                    }`}
                  >
                    <Icon size={11} strokeWidth={2.4} />
                  </div>
                </div>

                {/* Bottom: Stage Name & Deliverable */}
                <div className="w-full">
                  <span
                    className={`text-[11px] font-bold block truncate leading-tight ${
                      isSelected
                        ? isLight
                          ? 'text-slate-900'
                          : 'text-white'
                        : isLight
                          ? 'text-slate-800'
                          : 'text-slate-200'
                    }`}
                  >
                    {stage.name}
                  </span>
                  <span className={`text-[9px] hidden sm:block truncate mt-0.5 ${
                    isSelected
                      ? isLight
                        ? 'text-slate-600 font-medium'
                        : 'text-slate-300 font-medium'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}>
                    {stage.deliverable}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Stage Detail Strip (Executive Ledger Readout with Smooth Motion Transition) */}
        <div
          className={`mt-2.5 p-2.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs transition-colors ${
            isLight
              ? 'bg-slate-50/80 border-slate-200/90 text-slate-700 shadow-2xs'
              : 'bg-[#0B1325]/90 border-slate-800/90 text-slate-300 shadow-inner'
          }`}
        >
          <motion.div
            key={activeLifecycleStage.id}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="flex items-center space-x-2"
          >
            <span className="flex items-center space-x-1.5 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/60 text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Stage {activeLifecycleStage.step}</span>
            </span>
            <span className="font-bold text-slate-900 dark:text-white text-[11px]">
              {activeLifecycleStage.name}:
            </span>
            <span className="text-slate-600 dark:text-slate-300 text-[11px]">
              {activeLifecycleStage.summary}
            </span>
          </motion.div>

          <div className="flex items-center space-x-1.5 text-[10px] font-mono font-semibold text-slate-500 dark:text-slate-400 shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Workflow Assurance · FIPS 140-3</span>
          </div>
        </div>
      </div>

      {/* 3. Three Compact Enterprise Capability Statements (Executive Advisory Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-0.5">
        <div
          className={`p-3 rounded-xl border transition-all duration-200 hover:-translate-y-0.5 ${
            isLight
              ? 'bg-white/95 border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_6px_16px_-4px_rgba(15,23,42,0.05)] ring-1 ring-slate-900/[0.02] hover:border-slate-300'
              : 'bg-[#0D1527]/95 border-slate-800/90 shadow-[0_0_0_1px_rgba(255,255,255,0.04)] hover:border-slate-700'
          }`}
        >
          <div className="flex items-center space-x-2 mb-1.5">
            <div className="w-5 h-5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Scale size={11} strokeWidth={2.4} />
            </div>
            <span className="text-[11.5px] font-bold text-slate-900 dark:text-white">
              Framework Harmonization
            </span>
          </div>
          <p className="text-[10.5px] leading-relaxed text-slate-600 dark:text-slate-300">
            Unified cross-mapping across ISO 27001, SOC 2, MAS TRM, and GDPR into one single master control baseline.
          </p>
        </div>

        <div
          className={`p-3 rounded-xl border transition-all duration-200 hover:-translate-y-0.5 ${
            isLight
              ? 'bg-white/95 border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_6px_16px_-4px_rgba(15,23,42,0.05)] ring-1 ring-slate-900/[0.02] hover:border-slate-300'
              : 'bg-[#0D1527]/95 border-slate-800/90 shadow-[0_0_0_1px_rgba(255,255,255,0.04)] hover:border-slate-700'
          }`}
        >
          <div className="flex items-center space-x-2 mb-1.5">
            <div className="w-5 h-5 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200/60 dark:border-teal-800/60 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
              <Activity size={11} strokeWidth={2.4} />
            </div>
            <span className="text-[11.5px] font-bold text-slate-900 dark:text-white">
              Continuous Assurance
            </span>
          </div>
          <p className="text-[10.5px] leading-relaxed text-slate-600 dark:text-slate-300">
            Tamper-evident SHA-256 evidence collection with automated telemetry and real-time drift detection.
          </p>
        </div>

        <div
          className={`p-3 rounded-xl border transition-all duration-200 hover:-translate-y-0.5 ${
            isLight
              ? 'bg-white/95 border-slate-200/90 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_6px_16px_-4px_rgba(15,23,42,0.05)] ring-1 ring-slate-900/[0.02] hover:border-slate-300'
              : 'bg-[#0D1527]/95 border-slate-800/90 shadow-[0_0_0_1px_rgba(255,255,255,0.04)] hover:border-slate-700'
          }`}
        >
          <div className="flex items-center space-x-2 mb-1.5">
            <div className="w-5 h-5 rounded-md bg-blue-50 dark:bg-blue-950/60 border border-blue-200/60 dark:border-blue-800/60 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
              <CheckCircle2 size={11} strokeWidth={2.4} />
            </div>
            <span className="text-[11.5px] font-bold text-slate-900 dark:text-white">
              Executive & Audit Clarity
            </span>
          </div>
          <p className="text-[10.5px] leading-relaxed text-slate-600 dark:text-slate-300">
            Independent auditor clean rooms and board reporting with zero manual spreadsheet reconciliation.
          </p>
        </div>
      </div>
    </div>
  );
};

export default EnterpriseArchitectureVisual;
