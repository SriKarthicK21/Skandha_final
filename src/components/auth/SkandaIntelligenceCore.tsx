// ============================================================================
// SKANDA SOVEREIGN INTELLIGENCE VISUAL ELEMENT
// Path: src/components/auth/SkandaIntelligenceCore.tsx
//
// 8-Domain Interconnected GRC Intelligence Core:
// 1. Governance (#3157D5 / #4F7DFF)
// 2. Risk Management (#7C3AED / #A78BFA)
// 3. Compliance (#2563EB / #3B82F6)
// 4. Privacy & Sovereignty (#0D9488 / #14B8A6)
// 5. Evidence Ledger (#06B6D4 / #22D3EE)
// 6. Audit & Assurance (#4F46E5 / #6366F1)
// 7. Regulatory Intel (#9333EA / #C084FC)
// 8. Continuous Monitor (#0D9488 / #2DD4BF)
// ============================================================================

import React, { useState } from 'react';
import {
  Scale,
  ShieldAlert,
  ShieldCheck,
  Globe2,
  Lock,
  Database,
  FileCheck,
  Activity,
  LucideIcon
} from 'lucide-react';

export interface GrcDomainNode {
  id: string;
  name: string;
  shortName: string;
  category: string;
  description: string;
  lightColor: string;
  darkColor: string;
  icon: LucideIcon;
  cx: number;
  cy: number;
}

export const GRC_DOMAINS: GrcDomainNode[] = [
  {
    id: 'gov',
    name: 'Governance',
    shortName: 'Gov',
    category: 'Corporate Mandate',
    description: 'Establishes executive charter, board oversight cadences, and approved policies.',
    lightColor: '#3157D5',
    darkColor: '#4F7DFF',
    icon: Scale,
    cx: 120,
    cy: 60
  },
  {
    id: 'risk',
    name: 'Risk Management',
    shortName: 'Risk',
    category: 'Threat Modeling',
    description: 'Continuous quantification of threat vectors, residual risk, and risk appetite.',
    lightColor: '#7C3AED',
    darkColor: '#A78BFA',
    icon: ShieldAlert,
    cx: 320,
    cy: 50
  },
  {
    id: 'comp',
    name: 'Compliance',
    shortName: 'Comp',
    category: 'Multi-Framework Harmonization',
    description: 'Harmonizes obligations across ISO 27001, SOC 2, MAS TRM, and ISO 42001.',
    lightColor: '#2563EB',
    darkColor: '#3B82F6',
    icon: ShieldCheck,
    cx: 520,
    cy: 60
  },
  {
    id: 'priv',
    name: 'Privacy & Sovereignty',
    shortName: 'Privacy',
    category: 'Data Principal Rights',
    description: 'Enforces regional data residency, purpose limitation, and consent tracking.',
    lightColor: '#0D9488',
    darkColor: '#14B8A6',
    icon: Lock,
    cx: 90,
    cy: 170
  },
  {
    id: 'evidence',
    name: 'Evidence Ledger',
    shortName: 'Evidence',
    category: 'Cryptographic WORM Vault',
    description: 'Tamper-evident SHA-256 evidence vault ingestion with automated verification.',
    lightColor: '#06B6D4',
    darkColor: '#22D3EE',
    icon: Database,
    cx: 550,
    cy: 170
  },
  {
    id: 'audit',
    name: 'Audit & Assurance',
    shortName: 'Audit',
    category: 'Independent Clean Room',
    description: 'Auditor inspection portals and sampling rationale with zero spreadsheet friction.',
    lightColor: '#4F46E5',
    darkColor: '#6366F1',
    icon: FileCheck,
    cx: 140,
    cy: 270
  },
  {
    id: 'reg',
    name: 'Regulatory Intel',
    shortName: 'Regulatory',
    category: 'Horizon Scanning',
    description: 'Real-time circular ingestion from MAS, ENISA, NIST, and DPDP regulators.',
    lightColor: '#9333EA',
    darkColor: '#C084FC',
    icon: Globe2,
    cx: 320,
    cy: 280
  },
  {
    id: 'monitor',
    name: 'Continuous Monitor',
    shortName: 'Monitor',
    category: 'Telemetry Sensors',
    description: 'Live sensor monitoring, control drift alarms, and automated telemetry checks.',
    lightColor: '#0D9488',
    darkColor: '#2DD4BF',
    icon: Activity,
    cx: 500,
    cy: 270
  }
];

interface SkandaIntelligenceCoreProps {
  isLight: boolean;
  className?: string;
}

