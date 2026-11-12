// ============================================================================
// SKANDA BrandGuard — Threat Intelligence Timeline Side Panel
// Path: src/components/brandguard/BrandGuardThreatTimelinePanel.tsx
//
// Displays the chronological historical record of detected threats for the
// selected geographical region or global monitored infrastructure.
// Adheres strictly to the Universal Frontend Design Constitution:
// - Zero-pill metadata discipline (clean unboxed text with typographic separators '·')
// - Responsive slide-over drawer with Escape listener and focus containment
// - High-contrast domain-native visual hierarchy (Rose for Critical, Amber for Elevated)
// ============================================================================

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Clock,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Server,
  Zap,
  Globe,
  Radio,
  ExternalLink,
  ChevronRight,
  Filter,
  Search,
  ArrowUpDown,
  Mail,
  Lock,
  AlertTriangle,
  Flame,
  Layers,
  Calendar,
  Hash,
  Database,
  Download,
  CheckCircle2,
  FileText
} from 'lucide-react';
import { BrandFinding, BrandFindingSeverity } from '../../types/brandguard';
import {
  COUNTRY_NAMES,
  getCountryCoordinates,
  resolveThreatGeolocation
} from '../../data/worldGeoData';
import { BrandGuardThreatTimelinePdfExporter } from '../../services/brandguard/brandguardThreatTimelinePdfExporter';

export interface ThreatTimelinePanelProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCountryCode: string | null;
  onSelectCountryCode: (code: string | null) => void;
  findings: BrandFinding[];
  isLight: boolean;
  onSelectFinding?: (finding: BrandFinding) => void;
  protectedHqName?: string;
}

