import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Radio,
  Activity,
  Server,
  Layers,
  ChevronDown,
  ChevronUp,
  Info,
  HelpCircle,
  Sliders,
  Zap
} from 'lucide-react';

export interface ThreatMapLegendProps {
  isLight: boolean;
  protectedHqName?: string;
  className?: string;
  selectedCategory?: 'all' | 'active_exfiltration' | 'passive_monitoring' | 'target_hq';
  onCategoryFilter?: (category: 'all' | 'active_exfiltration' | 'passive_monitoring' | 'target_hq') => void;
  // Dynamic Real-Time Marker & Connector Telemetry
  activeExfiltrationCount?: number;
  passiveMonitoringCount?: number;
  totalActiveVectors?: number;
  criticalHostsCount?: number;
  elevatedHostsCount?: number;
  clusterCount?: number;
  clusteringActive?: boolean;
  showArcs?: boolean;
  selectedCountryCode?: string | null;
  defaultCompact?: boolean;
}

export interface LegendItemData {
  id: string;
  name: string;
  category: 'marker_color' | 'marker_shape' | 'line_type' | 'density';
  description: string;
  colorHex: string;
  shapeType?: 'circle_radar' | 'diamond' | 'target_crosshair' | 'line_dash_active' | 'line_dots_passive' | 'line_selected' | 'choropleth_tile';
  threatSeverity?: 'CRITICAL' | 'ELEVATED' | 'TARGET' | 'CLEAN';
}

export const THREAT_MAP_LEGEND_ITEMS: LegendItemData[] = [
  // 1. Connection Line Types
  {
    id: 'line-active-exfiltration',
    name: 'Active Exfiltration Stream',
    category: 'line_type',
    description: 'Rapid animated dash-flow representing live outbound credential theft, phishing lure hits, or DNS exfiltration traffic.',
    colorHex: '#F43F5E',
    shapeType: 'line_dash_active'
  },
  {
    id: 'line-passive-monitoring',
    name: 'Passive Monitoring Vector',
    category: 'line_type',
    description: 'Subtle dotted trajectory line representing domain staging, passive telemetry, and reconnaissance observation without active egress.',
    colorHex: '#38BDF8',
    shapeType: 'line_dots_passive'
  },
  {
    id: 'line-selected-vector',
    name: 'Isolated Forensics Trajectory',
    category: 'line_type',
    description: 'High-contrast glowing vector highlighted when a specific threat origin jurisdiction or node is isolated.',
    colorHex: '#FB7185',
    shapeType: 'line_selected'
  },

  // 2. Marker Shapes & Semantic Roles
  {
    id: 'marker-shape-target',
    name: 'Target HQ (Protected Node)',
    category: 'marker_shape',
    description: 'Concentric target crosshair & pulse ring designating internal corporate infrastructure and monitored ingress endpoint.',
    colorHex: '#4F46E5',
    shapeType: 'target_crosshair'
  },
  {
    id: 'marker-shape-active-threat',
    name: 'Active Threat Host (Beacon)',
    category: 'marker_shape',
    description: 'Circular radar beacon with expanding ping wave indicating verified rogue host infrastructure with active attacks.',
    colorHex: '#EF4444',
    shapeType: 'circle_radar'
  },
  {
    id: 'marker-shape-passive-recon',
    name: 'Reconnaissance Node (Diamond)',
    category: 'marker_shape',
    description: 'Rotated diamond node designating registered parked domains, MX staging, or passive threat surveillance points.',
    colorHex: '#F59E0B',
    shapeType: 'diamond'
  },
  {
    id: 'marker-shape-cluster',
    name: 'Threat Cluster Marker (Zoomed Out)',
    category: 'marker_shape',
    description: 'Concentric badge with numerical count automatically grouping nearby threat markers when zoomed out to reduce cartographic clutter. Zooming in or clicking expands the cluster into individual threat beacons.',
    colorHex: '#DC2626',
    shapeType: 'circle_radar'
  },

  // 3. Marker Colors & Severity Thresholds
  {
    id: 'color-critical',
    name: 'Critical Threat (Red)',
    category: 'marker_color',
    description: 'Confirmed hostile infrastructure (3+ incidents or CRITICAL severity score >= 80). Immediate takedown priority.',
    colorHex: '#EF4444',
    threatSeverity: 'CRITICAL'
  },
  {
    id: 'color-elevated',
    name: 'Elevated Risk (Amber)',
    category: 'marker_color',
    description: 'Suspicious domain registration, brand typosquatting, or unauthorized MX relay (1-2 incidents, HIGH severity).',
    colorHex: '#F59E0B',
    threatSeverity: 'ELEVATED'
  },
  {
    id: 'color-target-hq',
    name: 'Corporate HQ (Indigo)',
    category: 'marker_color',
    description: 'Protected corporate apex node (Singapore HQ). Zero inbound breach status maintained.',
    colorHex: '#4F46E5',
    threatSeverity: 'TARGET'
  },
  {
    id: 'color-clean',
    name: 'Clean / Unaffected (Slate/Green)',
    category: 'marker_color',
    description: 'Jurisdictions with zero detected rogue infrastructure or active brand impersonation lures.',
    colorHex: '#10B981',
    threatSeverity: 'CLEAN'
  },

  // 4. Range-Based Threat Density & Intensity Levels
  {
    id: 'density-high-intensity',
    name: 'High-Intensity Threat Density (≥ 2 Incidents)',
    category: 'density',
    description: 'Dense concentration of rogue infrastructure, multi-vector campaign staging, and coordinated exfiltration streams.',
    colorHex: '#EF4444',
    shapeType: 'choropleth_tile'
  },
  {
    id: 'density-low-intensity',
    name: 'Low-Intensity Threat Density (1 Incident)',
    category: 'density',
    description: 'Isolated reconnaissance vector, stealth domain lure, or single-node reconnaissance probe.',
    colorHex: '#F59E0B',
    shapeType: 'choropleth_tile'
  }
];