export const SkandaIntelligenceCore: React.FC<SkandaIntelligenceCoreProps> = ({
  isLight,
  className = ''
}) => {
  const [selectedId, setSelectedId] = useState<string>('gov');
  const selectedDomain = GRC_DOMAINS.find((d) => d.id === selectedId) || GRC_DOMAINS[0];

  const centerX = 320;
  const centerY = 170;

  return (
    <div
      className={`w-full rounded-2xl border p-4 sm:p-5 transition-colors relative overflow-hidden ${
        isLight
          ? 'bg-white border-[#D8E2F2] shadow-[0_4px_20px_rgba(49,87,213,0.06)]'
          : 'bg-[#101A30] border-[#293750] shadow-[0_4px_24px_rgba(0,0,0,0.35)]'
      } ${className}`}
      role="region"
      aria-label="SKANDA Sovereign Intelligence Core"
    >
      {/* SVG Canvas */}
      <div className="w-full relative flex items-center justify-center">
        <svg
          viewBox="0 0 640 340"
          className="w-full h-auto max-h-[340px] overflow-visible"
          role="img"
          aria-label="SKANDA 8-Domain Governance Network"
        >
          <defs>
            <radialGradient id="skandaCentralAura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={isLight ? '#3157D5' : '#4F7DFF'} stopOpacity={isLight ? 0.15 : 0.25} />
              <stop offset="100%" stopColor={isLight ? '#3157D5' : '#4F7DFF'} stopOpacity={0} />
            </radialGradient>
          </defs>

          {/* Central Concentric Rings */}
          <circle cx={centerX} cy={centerY} r={110} fill="url(#skandaCentralAura)" pointerEvents="none" />
          <circle
            cx={centerX}
            cy={centerY}
            r={58}
            fill="none"
            stroke={isLight ? 'rgba(49, 87, 213, 0.22)' : 'rgba(79, 125, 255, 0.25)'}
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <circle
            cx={centerX}
            cy={centerY}
            r={82}
            fill="none"
            stroke={isLight ? 'rgba(49, 87, 213, 0.12)' : 'rgba(79, 125, 255, 0.15)'}
            strokeWidth="1"
          />

          {/* Interconnecting Spoke Vectors */}
          {GRC_DOMAINS.map((domain) => {
            const isSelected = domain.id === selectedId;
            const accent = isLight ? domain.lightColor : domain.darkColor;
            const pathId = `spoke-path-${domain.id}`;

            return (
              <g key={domain.id}>
                <path
                  id={pathId}
                  d={`M ${centerX} ${centerY} L ${domain.cx} ${domain.cy}`}
                  fill="none"
                  stroke={
                    isSelected
                      ? accent
                      : isLight
                        ? 'rgba(216, 226, 242, 0.9)'
                        : 'rgba(41, 55, 80, 0.85)'
                  }
                  strokeWidth={isSelected ? '2.2' : '1.2'}
                  strokeDasharray={isSelected ? 'none' : '3 3'}
                  className="transition-all duration-300"
                />

                {isSelected && (
                  <circle r="3.5" fill="#06B6D4">
                    <animateMotion dur="2.4s" repeatCount="indefinite" path={`M ${centerX} ${centerY} L ${domain.cx} ${domain.cy}`} />
                  </circle>
                )}
              </g>
            );
          })}

          {/* Central SKANDA Core Emblem */}
          <g transform={`translate(${centerX}, ${centerY})`} className="cursor-default select-none">
            <circle
              r="34"
              fill={isLight ? '#FFFFFF' : '#15223A'}
              stroke={isLight ? '#3157D5' : '#4F7DFF'}
              strokeWidth="2"
              filter={isLight ? 'drop-shadow(0 2px 8px rgba(49,87,213,0.18))' : 'drop-shadow(0 4px 12px rgba(0,0,0,0.6))'}
            />
            <circle
              r="28"
              fill={isLight ? '#EAF0FF' : '#101A30'}
              stroke={isLight ? '#D8E2F2' : '#293750'}
              strokeWidth="1"
            />
            <text
              y="4"
              textAnchor="middle"
              className="font-bold tracking-tight text-[11px] fill-[#101828] dark:fill-[#F8FAFC]"
              style={{ fontFamily: 'Inter, sans-serif' }}
            >
              SKANDA
            </text>
            <text
              y="16"
              textAnchor="middle"
              className="font-mono text-[7px] tracking-wider uppercase fill-[#64748B] dark:fill-[#94A3B8]"
            >
              Control Core
            </text>
          </g>

          {/* 8 Outer Nodes */}
          {GRC_DOMAINS.map((domain) => {
            const isSelected = domain.id === selectedId;
            const accent = isLight ? domain.lightColor : domain.darkColor;
            const Icon = domain.icon;

            return (
              <g
                key={`node-${domain.id}`}
                transform={`translate(${domain.cx}, ${domain.cy})`}
                onClick={() => setSelectedId(domain.id)}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
                aria-label={domain.name}
              >
                <circle
                  r={isSelected ? '22' : '18'}
                  fill={isLight ? '#FFFFFF' : '#15223A'}
                  stroke={isSelected ? accent : isLight ? '#D8E2F2' : '#293750'}
                  strokeWidth={isSelected ? '2' : '1.2'}
                  filter={isSelected ? 'drop-shadow(0 2px 6px rgba(49,87,213,0.15))' : undefined}
                />
                <foreignObject
                  x={isSelected ? -9 : -8}
                  y={isSelected ? -9 : -8}
                  width={isSelected ? 18 : 16}
                  height={isSelected ? 18 : 16}
                  className="pointer-events-none"
                >
                  <div
                    className="w-full h-full flex items-center justify-center"
                    style={{ color: accent }}
                  >
                    <Icon size={isSelected ? 15 : 13} strokeWidth={2.2} />
                  </div>
                </foreignObject>
                <text
                  y={domain.cy < centerY ? -24 : 30}
                  textAnchor="middle"
                  className="text-[9.5px] font-semibold pointer-events-none fill-[#101828] dark:fill-[#F8FAFC]"
                >
                  {domain.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* In-Flow Domain Status Strip */}
      <div className="border-t flex items-center justify-between pt-3 mt-2 border-[#D8E2F2] dark:border-[#293750] text-xs">
        <div className="flex items-center space-x-2">
          <span
            className="w-2 h-2 rounded-full"
            style={{
              backgroundColor: isLight ? selectedDomain.lightColor : selectedDomain.darkColor
            }}
          />
          <span className="font-bold text-[#101828] dark:text-[#F8FAFC]">
            {selectedDomain.name}
          </span>
          <span className="text-[#64748B] dark:text-[#94A3B8]">·</span>
          <span className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">
            {selectedDomain.description}
          </span>
        </div>
        <span className="text-[10px] font-mono font-medium text-[#3157D5] dark:text-[#4F7DFF] hidden sm:inline">
          {selectedDomain.category}
        </span>
      </div>
    </div>
  );
};

export default SkandaIntelligenceCore;