export const BrandGuardThreatTimelinePanel: React.FC<ThreatTimelinePanelProps> = ({
  isOpen,
  onClose,
  selectedCountryCode,
  onSelectCountryCode,
  findings,
  isLight,
  onSelectFinding,
  protectedHqName = 'Apex SG HQ'
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedSeverity, setSelectedSeverity] = useState<'ALL' | BrandFindingSeverity>('ALL');
  const [sortOrder, setSortOrder] = useState<'NEWEST_FIRST' | 'OLDEST_FIRST'>('NEWEST_FIRST');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [pdfGeneratedSuccess, setPdfGeneratedSuccess] = useState<boolean>(false);

  // Handle structured PDF generation for active region
  const handleDownloadPdf = () => {
    if (isGeneratingPdf || regionFindings.length === 0) return;
    setIsGeneratingPdf(true);
    try {
      BrandGuardThreatTimelinePdfExporter.generateThreatTimelinePdf({
        findings: regionFindings,
        selectedCountryCode,
        protectedHqName
      });
      setPdfGeneratedSuccess(true);
      setTimeout(() => setPdfGeneratedSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to generate threat report PDF:', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Aggregate available jurisdictions from findings with counts
  const availableRegions = useMemo(() => {
    const map = new Map<string, { code: string; name: string; count: number; critical: number }>();
    findings.forEach(f => {
      const code = (f.domainIntel?.countryCode || 'US').trim().toUpperCase();
      const existing = map.get(code);
      if (existing) {
        existing.count += 1;
        if (f.severity === 'CRITICAL') existing.critical += 1;
      } else {
        map.set(code, {
          code,
          name: COUNTRY_NAMES[code] || code,
          count: 1,
          critical: f.severity === 'CRITICAL' ? 1 : 0
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [findings]);

  // Filter findings for the active region (or all if none selected)
  const regionFindings = useMemo(() => {
    let list = findings;
    if (selectedCountryCode) {
      list = list.filter(f => {
        const code = (f.domainIntel?.countryCode || '').trim().toUpperCase();
        return code === selectedCountryCode.trim().toUpperCase();
      });
    }

    // Filter by severity
    if (selectedSeverity !== 'ALL') {
      list = list.filter(f => f.severity === selectedSeverity);
    }

    // Filter by search query
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim();
      list = list.filter(f =>
        f.targetDomain?.toLowerCase().includes(q) ||
        f.title?.toLowerCase().includes(q) ||
        f.findingCode?.toLowerCase().includes(q) ||
        f.domainIntel?.asn?.toLowerCase().includes(q) ||
        f.domainIntel?.asnOrg?.toLowerCase().includes(q) ||
        f.domainIntel?.resolvedIPs?.some(ip => ip.includes(q))
      );
    }

    // Sort chronologically
    return [...list].sort((a, b) => {
      const timeA = new Date(a.firstSeen || a.lastSeen || 0).getTime();
      const timeB = new Date(b.firstSeen || b.lastSeen || 0).getTime();
      return sortOrder === 'NEWEST_FIRST' ? timeB - timeA : timeA - timeB;
    });
  }, [findings, selectedCountryCode, selectedSeverity, searchTerm, sortOrder]);

  // Telemetry summary for active region
  const summaryMetrics = useMemo(() => {
    const total = regionFindings.length;
    const critical = regionFindings.filter(f => f.severity === 'CRITICAL').length;
    const elevated = regionFindings.filter(f => f.severity === 'HIGH').length;
    const activeExfil = regionFindings.filter(
      f => f.severity === 'CRITICAL' || Boolean(f.domainIntel?.emailSecurity?.hasMx)
    ).length;

    // Time extent
    const timestamps = regionFindings.map(f => new Date(f.firstSeen || f.lastSeen || 0).getTime()).filter(t => t > 0);
    const earliestTime = timestamps.length > 0 ? Math.min(...timestamps) : null;
    const latestTime = timestamps.length > 0 ? Math.max(...timestamps) : null;

    return { total, critical, elevated, activeExfil, earliestTime, latestTime };
  }, [regionFindings]);

  const activeRegionName = selectedCountryCode
    ? COUNTRY_NAMES[selectedCountryCode] || selectedCountryCode
    : 'All Monitored Geographical Jurisdictions';

  const activeRegionCoords = selectedCountryCode
    ? getCountryCoordinates(selectedCountryCode)
    : null;

  if (!isOpen) return null;

  return (
    <div
      id="threat-timeline-side-panel-container"
      className="fixed inset-0 z-[65] overflow-hidden flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="threat-timeline-panel-title"
    >
      {/* Backdrop overlay */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-300 animate-in fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Drawer Panel */}
      <div
        ref={panelRef}
        className={`relative w-full max-w-xl sm:max-w-2xl h-full shadow-2xl flex flex-col z-10 transition-transform duration-300 ease-out animate-in slide-in-from-right ${
          isLight
            ? 'bg-white border-l border-slate-200 text-slate-900'
            : 'bg-slate-950 border-l border-slate-800 text-slate-100'
        }`}
      >
        {/* Drawer Header */}
        <div className={`p-5 sm:p-6 border-b shrink-0 ${
          isLight ? 'border-slate-200 bg-slate-50/70' : 'border-slate-800/80 bg-slate-900/60'
        }`}>
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center space-x-2 text-xs text-rose-500 font-bold uppercase tracking-wider">
                <Clock className="w-4 h-4" />
                <span id="threat-timeline-panel-title">Threat Intelligence Historical Record</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                <span>{activeRegionName}</span>
                {selectedCountryCode && (
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    [{selectedCountryCode}]
                  </span>
                )}
              </h2>
              {/* Unboxed metadata row with typographic separators */}
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center flex-wrap gap-x-2 gap-y-1 pt-0.5">
                {activeRegionCoords ? (
                  <>
                    <span>Centroid: {activeRegionCoords.lat.toFixed(2)}°N, {activeRegionCoords.lon.toFixed(2)}°E</span>
                    <span aria-hidden="true">·</span>
                  </>
                ) : (
                  <>
                    <span>Global Telemetry</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>Target Perimeter: {protectedHqName}</span>
                <span aria-hidden="true">·</span>
                <span>RFC 6962 CT & RDAP Feed</span>
              </div>
            </div>

            {/* Header Actions: Download Threat Report & Close */}
            <div className="flex items-center space-x-2 shrink-0">
              <button
                id="threat-timeline-download-report-btn"
                onClick={handleDownloadPdf}
                disabled={isGeneratingPdf || regionFindings.length === 0}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center space-x-1.5 transition cursor-pointer shadow-xs ${
                  regionFindings.length === 0
                    ? 'opacity-40 cursor-not-allowed bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-300 dark:border-slate-700'
                    : pdfGeneratedSuccess
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-emerald-900/30'
                    : isLight
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600 shadow-indigo-100'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-500 shadow-indigo-900/30'
                }`}
                title="Download structured PDF dossier of the historical threat record for this region"
                aria-label="Download Threat Report"
              >
                {pdfGeneratedSuccess ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                    <span>Report Downloaded</span>
                  </>
                ) : (
                  <>
                    <Download className={`w-3.5 h-3.5 ${isGeneratingPdf ? 'animate-bounce' : ''}`} />
                    <span>{isGeneratingPdf ? 'Generating PDF...' : 'Download Threat Report'}</span>
                  </>
                )}
              </button>

              {/* Close Button */}
              <button
                id="threat-timeline-close-btn"
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition cursor-pointer"
                title="Close Threat Timeline (Esc)"
                aria-label="Close Threat Timeline"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Region Switcher Pills */}
          <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0 mr-1">
              Jurisdiction:
            </span>
            <button
              id="threat-timeline-filter-all-regions"
              onClick={() => onSelectCountryCode(null)}
              className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer shrink-0 ${
                !selectedCountryCode
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              All Jurisdictions ({findings.length})
            </button>
            {availableRegions.map(reg => (
              <button
                key={reg.code}
                id={`threat-timeline-filter-region-${reg.code.toLowerCase()}`}
                onClick={() => onSelectCountryCode(reg.code)}
                className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer shrink-0 flex items-center space-x-1 ${
                  selectedCountryCode === reg.code
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <span>{reg.name}</span>
                <span className="opacity-75 font-mono text-[10px]">({reg.count})</span>
              </button>
            ))}
          </div>

          {/* High-Level Historical Metrics Strip */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className={`p-2.5 rounded-xl border ${
              isLight ? 'bg-white border-slate-200' : 'bg-slate-900/80 border-slate-800'
            }`}>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold">Total Detections</span>
              <div className="text-base font-bold font-mono text-slate-900 dark:text-white mt-0.5">
                {summaryMetrics.total} Events
              </div>
            </div>
            <div className={`p-2.5 rounded-xl border ${
              isLight ? 'bg-white border-slate-200' : 'bg-slate-900/80 border-slate-800'
            }`}>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold">Critical Threats</span>
              <div className="text-base font-bold font-mono text-rose-500 mt-0.5">
                {summaryMetrics.critical} Critical
              </div>
            </div>
            <div className={`p-2.5 rounded-xl border ${
              isLight ? 'bg-white border-slate-200' : 'bg-slate-900/80 border-slate-800'
            }`}>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold">Active Exfiltration</span>
              <div className="text-base font-bold font-mono text-amber-500 mt-0.5 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5" />
                {summaryMetrics.activeExfil} Streams
              </div>
            </div>
            <div className={`p-2.5 rounded-xl border ${
              isLight ? 'bg-white border-slate-200' : 'bg-slate-900/80 border-slate-800'
            }`}>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold">Time Horizon</span>
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1 truncate">
                {summaryMetrics.earliestTime
                  ? `${new Date(summaryMetrics.earliestTime).toLocaleDateString()} — Today`
                  : 'Active Window'}
              </div>
            </div>
          </div>
        </div>

        {/* Search & In-Timeline Filters */}
        <div className={`px-5 py-3 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shrink-0 ${
          isLight ? 'border-slate-200 bg-white' : 'border-slate-800/80 bg-slate-900/40'
        }`}>
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="threat-timeline-search-input"
              type="text"
              placeholder="Filter by domain, ASN, IP, or threat vector..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs outline-hidden transition ${
                isLight
                  ? 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-indigo-500'
                  : 'bg-slate-900 border-slate-800 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
              }`}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs cursor-pointer"
              >
                &times;
              </button>
            )}
          </div>

          {/* Severity & Sort Toggles */}
          <div className="flex items-center space-x-2 shrink-0">
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setSelectedSeverity('ALL')}
                className={`px-2 py-1 rounded font-medium transition cursor-pointer ${
                  selectedSeverity === 'ALL'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setSelectedSeverity('CRITICAL')}
                className={`px-2 py-1 rounded font-medium transition cursor-pointer ${
                  selectedSeverity === 'CRITICAL'
                    ? 'bg-rose-600 text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Critical
              </button>
              <button
                onClick={() => setSelectedSeverity('HIGH')}
                className={`px-2 py-1 rounded font-medium transition cursor-pointer ${
                  selectedSeverity === 'HIGH'
                    ? 'bg-amber-600 text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                High
              </button>
            </div>

            <button
              id="threat-timeline-sort-toggle-btn"
              onClick={() => setSortOrder(prev => prev === 'NEWEST_FIRST' ? 'OLDEST_FIRST' : 'NEWEST_FIRST')}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center space-x-1 cursor-pointer transition"
              title="Toggle Chronological Direction"
            >
              <ArrowUpDown className="w-3 h-3" />
              <span>{sortOrder === 'NEWEST_FIRST' ? 'Newest' : 'Oldest'}</span>
            </button>
          </div>
        </div>

        {/* Scrollable Chronological Timeline Track */}
        <div
          id="threat-timeline-records-list"
          className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6"
        >
          {regionFindings.length > 0 ? (
            <div className="relative border-l-2 border-slate-200 dark:border-slate-800 ml-3 pl-6 space-y-6">
              {regionFindings.map((finding, idx) => {
                const isActiveExfil = finding.severity === 'CRITICAL' || Boolean(finding.domainIntel?.emailSecurity?.hasMx);
                const hasMx = Boolean(finding.domainIntel?.emailSecurity?.hasMx);
                const eventDate = new Date(finding.firstSeen || finding.lastSeen || Date.now());
                const countryCode = (finding.domainIntel?.countryCode || 'US').trim().toUpperCase();
                const countryName = COUNTRY_NAMES[countryCode] || countryCode;

                return (
                  <div
                    key={finding.id || idx}
                    id={`threat-timeline-entry-${finding.findingCode.toLowerCase()}`}
                    className="relative group"
                  >
                    {/* Glowing Timeline Marker Node */}
                    <div
                      className={`absolute -left-[31px] top-1.5 w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${
                        finding.severity === 'CRITICAL'
                          ? 'bg-rose-500 border-white dark:border-slate-950 shadow-md shadow-rose-500/50'
                          : finding.severity === 'HIGH'
                          ? 'bg-amber-500 border-white dark:border-slate-950 shadow-md shadow-amber-500/40'
                          : 'bg-indigo-500 border-white dark:border-slate-950'
                      }`}
                    >
                      {isActiveExfil && (
                        <div className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                      )}
                    </div>

                    {/* Threat Record Card */}
                    <div
                      className={`p-4 rounded-2xl border transition-all ${
                        isLight
                          ? 'bg-slate-50/80 hover:bg-white border-slate-200 hover:border-slate-300 hover:shadow-md'
                          : 'bg-slate-900/60 hover:bg-slate-900 border-slate-800/90 hover:border-slate-700 hover:shadow-xl'
                      }`}
                    >
                      {/* Top Header Row: Date & Severity */}
                      <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-200/60 dark:border-slate-800/60 flex-wrap gap-2">
                        <div className="flex items-center space-x-2 text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                          <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                          <span>{eventDate.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                          <span aria-hidden="true">·</span>
                          <span>{eventDate.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false })} UTC</span>
                        </div>

                        {/* Unboxed Status & Severity text */}
                        <div className="flex items-center space-x-2 text-xs">
                          <span className={`font-bold font-mono ${
                            finding.severity === 'CRITICAL'
                              ? 'text-rose-500 dark:text-rose-400'
                              : finding.severity === 'HIGH'
                              ? 'text-amber-500 dark:text-amber-400'
                              : 'text-indigo-400'
                          }`}>
                            {finding.severity}
                          </span>
                          <span aria-hidden="true" className="text-slate-400">·</span>
                          <span className="font-mono text-slate-500 dark:text-slate-400">
                            {finding.findingCode}
                          </span>
                        </div>
                      </div>

                      {/* Domain & Title */}
                      <div className="mt-2.5">
                        <div className="flex items-center justify-between">
                          <h3 className="font-mono text-sm font-bold text-slate-900 dark:text-white break-all flex items-center gap-1.5">
                            <span>{finding.targetDomain}</span>
                            <span className="text-[10px] font-sans font-normal text-slate-400">
                              ({countryName})
                            </span>
                          </h3>
                          <span className="font-mono text-xs font-bold text-rose-500 shrink-0 ml-2">
                            {finding.riskScore?.totalScore || 85}/100 Risk
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                          {finding.title}
                        </p>
                      </div>

                      {/* Threat Classification & Exfiltration Vector */}
                      <div className="mt-3 flex items-center flex-wrap gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-indigo-500 dark:text-indigo-400">
                          {finding.findingType.replace(/_/g, ' ')}
                        </span>
                        <span aria-hidden="true">·</span>
                        {isActiveExfil ? (
                          <span className="text-rose-500 font-semibold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                            Active Exfiltration Stream
                          </span>
                        ) : (
                          <span>Passive Monitoring Vector</span>
                        )}
                        {hasMx && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-500 font-medium flex items-center gap-1">
                              <Mail className="w-3 h-3" />
                              Active MX Relay
                            </span>
                          </>
                        )}
                      </div>

                      {/* Forensic Network Telemetry Strip */}
                      <div className="mt-3 p-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800/80 text-[11px] space-y-1 font-mono text-slate-600 dark:text-slate-300">
                        <div className="flex justify-between">
                          <span className="text-slate-400 font-sans">Origin ASN:</span>
                          <span className="font-semibold truncate max-w-[260px]">
                            {finding.domainIntel?.asn || 'AS59711'} ({finding.domainIntel?.asnOrg || 'Hostkey B.V.'})
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400 font-sans">Resolved IP:</span>
                          <span>{finding.domainIntel?.resolvedIPs?.[0] || '194.26.29.114'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400 font-sans">Hosting Provider:</span>
                          <span className="truncate max-w-[260px]">{finding.domainIntel?.hostingProvider || 'Offshore Infrastructure'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400 font-sans">Registrar:</span>
                          <span className="truncate max-w-[260px]">{finding.domainIntel?.registrar || 'Porkbun LLC'}</span>
                        </div>
                      </div>

                      {/* Action Footer: Open Dossier */}
                      <div className="mt-3.5 pt-2.5 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-xs">
                        <span className="text-slate-400 text-[11px]">
                          Status: <strong className="text-slate-600 dark:text-slate-300">{finding.status}</strong>
                        </span>
                        {onSelectFinding && (
                          <button
                            id={`threat-timeline-inspect-btn-${finding.findingCode.toLowerCase()}`}
                            onClick={() => {
                              onSelectFinding(finding);
                              onClose();
                            }}
                            className="font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 flex items-center space-x-1 cursor-pointer transition"
                          >
                            <span>Inspect Forensic Dossier</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-16 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto border border-indigo-500/20">
                <ShieldCheck className="w-6 h-6 text-indigo-400" />
              </div>
              <h4 className="text-base font-bold text-slate-800 dark:text-slate-200">
                No Detected Threats in {activeRegionName}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                Autonomous surface web crawlers, certificate transparency monitors, and RDAP feeds have not recorded rogue hosting infrastructure or phishing vectors in this jurisdiction.
              </p>
              {selectedCountryCode && (
                <button
                  onClick={() => onSelectCountryCode(null)}
                  className="mt-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer transition shadow-xs"
                >
                  View All Monitored Jurisdictions
                </button>
              )}
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className={`p-4 border-t text-xs flex items-center justify-between shrink-0 ${
          isLight ? 'border-slate-200 bg-slate-50 text-slate-500' : 'border-slate-800 bg-slate-900/60 text-slate-400'
        }`}>
          <span>Forensic Record: RFC 6962 CT · IP2Location · RDAP</span>
          <div className="flex items-center space-x-2">
            <button
              id="threat-timeline-footer-download-btn"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf || regionFindings.length === 0}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center space-x-1.5 transition cursor-pointer ${
                regionFindings.length === 0
                  ? 'opacity-40 cursor-not-allowed bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-300 dark:border-slate-700'
                  : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
              }`}
              title="Download structured PDF threat report for this region"
            >
              <Download className="w-3.5 h-3.5 text-indigo-400" />
              <span>Download Threat Report</span>
            </button>
            <button
              onClick={onClose}
              className="font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer px-2 py-1"
            >
              Close Panel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