export const ThreatMapLegend: React.FC<ThreatMapLegendProps> = ({
  isLight,
  protectedHqName = 'Apex SG HQ',
  className = '',
  selectedCategory = 'all',
  onCategoryFilter,
  activeExfiltrationCount,
  passiveMonitoringCount,
  totalActiveVectors,
  criticalHostsCount,
  elevatedHostsCount,
  clusterCount,
  clusteringActive,
  showArcs = true,
  selectedCountryCode,
  defaultCompact = false
}) => {
  const [isCompact, setIsCompact] = useState(defaultCompact);
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'lines' | 'shapes' | 'colors' | 'density'>('all');

  // Compact Non-Blocking HUD Strip (Leaves 100% of Map Canvas Unobstructed)
  if (isCompact) {
    return (
      <div
        id="brandguard-threat-map-legend"
        className={`rounded-xl border p-2 flex items-center justify-between gap-2.5 text-xs transition-all ${
          isLight
            ? 'bg-slate-50 border-slate-200 text-slate-800'
            : 'bg-slate-900/90 border-slate-800 text-slate-200 backdrop-blur-md'
        } ${className}`}
      >
        <div className="flex items-center space-x-2 flex-wrap gap-y-1">
          <div className="flex items-center space-x-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300 mr-1">
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            <span>Map Legend:</span>
          </div>

          {/* Active Exfiltration Dynamic Badge */}
          <div
            id="threat-legend-compact-active-exfiltration-badge"
            className="flex items-center space-x-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-500 dark:text-rose-400 border border-rose-500/30"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping shrink-0" />
            <span>Active Exfiltration: {activeExfiltrationCount ?? 0}</span>
            <span className="text-[9px] font-mono opacity-80">(Dash 6 8)</span>
          </div>

          {/* Passive Monitoring Dynamic Badge */}
          <div
            id="threat-legend-compact-passive-monitoring-badge"
            className="flex items-center space-x-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-500/15 text-sky-500 dark:text-sky-400 border border-sky-500/30"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
            <span>Passive Monitoring: {passiveMonitoringCount ?? 0}</span>
            <span className="text-[9px] font-mono opacity-80">(Dotted 2 4)</span>
          </div>

          {/* Target HQ Badge */}
          <div className="flex items-center space-x-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
            <ShieldCheck className="w-3 h-3 text-indigo-400" />
            <span>Target: {protectedHqName}</span>
          </div>

          {/* Critical Beacon Count Badge */}
          {criticalHostsCount !== undefined && criticalHostsCount > 0 && (
            <div className="flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/20 text-rose-400">
              <span>🚨 {criticalHostsCount} Critical Host{criticalHostsCount === 1 ? '' : 's'}</span>
            </div>
          )}

          {/* Active Isolation Filter Badge */}
          {selectedCountryCode && (
            <div className="flex items-center space-x-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/25 text-rose-300 border border-rose-500/50">
              <span>Isolated: [{selectedCountryCode}]</span>
            </div>
          )}
        </div>

        <button
          id="threat-legend-expand-btn"
          onClick={() => setIsCompact(false)}
          className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition cursor-pointer border border-slate-300 dark:border-slate-700 shrink-0 flex items-center space-x-1"
          title="Expand detailed taxonomy and connection guides"
        >
          <span>Expand Legend</span>
          <ChevronDown className="w-3 h-3" />
        </button>
      </div>
    );
  }

  return (
    <div
      id="brandguard-threat-map-legend"
      className={`rounded-2xl border transition-all duration-200 ${
        isLight
          ? 'bg-slate-50/90 border-slate-200 text-slate-800 shadow-2xs'
          : 'bg-slate-900/80 border-slate-800 text-slate-200 shadow-2xs backdrop-blur-xs'
      } ${className}`}
    >
      {/* Primary Legend Header Bar */}
      <div className="p-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 border-b border-slate-200/60 dark:border-slate-800/60 flex-wrap">
        <div className="flex items-center space-x-2.5 flex-wrap gap-y-1">
          <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Layers className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Threat Cartography Legend
              </span>
              <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                Live Taxonomy
              </span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 hidden sm:block">
              Marker colors, geometry shapes, and dynamic connection flow definitions
            </p>
          </div>

          {/* Dynamic Active Stream Summary Badges */}
          <div className="hidden lg:flex items-center space-x-1.5 ml-2">
            {activeExfiltrationCount !== undefined && (
              <span
                id="threat-legend-active-exfiltration-indicator"
                className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-500 dark:text-rose-400 border border-rose-500/30 flex items-center gap-1"
                title={`${activeExfiltrationCount} active exfiltration streams detected`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                <span>{activeExfiltrationCount} Active Exfiltration</span>
              </span>
            )}
            {passiveMonitoringCount !== undefined && (
              <span
                id="threat-legend-passive-monitoring-indicator"
                className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-500/15 text-sky-500 dark:text-sky-400 border border-sky-500/30 flex items-center gap-1"
                title={`${passiveMonitoringCount} passive monitoring vectors monitored`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                <span>{passiveMonitoringCount} Passive Vectors</span>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Quick Filter Pill Buttons */}
          <div className="hidden md:flex items-center space-x-1 text-[10px]">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-2 py-0.5 rounded-md font-semibold transition cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All Types
            </button>
            <button
              onClick={() => setActiveTab('lines')}
              className={`px-2 py-0.5 rounded-md font-semibold transition cursor-pointer ${
                activeTab === 'lines'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Connection Lines
            </button>
            <button
              onClick={() => setActiveTab('shapes')}
              className={`px-2 py-0.5 rounded-md font-semibold transition cursor-pointer ${
                activeTab === 'shapes'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Shapes & Nodes
            </button>
            <button
              onClick={() => setActiveTab('colors')}
              className={`px-2 py-0.5 rounded-md font-semibold transition cursor-pointer ${
                activeTab === 'colors'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Severity Colors
            </button>
            <button
              onClick={() => setActiveTab('density')}
              className={`px-2 py-0.5 rounded-md font-semibold transition cursor-pointer ${
                activeTab === 'density'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Threat Density
            </button>
          </div>

          {/* Minimize into Non-Blocking Single-Line Strip */}
          <button
            id="threat-legend-minimize-btn"
            onClick={() => setIsCompact(true)}
            className="flex items-center space-x-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition cursor-pointer border border-slate-300 dark:border-slate-700"
            title="Minimize legend to single non-blocking bar"
          >
            <span>Minimize</span>
            <ChevronUp className="w-3 h-3" />
          </button>

          {/* Expand/Collapse Detailed Guide Toggle */}
          <button
            onClick={() => setIsExpanded(prev => !prev)}
            className="flex items-center space-x-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition cursor-pointer border border-slate-300 dark:border-slate-700"
            title={isExpanded ? 'Collapse detailed guide' : 'Expand full taxonomy guide'}
            aria-expanded={isExpanded}
          >
            <span>{isExpanded ? 'Compact' : 'Detailed Guide'}</span>
            {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* Main Legend Content Strip */}
      <div className="p-3 sm:px-4 py-3 space-y-3">
        {/* Row 1: Connection Line Types (Active Exfiltration vs. Passive Monitoring vs. Isolated Vector) */}
        {(activeTab === 'all' || activeTab === 'lines') && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Activity className="w-3 h-3 text-rose-500" />
                Connection Line Types & Ingress Flow
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                Visualizing Threat Vector Movement
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {/* 1. Active Exfiltration Line */}
              <div
                id="threat-legend-item-active-exfiltration"
                className={`p-2 rounded-xl border flex items-center space-x-2.5 transition ${
                  isLight
                    ? 'bg-white border-rose-200 hover:border-rose-400 shadow-2xs'
                    : 'bg-slate-950/60 border-rose-500/30 hover:border-rose-500/60'
                }`}
              >
                {/* Live Dash-Flow Preview Graphic */}
                <div className="w-10 h-6 shrink-0 rounded bg-slate-900 flex items-center justify-center overflow-hidden border border-rose-500/30">
                  <svg width="40" height="24" className="overflow-visible">
                    <line
                      x1="2"
                      y1="12"
                      x2="38"
                      y2="12"
                      stroke="#F43F5E"
                      strokeWidth="2.5"
                      strokeDasharray="6 8"
                      className="threat-arc-flow-fast"
                    />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 truncate">
                      Active Exfiltration
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping shrink-0" />
                    {activeExfiltrationCount !== undefined && (
                      <span className="ml-auto text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30 shrink-0">
                        {activeExfiltrationCount} Active
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight truncate">
                    Rapid dash-flow (6 8) • {showArcs === false ? 'Arcs hidden' : `${activeExfiltrationCount ?? 0} active egress vectors`}
                  </p>
                </div>
              </div>

              {/* 2. Passive Monitoring Line */}
              <div
                id="threat-legend-item-passive-monitoring"
                className={`p-2 rounded-xl border flex items-center space-x-2.5 transition ${
                  isLight
                    ? 'bg-white border-sky-200 hover:border-sky-400 shadow-2xs'
                    : 'bg-slate-950/60 border-sky-500/30 hover:border-sky-500/60'
                }`}
              >
                {/* Dotted Telemetry Preview Graphic */}
                <div className="w-10 h-6 shrink-0 rounded bg-slate-900 flex items-center justify-center overflow-hidden border border-sky-500/30">
                  <svg width="40" height="24" className="overflow-visible">
                    <line
                      x1="2"
                      y1="12"
                      x2="38"
                      y2="12"
                      stroke="#38BDF8"
                      strokeWidth="1.8"
                      strokeDasharray="2 4"
                      className="threat-arc-flow-passive"
                    />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400 truncate">
                      Passive Monitoring
                    </span>
                    {passiveMonitoringCount !== undefined && (
                      <span className="ml-auto text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-400 border border-sky-500/30 shrink-0">
                        {passiveMonitoringCount} Monitored
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight truncate">
                    Dotted trajectory (2 4) • {showArcs === false ? 'Arcs hidden' : `${passiveMonitoringCount ?? 0} reconnaissance vectors`}
                  </p>
                </div>
              </div>

              {/* 3. Isolated / Selected Flow */}
              <div
                id="threat-legend-item-isolated-vector"
                className={`p-2 rounded-xl border flex items-center space-x-2.5 transition ${
                  isLight
                    ? 'bg-white border-indigo-200 hover:border-indigo-400 shadow-2xs'
                    : 'bg-slate-950/60 border-indigo-500/30 hover:border-indigo-500/60'
                }`}
              >
                {/* Glowing Flow Preview Graphic */}
                <div className="w-10 h-6 shrink-0 rounded bg-slate-900 flex items-center justify-center overflow-hidden border border-indigo-500/30">
                  <svg width="40" height="24" className="overflow-visible">
                    <line
                      x1="2"
                      y1="12"
                      x2="38"
                      y2="12"
                      stroke="#FB7185"
                      strokeWidth="3.0"
                      strokeDasharray="6 8"
                      className="threat-arc-flow-selected"
                    />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 truncate">
                      Isolated Forensic Vector
                    </span>
                    {selectedCountryCode && (
                      <span className="ml-auto text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-rose-500/25 text-rose-300 border border-rose-500/40 animate-pulse shrink-0">
                        [{selectedCountryCode}]
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight truncate">
                    {selectedCountryCode ? `Isolated focus on [${selectedCountryCode}] egress route` : 'Amplified glow • Click origin country to isolate'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Row 2: Marker Shapes & Semantic Roles */}
        {(activeTab === 'all' || activeTab === 'shapes') && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Radio className="w-3 h-3 text-indigo-400" />
                Marker Shapes & Cartographic Geometry
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                Node Structural Identification
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {/* Target HQ: Concentric Shield Pin */}
              <div
                id="threat-legend-shape-target-hq"
                className={`p-2 rounded-xl border flex items-center space-x-2.5 ${
                  isLight
                    ? 'bg-white border-indigo-200 shadow-2xs'
                    : 'bg-slate-950/60 border-indigo-500/30'
                }`}
              >
                <div className="w-8 h-8 shrink-0 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/30">
                  <svg width="24" height="24" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="9" fill="none" stroke="#818CF8" strokeWidth="1.5" strokeDasharray="3 3" />
                    <circle cx="12" cy="12" r="5" fill="#4F46E5" stroke="#FFFFFF" strokeWidth="1.5" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-indigo-500 dark:text-indigo-400">
                    Target HQ ({protectedHqName})
                  </span>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight truncate">
                    Concentric ring • 0 Ingress breaches
                  </p>
                </div>
              </div>

              {/* Active Threat Host: Pulsing Circular Beacon */}
              <div
                id="threat-legend-shape-active-beacon"
                className={`p-2 rounded-xl border flex items-center space-x-2.5 ${
                  isLight
                    ? 'bg-white border-rose-200 shadow-2xs'
                    : 'bg-slate-950/60 border-rose-500/30'
                }`}
              >
                <div className="w-8 h-8 shrink-0 rounded-lg bg-rose-500/10 flex items-center justify-center border border-rose-500/30">
                  <svg width="24" height="24" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="9" fill="#EF4444" fillOpacity="0.18" stroke="#EF4444" strokeWidth="1.2" className="animate-ping" />
                    <circle cx="12" cy="12" r="6" fill="#EF4444" fillOpacity="0.2" stroke="#EF4444" strokeWidth="1.4" className="exfiltration-breathing-halo" />
                    <circle cx="12" cy="12" r="4" fill="#EF4444" stroke="#FFFFFF" strokeWidth="1.2" className="exfiltration-breathing-core" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                      Active Rogue Beacon
                    </span>
                    {criticalHostsCount !== undefined && (
                      <span className="text-[9px] font-mono font-bold text-rose-400 bg-rose-500/15 px-1 rounded">
                        {criticalHostsCount}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight truncate">
                    Circular radar • Subtle breathing animation
                  </p>
                </div>
              </div>

              {/* Passive Recon: Rotated Diamond */}
              <div
                id="threat-legend-shape-passive-recon"
                className={`p-2 rounded-xl border flex items-center space-x-2.5 ${
                  isLight
                    ? 'bg-white border-amber-200 shadow-2xs'
                    : 'bg-slate-950/60 border-amber-500/30'
                }`}
              >
                <div className="w-8 h-8 shrink-0 rounded-lg bg-amber-500/10 flex items-center justify-center border border-amber-500/30">
                  <svg width="24" height="24" viewBox="0 0 24 24">
                    <rect x="7" y="7" width="10" height="10" transform="rotate(45 12 12)" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.2" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                      Reconnaissance Node
                    </span>
                    {elevatedHostsCount !== undefined && (
                      <span className="text-[9px] font-mono font-bold text-amber-400 bg-amber-500/15 px-1 rounded">
                        {elevatedHostsCount}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight truncate">
                    Diamond shape • Staging & parked
                  </p>
                </div>
              </div>

              {/* Threat Cluster Marker: Zoomed Out Bubble */}
              <div
                id="threat-legend-shape-cluster-marker"
                className={`p-2 rounded-xl border flex items-center space-x-2.5 ${
                  isLight
                    ? 'bg-white border-indigo-200 shadow-2xs'
                    : 'bg-slate-950/60 border-indigo-500/30'
                }`}
              >
                <div className="w-8 h-8 shrink-0 rounded-lg bg-rose-500/15 flex items-center justify-center border border-rose-500/30">
                  <div className="w-5 h-5 rounded-full bg-rose-600 border border-white flex items-center justify-center shadow-xs">
                    <span className="font-mono font-black text-[9px] text-white">3</span>
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[11px] font-bold text-rose-500 dark:text-rose-400">
                      Threat Cluster Marker
                    </span>
                    {clusteringActive !== undefined && (
                      <span className={`text-[9px] font-mono font-bold px-1 rounded ${clusteringActive ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-700 text-slate-400'}`}>
                        {clusteringActive ? 'Active' : 'Unbundled'}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight truncate">
                    Count bubble • Unbundles on zoom
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Row 3: Marker Colors & Severity Thresholds */}
        {(activeTab === 'all' || activeTab === 'colors') && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <ShieldAlert className="w-3 h-3 text-amber-500" />
                Marker Colors & Severity Thresholds
              </span>
              <div className="flex items-center space-x-2 text-[10px] text-slate-500 dark:text-slate-400">
                <span className="font-semibold">Basemap Shading:</span>
                <span className={`inline-block w-2.5 h-2.5 rounded-xs border ${isLight ? 'bg-white border-slate-300' : 'bg-[#1E293B] border-slate-700'}`} title="0 Incidents" />
                <span>0</span>
                <span className="inline-block w-2.5 h-2.5 rounded-xs bg-amber-500" title="1 Incident" />
                <span>Low</span>
                <span className="inline-block w-2.5 h-2.5 rounded-xs bg-orange-600" title="2 Incidents" />
                <span>Med</span>
                <span className="inline-block w-2.5 h-2.5 rounded-xs bg-rose-600" title="3+ Incidents" />
                <span>Crit</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {/* Critical Red */}
              <div className={`p-2 rounded-xl border flex items-center space-x-2 ${
                isLight ? 'bg-white border-slate-200' : 'bg-slate-950/60 border-slate-800'
              }`}>
                <span className="w-3 h-3 rounded-full bg-rose-500 shrink-0 shadow-xs shadow-rose-500/50" />
                <div className="min-w-0">
                  <div className="font-bold text-[11px] text-rose-500">Critical Host</div>
                  <div className="text-[10px] text-slate-400">Score &gt;= 80 (Takedown)</div>
                </div>
              </div>

              {/* Elevated Amber */}
              <div className={`p-2 rounded-xl border flex items-center space-x-2 ${
                isLight ? 'bg-white border-slate-200' : 'bg-slate-950/60 border-slate-800'
              }`}>
                <span className="w-3 h-3 rounded-full bg-amber-500 shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold text-[11px] text-amber-500">Elevated Risk</div>
                  <div className="text-[10px] text-slate-400">Score 50-79 (Watchlist)</div>
                </div>
              </div>

              {/* Target HQ Indigo */}
              <div className={`p-2 rounded-xl border flex items-center space-x-2 ${
                isLight ? 'bg-white border-slate-200' : 'bg-slate-950/60 border-slate-800'
              }`}>
                <span className="w-3 h-3 rounded-full bg-indigo-500 shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold text-[11px] text-indigo-400">Target Asset</div>
                  <div className="text-[10px] text-slate-400">Corporate HQ Node</div>
                </div>
              </div>

              {/* Clean Emerald */}
              <div className={`p-2 rounded-xl border flex items-center space-x-2 ${
                isLight ? 'bg-white border-slate-200' : 'bg-slate-950/60 border-slate-800'
              }`}>
                <span className="w-3 h-3 rounded-full bg-emerald-500 shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold text-[11px] text-emerald-500">Clean / Zero</div>
                  <div className="text-[10px] text-slate-400">No Detected Breaches</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Row 4: Range-Based Threat Density Levels (High-Intensity vs. Low-Intensity) */}
        {(activeTab === 'all' || activeTab === 'density') && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Sliders className="w-3 h-3 text-indigo-400" />
                Threat Density & Intensity Classification
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                Range-Based Geospatial Incident Clustering
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {/* High-Intensity Cluster */}
              <div className={`p-2.5 rounded-xl border flex items-center space-x-2.5 ${
                isLight ? 'bg-white border-rose-200 shadow-2xs' : 'bg-slate-950/60 border-rose-500/30'
              }`}>
                <div className="w-8 h-8 rounded-lg bg-rose-500/15 text-rose-500 border border-rose-500/30 flex items-center justify-center shrink-0">
                  <span className="font-mono font-black text-xs">≥2</span>
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-[11px] text-rose-500 dark:text-rose-400 flex items-center gap-1.5">
                    <span>High-Intensity Threat Density</span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-rose-500/20 text-rose-400 border border-rose-500/30">Dense Cluster</span>
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                    ≥2 concurrent threats. Concentrated bulletproof hosting hubs & active exfiltration networks.
                  </div>
                </div>
              </div>

              {/* Low-Intensity Vector */}
              <div className={`p-2.5 rounded-xl border flex items-center space-x-2.5 ${
                isLight ? 'bg-white border-amber-200 shadow-2xs' : 'bg-slate-950/60 border-amber-500/30'
              }`}>
                <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-500 border border-amber-500/30 flex items-center justify-center shrink-0">
                  <span className="font-mono font-black text-xs">1</span>
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                    <span>Low-Intensity Threat Density</span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-amber-500/20 text-amber-400 border border-amber-500/30">Single Node</span>
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                    1 isolated threat. Emerging domain registration, parked reconnaissance, or stealth staging lure.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Detailed Taxonomy Guide (Expandable) */}
        {isExpanded && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5 animate-fadeIn">
            <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Info className="w-3.5 h-3.5 text-indigo-400" />
              <span>Comprehensive Threat Cartography Taxonomy</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
              <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
                <span className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Activity className="w-3 h-3 text-rose-500" />
                  Active Exfiltration vs. Passive Monitoring
                </span>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[10px]">
                  <strong>Active Exfiltration</strong> connection lines use an animated SVG stroke dash-flow moving from threat origin jurisdictions to the internal target. This visually represents verified payload exfiltration, phishing redirect traffic, or credential-harvesting communications. In contrast, <strong>Passive Monitoring</strong> vectors represent reconnaissance nodes (parked typosquat domains or dormant nameservers) with steady dotted telemetry arcs.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
                <span className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Radio className="w-3 h-3 text-indigo-400" />
                  Geometric Node Differentiation
                </span>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[10px]">
                  Host markers use distinct shapes so analysts can distinguish assets without relying strictly on color: <strong>Concentric circles</strong> anchor the internal protected target HQ, <strong>pulsing radar circles</strong> identify hostile threat hosts, and <strong>rotated diamond polygons</strong> denote reconnaissance nodes or staging infrastructure.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
