import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import * as d3 from 'd3';
import { BrandFinding, BrandFindingSeverity } from '../../types/brandguard';
import {
  WORLD_GEO_DATA,
  GLOBAL_LAND_GEO_DATA,
  COUNTRY_BORDERS_GEO_DATA,
  COASTLINES_GEO_DATA,
  CountryGeoFeature,
  COUNTRY_NAMES,
  getCountryCoordinates,
  isValidCoordinate,
  resolveThreatGeolocation
} from '../../data/worldGeoData';
import {
  Globe,
  Radio,
  Flame,
  ShieldAlert,
  Server,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronRight,
  Mail,
  MapPin,
  Compass,
  AlertTriangle,
  RefreshCw,
  Clock,
  Activity,
  ExternalLink,
  Gauge,
  Zap,
  CheckCircle2,
  ShieldCheck,
  Calendar,
  Plus,
  Minus,
  Maximize2,
  Minimize2,
  Scan,
  Crosshair,
  Sliders,
  Filter,
  Layers,
  Boxes,
  PanelRightClose,
  PanelRightOpen,
  LocateFixed,
  X
} from 'lucide-react';
import { ThreatMapLegend } from './ThreatMapLegend';
import { BrandGuardThreatTimelinePanel } from './BrandGuardThreatTimelinePanel';

export interface SensitiveGeoArea {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  recommendedZoom: number;
  description: string;
  threatTypeTag: string;
}

export const SENSITIVE_GEOGRAPHICAL_AREAS: SensitiveGeoArea[] = [
  {
    id: 'SG_HQ',
    name: 'Singapore Target HQ & Malacca Strait',
    region: 'Southeast Asia / ASEAN',
    lat: 1.3521,
    lon: 103.8198,
    recommendedZoom: 4.8,
    description: 'Target Enterprise Infrastructure & Primary Ingress Gateway',
    threatTypeTag: 'Target Perimeter'
  },
  {
    id: 'JP_EAST_ASIA',
    name: 'Tokyo Bay & East Asia Maritime Arc',
    region: 'East Asia',
    lat: 35.6762,
    lon: 139.6503,
    recommendedZoom: 3.8,
    description: 'High-Risk Brand Impersonation & Auth Clone Hosting Hub',
    threatTypeTag: 'Critical Clone'
  },
  {
    id: 'NL_EU_HUB',
    name: 'Amsterdam & North Sea Digital Corridor',
    region: 'Western Europe',
    lat: 52.3676,
    lon: 4.9041,
    recommendedZoom: 4.2,
    description: 'Bulletproof Fast-Flux Hosting & ASN 49981 Phishing Proxy',
    threatTypeTag: 'Fast-Flux Proxy'
  },
  {
    id: 'US_EAST_COAST',
    name: 'US Eastern Seaboard (Ashburn Data Corridor)',
    region: 'North America',
    lat: 39.0438,
    lon: -77.4874,
    recommendedZoom: 3.5,
    description: 'Concentrated Phishing Mirror Deployments on Major Cloud Edges',
    threatTypeTag: 'Cloud Ingress'
  },
  {
    id: 'CN_HK_COAST',
    name: 'Shenzhen / Hong Kong South Coast Node',
    region: 'East Asia',
    lat: 22.3193,
    lon: 114.1694,
    recommendedZoom: 4.5,
    description: 'Secondary Impersonation Vector & DNS CNAME Spoofing Gateway',
    threatTypeTag: 'DNS Vector'
  }
];

// Formatting helpers for rich threat intelligence marker tooltips
const formatThreatType = (type?: string): string => {
  if (!type) return 'Target Impersonation';
  return type
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, char => char.toUpperCase());
};

const formatUtcTimestamp = (iso?: string): string => {
  if (!iso) return 'Continuous Real-Time';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[d.getUTCMonth()];
    const day = d.getUTCDate();
    const year = d.getUTCFullYear();
    const hours = String(d.getUTCHours()).padStart(2, '0');
    const mins = String(d.getUTCMinutes()).padStart(2, '0');
    return `${month} ${day}, ${year} ${hours}:${mins} UTC`;
  } catch {
    return iso;
  }
};

const formatRelativeTime = (iso?: string): string => {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const now = Date.now();
    const diffMs = now - d.getTime();
    if (diffMs < 0) return 'Just now';
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  } catch {
    return '';
  }
};

export interface ThreatHeatmapProps {
  findings: BrandFinding[];
  theme?: 'dark' | 'light';
  onSelectFinding?: (finding: BrandFinding) => void;
  protectedHqLocation?: { name: string; lat: number; lon: number };
}

interface CountryThreatMetrics {
  iso2: string;
  name: string;
  totalIncidents: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  averageRiskScore: number;
  activeMxCount: number;
  topAsn: string;
  topRegistrar: string;
  findings: BrandFinding[];
  lat: number;
  lon: number;
  isApproximateLocation: boolean;
  attributionLabel: string;
}

export interface ThreatMarkerPoint {
  id: string;
  lat: number;
  lon: number;
  title: string;
  countryCode: string;
  countryName: string;
  severity: BrandFindingSeverity;
  riskScore: number;
  finding?: BrandFinding;
  countryMetrics: CountryThreatMetrics;
  isActiveExfiltration: boolean;
}

export interface ThreatCluster {
  id: string;
  isCluster: boolean;
  lat: number;
  lon: number;
  x: number;
  y: number;
  items: ThreatMarkerPoint[];
  totalThreats: number;
  criticalCount: number;
  highCount: number;
  mediumCount?: number;
  lowCount?: number;
  activeMxCount: number;
  dominantSeverity: BrandFindingSeverity;
  primaryCountryCode: string;
  countryNames: string[];
  findings: BrandFinding[];
}

/**
 * Clustering algorithm for threat markers.
 * Automatically groups nearby threat coordinates within `clusterRadiusPx` in screen projection space
 * when zoomed out (low zoomScale). As the user zooms in, the canvas threshold shrinks and markers
 * automatically unbundle into individual radar/diamond nodes to reduce visual clutter.
 */
export function clusterThreatMarkers(
  points: ThreatMarkerPoint[],
  projection: d3.GeoProjection,
  zoomScale: number,
  clusterRadiusPx = 48,
  enabled = true,
  unbundleZoomThreshold = 2.4
): ThreatCluster[] {
  // When clustering is disabled or when zoomed in beyond threshold, unbundle all points
  if (!enabled || points.length === 0 || zoomScale >= unbundleZoomThreshold) {
    return points.map((pt, idx) => {
      const proj = projection([pt.lon, pt.lat]) || [0, 0];
      return {
        id: `single-${pt.id}-${idx}`,
        isCluster: false,
        lat: pt.lat,
        lon: pt.lon,
        x: proj[0],
        y: proj[1],
        items: [pt],
        totalThreats: 1,
        criticalCount: pt.severity === 'CRITICAL' ? 1 : 0,
        highCount: pt.severity === 'HIGH' ? 1 : 0,
        mediumCount: pt.severity === 'MEDIUM' ? 1 : 0,
        lowCount: pt.severity === 'LOW' ? 1 : 0,
        activeMxCount: (pt.finding?.domainIntel?.emailSecurity?.hasMx || pt.isActiveExfiltration) ? 1 : 0,
        dominantSeverity: pt.severity,
        primaryCountryCode: pt.countryCode,
        countryNames: [pt.countryName],
        findings: pt.finding ? [pt.finding] : (pt.countryMetrics?.findings || [])
      };
    });
  }

  // When zoomed out (zoomScale < unbundleZoomThreshold):
  // Canvas threshold in unzoomed space: screenDistance = canvasDistance * zoomScale
  const canvasThreshold = clusterRadiusPx / Math.max(1, zoomScale);
  const clusters: ThreatCluster[] = [];
  const assigned = new Set<string>();

  // Sort by severity (CRITICAL first, then HIGH, then MEDIUM, then LOW, then riskScore) so cluster centroids anchor around focal threats
  const sortedPoints = [...points].sort((a, b) => {
    const sRank = (s: string) => (s === 'CRITICAL' ? 5 : s === 'HIGH' ? 4 : s === 'MEDIUM' ? 3 : s === 'LOW' ? 2 : 1);
    return sRank(b.severity) - sRank(a.severity) || b.riskScore - a.riskScore;
  });

  for (let i = 0; i < sortedPoints.length; i++) {
    const p1 = sortedPoints[i];
    if (assigned.has(p1.id)) continue;

    const proj1 = projection([p1.lon, p1.lat]);
    if (!proj1) continue;

    const clusterItems: ThreatMarkerPoint[] = [p1];
    assigned.add(p1.id);

    for (let j = i + 1; j < sortedPoints.length; j++) {
      const p2 = sortedPoints[j];
      if (assigned.has(p2.id)) continue;

      const proj2 = projection([p2.lon, p2.lat]);
      if (!proj2) continue;

      const dist = Math.hypot(proj1[0] - proj2[0], proj1[1] - proj2[1]);
      if (dist <= canvasThreshold) {
        clusterItems.push(p2);
        assigned.add(p2.id);
      }
    }

    // Centroid calculation
    const avgX = clusterItems.reduce((acc, curr) => acc + (projection([curr.lon, curr.lat])?.[0] || 0), 0) / clusterItems.length;
    const avgY = clusterItems.reduce((acc, curr) => acc + (projection([curr.lon, curr.lat])?.[1] || 0), 0) / clusterItems.length;
    const avgLat = clusterItems.reduce((acc, curr) => acc + curr.lat, 0) / clusterItems.length;
    const avgLon = clusterItems.reduce((acc, curr) => acc + curr.lon, 0) / clusterItems.length;

    const critCount = clusterItems.filter(item => item.severity === 'CRITICAL').length;
    const highCount = clusterItems.filter(item => item.severity === 'HIGH').length;
    const medCount = clusterItems.filter(item => item.severity === 'MEDIUM').length;
    const lowCount = clusterItems.filter(item => item.severity === 'LOW').length;
    const dominantSeverity: BrandFindingSeverity = critCount > 0 ? 'CRITICAL' : highCount > 0 ? 'HIGH' : medCount > 0 ? 'MEDIUM' : lowCount > 0 ? 'LOW' : 'INFORMATIONAL';

    const uniqueCountries = Array.from(new Set(clusterItems.map(item => item.countryName)));
    const allFindings = clusterItems.flatMap(item => (item.finding ? [item.finding] : (item.countryMetrics?.findings || [])));

    clusters.push({
      id: clusterItems.length > 1 ? `cluster-${p1.countryCode}-${i}` : `single-${p1.id}`,
      isCluster: clusterItems.length > 1,
      lat: avgLat,
      lon: avgLon,
      x: avgX,
      y: avgY,
      items: clusterItems,
      totalThreats: clusterItems.length,
      criticalCount: critCount,
      highCount,
      mediumCount: medCount,
      lowCount,
      activeMxCount: clusterItems.filter(item => item.finding?.domainIntel?.emailSecurity?.hasMx || item.isActiveExfiltration).length,
      dominantSeverity,
      primaryCountryCode: p1.countryCode,
      countryNames: uniqueCountries,
      findings: allFindings
    });
  }

  return clusters;
}

export const BrandGuardThreatHeatmap: React.FC<ThreatHeatmapProps> = ({
  findings,
  theme = 'dark',
  onSelectFinding,
  protectedHqLocation = { name: 'Apex Singapore HQ', lat: 1.35, lon: 103.82 }
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const zoomTransformRef = useRef<d3.ZoomTransform>(d3.zoomIdentity);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  // Responsive dimensions
  const [containerDimensions, setContainerDimensions] = useState<{ width: number; height: number }>({
    width: 960,
    height: 480
  });

  // Zoom scale & cluster navigation state
  const [currentZoomScale, setCurrentZoomScale] = useState<number>(1);
  const [showClusterMenu, setShowClusterMenu] = useState<boolean>(false);
  const [clusteringEnabled, setClusteringEnabled] = useState<boolean>(true);
  const [hoveredCluster, setHoveredCluster] = useState<ThreatCluster | null>(null);

  // Filters & State
  const [selectedCountryCode, setSelectedCountryCode] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'CRITICAL' | 'HIGH'>('ALL');

  // Range-Based Threat Density Filter State
  // Mode: 'ALL' (Entire spectrum) | 'HIGH' (High-intensity: >=2 threats) | 'LOW' (Low-intensity: =1 threat) | 'CUSTOM' (User-adjusted range slider)
  const [densityMode, setDensityMode] = useState<'ALL' | 'HIGH' | 'LOW' | 'CUSTOM'>('ALL');
  const [densityRange, setDensityRange] = useState<[number, number]>([1, 10]);
  const [showDensitySlider, setShowDensitySlider] = useState<boolean>(false);

  const [showArcs, setShowArcs] = useState<boolean>(true);
  const [showBeacons, setShowBeacons] = useState<boolean>(true);
  const [hoveredCountry, setHoveredCountry] = useState<CountryThreatMetrics | null>(null);
  const [hoveredTargetHq, setHoveredTargetHq] = useState<boolean>(false);
  const [activeFindingIndex, setActiveFindingIndex] = useState<number>(0);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const tooltipHoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isHoveringTooltipRef = useRef<boolean>(false);
  const markersRenderFnRef = useRef<((scale: number) => void) | null>(null);

  // Full-Screen Situational Awareness & Security Briefing Mode State
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);
  const [showBriefingDock, setShowBriefingDock] = useState<boolean>(true);

  // Fine-Grained Navigation & Sensitive Geographical Areas State
  const [zoomStepMode, setZoomStepMode] = useState<'NORMAL' | 'FINE'>('NORMAL');
  const [showZoomPrecisionPanel, setShowZoomPrecisionPanel] = useState<boolean>(false);
  const [showSensitiveAreasMenu, setShowSensitiveAreasMenu] = useState<boolean>(false);
  const [activeSensitiveArea, setActiveSensitiveArea] = useState<string | null>(null);

  // Threat Timeline Side Panel State (Historical Record of Detected Threats)
  const [showThreatTimeline, setShowThreatTimeline] = useState<boolean>(false);

  // Toggle Full-Screen handler (utilizes HTML5 Fullscreen API with graceful CSS viewport fallback)
  const toggleFullScreen = useCallback(() => {
    setIsFullScreen(prev => {
      const next = !prev;
      if (typeof document !== 'undefined') {
        try {
          if (next) {
            const el = document.documentElement;
            if (el.requestFullscreen && !document.fullscreenElement) {
              el.requestFullscreen().catch(() => {});
            }
            document.body.style.overflow = 'hidden';
          } else {
            if (document.fullscreenElement && document.exitFullscreen) {
              document.exitFullscreen().catch(() => {});
            }
            document.body.style.overflow = '';
          }
        } catch {
          // Gracefully fallback to CSS viewport overlay
        }
      }
      return next;
    });
  }, []);

  const handleExitFullScreen = useCallback(() => {
    setIsFullScreen(false);
    if (typeof document !== 'undefined') {
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
        document.body.style.overflow = '';
      } catch {}
    }
  }, []);


  // Browser native fullscreenchange listener
  useEffect(() => {
    const handleFsChange = () => {
      if (typeof document !== 'undefined') {
        if (!document.fullscreenElement && isFullScreen) {
          setIsFullScreen(false);
          document.body.style.overflow = '';
        }
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, [isFullScreen]);

  // Ensure body overflow is restored if component unmounts while in full-screen
  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.overflow = '';
      }
    };
  }, []);

  const isLight = theme === 'light';

  // ResizeObserver for dynamic, responsive map canvas
  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 200) {
          setContainerDimensions({
            width: Math.round(width),
            height: Math.max(380, Math.round(height || width * 0.5))
          });
        }
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Compute Country Threat Telemetry
  const countryMetricsMap = useMemo(() => {
    const map = new Map<string, CountryThreatMetrics>();

    // Seed defaults for all verified geographic features in WORLD_GEO_DATA
    WORLD_GEO_DATA.features.forEach(f => {
      const geo = resolveThreatGeolocation(f.id);
      map.set(f.id, {
        iso2: f.id,
        name: f.properties.name,
        totalIncidents: 0,
        criticalCount: 0,
        highCount: 0,
        mediumCount: 0,
        averageRiskScore: 0,
        activeMxCount: 0,
        topAsn: 'N/A',
        topRegistrar: 'N/A',
        findings: [],
        lat: geo?.lat ?? f.properties.lat,
        lon: geo?.lon ?? f.properties.lon,
        isApproximateLocation: geo?.isApproximate ?? false,
        attributionLabel: geo?.attributionLabel ?? 'Verified Sovereign Jurisdiction'
      });
    });

    // Aggregate findings without inventing coordinates or defaulting to 'US'
    findings.forEach(finding => {
      const rawCode = finding.domainIntel?.countryCode;
      if (!rawCode) return; // Explicitly handle missing country codes without defaulting to 'US'

      const code = rawCode.trim().toUpperCase();
      let record = map.get(code);
      if (!record) {
        const geo = resolveThreatGeolocation(code, finding.domainIntel?.coordinates);
        record = {
          iso2: code,
          name: COUNTRY_NAMES[code] || code,
          totalIncidents: 0,
          criticalCount: 0,
          highCount: 0,
          mediumCount: 0,
          averageRiskScore: 0,
          activeMxCount: 0,
          topAsn: 'N/A',
          topRegistrar: 'N/A',
          findings: [],
          lat: geo?.lat ?? 0,
          lon: geo?.lon ?? 0,
          isApproximateLocation: geo?.isApproximate ?? true,
          attributionLabel: geo?.attributionLabel ?? "Estimated IP Geolocation (Attacker's bulletproof hosting node, not physical identity)"
        };
        map.set(code, record);
      }

      record.totalIncidents += 1;
      if (finding.severity === 'CRITICAL') record.criticalCount += 1;
      else if (finding.severity === 'HIGH') record.highCount += 1;
      else record.mediumCount += 1;

      if (finding.domainIntel?.emailSecurity?.hasMx) {
        record.activeMxCount += 1;
      }

      if (finding.domainIntel?.asn) {
        record.topAsn = `${finding.domainIntel.asn} (${finding.domainIntel.asnOrg || 'Hosting Edge'})`;
      }
      if (finding.domainIntel?.registrar) {
        record.topRegistrar = finding.domainIntel.registrar;
      }

      record.findings.push(finding);
    });

    // Calculate average risk scores
    map.forEach(rec => {
      if (rec.findings.length > 0) {
        const sum = rec.findings.reduce((acc, curr) => acc + (curr.riskScore?.totalScore || 75), 0);
        rec.averageRiskScore = Math.round(sum / rec.findings.length);
      }
    });

    return map;
  }, [findings]);

  // Max incidents for color scaling
  const maxIncidents = useMemo(() => {
    let max = 1;
    countryMetricsMap.forEach(rec => {
      if (rec.totalIncidents > max) max = rec.totalIncidents;
    });
    return Math.max(max, 4);
  }, [countryMetricsMap]);

  // Ranked Threat Origin Jurisdictions
  const rankedCountries = useMemo(() => {
    return Array.from(countryMetricsMap.values())
      .filter(c => c.totalIncidents > 0)
      .sort((a, b) => b.totalIncidents - a.totalIncidents || b.criticalCount - a.criticalCount);
  }, [countryMetricsMap]);

  // Threat Density Intensity Matcher
  const isCountryMatchingDensity = useCallback((countryOrIncidents: CountryThreatMetrics | number): boolean => {
    const count = typeof countryOrIncidents === 'number' ? countryOrIncidents : countryOrIncidents.totalIncidents;
    if (count === 0) return false;
    if (densityMode === 'ALL') return true;
    if (densityMode === 'HIGH') return count >= 2;
    if (densityMode === 'LOW') return count === 1;
    // CUSTOM Range
    return count >= densityRange[0] && count <= densityRange[1];
  }, [densityMode, densityRange]);

  // Aggregate counts for Threat Density modes
  const densityMetrics = useMemo(() => {
    let highIntensityJurisdictions = 0;
    let highIntensityThreats = 0;
    let lowIntensityJurisdictions = 0;
    let lowIntensityThreats = 0;

    rankedCountries.forEach(c => {
      if (c.totalIncidents >= 2) {
        highIntensityJurisdictions += 1;
        highIntensityThreats += c.totalIncidents;
      } else if (c.totalIncidents === 1) {
        lowIntensityJurisdictions += 1;
        lowIntensityThreats += c.totalIncidents;
      }
    });

    return {
      highIntensityJurisdictions,
      highIntensityThreats,
      lowIntensityJurisdictions,
      lowIntensityThreats,
      totalActiveJurisdictions: rankedCountries.length
    };
  }, [rankedCountries]);

  // Filtered Findings for Bottom/Side List
  const displayFindings = useMemo(() => {
    let list = findings;
    if (selectedCountryCode) {
      list = list.filter(f => (f.domainIntel?.countryCode || '').toUpperCase() === selectedCountryCode);
    }
    if (severityFilter === 'CRITICAL') {
      list = list.filter(f => f.severity === 'CRITICAL');
    } else if (severityFilter === 'HIGH') {
      list = list.filter(f => f.severity === 'CRITICAL' || f.severity === 'HIGH');
    }
    if (densityMode !== 'ALL') {
      list = list.filter(f => {
        const cCode = (f.domainIntel?.countryCode || '').toUpperCase();
        const country = countryMetricsMap.get(cCode);
        return country ? isCountryMatchingDensity(country) : true;
      });
    }
    return list;
  }, [findings, selectedCountryCode, severityFilter, densityMode, isCountryMatchingDensity, countryMetricsMap]);

  // Generate individual Threat Marker Points for spatial clustering
  const threatMarkerPoints = useMemo<ThreatMarkerPoint[]>(() => {
    const pts: ThreatMarkerPoint[] = [];

    rankedCountries.forEach(country => {
      if (!isValidCoordinate(country.lat, country.lon)) return;
      if (country.lat === 0 && country.lon === 0) return;
      if (!isCountryMatchingDensity(country)) return;

      const numFindings = country.findings.length;
      if (numFindings <= 1) {
        pts.push({
          id: `pt-${country.iso2}-0`,
          lat: country.lat,
          lon: country.lon,
          title: country.findings[0]?.targetDomain || country.name,
          countryCode: country.iso2,
          countryName: country.name,
          severity: (country.criticalCount > 0 ? 'CRITICAL' : country.highCount > 0 ? 'HIGH' : 'MEDIUM') as 'CRITICAL' | 'HIGH' | 'MEDIUM',
          riskScore: country.averageRiskScore,
          finding: country.findings[0],
          countryMetrics: country,
          isActiveExfiltration: country.criticalCount > 0 || country.activeMxCount > 0
        });
      } else {
        // Disperse multiple findings slightly around sovereign centroid so they unbundle cleanly when zoomed in
        country.findings.forEach((finding, idx) => {
          const angle = (2 * Math.PI * idx) / numFindings - Math.PI / 2;
          const spread = Math.min(2.8, 1.2 + numFindings * 0.4);
          const fLat = country.lat + spread * Math.sin(angle);
          const fLon = country.lon + spread * Math.cos(angle) * 1.35;

          pts.push({
            id: `pt-${country.iso2}-${idx}-${finding.id}`,
            lat: fLat,
            lon: fLon,
            title: finding.targetDomain || `${country.name} Threat #${idx + 1}`,
            countryCode: country.iso2,
            countryName: country.name,
            severity: finding.severity || 'HIGH',
            riskScore: finding.riskScore?.totalScore || country.averageRiskScore,
            finding,
            countryMetrics: country,
            isActiveExfiltration: finding.severity === 'CRITICAL' || Boolean(finding.domainIntel?.emailSecurity?.hasMx)
          });
        });
      }
    });

    return pts;
  }, [rankedCountries, isCountryMatchingDensity]);

  // Dynamic Real-Time Marker & Connector Telemetry for ThreatMapLegend
  const legendTelemetry = useMemo(() => {
    let activeExfiltrationCount = 0;
    let passiveMonitoringCount = 0;

    rankedCountries.forEach(country => {
      if (!isValidCoordinate(country.lat, country.lon)) return;
      if (country.lat === 0 && country.lon === 0) return;
      if (!isCountryMatchingDensity(country)) return;

      const isActiveExfiltration = country.criticalCount > 0 || country.activeMxCount > 0;
      if (isActiveExfiltration) {
        activeExfiltrationCount += 1;
      } else {
        passiveMonitoringCount += 1;
      }
    });

    let criticalHostsCount = 0;
    let elevatedHostsCount = 0;
    threatMarkerPoints.forEach(pt => {
      if (pt.severity === 'CRITICAL') {
        criticalHostsCount += 1;
      } else {
        elevatedHostsCount += 1;
      }
    });

    return {
      activeExfiltrationCount,
      passiveMonitoringCount,
      totalActiveVectors: activeExfiltrationCount + passiveMonitoringCount,
      criticalHostsCount,
      elevatedHostsCount,
      clusteringActive: clusteringEnabled && currentZoomScale < 2.4,
      showArcs
    };
  }, [rankedCountries, isCountryMatchingDensity, threatMarkerPoints, clusteringEnabled, currentZoomScale, showArcs]);

  // D3 Projection and Map Rendering
  useEffect(() => {
    if (!svgRef.current || !gRef.current) return;

    if (!WORLD_GEO_DATA || !WORLD_GEO_DATA.features || WORLD_GEO_DATA.features.length === 0) {
      setMapError('Geographic basemap dataset unavailable. Natural Earth 110m topology missing.');
      return;
    }
    setMapError(null);

    const width = 960;
    const height = 480;

    const svg = d3.select(svgRef.current);
    const g = d3.select(gRef.current);

    // Clear previous SVG elements
    g.selectAll('*').remove();

    // Natural Earth 1 projection with authentic global curvature
    const projection = d3.geoNaturalEarth1()
      .scale(158)
      .translate([width / 2, height / 2 + 10]);

    const pathGenerator = d3.geoPath().projection(projection);

    // Setup Zoom Behavior while preserving active user pan/zoom transform
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 10])
      .translateExtent([[0, 0], [width, height]])
      .on('zoom', (event) => {
        zoomTransformRef.current = event.transform;
        setCurrentZoomScale(Math.round(event.transform.k * 10) / 10);
        g.attr('transform', event.transform.toString());
        markersRenderFnRef.current?.(event.transform.k);
      });

    zoomBehaviorRef.current = zoom;
    svg.call(zoom);

    // Reapply stored zoom transform if user had zoomed/panned
    if (zoomTransformRef.current && zoomTransformRef.current !== d3.zoomIdentity) {
      g.attr('transform', zoomTransformRef.current.toString());
      setCurrentZoomScale(Math.round(zoomTransformRef.current.k * 10) / 10);
    }

    // -------------------------------------------------------------------------
    // 1. Oceanic Background Horizon Sphere
    // -------------------------------------------------------------------------
    const sphereGroup = g.append('g').attr('class', 'sphere-background');
    sphereGroup.append('path')
      .datum({ type: 'Sphere' } as any)
      .attr('d', pathGenerator as any)
      .attr('fill', isLight ? '#E2E8F0' : '#070D1A')
      .attr('stroke', isLight ? '#94A3B8' : '#1E293B')
      .attr('stroke-width', 1.2);

    // -------------------------------------------------------------------------
    // 2. Geographic Graticule Grid (10° Latitude / Longitude lines)
    // -------------------------------------------------------------------------
    const graticuleGroup = g.append('g').attr('class', 'graticule-grid');
    graticuleGroup.append('path')
      .datum(d3.geoGraticule10())
      .attr('d', pathGenerator as any)
      .attr('fill', 'none')
      .attr('stroke', isLight ? '#94A3B8' : '#152238')
      .attr('stroke-width', 0.5)
      .attr('stroke-dasharray', '2,3')
      .attr('stroke-opacity', isLight ? 0.45 : 0.5);

    // -------------------------------------------------------------------------
    // 3. Global Landmass Base Plate (Continents, Islands, and Mainland Landmass)
    // -------------------------------------------------------------------------
    if (GLOBAL_LAND_GEO_DATA && GLOBAL_LAND_GEO_DATA.features && GLOBAL_LAND_GEO_DATA.features.length > 0) {
      const landGroup = g.append('g').attr('class', 'global-landmass');
      landGroup.selectAll('path.land')
        .data(GLOBAL_LAND_GEO_DATA.features)
        .enter()
        .append('path')
        .attr('class', 'land')
        .attr('d', pathGenerator as any)
        .attr('fill', isLight ? '#FFFFFF' : '#1E293B')
        .attr('stroke', 'none');
    }

    // -------------------------------------------------------------------------
    // 4. Country Internal Boundaries (Crisp Hairline Separation)
    // -------------------------------------------------------------------------
    if (COUNTRY_BORDERS_GEO_DATA) {
      const bordersGroup = g.append('g').attr('class', 'country-internal-borders');
      bordersGroup.append('path')
        .datum(COUNTRY_BORDERS_GEO_DATA)
        .attr('d', pathGenerator as any)
        .attr('fill', 'none')
        .attr('stroke', isLight ? '#CBD5E1' : '#334155')
        .attr('stroke-width', 0.5);
    }

    // -------------------------------------------------------------------------
    // 5. Ocean Coastlines (Crisp Edge Definiton Around All Continents)
    // -------------------------------------------------------------------------
    if (COASTLINES_GEO_DATA) {
      const coastlinesGroup = g.append('g').attr('class', 'ocean-coastlines');
      coastlinesGroup.append('path')
        .datum(COASTLINES_GEO_DATA)
        .attr('d', pathGenerator as any)
        .attr('fill', 'none')
        .attr('stroke', isLight ? '#64748B' : '#38BDF8')
        .attr('stroke-width', 0.85)
        .attr('stroke-opacity', isLight ? 0.8 : 0.65);
    }

    // -------------------------------------------------------------------------
    // 6. Interactive Country Layer (Choropleth Threat Density & Click Handlers)
    // -------------------------------------------------------------------------
    const countriesGroup = g.append('g').attr('class', 'countries-interactive-layer');
    countriesGroup.selectAll<SVGPathElement, CountryGeoFeature>('path.country-interactive')
      .data(WORLD_GEO_DATA.features, (d) => d.id)
      .enter()
      .append('path')
      .attr('class', 'country-interactive transition-colors duration-150 cursor-pointer')
      .attr('d', pathGenerator as any)
      .attr('fill', d => {
        const isSelected = d.id === selectedCountryCode;
        if (isSelected) {
          return isLight ? '#FECDD3' : '#881337'; // Selected country highlight fill
        }
        const rec = countryMetricsMap.get(d.id);
        const incidents = rec?.totalIncidents || 0;
        if (incidents === 0) {
          return 'transparent'; // Let solid continental landmass show through
        }

        // Apply Range-Based Threat Density Filter
        const matchesDensity = isCountryMatchingDensity(rec!);
        if (!matchesDensity) {
          return isLight ? '#F1F5F9' : '#0F172A'; // Subdued fill when outside active density view
        }

        if (isLight) {
          if (incidents >= 3) return '#FCA5A5';
          if (incidents === 2) return '#FED7AA';
          return '#FEF3C7';
        } else {
          if (incidents >= 3) return '#DC2626';
          if (incidents === 2) return '#C2410C';
          return '#78350F';
        }
      })
      .attr('stroke', d => {
        if (d.id === selectedCountryCode) {
          return isLight ? '#E11D48' : '#FB7185'; // Selected country boundary stroke
        }
        const rec = countryMetricsMap.get(d.id);
        const incidents = rec?.totalIncidents || 0;
        if (incidents > 0) {
          const matchesDensity = isCountryMatchingDensity(rec!);
          if (!matchesDensity) {
            return isLight ? '#E2E8F0' : '#1E293B';
          }
          return isLight ? '#F43F5E' : '#FDA4AF';
        }
        return 'transparent';
      })
      .attr('stroke-opacity', d => {
        const rec = countryMetricsMap.get(d.id);
        if (rec && rec.totalIncidents > 0 && !isCountryMatchingDensity(rec)) {
          return 0.35;
        }
        return 1.0;
      })
      .attr('stroke-width', d => (d.id === selectedCountryCode ? 2.2 : 0.8))
      .on('mouseenter', (event, d) => {
        const rec = countryMetricsMap.get(d.id);
        if (rec) {
          if (tooltipHoverTimeoutRef.current) {
            clearTimeout(tooltipHoverTimeoutRef.current);
            tooltipHoverTimeoutRef.current = null;
          }
          setHoveredTargetHq(false);
          setHoveredCountry(rec);
          setActiveFindingIndex(0);
          if (containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            setTooltipPos({
              x: event.clientX - rect.left,
              y: event.clientY - rect.top
            });
          }
        }
        if (d.id !== selectedCountryCode) {
          d3.select(event.currentTarget as SVGPathElement)
            .attr('fill', isLight ? '#E0E7FF' : '#312E81')
            .attr('stroke', '#6366F1')
            .attr('stroke-width', 1.6);
        }
      })
      .on('mousemove', (event) => {
        if (containerRef.current) {
          const rect = containerRef.current.getBoundingClientRect();
          setTooltipPos({
            x: event.clientX - rect.left,
            y: event.clientY - rect.top
          });
        }
      })
      .on('mouseleave', (event, d) => {
        tooltipHoverTimeoutRef.current = setTimeout(() => {
          if (!isHoveringTooltipRef.current) {
            setHoveredCountry(null);
            setTooltipPos(null);
          }
        }, 120);

        if (d.id !== selectedCountryCode) {
          const rec = countryMetricsMap.get(d.id);
          const incidents = rec?.totalIncidents || 0;
          let normalFill = 'transparent';
          let normalStroke = 'transparent';
          let normalWidth = 0.8;

          if (incidents > 0) {
            const matchesDensity = isCountryMatchingDensity(rec!);
            if (!matchesDensity) {
              normalFill = isLight ? '#F1F5F9' : '#0F172A';
              normalStroke = isLight ? '#E2E8F0' : '#1E293B';
            } else if (isLight) {
              normalFill = incidents >= 3 ? '#FCA5A5' : incidents === 2 ? '#FED7AA' : '#FEF3C7';
              normalStroke = '#F43F5E';
            } else {
              normalFill = incidents >= 3 ? '#DC2626' : incidents === 2 ? '#C2410C' : '#78350F';
              normalStroke = '#FDA4AF';
            }
          }

          d3.select(event.currentTarget as SVGPathElement)
            .attr('fill', normalFill)
            .attr('stroke', normalStroke)
            .attr('stroke-width', normalWidth);
        }
      })
      .on('click', (_, d) => {
        setSelectedCountryCode(prev => (prev === d.id ? null : d.id));
      });

    // -------------------------------------------------------------------------
    // 7. Dynamic Overlay Groups: Ingress Attack Arcs & Interactive Threat Markers
    // -------------------------------------------------------------------------
    const arcsGroup = g.append('g').attr('class', 'dynamic-threat-arcs pointer-events-none');
    const markersGroup = g.append('g').attr('class', 'dynamic-threat-markers');

    // Target Corporate HQ Location Pin (Apex Singapore HQ: 1.35, 103.82)
    const [hqX, hqY] = projection([protectedHqLocation.lon, protectedHqLocation.lat]) || [width / 2, height / 2];

    // Ingress Attack Arcs with subtle animated dash-flow effect (visualizing active data exfiltration / threat movement)
    if (showArcs) {
      rankedCountries.forEach(country => {
        if (!isValidCoordinate(country.lat, country.lon)) return;
        if (country.lat === 0 && country.lon === 0) return;

        // Density filter match check
        const matchesDensity = isCountryMatchingDensity(country);
        if (!matchesDensity) return;

        const [originX, originY] = projection([country.lon, country.lat]) || [0, 0];
        if (!originX || !originY || (originX === hqX && originY === hqY)) return;

        // Quadratic curve midpoint
        const midX = (originX + hqX) / 2;
        const midY = (originY + hqY) / 2 - Math.min(80, Math.hypot(originX - hqX, originY - hqY) * 0.22);

        const arcPath = `M ${originX} ${originY} Q ${midX} ${midY} ${hqX} ${hqY}`;
        const isSelected = country.iso2 === selectedCountryCode;
        const isActiveExfiltration = country.criticalCount > 0 || country.activeMxCount > 0;
        const arcColor = isSelected ? '#F43F5E' : (isActiveExfiltration ? '#FB7185' : '#38BDF8');

        // 1. Subtle static trajectory guide path
        arcsGroup.append('path')
          .attr('d', arcPath)
          .attr('fill', 'none')
          .attr('stroke', arcColor)
          .attr('stroke-width', isSelected ? 1.5 : 1.0)
          .attr('stroke-opacity', isSelected ? 0.45 : (selectedCountryCode ? 0.12 : 0.22))
          .attr('stroke-linecap', 'round');

        // 2. Animated dash-flow trajectory line (Active exfiltration: fast dash-flow '6 8' vs Passive monitoring: dotted '2 5')
        const flowPath = arcsGroup.append('path')
          .attr('d', arcPath)
          .attr('fill', 'none')
          .attr('stroke', arcColor)
          .attr('stroke-width', isSelected ? 2.6 : (isActiveExfiltration ? Math.min(2.2, 1.4 + country.totalIncidents * 0.25) : 1.2))
          .attr('stroke-dasharray', isActiveExfiltration || isSelected ? '6 8' : '2 5')
          .attr('stroke-linecap', 'round')
          .attr('stroke-opacity', selectedCountryCode ? (isSelected ? 1.0 : 0.25) : (isActiveExfiltration ? 0.85 : 0.6));

        // Apply animated flow class and subtle glow for selected vectors
        if (isSelected) {
          flowPath
            .attr('class', 'threat-arc-flow-selected')
            .attr('filter', 'url(#threatArcGlow)');
        } else if (isActiveExfiltration) {
          flowPath.attr('class', 'threat-arc-flow-fast');
        } else {
          flowPath.attr('class', 'threat-arc-flow-passive');
        }
      });
    }

    // Threat Host Beacons & Clustered Markers (Interactive on hover, auto-grouping when zoomed out)
    const renderMarkersLayer = (activeScale: number) => {
      markersGroup.selectAll('*').remove();

      if (!showBeacons) return;

      const clusters = clusterThreatMarkers(
        threatMarkerPoints,
        projection,
        activeScale,
        48,
        clusteringEnabled,
        2.4
      );

      // Group co-located unbundled items to apply spiderfy circular spread
      const coLocatedGroups = new Map<string, typeof clusters>();
      clusters.forEach(c => {
        const key = `${c.lat.toFixed(2)}_${c.lon.toFixed(2)}`;
        const list = coLocatedGroups.get(key) || [];
        list.push(c);
        coLocatedGroups.set(key, list);
      });

      clusters.forEach(cluster => {
        if (cluster.isCluster) {
          // ===================================================================
          // CLUSTERED MARKER NODE (Aggregated Nearby Threats)
          // ===================================================================
          const isCritical = cluster.criticalCount > 0;
          const hasActiveExfiltration = cluster.activeMxCount > 0 || isCritical;
          const clusterColor = isCritical ? '#EF4444' : cluster.highCount > 0 ? '#F59E0B' : '#06B6D4';
          const clusterRadius = Math.min(22, 13 + cluster.totalThreats * 2.2);

          const clusterClass = `threat-cluster-marker cursor-pointer ${
            hasActiveExfiltration ? 'threat-cluster-active-exfiltration exfiltration-breathing-marker' : ''
          }`;

          const clusterG = markersGroup.append('g')
            .attr('transform', `translate(${cluster.x}, ${cluster.y})`)
            .attr('class', clusterClass)
            .style('cursor', 'pointer');

          // Hit Target
          clusterG.append('circle')
            .attr('r', clusterRadius + 14)
            .attr('fill', 'transparent')
            .attr('class', 'cluster-hit-target');

          // Expanding Radar Wave Ping
          clusterG.append('circle')
            .attr('r', clusterRadius + 8)
            .attr('fill', clusterColor)
            .attr('fill-opacity', 0.22)
            .attr('stroke', clusterColor)
            .attr('stroke-width', 1.5)
            .attr('class', 'animate-ping pointer-events-none');

          // Subtle breathing halo for clusters containing active exfiltration
          if (hasActiveExfiltration) {
            clusterG.append('circle')
              .attr('r', clusterRadius + 4)
              .attr('fill', clusterColor)
              .attr('fill-opacity', 0.16)
              .attr('stroke', clusterColor)
              .attr('stroke-width', 1.6)
              .attr('class', 'exfiltration-breathing-halo pointer-events-none');
          }

          // Outer Concentric Halo Ring
          clusterG.append('circle')
            .attr('r', clusterRadius + 3)
            .attr('fill', 'none')
            .attr('stroke', clusterColor)
            .attr('stroke-width', 1.2)
            .attr('stroke-dasharray', '3 3')
            .attr('stroke-opacity', 0.8)
            .attr('class', 'pointer-events-none');

          // Solid Cluster Disc with Crisp White Outline
          clusterG.append('circle')
            .attr('r', clusterRadius)
            .attr('fill', clusterColor)
            .attr('stroke', '#FFFFFF')
            .attr('stroke-width', 2.0)
            .attr('class', 'shadow-lg');

          // Cluster Threat Count Badge Text
          clusterG.append('text')
            .attr('text-anchor', 'middle')
            .attr('dy', '0.36em')
            .attr('fill', '#FFFFFF')
            .attr('font-size', clusterRadius >= 18 ? '12px' : '11px')
            .attr('font-weight', '900')
            .attr('font-family', 'ui-monospace, SFMono-Regular, monospace')
            .attr('class', 'pointer-events-none select-none')
            .text(cluster.totalThreats);

          // Hover handlers for Cluster Tooltip
          clusterG
            .on('mouseenter', (event) => {
              if (tooltipHoverTimeoutRef.current) {
                clearTimeout(tooltipHoverTimeoutRef.current);
                tooltipHoverTimeoutRef.current = null;
              }
              setHoveredCountry(null);
              setHoveredTargetHq(false);
              setHoveredCluster(cluster);
              if (containerRef.current) {
                const rect = containerRef.current.getBoundingClientRect();
                setTooltipPos({
                  x: event.clientX - rect.left,
                  y: event.clientY - rect.top
                });
              }
            })
            .on('mousemove', (event) => {
              if (containerRef.current) {
                const rect = containerRef.current.getBoundingClientRect();
                setTooltipPos({
                  x: event.clientX - rect.left,
                  y: event.clientY - rect.top
                });
              }
            })
            .on('mouseleave', () => {
              tooltipHoverTimeoutRef.current = setTimeout(() => {
                if (!isHoveringTooltipRef.current) {
                  setHoveredCluster(null);
                  setTooltipPos(null);
                }
              }, 120);
            })
            .on('click', (event) => {
              event.stopPropagation();
              // Smooth precision zoom directly into cluster centroid to unbundle!
              if (svgRef.current && zoomBehaviorRef.current) {
                const targetK = Math.min(6, Math.max(3.2, activeScale * 1.8));
                const tx = width / 2 - cluster.x * targetK;
                const ty = height / 2 - cluster.y * targetK;
                const newTransform = d3.zoomIdentity.translate(tx, ty).scale(targetK);
                d3.select(svgRef.current)
                  .transition()
                  .duration(500)
                  .call(zoomBehaviorRef.current.transform, newTransform);
              }
              if (cluster.primaryCountryCode) {
                setSelectedCountryCode(cluster.primaryCountryCode);
              }
            });

        } else {
          // ===================================================================
          // INDIVIDUAL UNBUNDLED THREAT BEACON
          // ===================================================================
          const item = cluster.items[0];
          const country = item?.countryMetrics || rankedCountries.find(c => c.iso2 === cluster.primaryCountryCode);
          if (!country) return;

          // Check if co-located with other unbundled single items, apply spiderfy spread
          const coLocated = coLocatedGroups.get(`${cluster.lat.toFixed(2)}_${cluster.lon.toFixed(2)}`) || [cluster];
          const itemIdx = coLocated.findIndex(c => c.id === cluster.id);
          const needsSpiderfy = coLocated.length > 1;

          let posX = cluster.x;
          let posY = cluster.y;

          if (needsSpiderfy) {
            const angle = (itemIdx / coLocated.length) * 2 * Math.PI;
            const spiderDist = 20 / Math.max(1, activeScale);
            posX += Math.cos(angle) * spiderDist;
            posY += Math.sin(angle) * spiderDist;

            // Hairline connecting stem from root to spiderfied node
            markersGroup.append('line')
              .attr('x1', cluster.x)
              .attr('y1', cluster.y)
              .attr('x2', posX)
              .attr('y2', posY)
              .attr('stroke', isLight ? '#94A3B8' : '#475569')
              .attr('stroke-width', 0.8)
              .attr('stroke-dasharray', '2 2')
              .attr('class', 'pointer-events-none');
          }

          const isSelected = country.iso2 === selectedCountryCode;
          const isActiveExfiltration = item ? item.isActiveExfiltration : (country.criticalCount > 0 || country.activeMxCount > 0);
          const beaconRadius = Math.min(14, 6 + country.totalIncidents * 1.5);
          const beaconColor = isSelected ? '#F43F5E' : (country.criticalCount > 0 ? '#EF4444' : (country.totalIncidents >= 2 ? '#F59E0B' : '#38BDF8'));

          const markerClass = `threat-marker-beacon cursor-pointer ${
            isActiveExfiltration ? 'threat-marker-active-exfiltration exfiltration-breathing-marker' : 'threat-marker-passive'
          }`;

          const beaconG = markersGroup.append('g')
            .attr('transform', `translate(${posX}, ${posY})`)
            .attr('class', markerClass)
            .style('cursor', 'pointer');

          beaconG.append('circle')
            .attr('r', 22)
            .attr('fill', 'transparent')
            .attr('class', 'beacon-hit-target');

          if (isActiveExfiltration) {
            // Circular Radar Beacon for Active Exfiltration Hosts with subtle breathing animation

            // 1. Expanding radar wave ping
            beaconG.append('circle')
              .attr('r', beaconRadius)
              .attr('fill', beaconColor)
              .attr('fill-opacity', isSelected ? 0.45 : 0.22)
              .attr('stroke', beaconColor)
              .attr('stroke-width', isSelected ? 2.0 : 1.2)
              .attr('class', 'animate-ping pointer-events-none');

            // 2. Subtle breathing halo glow ring for active exfiltration
            beaconG.append('circle')
              .attr('r', beaconRadius + 3)
              .attr('fill', beaconColor)
              .attr('fill-opacity', 0.18)
              .attr('stroke', beaconColor)
              .attr('stroke-width', 1.5)
              .attr('class', 'exfiltration-breathing-halo pointer-events-none');

            // 3. Core beacon center dot with subtle breathing pulsation
            beaconG.append('circle')
              .attr('r', isSelected ? 5.5 : 3.8)
              .attr('fill', beaconColor)
              .attr('stroke', '#FFFFFF')
              .attr('stroke-width', 1.4)
              .attr('class', 'beacon-center-dot exfiltration-breathing-core pointer-events-none transition-transform duration-150');
          } else {
            // Rotated Diamond Node for Passive Monitoring
            const pulseSize = isSelected ? 16 : 12;
            beaconG.append('rect')
              .attr('x', -pulseSize / 2)
              .attr('y', -pulseSize / 2)
              .attr('width', pulseSize)
              .attr('height', pulseSize)
              .attr('transform', 'rotate(45)')
              .attr('fill', beaconColor)
              .attr('fill-opacity', isSelected ? 0.4 : 0.2)
              .attr('stroke', beaconColor)
              .attr('stroke-width', 1.2)
              .attr('stroke-dasharray', '2 2')
              .attr('class', 'pointer-events-none');

            const coreSize = isSelected ? 9 : 7;
            beaconG.append('rect')
              .attr('x', -coreSize / 2)
              .attr('y', -coreSize / 2)
              .attr('width', coreSize)
              .attr('height', coreSize)
              .attr('transform', 'rotate(45)')
              .attr('fill', beaconColor)
              .attr('stroke', '#FFFFFF')
              .attr('stroke-width', 1.2)
              .attr('class', 'beacon-center-diamond pointer-events-none transition-transform duration-150');
          }

          beaconG
            .on('mouseenter', (event) => {
              if (tooltipHoverTimeoutRef.current) {
                clearTimeout(tooltipHoverTimeoutRef.current);
                tooltipHoverTimeoutRef.current = null;
              }
              setHoveredTargetHq(false);
              setHoveredCluster(null);
              setHoveredCountry(country);
              if (item?.finding) {
                const idx = country.findings.findIndex(f => f.id === item.id);
                setActiveFindingIndex(idx >= 0 ? idx : 0);
              } else {
                setActiveFindingIndex(0);
              }
              if (containerRef.current) {
                const rect = containerRef.current.getBoundingClientRect();
                setTooltipPos({
                  x: event.clientX - rect.left,
                  y: event.clientY - rect.top
                });
              }
            })
            .on('mousemove', (event) => {
              if (containerRef.current) {
                const rect = containerRef.current.getBoundingClientRect();
                setTooltipPos({
                  x: event.clientX - rect.left,
                  y: event.clientY - rect.top
                });
              }
            })
            .on('mouseleave', () => {
              tooltipHoverTimeoutRef.current = setTimeout(() => {
                if (!isHoveringTooltipRef.current) {
                  setHoveredCountry(null);
                  setTooltipPos(null);
                }
              }, 120);
            })
            .on('click', (event) => {
              event.stopPropagation();
              setSelectedCountryCode(prev => (prev === country.iso2 ? null : country.iso2));
            });
        }
      });

      // Target Corporate HQ Location Pin (Apex Singapore HQ)
      const hqG = markersGroup.append('g')
        .attr('transform', `translate(${hqX}, ${hqY})`)
        .attr('class', 'target-hq-marker cursor-pointer')
        .style('cursor', 'pointer');

      hqG.append('circle').attr('r', 20).attr('fill', 'transparent');
      hqG.append('circle').attr('r', 16).attr('fill', 'none').attr('stroke', '#818CF8').attr('stroke-width', 1.0).attr('stroke-dasharray', '3 3').attr('class', 'pointer-events-none');
      hqG.append('circle').attr('r', 12).attr('fill', '#6366F1').attr('fill-opacity', 0.25).attr('stroke', '#818CF8').attr('stroke-width', 1.5).attr('class', 'animate-pulse pointer-events-none');
      hqG.append('circle').attr('r', 5).attr('fill', '#4F46E5').attr('stroke', '#FFFFFF').attr('stroke-width', 1.5).attr('class', 'pointer-events-none');

      hqG
        .on('mouseenter', (event) => {
          if (tooltipHoverTimeoutRef.current) {
            clearTimeout(tooltipHoverTimeoutRef.current);
            tooltipHoverTimeoutRef.current = null;
          }
          setHoveredCountry(null);
          setHoveredCluster(null);
          setHoveredTargetHq(true);
          if (containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            setTooltipPos({
              x: event.clientX - rect.left,
              y: event.clientY - rect.top
            });
          }
        })
        .on('mousemove', (event) => {
          if (containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            setTooltipPos({
              x: event.clientX - rect.left,
              y: event.clientY - rect.top
            });
          }
        })
        .on('mouseleave', () => {
          tooltipHoverTimeoutRef.current = setTimeout(() => {
            if (!isHoveringTooltipRef.current) {
              setHoveredTargetHq(false);
              setTooltipPos(null);
            }
          }, 120);
        });
    };

    // Store render function in ref for zoom listener and render initial markers
    markersRenderFnRef.current = renderMarkersLayer;
    renderMarkersLayer(zoomTransformRef.current?.k || 1);

  }, [countryMetricsMap, selectedCountryCode, showArcs, showBeacons, isLight, maxIncidents, protectedHqLocation, rankedCountries, densityMode, densityRange, isCountryMatchingDensity, threatMarkerPoints, clusteringEnabled, isFullScreen]);

  // Map Navigation & Fine-Grained Zoom Controls
  const handleResetZoom = useCallback(() => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    zoomTransformRef.current = d3.zoomIdentity;
    setCurrentZoomScale(1);
    setActiveSensitiveArea(null);
    d3.select(svgRef.current).transition().duration(400).ease(d3.easeCubicOut).call(
      zoomBehaviorRef.current.transform,
      d3.zoomIdentity
    );
  }, []);

  const handleZoomIn = useCallback((customFactor?: number) => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    const factor = customFactor ?? (zoomStepMode === 'FINE' ? 1.15 : 1.35);
    d3.select(svgRef.current).transition().duration(200).ease(d3.easeCubicOut).call(
      zoomBehaviorRef.current.scaleBy,
      factor
    );
  }, [zoomStepMode]);

  const handleZoomOut = useCallback((customFactor?: number) => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    const factor = customFactor ?? (zoomStepMode === 'FINE' ? 0.87 : 0.74);
    d3.select(svgRef.current).transition().duration(200).ease(d3.easeCubicOut).call(
      zoomBehaviorRef.current.scaleBy,
      factor
    );
  }, [zoomStepMode]);

  const handleSetZoomScale = useCallback((targetScale: number) => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    const clamped = Math.max(1, Math.min(10, targetScale));
    d3.select(svgRef.current).transition().duration(250).ease(d3.easeCubicOut).call(
      zoomBehaviorRef.current.scaleTo,
      clamped
    );
  }, []);

  // Precision Cluster Navigation (Centering & Magnifying on Dense Threat Regions)
  const handleFocusCluster = useCallback((lat: number, lon: number, zoomK = 3.4) => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    const width = 960;
    const height = 480;
    const projection = d3.geoNaturalEarth1().scale(158).translate([width / 2, height / 2 + 10]);
    const pt = projection([lon, lat]);
    if (!pt) return;
    const [x, y] = pt;

    const transform = d3.zoomIdentity
      .translate(width / 2 - x * zoomK, height / 2 - y * zoomK)
      .scale(zoomK);

    zoomTransformRef.current = transform;
    setCurrentZoomScale(Math.round(zoomK * 10) / 10);
    d3.select(svgRef.current)
      .transition()
      .duration(500)
      .ease(d3.easeCubicOut)
      .call(zoomBehaviorRef.current.transform, transform);
  }, []);

  // Precision Focus on High-Security Sensitive Geographical Corridors
  const handleFocusSensitiveArea = useCallback((area: SensitiveGeoArea) => {
    setActiveSensitiveArea(area.id);
    handleFocusCluster(area.lat, area.lon, area.recommendedZoom);
    setShowSensitiveAreasMenu(false);
  }, [handleFocusCluster]);

  // Auto-fit all active threat clusters into optimal viewport bounds
  const handleFitAllClusters = useCallback(() => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    const validCoords = rankedCountries
      .filter(c => isValidCoordinate(c.lat, c.lon) && !(c.lat === 0 && c.lon === 0))
      .map(c => ({ lat: c.lat, lon: c.lon }));

    if (validCoords.length === 0) {
      handleResetZoom();
      return;
    }

    validCoords.push({ lat: protectedHqLocation.lat, lon: protectedHqLocation.lon });

    const width = 960;
    const height = 480;
    const projection = d3.geoNaturalEarth1().scale(158).translate([width / 2, height / 2 + 10]);
    const projectedPts = validCoords.map(c => projection([c.lon, c.lat])).filter(Boolean) as [number, number][];

    if (projectedPts.length === 0) {
      handleResetZoom();
      return;
    }

    const minX = Math.min(...projectedPts.map(p => p[0]));
    const maxX = Math.max(...projectedPts.map(p => p[0]));
    const minY = Math.min(...projectedPts.map(p => p[1]));
    const maxY = Math.max(...projectedPts.map(p => p[1]));

    const dx = Math.max(80, maxX - minX);
    const dy = Math.max(60, maxY - minY);
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;

    const scale = Math.min(5.5, Math.max(1.15, 0.78 / Math.max(dx / width, dy / height)));
    const transform = d3.zoomIdentity
      .translate(width / 2 - midX * scale, height / 2 - midY * scale)
      .scale(scale);

    zoomTransformRef.current = transform;
    setCurrentZoomScale(Math.round(scale * 10) / 10);
    d3.select(svgRef.current)
      .transition()
      .duration(600)
      .call(zoomBehaviorRef.current.transform, transform);
  }, [rankedCountries, protectedHqLocation, handleResetZoom]);

  // Keyboard navigation & briefing shortcut listener:
  // - Escape: exits full-screen briefing mode
  // - '+' or '=': intuitive zoom in (standard or fine-grained)
  // - '-' or '_': intuitive zoom out
  // - '0': reset zoom to 100%
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          (activeEl as HTMLElement).isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape' && isFullScreen) {
        handleExitFullScreen();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoomIn();
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        handleZoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        handleResetZoom();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullScreen, handleExitFullScreen, handleZoomIn, handleZoomOut, handleResetZoom]);

  // Full-Screen Security Briefing Mode Viewport
  if (isFullScreen && typeof document !== 'undefined') {
    return (
      <>
        {/* Placeholder in normal in-page layout to avoid layout shift */}
        <div id="brandguard-threat-heatmap-widget" className="space-y-5">
          <div className="p-8 rounded-2xl border border-dashed border-indigo-500/40 bg-indigo-500/5 text-center flex flex-col items-center justify-center space-y-3 min-h-[460px]">
            <div className="flex items-center space-x-2.5 text-indigo-400 font-bold text-sm sm:text-base">
              <span className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
              <span>Full-Screen Security Briefing Mode Active</span>
            </div>
            <p className="text-xs text-slate-400 max-w-md">
              The Threat Intelligence Map has expanded to fill the entire browser viewport for improved situational awareness during security briefings.
            </p>
            <div className="flex items-center space-x-2 pt-2">
              <button
                id="threat-map-placeholder-exit-btn"
                onClick={handleExitFullScreen}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white flex items-center space-x-1.5 shadow-md cursor-pointer transition active:scale-95"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Exit Fullscreen</span>
                <kbd className="text-[10px] bg-rose-700 px-1.5 py-0.5 rounded font-mono ml-1">Esc</kbd>
              </button>
            </div>
          </div>
        </div>

        {/* Portal: True 100vw x 100vh Full-Screen Security Briefing Viewport */}
        {createPortal(
          <div
            id="threat-map-fullscreen-overlay"
            className={`fixed inset-0 z-[99999] w-screen h-screen flex flex-col p-3 sm:p-5 overflow-hidden select-none transition-colors duration-200 ${
              isLight ? 'bg-slate-100 text-slate-900' : 'bg-[#060b17] text-slate-100'
            }`}
          >
            {/* 1. Tactical Briefing Header Bar */}
            <div className={`p-3 sm:p-4 rounded-xl border flex flex-col xl:flex-row xl:items-center justify-between gap-3 shrink-0 backdrop-blur-md shadow-lg ${
              isLight ? 'bg-white/95 border-slate-300' : 'bg-slate-900/95 border-slate-800'
            }`}>
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-rose-500/10 text-rose-500 border border-rose-500/20 shrink-0">
                  <Globe className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center space-x-2 flex-wrap">
                    <h2 className="text-sm sm:text-base font-bold tracking-tight">
                      Global Threat Origin Heatmap
                    </h2>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                      LIVE SECURITY BRIEFING MODE
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                      {WORLD_GEO_DATA.features.length} Sovereign Jurisdictions
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 text-xs text-slate-400 mt-0.5 flex-wrap">
                    <span>Target HQ: <strong className="text-slate-200">{protectedHqLocation.name}</strong> [1.35°N, 103.82°E]</span>
                    <span>·</span>
                    <span>Active Threats: <strong className="text-rose-400">{displayFindings.length}</strong> / {findings.length}</span>
                    <span>·</span>
                    <span className="text-emerald-400 font-medium">Perimeter Ingress Secure</span>
                  </div>
                </div>
              </div>

              {/* Tactical Filter Controls in Full-Screen Header */}
              <div className="flex items-center space-x-2 flex-wrap gap-y-2">
                {/* Severity Filter */}
                <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 rounded-lg p-0.5 border border-slate-300 dark:border-slate-700 text-xs">
                  <button
                    onClick={() => setSeverityFilter('ALL')}
                    className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                      severityFilter === 'ALL' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setSeverityFilter('HIGH')}
                    className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                      severityFilter === 'HIGH' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    High+
                  </button>
                  <button
                    onClick={() => setSeverityFilter('CRITICAL')}
                    className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                      severityFilter === 'CRITICAL' ? 'bg-rose-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Critical
                  </button>
                </div>

                {/* Threat Density Presets */}
                <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 rounded-lg p-0.5 border border-slate-300 dark:border-slate-700 text-xs">
                  <button
                    onClick={() => setDensityMode('ALL')}
                    className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                      densityMode === 'ALL' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    All Densities
                  </button>
                  <button
                    onClick={() => setDensityMode('HIGH')}
                    className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                      densityMode === 'HIGH' ? 'bg-rose-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    High-Intensity
                  </button>
                  <button
                    onClick={() => setDensityMode('LOW')}
                    className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                      densityMode === 'LOW' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Low-Intensity
                  </button>
                </div>

                {/* Arcs & Beacons Toggles */}
                <button
                  onClick={() => setShowArcs(prev => !prev)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center space-x-1 transition cursor-pointer ${
                    showArcs ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/40' : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Arcs</span>
                </button>

                <button
                  onClick={() => setShowBeacons(prev => !prev)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center space-x-1 transition cursor-pointer ${
                    showBeacons ? 'bg-rose-500/20 text-rose-400 border-rose-500/40' : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5 text-rose-400" />
                  <span>Beacons</span>
                </button>

                {/* Clustering Toggle */}
                <button
                  onClick={() => setClusteringEnabled(prev => !prev)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center space-x-1 transition cursor-pointer ${
                    clusteringEnabled ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40' : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  <Boxes className="w-3.5 h-3.5" />
                  <span>Clusters: {clusteringEnabled ? 'ON' : 'OFF'}</span>
                </button>

                {/* Briefing Telemetry Dock Toggle Button */}
                <button
                  id="threat-map-fullscreen-dock-toggle-btn"
                  onClick={() => setShowBriefingDock(prev => !prev)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center space-x-1.5 transition cursor-pointer ${
                    showBriefingDock
                      ? 'bg-indigo-600/30 text-indigo-300 border-indigo-500/50'
                      : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                  }`}
                  title={showBriefingDock ? "Hide Briefing Telemetry Dock to expand map" : "Show Briefing Telemetry Dock"}
                >
                  {showBriefingDock ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
                  <span>{showBriefingDock ? 'Hide Intel Dock' : 'Show Intel Dock'}</span>
                </button>

                {/* Show Threat Timeline Button */}
                <button
                  id="threat-map-fullscreen-show-timeline-btn"
                  onClick={() => setShowThreatTimeline(true)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center space-x-1.5 transition cursor-pointer ${
                    showThreatTimeline
                      ? 'bg-rose-600 text-white border-rose-500 shadow-md'
                      : 'bg-slate-800 text-slate-200 border-slate-700 hover:text-white hover:bg-slate-700'
                  }`}
                  title="Open Threat Timeline side panel displaying the historical record of detected threats for the selected geographical region"
                  aria-label="Show Threat Timeline"
                >
                  <Clock className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Show Threat Timeline</span>
                  {selectedCountryCode && (
                    <span className="font-mono text-[10px] text-indigo-300">[{selectedCountryCode}]</span>
                  )}
                </button>

                {/* Exit Fullscreen Button */}
                <button
                  id="threat-map-exit-fullscreen-btn"
                  onClick={handleExitFullScreen}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white flex items-center space-x-1.5 shadow-md shadow-rose-900/40 transition cursor-pointer active:scale-95"
                  title="Exit full-screen briefing mode (Esc)"
                  aria-label="Exit full-screen briefing mode"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Exit Fullscreen</span>
                  <kbd className="text-[10px] bg-rose-700 px-1 rounded font-mono">Esc</kbd>
                </button>
              </div>
            </div>

            {/* 2. Main Full-Screen Tactical Stage */}
            <div className="flex-1 flex gap-4 min-h-0 overflow-hidden relative mt-3">
              {/* Map Canvas Stage */}
              <div
                ref={containerRef}
                className="flex-1 flex flex-col justify-between relative overflow-hidden rounded-2xl border border-slate-800 bg-[#070D1A] p-2 sm:p-4 shadow-2xl"
              >
                {/* Map Sub-Header Bar with active filter pills and zoom toolbar */}
                <div className="flex items-center justify-between mb-2 z-10 flex-wrap gap-2">
                  <div className="flex items-center space-x-2 flex-wrap gap-y-1.5">
                    {selectedCountryCode && (
                      <div
                        id="threat-map-fullscreen-country-badge"
                        className="flex items-center space-x-2 bg-rose-500/15 text-rose-400 border border-rose-500/30 px-3 py-1 rounded-lg text-xs font-bold"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>Filtered: {COUNTRY_NAMES[selectedCountryCode] || selectedCountryCode} [{selectedCountryCode}]</span>
                        <button
                          onClick={() => setSelectedCountryCode(null)}
                          className="hover:text-white font-bold ml-1 text-sm leading-none cursor-pointer"
                          title="Clear country filter"
                          aria-label="Clear country filter"
                        >
                          &times;
                        </button>
                      </div>
                    )}

                    {densityMode !== 'ALL' && (
                      <div
                        className="flex items-center space-x-1.5 px-3 py-1 rounded-lg text-xs font-bold border border-rose-500/30 bg-rose-500/15 text-rose-400"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        <span>Density: {densityMode === 'HIGH' ? 'High-Intensity (≥2 threats)' : 'Low-Intensity (1 threat)'}</span>
                        <button
                          onClick={() => setDensityMode('ALL')}
                          className="hover:text-white font-bold ml-1 text-sm leading-none cursor-pointer"
                          title="Clear density filter"
                        >
                          &times;
                        </button>
                      </div>
                    )}

                    {clusteringEnabled && currentZoomScale < 2.4 && (
                      <div className="flex items-center space-x-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                        <Boxes className="w-3.5 h-3.5" />
                        <span>Clustering Active</span>
                        <span className="text-[10px] text-cyan-300 opacity-80">(Zoom in to unbundle)</span>
                      </div>
                    )}
                  </div>

                  {/* Top Bar Zoom & Fullscreen Toolbar */}
                  <div id="threat-map-fullscreen-topbar-zoom-controls" className="flex items-center space-x-1.5 bg-slate-800/80 backdrop-blur-xs p-1 rounded-lg border border-slate-700 text-xs">
                    <button
                      id="threat-map-fullscreen-topbar-zoom-in-btn"
                      onClick={() => handleZoomIn()}
                      disabled={currentZoomScale >= 10}
                      className={`p-1.5 rounded transition cursor-pointer flex items-center justify-center ${
                        currentZoomScale >= 10
                          ? 'opacity-35 cursor-not-allowed'
                          : 'text-slate-200 hover:text-white hover:bg-slate-700 active:scale-95'
                      }`}
                      title={`Zoom In (+ or =) · ${zoomStepMode === 'FINE' ? 'Fine Step (+15%)' : 'Standard Step (+35%)'}`}
                      aria-label="Zoom in"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      id="threat-map-fullscreen-topbar-zoom-readout"
                      onClick={() => setZoomStepMode(prev => prev === 'NORMAL' ? 'FINE' : 'NORMAL')}
                      className="px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-300 hover:text-indigo-400 cursor-pointer flex items-center gap-1 border border-transparent hover:border-slate-700 rounded transition"
                      title={`Current zoom: ${Math.round(currentZoomScale * 100)}%. Click to switch between Standard (±35%) and Fine-Grained (±15%) mode.`}
                      aria-label="Toggle zoom step mode"
                    >
                      <span>{Math.round(currentZoomScale * 100)}%</span>
                      <span className={`text-[8px] font-bold px-1 rounded ${zoomStepMode === 'FINE' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'bg-slate-700 text-slate-400'}`}>
                        {zoomStepMode === 'FINE' ? 'FINE' : 'STD'}
                      </span>
                    </button>
                    <button
                      id="threat-map-fullscreen-topbar-zoom-out-btn"
                      onClick={() => handleZoomOut()}
                      disabled={currentZoomScale <= 1}
                      className={`p-1.5 rounded transition cursor-pointer flex items-center justify-center ${
                        currentZoomScale <= 1
                          ? 'opacity-35 cursor-not-allowed'
                          : 'text-slate-200 hover:text-white hover:bg-slate-700 active:scale-95'
                      }`}
                      title={`Zoom Out (- or _) · ${zoomStepMode === 'FINE' ? 'Fine Step (-15%)' : 'Standard Step (-35%)'}`}
                      aria-label="Zoom out"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      id="threat-map-fullscreen-topbar-reset-btn"
                      onClick={handleResetZoom}
                      className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-700 cursor-pointer"
                      title="Reset View to 100% (Key 0)"
                      aria-label="Reset zoom"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      id="threat-map-fullscreen-topbar-fit-btn"
                      onClick={handleFitAllClusters}
                      className="p-1.5 rounded text-indigo-400 hover:bg-indigo-950/60 cursor-pointer"
                      title="Fit All Clusters into View"
                      aria-label="Fit all clusters"
                    >
                      <Scan className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={handleExitFullScreen}
                      className="p-1.5 rounded text-rose-400 hover:bg-rose-950/60 cursor-pointer flex items-center gap-1 font-semibold"
                      title="Exit Fullscreen (Esc)"
                      aria-label="Exit full-screen mode"
                    >
                      <Minimize2 className="w-3.5 h-3.5" />
                      <span className="text-[10px]">Exit</span>
                    </button>
                  </div>
                </div>

                {/* Map SVG Canvas */}
                <div className="w-full flex-1 flex items-center justify-center relative min-h-[360px] overflow-hidden">
                  <svg
                    ref={svgRef}
                    viewBox="0 0 960 480"
                    preserveAspectRatio="xMidYMid meet"
                    className="w-full h-full max-h-[calc(100vh-170px)] select-none rounded-xl"
                    style={{ filter: isLight ? 'none' : 'drop-shadow(0 0 20px rgba(0,0,0,0.6))' }}
                  >
                    <defs>
                      <style>{`
                        @keyframes threatDashFlow {
                          from { stroke-dashoffset: 28; }
                          to { stroke-dashoffset: 0; }
                        }
                        @keyframes threatDashFlowPassive {
                          from { stroke-dashoffset: 21; }
                          to { stroke-dashoffset: 0; }
                        }
                        .threat-arc-flow { animation: threatDashFlow 2.4s linear infinite; }
                        .threat-arc-flow-fast { animation: threatDashFlow 1.5s linear infinite; }
                        .threat-arc-flow-selected { animation: threatDashFlow 0.9s linear infinite; }
                        .threat-arc-flow-passive { animation: threatDashFlowPassive 3.6s linear infinite; }

                        @keyframes exfiltrationMarkerBreath {
                          0%, 100% {
                            transform: scale(1);
                            opacity: 0.90;
                            filter: drop-shadow(0 0 3px rgba(244, 63, 94, 0.45));
                          }
                          50% {
                            transform: scale(1.16);
                            opacity: 1;
                            filter: drop-shadow(0 0 9px rgba(244, 63, 94, 0.95)) drop-shadow(0 0 16px rgba(239, 68, 68, 0.65));
                          }
                        }
                        @keyframes exfiltrationHaloBreath {
                          0%, 100% {
                            transform: scale(0.94);
                            opacity: 0.28;
                            stroke-width: 1.2px;
                          }
                          50% {
                            transform: scale(1.36);
                            opacity: 0.85;
                            stroke-width: 2.2px;
                          }
                        }
                        @keyframes exfiltrationCorePulse {
                          0%, 100% {
                            transform: scale(1);
                            fill-opacity: 0.92;
                          }
                          50% {
                            transform: scale(1.22);
                            fill-opacity: 1;
                          }
                        }
                        .exfiltration-breathing-marker {
                          animation: exfiltrationMarkerBreath 2.8s ease-in-out infinite;
                          transform-origin: center;
                          transform-box: fill-box;
                        }
                        .exfiltration-breathing-halo {
                          animation: exfiltrationHaloBreath 2.8s ease-in-out infinite;
                          transform-origin: center;
                          transform-box: fill-box;
                        }
                        .exfiltration-breathing-core {
                          animation: exfiltrationCorePulse 2.8s ease-in-out infinite;
                          transform-origin: center;
                          transform-box: fill-box;
                        }
                        @media (prefers-reduced-motion: reduce) {
                          .threat-arc-flow, .threat-arc-flow-fast, .threat-arc-flow-selected, .threat-arc-flow-passive,
                          .exfiltration-breathing-marker, .exfiltration-breathing-halo, .exfiltration-breathing-core {
                            animation: none !important;
                          }
                        }
                      `}</style>
                      <filter id="threatArcGlow" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="2.5" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                      <filter id="exfiltrationGlow" x="-50%" y="-50%" width="200%" height="200%">
                        <feGaussianBlur stdDeviation="3.0" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>
                    <g ref={gRef} />
                  </svg>

                  {/* Floating Zoom Controls Stack in Fullscreen */}
                  <div
                    id="threat-map-fullscreen-floating-controls"
                    className="absolute top-3 right-3 z-20 flex flex-col items-end space-y-1.5 pointer-events-auto"
                  >
                    {/* Vertical Zoom Controller Stack */}
                    <div
                      role="toolbar"
                      aria-label="Fullscreen Map Zoom Controls"
                      className="flex flex-col rounded-xl border border-slate-700/80 bg-slate-900/95 shadow-2xl backdrop-blur-md overflow-hidden text-slate-100"
                    >
                      {/* Zoom In (+) Button */}
                      <button
                        id="threat-map-fullscreen-zoom-in-btn"
                        onClick={() => handleZoomIn()}
                        disabled={currentZoomScale >= 10}
                        className={`p-2 transition flex items-center justify-center cursor-pointer ${
                          currentZoomScale >= 10
                            ? 'opacity-35 cursor-not-allowed'
                            : 'hover:bg-slate-800 text-slate-200 hover:text-white active:bg-slate-700 active:scale-95'
                        }`}
                        title={`Zoom In (+ or =) · ${zoomStepMode === 'FINE' ? 'Fine Step (+15%)' : 'Standard Step (+35%)'}`}
                        aria-label="Zoom in on threat map"
                      >
                        <Plus className="w-4 h-4" />
                      </button>

                      {/* Zoom Scale Readout & Step Mode Toggle */}
                      <button
                        id="threat-map-fullscreen-zoom-level-indicator"
                        onClick={() => setZoomStepMode(prev => prev === 'NORMAL' ? 'FINE' : 'NORMAL')}
                        className="px-2 py-1 text-[10px] font-mono font-bold text-center border-y bg-slate-800/90 border-slate-700/80 text-slate-300 hover:text-indigo-400 cursor-pointer flex flex-col items-center justify-center transition"
                        title={`Current zoom: ${Math.round(currentZoomScale * 100)}%. Click to toggle ${zoomStepMode === 'FINE' ? 'Standard (±35%)' : 'Fine-Grained (±15%)'} mode.`}
                        aria-label="Zoom level percentage and step mode"
                      >
                        <span>{Math.round(currentZoomScale * 100)}%</span>
                        <span className={`text-[8px] font-bold px-1 rounded ${zoomStepMode === 'FINE' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-700 text-slate-400'}`}>
                          {zoomStepMode === 'FINE' ? 'FINE' : 'STD'}
                        </span>
                      </button>

                      {/* Zoom Out (-) Button */}
                      <button
                        id="threat-map-fullscreen-zoom-out-btn"
                        onClick={() => handleZoomOut()}
                        disabled={currentZoomScale <= 1}
                        className={`p-2 transition flex items-center justify-center cursor-pointer ${
                          currentZoomScale <= 1
                            ? 'opacity-35 cursor-not-allowed'
                            : 'hover:bg-slate-800 text-slate-200 hover:text-white active:bg-slate-700 active:scale-95'
                        }`}
                        title={`Zoom Out (- or _) · ${zoomStepMode === 'FINE' ? 'Fine Step (-15%)' : 'Standard Step (-35%)'}`}
                        aria-label="Zoom out on threat map"
                      >
                        <Minus className="w-4 h-4" />
                      </button>

                      {/* Precision Slider Toggle */}
                      <button
                        id="threat-map-fullscreen-zoom-precision-toggle-btn"
                        onClick={() => setShowZoomPrecisionPanel(prev => !prev)}
                        className={`p-2 transition flex items-center justify-center border-t border-slate-700/80 cursor-pointer ${
                          showZoomPrecisionPanel ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-300 hover:text-white'
                        }`}
                        title="Toggle Precision Zoom Slider & Presets"
                        aria-label="Toggle precision zoom slider"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                      </button>

                      {/* Reset to 100% */}
                      <button
                        id="threat-map-fullscreen-zoom-reset-btn"
                        onClick={handleResetZoom}
                        className="p-2 hover:bg-slate-800 text-slate-300 hover:text-white border-t border-slate-700/80 cursor-pointer"
                        title="Reset to 100% (Key 0)"
                        aria-label="Reset zoom"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>

                      {/* Fit All Clusters */}
                      <button
                        id="threat-map-fullscreen-zoom-fit-btn"
                        onClick={handleFitAllClusters}
                        className="p-2 hover:bg-indigo-950/50 text-indigo-400 hover:text-indigo-300 border-t border-slate-700/80 cursor-pointer"
                        title="Fit All Clusters into View"
                        aria-label="Fit all clusters"
                      >
                        <Scan className="w-3.5 h-3.5" />
                      </button>

                      {/* Exit Fullscreen */}
                      <button
                        onClick={handleExitFullScreen}
                        className="p-2 bg-rose-500/20 text-rose-400 border-t border-slate-700/80 hover:bg-rose-500/30 cursor-pointer"
                        title="Exit Fullscreen (Esc)"
                        aria-label="Exit fullscreen"
                      >
                        <Minimize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Sensitive Areas Navigation Menu Button */}
                    <div className="relative">
                      <button
                        id="threat-map-fullscreen-sensitive-areas-btn"
                        onClick={() => {
                          setShowSensitiveAreasMenu(prev => !prev);
                          setShowClusterMenu(false);
                          setShowZoomPrecisionPanel(false);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border shadow-md backdrop-blur-md flex items-center space-x-1.5 transition cursor-pointer ${
                          showSensitiveAreasMenu
                            ? 'bg-amber-600 text-white border-amber-500 shadow-amber-500/20'
                            : 'bg-slate-900/90 border-slate-700 text-amber-400 hover:bg-slate-800'
                        }`}
                        title="Navigate High-Security Sensitive Geographical Corridors"
                        aria-expanded={showSensitiveAreasMenu}
                      >
                        <LocateFixed className="w-3.5 h-3.5 text-amber-400" />
                        <span>Sensitive Areas</span>
                      </button>

                      {showSensitiveAreasMenu && (
                        <div className="absolute right-0 mt-1.5 w-64 rounded-xl border border-slate-700 bg-slate-950/98 text-slate-100 shadow-2xl p-2.5 z-30 space-y-1.5 backdrop-blur-md animate-in fade-in-50 zoom-in-95 duration-100">
                          <div className="flex items-center justify-between pb-1 border-b border-slate-800">
                            <span className="text-[9px] uppercase font-bold tracking-wider text-amber-400 flex items-center gap-1">
                              <LocateFixed className="w-3 h-3" />
                              Sensitive Geo Corridors:
                            </span>
                            <span className="text-[9px] text-slate-400">Target Focus</span>
                          </div>
                          {SENSITIVE_GEOGRAPHICAL_AREAS.map(area => (
                            <button
                              key={area.id}
                              onClick={() => handleFocusSensitiveArea(area)}
                              className={`w-full text-left p-2 rounded-lg text-xs font-semibold flex flex-col gap-0.5 transition cursor-pointer ${
                                activeSensitiveArea === area.id
                                  ? 'bg-amber-500/20 border border-amber-500/40 text-amber-200'
                                  : 'hover:bg-slate-800/80 text-slate-200 border border-transparent'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold truncate text-[11px] text-white">{area.name}</span>
                                <span className="text-[9px] font-mono font-bold text-amber-400 bg-amber-500/15 px-1.5 py-0.5 rounded border border-amber-500/30">
                                  {area.recommendedZoom}x
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-400 truncate">{area.description}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Cluster Jumps */}
                    <div className="relative">
                      <button
                        onClick={() => {
                          setShowClusterMenu(prev => !prev);
                          setShowSensitiveAreasMenu(false);
                          setShowZoomPrecisionPanel(false);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border shadow-md backdrop-blur-md flex items-center space-x-1.5 transition cursor-pointer ${
                          showClusterMenu
                            ? 'bg-indigo-600 text-white border-indigo-500'
                            : 'bg-slate-900/90 border-slate-700 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <Crosshair className="w-3 h-3 text-rose-500" />
                        <span>Cluster Jumps</span>
                      </button>

                      {showClusterMenu && (
                        <div className="absolute right-0 mt-1.5 w-52 rounded-xl border border-slate-700 bg-slate-950/98 text-slate-100 shadow-2xl p-2 z-30 space-y-1 backdrop-blur-md">
                          <div className="text-[9px] uppercase font-bold tracking-wider text-slate-400 px-2 py-0.5">
                            Focus Dense Cluster:
                          </div>
                          {rankedCountries.slice(0, 5).map(c => (
                            <button
                              key={c.iso2}
                              onClick={() => {
                                handleFocusCluster(c.lat, c.lon, 3.4);
                                setSelectedCountryCode(c.iso2);
                                setShowClusterMenu(false);
                              }}
                              className="w-full text-left px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between hover:bg-slate-800 text-slate-200 transition cursor-pointer"
                            >
                              <span className="truncate">{c.name}</span>
                              <span className="text-[10px] font-mono font-bold text-rose-500 shrink-0 ml-1">
                                {c.totalIncidents} {c.totalIncidents === 1 ? 'threat' : 'threats'}
                              </span>
                            </button>
                          ))}
                          <div className="pt-1 border-t border-slate-800">
                            <button
                              onClick={() => {
                                handleFocusCluster(protectedHqLocation.lat, protectedHqLocation.lon, 4.0);
                                setShowClusterMenu(false);
                              }}
                              className="w-full text-left px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between hover:bg-indigo-950/60 text-indigo-400 cursor-pointer"
                            >
                              <span>Target HQ ({protectedHqLocation.name})</span>
                              <span className="text-[10px] font-mono text-emerald-400 shrink-0">Target</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Precision Zoom Slider & Presets Popover in Fullscreen */}
                    {showZoomPrecisionPanel && (
                      <div className="rounded-xl border border-slate-700 bg-slate-950/98 text-slate-100 shadow-2xl p-3 z-30 space-y-2 backdrop-blur-md w-56 animate-in fade-in-50 zoom-in-95 duration-100">
                        <div className="flex items-center justify-between pb-1 border-b border-slate-800">
                          <span className="text-[10px] font-bold text-slate-300 flex items-center gap-1">
                            <Sliders className="w-3 h-3 text-indigo-400" />
                            Precision Stepper
                          </span>
                          <span className="text-[10px] font-mono font-bold text-indigo-400">
                            {Math.round(currentZoomScale * 100)}%
                          </span>
                        </div>
                        <input
                          id="threat-map-fullscreen-zoom-slider"
                          type="range"
                          min="100"
                          max="1000"
                          step="10"
                          value={Math.round(currentZoomScale * 100)}
                          onChange={(e) => handleSetZoomScale(parseInt(e.target.value, 10) / 100)}
                          className="w-full accent-indigo-500 cursor-pointer"
                          aria-label="Precision zoom scale slider"
                        />
                        <div className="grid grid-cols-4 gap-1 text-[9px] font-mono">
                          {[1.0, 1.5, 2.5, 4.0].map(k => (
                            <button
                              key={k}
                              onClick={() => handleSetZoomScale(k)}
                              className={`py-1 rounded text-center font-bold cursor-pointer transition ${
                                Math.abs(currentZoomScale - k) < 0.1
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                              }`}
                            >
                              {k}x
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-[10px]">
                          <span className="text-slate-400">Step Granularity:</span>
                          <button
                            onClick={() => setZoomStepMode(prev => prev === 'NORMAL' ? 'FINE' : 'NORMAL')}
                            className={`px-2 py-0.5 rounded font-bold transition cursor-pointer ${
                              zoomStepMode === 'FINE'
                                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                                : 'bg-slate-800 text-slate-300 border border-slate-700'
                            }`}
                          >
                            {zoomStepMode === 'FINE' ? 'Fine (±15%)' : 'Std (±35%)'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Tooltips in Fullscreen */}
                  {hoveredCluster && tooltipPos && (
                    <div
                      role="tooltip"
                      className="absolute z-30 pointer-events-auto p-4 rounded-2xl border border-rose-500/40 bg-slate-950/95 text-slate-100 shadow-2xl text-xs space-y-3 backdrop-blur-md"
                      style={{
                        left: `${Math.max(12, Math.min(tooltipPos.x + 16, (containerDimensions.width || 800) - 340))}px`,
                        top: `${Math.max(12, Math.min(tooltipPos.y - 30, (containerDimensions.height || 480) - 360))}px`,
                        width: '320px',
                        maxWidth: 'calc(100% - 24px)'
                      }}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                        <div className="flex items-center space-x-1.5 font-bold">
                          <Boxes className="w-4 h-4 text-rose-500" />
                          <span className="text-sm font-semibold truncate max-w-[170px]">Threat Cluster</span>
                          <span className="font-mono text-[10px] text-slate-400">[{hoveredCluster.primaryCountryCode}]</span>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                          {hoveredCluster.totalThreats} Threats
                        </span>
                      </div>
                      <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                        {hoveredCluster.items.map((item, idx) => (
                          <div key={item.id || idx} className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 text-[11px] flex items-center justify-between">
                            <span className="font-mono font-bold truncate max-w-[190px]">{item.title}</span>
                            <span className="text-rose-400 font-mono text-[10px]">{item.riskScore}/100</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {hoveredCountry && tooltipPos && (
                    <div
                      role="tooltip"
                      className="absolute z-30 pointer-events-auto p-4 rounded-2xl border border-indigo-500/40 bg-slate-950/95 text-slate-100 shadow-2xl text-xs space-y-2 backdrop-blur-md"
                      style={{
                        left: `${Math.max(12, Math.min(tooltipPos.x + 16, (containerDimensions.width || 800) - 340))}px`,
                        top: `${Math.max(12, Math.min(tooltipPos.y - 30, (containerDimensions.height || 480) - 360))}px`,
                        width: '320px',
                        maxWidth: 'calc(100% - 24px)'
                      }}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                        <div className="flex items-center space-x-1.5 font-bold">
                          <MapPin className="w-4 h-4 text-rose-500" />
                          <span className="text-sm font-semibold truncate max-w-[170px]">{hoveredCountry.name}</span>
                          <span className="font-mono text-[10px] text-slate-400">[{hoveredCountry.iso2}]</span>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                          {hoveredCountry.totalIncidents} {hoveredCountry.totalIncidents === 1 ? 'Threat' : 'Threats'}
                        </span>
                      </div>
                      <div className="text-[11px] space-y-1">
                        <div className="flex justify-between text-slate-400">
                          <span>Critical / High:</span>
                          <span className="font-mono font-bold text-rose-400">{hoveredCountry.criticalCount} / {hoveredCountry.highCount}</span>
                        </div>
                        <div className="flex justify-between text-slate-400">
                          <span>ASN:</span>
                          <span className="font-mono text-slate-300 truncate max-w-[180px]">{hoveredCountry.topAsn}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Threat Map Legend at bottom of full-screen map */}
                <div className="pt-2 border-t border-slate-800 shrink-0">
                  <ThreatMapLegend
                    isLight={false}
                    protectedHqName={protectedHqLocation.name}
                    activeExfiltrationCount={legendTelemetry.activeExfiltrationCount}
                    passiveMonitoringCount={legendTelemetry.passiveMonitoringCount}
                    totalActiveVectors={legendTelemetry.totalActiveVectors}
                    criticalHostsCount={legendTelemetry.criticalHostsCount}
                    elevatedHostsCount={legendTelemetry.elevatedHostsCount}
                    clusteringActive={legendTelemetry.clusteringActive}
                    showArcs={legendTelemetry.showArcs}
                    selectedCountryCode={selectedCountryCode}
                  />
                </div>
              </div>

              {/* Briefing Telemetry Dock on the Right Side */}
              {showBriefingDock && (
                <div className="w-80 lg:w-96 rounded-2xl border border-slate-800 bg-slate-900/95 backdrop-blur-md p-4 flex flex-col justify-between overflow-y-auto shadow-2xl shrink-0">
                  <div>
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                      <div className="flex items-center space-x-2">
                        <Server className="w-4 h-4 text-rose-500" />
                        <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                          Top Origin Jurisdictions
                        </h4>
                      </div>
                      <button
                        onClick={() => setShowBriefingDock(false)}
                        className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                        title="Close Intel Dock"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Jurisdictions list in briefing dock */}
                    <div className="mt-3.5 space-y-2.5">
                      {rankedCountries.map((c, i) => {
                        const isSelected = selectedCountryCode === c.iso2;
                        const pct = Math.min(100, Math.round((c.totalIncidents / maxIncidents) * 100));

                        return (
                          <div
                            key={c.iso2}
                            onClick={() => {
                              setSelectedCountryCode(prev => prev === c.iso2 ? null : c.iso2);
                              if (c.lat && c.lon) handleFocusCluster(c.lat, c.lon, 3.4);
                            }}
                            className={`p-2.5 rounded-xl border transition cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-500/15 border-indigo-500/50 text-slate-100 ring-1 ring-indigo-500/30'
                                : 'bg-slate-800/40 hover:bg-slate-800 border-slate-800 text-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs">
                              <div className="flex items-center space-x-2 min-w-0">
                                <span className="font-mono text-[11px] font-bold text-slate-400 w-4">#{i + 1}</span>
                                <span className="font-bold text-slate-100 truncate">{c.name}</span>
                                <span className="font-mono text-[10px] text-slate-500">[{c.iso2}]</span>
                              </div>
                              <div className="flex items-center space-x-1.5 shrink-0">
                                <span className="font-mono font-black text-rose-500">{c.totalIncidents}</span>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedCountryCode(c.iso2);
                                    handleFocusCluster(c.lat, c.lon, 3.4);
                                  }}
                                  className="p-1 rounded text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 cursor-pointer"
                                  title="Zoom to cluster"
                                >
                                  <Crosshair className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                            <div className="mt-2 h-1.5 w-full bg-slate-700/60 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${c.criticalCount > 0 ? 'bg-rose-500' : 'bg-amber-500'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* If selected country, show active threat cards */}
                    {selectedCountryCode && displayFindings.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-slate-800 space-y-2">
                        <div className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider flex items-center justify-between">
                          <span>Active Threat Dossiers</span>
                          <span className="font-mono text-[10px]">({displayFindings.length})</span>
                        </div>
                        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                          {displayFindings.map(item => (
                            <div
                              key={item.id}
                              className="p-2 rounded-lg bg-slate-800/60 border border-slate-700 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-mono font-bold text-rose-400 truncate max-w-[180px]">{item.targetDomain}</span>
                                <span className="font-mono text-[10px] text-slate-400">{item.riskScore?.totalScore}/100</span>
                              </div>
                              <div className="text-[10px] text-slate-400 flex items-center justify-between">
                                <span>{item.findingType}</span>
                                <button
                                  onClick={() => {
                                    handleExitFullScreen();
                                    onSelectFinding?.(item);
                                  }}
                                  className="text-indigo-400 hover:text-indigo-300 font-bold underline cursor-pointer"
                                >
                                  Inspect Dossier
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800 text-[10px] text-slate-500 flex items-center justify-between">
                    <span>Data: RFC 6962 CT & IP2Location</span>
                    <button
                      onClick={handleExitFullScreen}
                      className="text-rose-400 hover:text-rose-300 font-bold cursor-pointer"
                    >
                      Exit Fullscreen
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Historical Threat Timeline Side Panel for Full-Screen Mode */}
            <BrandGuardThreatTimelinePanel
              isOpen={showThreatTimeline}
              onClose={() => setShowThreatTimeline(false)}
              selectedCountryCode={selectedCountryCode}
              onSelectCountryCode={(code) => setSelectedCountryCode(code)}
              findings={findings}
              isLight={false}
              onSelectFinding={onSelectFinding}
              protectedHqName={protectedHqLocation.name}
            />
          </div>,
          document.body
        )}
      </>
    );
  }

  return (
    <div id="brandguard-threat-heatmap-widget" className="space-y-5">
      {/* Widget Header Strip */}
      <div className={`p-4 sm:p-5 rounded-2xl border transition-all ${
        isLight
          ? 'bg-white border-slate-200 text-slate-900 shadow-xs'
          : 'bg-slate-900/90 border-slate-800 text-slate-100 shadow-xs'
      }`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm sm:text-base font-bold tracking-tight">
                  Global Threat Origin Heatmap
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                  Natural Earth 110m
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                  {WORLD_GEO_DATA.features.length} Sovereign Jurisdictions
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Authentic geographic choropleth tracking foreign bulletproof hosting infrastructure, spoofed MX relays, and domain impersonation vectors.
              </p>
            </div>
          </div>

          {/* Quick Filter Controls */}
          <div className="flex items-center space-x-2 flex-wrap gap-y-2">
            <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 rounded-lg p-0.5 border border-slate-300 dark:border-slate-700 text-xs">
              <button
                onClick={() => setSeverityFilter('ALL')}
                className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                  severityFilter === 'ALL'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                All Severity
              </button>
              <button
                onClick={() => setSeverityFilter('HIGH')}
                className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                  severityFilter === 'HIGH'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                High+
              </button>
              <button
                onClick={() => setSeverityFilter('CRITICAL')}
                className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                  severityFilter === 'CRITICAL'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Critical Only
              </button>
            </div>

            <button
              onClick={() => setShowArcs(prev => !prev)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center space-x-1.5 transition cursor-pointer ${
                showArcs
                  ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/40'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-300 dark:border-slate-700'
              }`}
            >
              <Radio className="w-3.5 h-3.5 text-indigo-400" />
              <span>Attack Arcs</span>
            </button>

            <button
              onClick={() => setShowBeacons(prev => !prev)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center space-x-1.5 transition cursor-pointer ${
                showBeacons
                  ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-300 dark:border-slate-700'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-rose-400" />
              <span>Host Beacons</span>
            </button>

            {/* Show Threat Timeline Button */}
            <button
              id="threat-map-header-show-timeline-btn"
              onClick={() => setShowThreatTimeline(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center space-x-1.5 transition cursor-pointer shadow-xs ${
                showThreatTimeline
                  ? 'bg-rose-600 text-white border-rose-600 shadow-rose-900/30'
                  : isLight
                  ? 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                  : 'bg-slate-800/90 hover:bg-slate-800 text-slate-200 border-slate-700 hover:text-white'
              }`}
              title="Open side panel displaying historical record of detected threats for the selected geographical region"
              aria-label="Show Threat Timeline"
            >
              <Clock className="w-3.5 h-3.5 text-indigo-400" />
              <span>Show Threat Timeline</span>
              {selectedCountryCode && (
                <span className="font-mono text-[10px] px-1 rounded bg-indigo-500/20 text-indigo-300">
                  [{selectedCountryCode}]
                </span>
              )}
            </button>

            {/* Full-Screen Briefing Viewport Toggle Button */}
            <button
              id="threat-map-fullscreen-toggle-btn"
              onClick={toggleFullScreen}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center space-x-1.5 transition cursor-pointer shadow-xs ${
                isLight
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600 shadow-indigo-100'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-500 shadow-indigo-900/30'
              }`}
              title="Expand map to fill entire browser viewport for security briefings (Esc to exit)"
              aria-pressed={isFullScreen}
              aria-label="Toggle full-screen briefing mode"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Full-Screen Briefing</span>
            </button>
          </div>
        </div>

        {/* Range-Based Threat Density Filter Control Bar */}
        <div className="pt-3.5 mt-3.5 border-t border-slate-200/70 dark:border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2.5 flex-wrap gap-y-2">
            <span className="font-bold text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 shrink-0">
              <Sliders className="w-3.5 h-3.5 text-indigo-500" />
              <span>Threat Density:</span>
            </span>

            {/* Density Mode Presets (All / High-Intensity / Low-Intensity) */}
            <div
              role="group"
              aria-label="Threat Density Filter Toggles"
              className="flex items-center bg-slate-100 dark:bg-slate-800/80 rounded-lg p-0.5 border border-slate-300 dark:border-slate-700 text-xs shadow-2xs"
            >
              <button
                id="threat-density-toggle-all"
                onClick={() => {
                  setDensityMode('ALL');
                  setDensityRange([1, Math.max(maxIncidents, 10)]);
                }}
                className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
                  densityMode === 'ALL'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
                title="View full threat density spectrum"
                aria-pressed={densityMode === 'ALL'}
              >
                <Layers className="w-3 h-3" />
                <span>All Densities</span>
                <span className="text-[10px] opacity-80 font-mono">({densityMetrics.totalActiveJurisdictions})</span>
              </button>

              <button
                id="threat-density-toggle-high"
                onClick={() => {
                  setDensityMode('HIGH');
                  setDensityRange([2, Math.max(maxIncidents, 10)]);
                }}
                className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
                  densityMode === 'HIGH'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
                title="Isolate high-intensity threat clusters (≥ 2 concurrent incidents)"
                aria-pressed={densityMode === 'HIGH'}
              >
                <Zap className="w-3 h-3 text-rose-300" />
                <span>High-Intensity</span>
                <span className={`text-[10px] font-mono font-bold px-1 rounded ${
                  densityMode === 'HIGH' ? 'bg-white/20 text-white' : 'bg-rose-500/15 text-rose-400'
                }`}>
                  ≥2 ({densityMetrics.highIntensityJurisdictions})
                </span>
              </button>

              <button
                id="threat-density-toggle-low"
                onClick={() => {
                  setDensityMode('LOW');
                  setDensityRange([1, 1]);
                }}
                className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
                  densityMode === 'LOW'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
                title="Isolate low-intensity reconnaissance vectors & single-node probes (1 incident)"
                aria-pressed={densityMode === 'LOW'}
              >
                <Compass className="w-3 h-3 text-amber-300" />
                <span>Low-Intensity</span>
                <span className={`text-[10px] font-mono font-bold px-1 rounded ${
                  densityMode === 'LOW' ? 'bg-white/20 text-white' : 'bg-amber-500/15 text-amber-400'
                }`}>
                  =1 ({densityMetrics.lowIntensityJurisdictions})
                </span>
              </button>
            </div>

            {/* Range Slider Expand Toggle Button */}
            <button
              id="threat-density-range-slider-btn"
              onClick={() => setShowDensitySlider(prev => !prev)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center space-x-1.5 transition cursor-pointer ${
                showDensitySlider || densityMode === 'CUSTOM'
                  ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/50'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
              title="Toggle granular density range slider"
              aria-expanded={showDensitySlider}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Range Slider</span>
              {densityMode === 'CUSTOM' && (
                <span className="text-[10px] font-mono font-bold bg-indigo-500/30 px-1 rounded">
                  {densityRange[0]}–{densityRange[1]}
                </span>
              )}
            </button>

            {/* Threat Marker Clustering Toggle Button */}
            <button
              id="threat-clustering-toggle-btn"
              onClick={() => setClusteringEnabled(prev => !prev)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center space-x-1.5 transition cursor-pointer ${
                clusteringEnabled
                  ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50 shadow-2xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
              title={clusteringEnabled ? "Auto-clustering active: Groups nearby threats when zoomed out" : "Clustering disabled: All markers unbundled"}
              aria-pressed={clusteringEnabled}
            >
              <Boxes className="w-3.5 h-3.5" />
              <span>Clustering: {clusteringEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          {/* Active Density Telemetry Summary */}
          <div className="flex items-center space-x-2 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
            <span>Filter Active:</span>
            <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
              {densityMode === 'HIGH'
                ? `High-Intensity Hub (${densityMetrics.highIntensityJurisdictions} region, ${densityMetrics.highIntensityThreats} threats)`
                : densityMode === 'LOW'
                ? `Low-Intensity Vectors (${densityMetrics.lowIntensityJurisdictions} regions, ${densityMetrics.lowIntensityThreats} threats)`
                : densityMode === 'CUSTOM'
                ? `Custom Range [${densityRange[0]}–${densityRange[1]}] threats`
                : `Full Spectrum (${rankedCountries.length} regions, ${findings.length} threats)`}
            </span>
          </div>
        </div>

        {/* Expandable Granular Density Range Slider */}
        {showDensitySlider && (
          <div className="pt-3 mt-2 border-t border-dashed border-slate-200 dark:border-slate-800 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs animate-in fade-in-50">
            <div className="flex items-center space-x-3 flex-wrap gap-y-2">
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1">
                <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                Incident Volume Threshold Range:
              </span>
              <div className="flex items-center space-x-2">
                <label className="text-[11px] text-slate-400">Min:</label>
                <input
                  type="range"
                  min="1"
                  max={Math.max(maxIncidents, 4)}
                  value={densityRange[0]}
                  onChange={(e) => {
                    const minVal = parseInt(e.target.value, 10);
                    const newMax = Math.max(minVal, densityRange[1]);
                    setDensityRange([minVal, newMax]);
                    setDensityMode('CUSTOM');
                  }}
                  className="w-24 accent-indigo-600 cursor-pointer"
                  aria-label="Minimum incident density"
                />
                <span className="font-mono font-bold text-indigo-400 text-xs w-4">
                  {densityRange[0]}
                </span>
              </div>

              <div className="flex items-center space-x-2">
                <label className="text-[11px] text-slate-400">Max:</label>
                <input
                  type="range"
                  min="1"
                  max={Math.max(maxIncidents, 4)}
                  value={Math.min(densityRange[1], Math.max(maxIncidents, 4))}
                  onChange={(e) => {
                    const maxVal = parseInt(e.target.value, 10);
                    const newMin = Math.min(maxVal, densityRange[0]);
                    setDensityRange([newMin, maxVal]);
                    setDensityMode('CUSTOM');
                  }}
                  className="w-24 accent-indigo-600 cursor-pointer"
                  aria-label="Maximum incident density"
                />
                <span className="font-mono font-bold text-indigo-400 text-xs w-4">
                  {densityRange[1] >= Math.max(maxIncidents, 4) ? `${Math.max(maxIncidents, 4)}+` : densityRange[1]}
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-1.5 text-[10px]">
              <span className="text-slate-400">Presets:</span>
              <button
                onClick={() => {
                  setDensityRange([1, 1]);
                  setDensityMode('LOW');
                }}
                className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 font-bold cursor-pointer border border-amber-500/30"
              >
                1 (Low)
              </button>
              <button
                onClick={() => {
                  setDensityRange([2, Math.max(maxIncidents, 10)]);
                  setDensityMode('HIGH');
                }}
                className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 font-bold cursor-pointer border border-rose-500/30"
              >
                ≥2 (High)
              </button>
              <button
                onClick={() => {
                  setDensityRange([1, Math.max(maxIncidents, 10)]);
                  setDensityMode('ALL');
                }}
                className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-400 hover:bg-indigo-500/25 font-bold cursor-pointer border border-indigo-500/30"
              >
                Full Range
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Grid: D3 Map (8 cols) + Top Threat Jurisdictions Telemetry (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* D3 Choropleth Map Box (8 cols) */}
        <div
          ref={containerRef}
          className={`col-span-12 lg:col-span-8 rounded-2xl border p-4 relative overflow-hidden flex flex-col justify-between shadow-xs ${
            isLight
              ? 'bg-white border-slate-200'
              : 'bg-slate-900/90 border-slate-800'
          }`}
          style={{ minHeight: '460px' }}
        >
          {/* Map Top Bar with Active Filter Badge and Controls */}
          <div className="flex items-center justify-between mb-2 z-10 flex-wrap gap-2">
            <div className="flex items-center space-x-2 flex-wrap gap-y-1.5">
              {selectedCountryCode && (
                <div
                  id="threat-map-country-filter-badge"
                  className="flex items-center space-x-2 bg-rose-500/15 text-rose-400 border border-rose-500/30 px-3 py-1 rounded-lg text-xs font-bold"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Filtered: {COUNTRY_NAMES[selectedCountryCode] || selectedCountryCode} [{selectedCountryCode}]</span>
                  <button
                    id="threat-map-badge-timeline-btn"
                    onClick={() => setShowThreatTimeline(true)}
                    className="ml-1 px-1.5 py-0.5 rounded text-[10px] bg-rose-500/20 hover:bg-rose-500/40 text-rose-300 hover:text-white font-semibold cursor-pointer transition flex items-center gap-1"
                    title="View historical threat timeline for this region"
                  >
                    <Clock className="w-2.5 h-2.5" />
                    <span>Timeline</span>
                  </button>
                  <button
                    onClick={() => setSelectedCountryCode(null)}
                    className="hover:text-white font-bold ml-1 text-sm leading-none cursor-pointer"
                    title="Clear country filter"
                    aria-label="Clear country filter"
                  >
                    &times;
                  </button>
                </div>
              )}

              {densityMode !== 'ALL' && (
                <div
                  id="threat-map-density-filter-badge"
                  className={`flex items-center space-x-1.5 px-3 py-1 rounded-lg text-xs font-bold border transition ${
                    densityMode === 'HIGH'
                      ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                      : densityMode === 'LOW'
                      ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                      : 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>
                    Density: {densityMode === 'HIGH' ? 'High-Intensity (≥2 threats)' : densityMode === 'LOW' ? 'Low-Intensity (1 threat)' : `Range [${densityRange[0]}–${densityRange[1]}]`}
                  </span>
                  <button
                    onClick={() => {
                      setDensityMode('ALL');
                      setDensityRange([1, Math.max(maxIncidents, 10)]);
                    }}
                    className="hover:text-white font-bold ml-1 text-sm leading-none cursor-pointer"
                    title="Clear threat density filter"
                    aria-label="Clear threat density filter"
                  >
                    &times;
                  </button>
                </div>
              )}

              {clusteringEnabled && currentZoomScale < 2.4 && (
                <div
                  id="threat-map-clustering-status-badge"
                  className="flex items-center space-x-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30"
                >
                  <Boxes className="w-3.5 h-3.5" />
                  <span>Clustering Active</span>
                  <span className="text-[10px] text-cyan-300 opacity-80">(Zoom in to unbundle)</span>
                </div>
              )}

              {zoomStepMode === 'FINE' && (
                <div
                  id="threat-map-fine-step-badge"
                  className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-cyan-500/15 text-cyan-500 dark:text-cyan-400 border border-cyan-500/30"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                  <span>Fine-Grained Mode (±15%)</span>
                  <button
                    onClick={() => setZoomStepMode('NORMAL')}
                    className="hover:text-slate-900 dark:hover:text-white font-bold ml-1 cursor-pointer"
                    title="Switch to standard step (±35%)"
                  >
                    &times;
                  </button>
                </div>
              )}

              {activeSensitiveArea && (
                <div
                  id="threat-map-active-sensitive-area-badge"
                  className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-500/15 text-amber-500 dark:text-amber-400 border border-amber-500/30"
                >
                  <LocateFixed className="w-3.5 h-3.5 text-amber-400" />
                  <span>Corridor: {SENSITIVE_GEOGRAPHICAL_AREAS.find(a => a.id === activeSensitiveArea)?.name || activeSensitiveArea}</span>
                  <button
                    onClick={() => setActiveSensitiveArea(null)}
                    className="hover:text-slate-900 dark:hover:text-white font-bold ml-1 cursor-pointer"
                    title="Clear corridor indicator"
                  >
                    &times;
                  </button>
                </div>
              )}

              {!selectedCountryCode && densityMode === 'ALL' && !activeSensitiveArea && (
                <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Click any country or select from the jurisdiction panel to isolate threat clusters</span>
                </span>
              )}
            </div>

            {/* Show Threat Timeline Button on Map Interface */}
            <div className="flex items-center space-x-2">
              <button
                id="threat-map-show-timeline-btn"
                onClick={() => setShowThreatTimeline(true)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center space-x-1.5 transition cursor-pointer shadow-2xs ${
                  showThreatTimeline
                    ? 'bg-rose-600 text-white border-rose-500 shadow-xs'
                    : isLight
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                    : 'bg-slate-800/90 hover:bg-slate-800 text-slate-200 border-slate-700 hover:text-white'
                }`}
                title="Open side panel displaying historical record of detected threats for the selected geographical region"
                aria-label="Show Threat Timeline"
              >
                <Clock className="w-3.5 h-3.5 text-indigo-400" />
                <span>Show Threat Timeline</span>
                {selectedCountryCode && (
                  <span className="font-mono text-[10px] text-rose-400 font-bold">[{selectedCountryCode}]</span>
                )}
              </button>
            </div>

            {/* D3 Map Zoom Navigation Toolbar */}
            <div id="threat-map-top-bar-zoom-controls" className="flex items-center space-x-1.5 bg-slate-100 dark:bg-slate-800/80 backdrop-blur-xs p-1 rounded-lg border border-slate-300 dark:border-slate-700">
              <button
                id="threat-map-topbar-zoom-in-btn"
                onClick={() => handleZoomIn()}
                disabled={currentZoomScale >= 10}
                className={`p-1 rounded transition cursor-pointer flex items-center justify-center ${
                  currentZoomScale >= 10
                    ? 'opacity-40 cursor-not-allowed'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95'
                }`}
                title={`Zoom In (+ or =) · ${zoomStepMode === 'FINE' ? 'Fine Step (+15%)' : 'Standard Step (+35%)'}`}
                aria-label="Zoom in on map"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                id="threat-map-topbar-zoom-readout"
                onClick={() => setZoomStepMode(prev => prev === 'NORMAL' ? 'FINE' : 'NORMAL')}
                className="px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300 hover:text-indigo-500 cursor-pointer flex items-center gap-1 rounded border border-transparent hover:border-slate-300 dark:hover:border-slate-600 transition"
                title={`Current zoom scale: ${Math.round(currentZoomScale * 100)}%. Click to toggle ${zoomStepMode === 'FINE' ? 'Standard (±35%)' : 'Fine-Grained (±15%)'} mode.`}
                aria-label="Zoom level and step mode toggle"
              >
                <span>{Math.round(currentZoomScale * 100)}%</span>
                <span className={`text-[8px] font-bold px-1 rounded ${
                  zoomStepMode === 'FINE'
                    ? 'bg-cyan-500/20 text-cyan-500 dark:text-cyan-400 border border-cyan-500/30'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                }`}>
                  {zoomStepMode === 'FINE' ? 'FINE' : 'STD'}
                </span>
              </button>
              <button
                id="threat-map-topbar-zoom-out-btn"
                onClick={() => handleZoomOut()}
                disabled={currentZoomScale <= 1}
                className={`p-1 rounded transition cursor-pointer flex items-center justify-center ${
                  currentZoomScale <= 1
                    ? 'opacity-40 cursor-not-allowed'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95'
                }`}
                title={`Zoom Out (- or _) · ${zoomStepMode === 'FINE' ? 'Fine Step (-15%)' : 'Standard Step (-35%)'}`}
                aria-label="Zoom out on map"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                id="threat-map-topbar-reset-btn"
                onClick={handleResetZoom}
                className="p-1 rounded text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                title="Reset View to 100% (Key 0)"
                aria-label="Reset map zoom"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                id="threat-map-topbar-fit-btn"
                onClick={handleFitAllClusters}
                className="p-1 rounded text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-950/60 cursor-pointer"
                title="Fit All Clusters into View"
                aria-label="Fit all threat clusters"
              >
                <Scan className="w-3.5 h-3.5" />
              </button>
              <button
                id="threat-map-top-bar-fullscreen-btn"
                onClick={toggleFullScreen}
                className="p-1 rounded text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-950/60 cursor-pointer flex items-center gap-1 text-xs font-semibold"
                title="Expand map to full browser viewport for security briefings"
                aria-label="Toggle full-screen briefing mode"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline text-[10px]">Full Screen</span>
              </button>
            </div>
          </div>

          {/* Diagnostic Error State Fallback */}
          {mapError ? (
            <div className="w-full flex-1 flex flex-col items-center justify-center p-8 text-center rounded-xl bg-rose-500/10 border border-rose-500/30">
              <AlertTriangle className="w-10 h-10 text-rose-500 mb-3" />
              <h4 className="text-sm font-bold text-rose-400">Cartographic Engine Offline</h4>
              <p className="text-xs text-slate-400 max-w-md mt-1 mb-4">{mapError}</p>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white flex items-center space-x-1.5 cursor-pointer shadow-xs"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload Basemap</span>
              </button>
            </div>
          ) : (
            /* SVG Map Canvas */
            <div className="w-full flex-1 flex items-center justify-center relative min-h-[360px] overflow-hidden">
              <svg
                ref={svgRef}
                viewBox="0 0 960 480"
                preserveAspectRatio="xMidYMid meet"
                className="w-full h-auto select-none rounded-xl"
                style={{ filter: isLight ? 'none' : 'drop-shadow(0 0 20px rgba(0,0,0,0.6))' }}
              >
                <defs>
                  <style>{`
                    @keyframes threatDashFlow {
                      from { stroke-dashoffset: 28; }
                      to { stroke-dashoffset: 0; }
                    }
                    @keyframes threatDashFlowPassive {
                      from { stroke-dashoffset: 21; }
                      to { stroke-dashoffset: 0; }
                    }
                    .threat-arc-flow { animation: threatDashFlow 2.4s linear infinite; }
                    .threat-arc-flow-fast { animation: threatDashFlow 1.5s linear infinite; }
                    .threat-arc-flow-selected { animation: threatDashFlow 0.9s linear infinite; }
                    .threat-arc-flow-passive { animation: threatDashFlowPassive 3.6s linear infinite; }

                    @keyframes exfiltrationMarkerBreath {
                      0%, 100% {
                        transform: scale(1);
                        opacity: 0.90;
                        filter: drop-shadow(0 0 3px rgba(244, 63, 94, 0.45));
                      }
                      50% {
                        transform: scale(1.16);
                        opacity: 1;
                        filter: drop-shadow(0 0 9px rgba(244, 63, 94, 0.95)) drop-shadow(0 0 16px rgba(239, 68, 68, 0.65));
                      }
                    }
                    @keyframes exfiltrationHaloBreath {
                      0%, 100% {
                        transform: scale(0.94);
                        opacity: 0.28;
                        stroke-width: 1.2px;
                      }
                      50% {
                        transform: scale(1.36);
                        opacity: 0.85;
                        stroke-width: 2.2px;
                      }
                    }
                    @keyframes exfiltrationCorePulse {
                      0%, 100% {
                        transform: scale(1);
                        fill-opacity: 0.92;
                      }
                      50% {
                        transform: scale(1.22);
                        fill-opacity: 1;
                      }
                    }
                    .exfiltration-breathing-marker {
                      animation: exfiltrationMarkerBreath 2.8s ease-in-out infinite;
                      transform-origin: center;
                      transform-box: fill-box;
                    }
                    .exfiltration-breathing-halo {
                      animation: exfiltrationHaloBreath 2.8s ease-in-out infinite;
                      transform-origin: center;
                      transform-box: fill-box;
                    }
                    .exfiltration-breathing-core {
                      animation: exfiltrationCorePulse 2.8s ease-in-out infinite;
                      transform-origin: center;
                      transform-box: fill-box;
                    }
                    @media (prefers-reduced-motion: reduce) {
                      .threat-arc-flow, .threat-arc-flow-fast, .threat-arc-flow-selected, .threat-arc-flow-passive,
                      .exfiltration-breathing-marker, .exfiltration-breathing-halo, .exfiltration-breathing-core {
                        animation: none !important;
                      }
                    }
                  `}</style>
                  <filter id="threatArcGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="2.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <filter id="exfiltrationGlow" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="3.0" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <g ref={gRef} />
              </svg>

              {/* Standard Floating Map Zoom & Dense Cluster Navigation Controller */}
              <div
                id="threat-map-floating-zoom-controls"
                className="absolute top-3 right-3 z-20 flex flex-col items-end space-y-1.5 pointer-events-auto"
              >
                {/* Vertical Standard Zoom Controller Stack */}
                <div
                  role="toolbar"
                  aria-label="Map Zoom and Cluster Navigation Controls"
                  className={`flex flex-col rounded-xl border shadow-xl backdrop-blur-md overflow-hidden transition-all ${
                    isLight
                      ? 'bg-white/95 border-slate-300 shadow-slate-400/25 text-slate-800'
                      : 'bg-slate-900/90 border-slate-700/80 shadow-black/60 text-slate-100'
                  }`}
                >
                  {/* Standard Zoom In (+) Button */}
                  <button
                    id="threat-map-zoom-in-btn"
                    onClick={() => handleZoomIn()}
                    disabled={currentZoomScale >= 10}
                    className={`p-2 transition flex items-center justify-center cursor-pointer ${
                      currentZoomScale >= 10
                        ? 'opacity-35 cursor-not-allowed'
                        : isLight
                        ? 'hover:bg-slate-100 text-slate-700 hover:text-slate-950 active:bg-slate-200 active:scale-95'
                        : 'hover:bg-slate-800 text-slate-200 hover:text-white active:bg-slate-700 active:scale-95'
                    }`}
                    title={`Zoom In (+ or =) · ${zoomStepMode === 'FINE' ? 'Fine Step (+15%)' : 'Standard Step (+35%)'}`}
                    aria-label="Zoom in on threat map"
                  >
                    <Plus className="w-4 h-4" />
                  </button>

                  {/* Zoom Scale Readout & Step Mode Toggle */}
                  <button
                    id="threat-map-zoom-level-indicator"
                    onClick={() => setZoomStepMode(prev => prev === 'NORMAL' ? 'FINE' : 'NORMAL')}
                    className={`px-2 py-1 text-[10px] font-mono font-bold text-center border-y cursor-pointer select-none transition flex flex-col items-center justify-center ${
                      isLight
                        ? 'bg-slate-100/90 border-slate-200 text-slate-700 hover:text-indigo-600 hover:bg-indigo-50/50'
                        : 'bg-slate-800/90 border-slate-700/80 text-slate-300 hover:text-indigo-400 hover:bg-indigo-950/40'
                    }`}
                    title={`Current zoom: ${Math.round(currentZoomScale * 100)}%. Click to toggle ${zoomStepMode === 'FINE' ? 'Standard (±35%)' : 'Fine-Grained (±15%)'} mode.`}
                    aria-label={`Current zoom level: ${Math.round(currentZoomScale * 100)}%. Click to switch mode.`}
                  >
                    <span>{Math.round(currentZoomScale * 100)}%</span>
                    <span className={`text-[8px] font-bold px-1 rounded ${
                      zoomStepMode === 'FINE'
                        ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-400'
                        : isLight ? 'bg-slate-200 text-slate-600' : 'bg-slate-700 text-slate-400'
                    }`}>
                      {zoomStepMode === 'FINE' ? 'FINE' : 'STD'}
                    </span>
                  </button>

                  {/* Standard Zoom Out (-) Button */}
                  <button
                    id="threat-map-zoom-out-btn"
                    onClick={() => handleZoomOut()}
                    disabled={currentZoomScale <= 1}
                    className={`p-2 transition flex items-center justify-center cursor-pointer ${
                      currentZoomScale <= 1
                        ? 'opacity-35 cursor-not-allowed'
                        : isLight
                        ? 'hover:bg-slate-100 text-slate-700 hover:text-slate-950 active:bg-slate-200 active:scale-95'
                        : 'hover:bg-slate-800 text-slate-200 hover:text-white active:bg-slate-700 active:scale-95'
                    }`}
                    title={`Zoom Out (- or _) · ${zoomStepMode === 'FINE' ? 'Fine Step (-15%)' : 'Standard Step (-35%)'}`}
                    aria-label="Zoom out on threat map"
                  >
                    <Minus className="w-4 h-4" />
                  </button>

                  {/* Precision Zoom Stepper & Slider Toggle Button */}
                  <button
                    id="threat-map-zoom-precision-toggle-btn"
                    onClick={() => {
                      setShowZoomPrecisionPanel(prev => !prev);
                      setShowSensitiveAreasMenu(false);
                      setShowClusterMenu(false);
                    }}
                    className={`p-2 transition flex items-center justify-center border-t cursor-pointer ${
                      showZoomPrecisionPanel
                        ? 'bg-indigo-600 text-white'
                        : isLight
                        ? 'border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-950'
                        : 'border-slate-700/80 hover:bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                    title="Toggle Precision Zoom Slider & Magnification Presets"
                    aria-label="Toggle precision zoom slider"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                  </button>

                  {/* Reset to 100% Global Extent */}
                  <button
                    id="threat-map-zoom-reset-btn"
                    onClick={handleResetZoom}
                    className={`p-2 transition flex items-center justify-center border-t cursor-pointer ${
                      isLight
                        ? 'border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-950'
                        : 'border-slate-700/80 hover:bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                    title="Reset to global view (100%) [Key 0]"
                    aria-label="Reset map zoom"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>

                  {/* Fit All Active Threat Clusters */}
                  <button
                    id="threat-map-zoom-fit-btn"
                    onClick={handleFitAllClusters}
                    className={`p-2 transition flex items-center justify-center border-t cursor-pointer ${
                      isLight
                        ? 'border-slate-200 hover:bg-indigo-50 text-indigo-600 hover:text-indigo-700'
                        : 'border-slate-700/80 hover:bg-indigo-950/50 text-indigo-400 hover:text-indigo-300'
                    }`}
                    title="Fit all threat clusters into view"
                    aria-label="Fit threat clusters"
                  >
                    <Scan className="w-3.5 h-3.5" />
                  </button>

                  {/* Full-Screen Viewport Toggle Button */}
                  <button
                    id="threat-map-floating-fullscreen-btn"
                    onClick={toggleFullScreen}
                    className={`p-2 transition flex items-center justify-center border-t cursor-pointer ${
                      isLight
                        ? 'border-slate-200 hover:bg-indigo-50 text-indigo-600 hover:text-indigo-700'
                        : 'border-slate-700/80 hover:bg-indigo-950/50 text-indigo-400 hover:text-indigo-300'
                    }`}
                    title="Expand to Full-Screen Viewport for Security Briefings"
                    aria-label="Expand map to full-screen"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>

                  {/* Show Threat Timeline Floating Quick Button */}
                  <button
                    id="threat-map-floating-timeline-btn"
                    onClick={() => setShowThreatTimeline(true)}
                    className={`p-2 transition flex items-center justify-center border-t cursor-pointer ${
                      showThreatTimeline
                        ? 'bg-rose-600 text-white'
                        : isLight
                        ? 'border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-950'
                        : 'border-slate-700/80 hover:bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                    title="Show Threat Timeline for selected geographical region"
                    aria-label="Show Threat Timeline"
                  >
                    <Clock className="w-3.5 h-3.5 text-indigo-400" />
                  </button>
                </div>

                {/* Sensitive Geographical Areas Quick-Focus Menu Button */}
                <div className="relative">
                  <button
                    id="threat-map-sensitive-areas-btn"
                    onClick={() => {
                      setShowSensitiveAreasMenu(prev => !prev);
                      setShowClusterMenu(false);
                      setShowZoomPrecisionPanel(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border shadow-md backdrop-blur-md flex items-center space-x-1.5 transition cursor-pointer ${
                      showSensitiveAreasMenu
                        ? 'bg-amber-600 text-white border-amber-500 shadow-amber-500/20'
                        : isLight
                        ? 'bg-white/95 border-amber-200 text-amber-700 hover:bg-amber-50 shadow-slate-300/30'
                        : 'bg-slate-900/90 border-slate-700 text-amber-400 hover:bg-slate-800 shadow-black/40'
                    }`}
                    title="Navigate High-Security Sensitive Geographical Corridors"
                    aria-expanded={showSensitiveAreasMenu}
                  >
                    <LocateFixed className="w-3.5 h-3.5 text-amber-500" />
                    <span>Sensitive Areas</span>
                  </button>

                  {/* Sensitive Areas Dropdown List */}
                  {showSensitiveAreasMenu && (
                    <div className={`absolute right-0 mt-1.5 w-64 rounded-xl border shadow-2xl p-2.5 z-30 space-y-1.5 backdrop-blur-md animate-in fade-in-50 zoom-in-95 duration-100 ${
                      isLight
                        ? 'bg-white/98 border-slate-300 text-slate-800'
                        : 'bg-slate-950/98 border-slate-700 text-slate-100'
                    }`}>
                      <div className="flex items-center justify-between pb-1 border-b border-slate-200 dark:border-slate-800">
                        <span className="text-[9px] uppercase font-bold tracking-wider text-amber-500 flex items-center gap-1">
                          <LocateFixed className="w-3 h-3" />
                          Sensitive Geo Corridors:
                        </span>
                        <span className="text-[9px] text-slate-400">Target Focus</span>
                      </div>
                      {SENSITIVE_GEOGRAPHICAL_AREAS.map(area => (
                        <button
                          key={area.id}
                          onClick={() => handleFocusSensitiveArea(area)}
                          className={`w-full text-left p-2 rounded-lg text-xs font-semibold flex flex-col gap-0.5 transition cursor-pointer ${
                            activeSensitiveArea === area.id
                              ? isLight ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'bg-amber-500/20 border border-amber-500/40 text-amber-200'
                              : isLight ? 'hover:bg-slate-100 text-slate-800 border border-transparent' : 'hover:bg-slate-800/80 text-slate-200 border border-transparent'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold truncate text-[11px]">{area.name}</span>
                            <span className="text-[9px] font-mono font-bold text-amber-500 bg-amber-500/15 px-1.5 py-0.5 rounded border border-amber-500/30">
                              {area.recommendedZoom}x
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{area.description}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick Dense Cluster Presets Jump Menu */}
                <div className="relative">
                  <button
                    id="threat-map-cluster-jumps-btn"
                    onClick={() => {
                      setShowClusterMenu(prev => !prev);
                      setShowSensitiveAreasMenu(false);
                      setShowZoomPrecisionPanel(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border shadow-md backdrop-blur-md flex items-center space-x-1.5 transition cursor-pointer ${
                      showClusterMenu
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-indigo-500/20'
                        : isLight
                        ? 'bg-white/95 border-slate-300 text-slate-700 hover:bg-slate-100 hover:text-slate-900 shadow-slate-300/30'
                        : 'bg-slate-900/90 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white shadow-black/40'
                    }`}
                    title="Quick Jump to Dense Cluster Areas"
                    aria-expanded={showClusterMenu}
                  >
                    <Crosshair className="w-3 h-3 text-rose-500" />
                    <span>Cluster Jumps</span>
                  </button>

                  {/* Cluster Jump Dropdown List */}
                  {showClusterMenu && (
                    <div className={`absolute right-0 mt-1.5 w-52 rounded-xl border shadow-2xl p-2 z-30 space-y-1 backdrop-blur-md animate-in fade-in-50 zoom-in-95 duration-100 ${
                      isLight
                        ? 'bg-white/98 border-slate-300 text-slate-800'
                        : 'bg-slate-950/98 border-slate-700 text-slate-100'
                    }`}>
                      <div className="text-[9px] uppercase font-bold tracking-wider text-slate-400 px-2 py-0.5">
                        Focus Dense Cluster:
                      </div>
                      {rankedCountries.slice(0, 5).map(c => (
                        <button
                          key={c.iso2}
                          onClick={() => {
                            handleFocusCluster(c.lat, c.lon, 3.4);
                            setSelectedCountryCode(c.iso2);
                            setShowClusterMenu(false);
                          }}
                          className={`w-full text-left px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between transition cursor-pointer ${
                            isLight
                              ? 'hover:bg-slate-100 text-slate-800'
                              : 'hover:bg-slate-800 text-slate-200'
                          }`}
                        >
                          <span className="truncate">{c.name}</span>
                          <span className="text-[10px] font-mono font-bold text-rose-500 shrink-0 ml-1">
                            {c.totalIncidents} {c.totalIncidents === 1 ? 'threat' : 'threats'}
                          </span>
                        </button>
                      ))}
                      <div className="pt-1 border-t border-slate-200 dark:border-slate-800">
                        <button
                          onClick={() => {
                            handleFocusCluster(protectedHqLocation.lat, protectedHqLocation.lon, 4.0);
                            setShowClusterMenu(false);
                          }}
                          className={`w-full text-left px-2 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between transition cursor-pointer ${
                            isLight
                              ? 'hover:bg-indigo-50 text-indigo-700'
                              : 'hover:bg-indigo-950/60 text-indigo-400'
                          }`}
                        >
                          <span>Target HQ ({protectedHqLocation.name})</span>
                          <span className="text-[10px] font-mono text-emerald-400 shrink-0">Target</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Precision Zoom Slider & Presets Popover in Normal View */}
                {showZoomPrecisionPanel && (
                  <div className={`rounded-xl border shadow-2xl p-3 z-30 space-y-2 backdrop-blur-md w-56 animate-in fade-in-50 zoom-in-95 duration-100 ${
                    isLight
                      ? 'bg-white/98 border-slate-300 text-slate-800'
                      : 'bg-slate-950/98 border-slate-700 text-slate-100'
                  }`}>
                    <div className="flex items-center justify-between pb-1 border-b border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1">
                        <Sliders className="w-3 h-3 text-indigo-500" />
                        Precision Stepper
                      </span>
                      <span className="text-[10px] font-mono font-bold text-indigo-500 dark:text-indigo-400">
                        {Math.round(currentZoomScale * 100)}%
                      </span>
                    </div>
                    <input
                      id="threat-map-zoom-slider"
                      type="range"
                      min="100"
                      max="1000"
                      step="10"
                      value={Math.round(currentZoomScale * 100)}
                      onChange={(e) => handleSetZoomScale(parseInt(e.target.value, 10) / 100)}
                      className="w-full accent-indigo-600 cursor-pointer"
                      aria-label="Precision zoom scale slider"
                    />
                    <div className="grid grid-cols-4 gap-1 text-[9px] font-mono">
                      {[1.0, 1.5, 2.5, 4.0].map(k => (
                        <button
                          key={k}
                          onClick={() => handleSetZoomScale(k)}
                          className={`py-1 rounded text-center font-bold cursor-pointer transition ${
                            Math.abs(currentZoomScale - k) < 0.1
                              ? 'bg-indigo-600 text-white'
                              : isLight ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {k}x
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-800 text-[10px]">
                      <span className="text-slate-500 dark:text-slate-400">Step Granularity:</span>
                      <button
                        onClick={() => setZoomStepMode(prev => prev === 'NORMAL' ? 'FINE' : 'NORMAL')}
                        className={`px-2 py-0.5 rounded font-bold transition cursor-pointer ${
                          zoomStepMode === 'FINE'
                            ? 'bg-cyan-500/20 text-cyan-500 dark:text-cyan-400 border border-cyan-500/40'
                            : isLight ? 'bg-slate-200 text-slate-700 border border-slate-300' : 'bg-slate-800 text-slate-300 border border-slate-700'
                        }`}
                      >
                        {zoomStepMode === 'FINE' ? 'Fine (±15%)' : 'Std (±35%)'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Floating Threat Cluster Marker Tooltip */}
              {hoveredCluster && tooltipPos && (
                <div
                  role="tooltip"
                  id="threat-map-cluster-tooltip"
                  onMouseEnter={() => {
                    isHoveringTooltipRef.current = true;
                    if (tooltipHoverTimeoutRef.current) {
                      clearTimeout(tooltipHoverTimeoutRef.current);
                      tooltipHoverTimeoutRef.current = null;
                    }
                  }}
                  onMouseLeave={() => {
                    isHoveringTooltipRef.current = false;
                    setHoveredCluster(null);
                    setTooltipPos(null);
                  }}
                  className={`absolute z-30 pointer-events-auto p-4 rounded-2xl border shadow-2xl text-xs space-y-3 backdrop-blur-md transition-all duration-150 ${
                    isLight
                      ? 'bg-white/95 border-slate-300 text-slate-800 shadow-slate-400/20'
                      : 'bg-slate-950/95 border-rose-500/40 text-slate-100 shadow-black/80'
                  }`}
                  style={{
                    left: `${Math.max(12, Math.min(tooltipPos.x + 16, (containerDimensions.width || 800) - 340))}px`,
                    top: `${Math.max(12, Math.min(tooltipPos.y - 30, (containerDimensions.height || 480) - 360))}px`,
                    width: '320px',
                    maxWidth: 'calc(100% - 24px)'
                  }}
                >
                  {/* Header: Cluster Title & Threat Count Badge */}
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800/80">
                    <div className="flex items-center space-x-1.5 font-bold">
                      <Boxes className="w-4 h-4 text-rose-500" />
                      <span className="text-slate-900 dark:text-slate-100 text-sm font-semibold truncate max-w-[170px]">
                        Threat Cluster
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        [{hoveredCluster.primaryCountryCode}]
                      </span>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-tight ${
                      hoveredCluster.criticalCount > 0
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}>
                      {hoveredCluster.totalThreats} Threats Grouped
                    </span>
                  </div>

                  {/* Cluster Jurisdictions & Breakdown */}
                  <div className="space-y-1.5 bg-slate-100 dark:bg-slate-900/90 rounded-xl p-2.5 border border-slate-200 dark:border-slate-800 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Jurisdictions:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{hoveredCluster.countryNames.join(', ')}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Severity Spectrum:</span>
                      <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                        {hoveredCluster.criticalCount > 0 && <span className="text-rose-500 mr-1.5">{hoveredCluster.criticalCount} Critical</span>}
                        {hoveredCluster.highCount > 0 && <span className="text-amber-500">{hoveredCluster.highCount} Elevated</span>}
                      </span>
                    </div>
                    {hoveredCluster.activeMxCount > 0 && (
                      <div className="flex items-center justify-between text-rose-400 font-medium">
                        <span className="flex items-center gap-1"><Zap className="w-3 h-3" /> Active Exfiltration:</span>
                        <span className="font-bold">{hoveredCluster.activeMxCount} Vectors</span>
                      </div>
                    )}
                  </div>

                  {/* Grouped Threat Items Preview */}
                  <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Aggregated Nodes:</span>
                    {hoveredCluster.items.map((item, idx) => (
                      <div
                        key={item.id || idx}
                        className="p-2 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-[11px] space-y-0.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-slate-900 dark:text-slate-100 truncate max-w-[190px]">
                            {item.title}
                          </span>
                          <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                            item.severity === 'CRITICAL' ? 'bg-rose-500/20 text-rose-400' : 'bg-amber-500/20 text-amber-400'
                          }`}>
                            {item.severity}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                          <span>Risk: {item.riskScore}/100</span>
                          <span>{item.countryName}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Action Navigation Hint */}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-[10px] text-cyan-400 font-semibold">
                    <span>💡 Click cluster to zoom in & unbundle</span>
                  </div>
                </div>
              )}

              {/* Floating Interactive Marker & Jurisdiction Tooltip */}
              {hoveredCountry && tooltipPos && (
                <div
                  role="tooltip"
                  onMouseEnter={() => {
                    isHoveringTooltipRef.current = true;
                    if (tooltipHoverTimeoutRef.current) {
                      clearTimeout(tooltipHoverTimeoutRef.current);
                      tooltipHoverTimeoutRef.current = null;
                    }
                  }}
                  onMouseLeave={() => {
                    isHoveringTooltipRef.current = false;
                    setHoveredCountry(null);
                    setTooltipPos(null);
                  }}
                  className={`absolute z-30 pointer-events-auto p-4 rounded-2xl border shadow-2xl text-xs space-y-3 backdrop-blur-md transition-all duration-150 ${
                    isLight
                      ? 'bg-white/95 border-slate-300 text-slate-800 shadow-slate-400/20'
                      : 'bg-slate-950/95 border-indigo-500/40 text-slate-100 shadow-black/80'
                  }`}
                  style={{
                    left: `${Math.max(12, Math.min(tooltipPos.x + 16, (containerDimensions.width || 800) - 340))}px`,
                    top: `${Math.max(12, Math.min(tooltipPos.y - 30, (containerDimensions.height || 480) - 360))}px`,
                    width: '320px',
                    maxWidth: 'calc(100% - 24px)'
                  }}
                >
                  {/* Tooltip Header: Jurisdiction & Overall Badge */}
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800/80">
                    <div className="flex items-center space-x-1.5 font-bold">
                      <MapPin className="w-4 h-4 text-rose-500" />
                      <span className="text-slate-900 dark:text-slate-100 text-sm font-semibold truncate max-w-[170px]">
                        {hoveredCountry.name}
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        [{hoveredCountry.iso2}]
                      </span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-tight ${
                      hoveredCountry.totalIncidents > 0
                        ? hoveredCountry.criticalCount > 0
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        : isLight ? 'bg-slate-100 text-slate-600 border border-slate-200' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {hoveredCountry.totalIncidents > 0
                        ? `${hoveredCountry.totalIncidents} ${hoveredCountry.totalIncidents === 1 ? 'Threat' : 'Threats'}`
                        : 'Clean Jurisdiction'}
                    </span>
                  </div>

                  {/* Threat Density Level Classification */}
                  {hoveredCountry.totalIncidents > 0 && (
                    <div className="flex items-center justify-between text-[11px] bg-slate-100 dark:bg-slate-900/90 rounded-xl p-2 border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <Sliders className="w-3 h-3 text-indigo-400" />
                        Density Tier
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                        hoveredCountry.totalIncidents >= 2
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      }`}>
                        {hoveredCountry.totalIncidents >= 2 ? 'High-Intensity (≥2)' : 'Low-Intensity (=1)'}
                      </span>
                    </div>
                  )}

                  {hoveredCountry.totalIncidents > 0 && hoveredCountry.findings.length > 0 ? (
                    (() => {
                      const activeFinding = hoveredCountry.findings[Math.min(activeFindingIndex, hoveredCountry.findings.length - 1)] || hoveredCountry.findings[0];
                      const confidence = activeFinding.overallConfidence || 80;
                      const confLabel = confidence >= 85 ? 'High Confidence' : confidence >= 70 ? 'Verified Correlation' : 'Probable Threat';
                      const confColor = confidence >= 85 ? 'text-emerald-400' : confidence >= 70 ? 'text-indigo-400' : 'text-amber-400';
                      const confBg = confidence >= 85 ? 'bg-emerald-500' : confidence >= 70 ? 'bg-indigo-500' : 'bg-amber-500';

                      return (
                        <div className="space-y-2.5">
                          {/* 1. Threat Type & Finding Code */}
                          <div className="bg-slate-100 dark:bg-slate-900/90 rounded-xl p-2.5 border border-slate-200 dark:border-slate-800 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                <ShieldAlert className="w-3 h-3 text-rose-500" />
                                Threat Type
                              </span>
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold border border-slate-300 dark:border-slate-700">
                                {activeFinding.findingCode}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-1">
                              <h5 className="font-bold text-xs text-rose-600 dark:text-rose-400 leading-snug">
                                {formatThreatType(activeFinding.findingType)}
                              </h5>
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase font-mono ${
                                activeFinding.severity === 'CRITICAL'
                                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                              }`}>
                                {activeFinding.severity}
                              </span>
                            </div>
                          </div>

                          {/* 2. Confidence Score with Visual Meter */}
                          <div className="bg-slate-100 dark:bg-slate-900/90 rounded-xl p-2.5 border border-slate-200 dark:border-slate-800 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                <Gauge className="w-3 h-3 text-indigo-400" />
                                Confidence Score
                              </span>
                              <div className="flex items-center space-x-1">
                                <span className={`font-mono font-bold text-xs ${confColor}`}>
                                  {confidence}%
                                </span>
                                <span className="text-[10px] text-slate-400">({confLabel})</span>
                              </div>
                            </div>
                            {/* Confidence Progress Bar */}
                            <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${confBg}`}
                                style={{ width: `${Math.min(100, Math.max(10, confidence))}%` }}
                              />
                            </div>
                          </div>

                          {/* 3. Timestamps (First Observed & Last Active) */}
                          <div className="bg-slate-100 dark:bg-slate-900/90 rounded-xl p-2.5 border border-slate-200 dark:border-slate-800 space-y-1.5 text-[11px]">
                            <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                              <span className="flex items-center gap-1 text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                                <Calendar className="w-3 h-3 text-slate-400" />
                                First Detected
                              </span>
                              <span className="font-mono text-[10px]">
                                {formatUtcTimestamp(activeFinding.firstSeen)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-200 dark:border-slate-800">
                              <span className="flex items-center gap-1 text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                                <Clock className="w-3 h-3 text-amber-400" />
                                Last Active
                              </span>
                              <div className="flex items-center space-x-1 font-mono text-[10px]">
                                <span className="text-amber-500 dark:text-amber-300 font-semibold">
                                  {formatUtcTimestamp(activeFinding.lastSeen)}
                                </span>
                                {formatRelativeTime(activeFinding.lastSeen) && (
                                  <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/15 text-amber-400 font-bold">
                                    {formatRelativeTime(activeFinding.lastSeen)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* 4. Target Asset & Infrastructure Edge */}
                          <div className="space-y-1 text-[11px] px-1 text-slate-600 dark:text-slate-300">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-slate-400 flex items-center gap-1 text-[10px]">
                                <Globe className="w-2.5 h-2.5 text-indigo-400" />
                                Target Domain:
                              </span>
                              <span className="font-mono font-medium text-indigo-600 dark:text-indigo-400 truncate max-w-[160px]" title={activeFinding.targetDomain}>
                                {activeFinding.targetDomain}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-slate-400 flex items-center gap-1 text-[10px]">
                                <Server className="w-2.5 h-2.5 text-slate-400" />
                                Host Network:
                              </span>
                              <span className="font-mono text-[10px] text-slate-400 truncate max-w-[160px]" title={hoveredCountry.topAsn}>
                                {hoveredCountry.topAsn}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 flex items-center gap-1 italic pt-0.5">
                              <Compass className="w-2.5 h-2.5 text-slate-500" />
                              <span className="truncate">{hoveredCountry.attributionLabel}</span>
                            </div>
                          </div>

                          {/* 5. Multiple Threats in Cluster Navigator */}
                          {hoveredCountry.findings.length > 1 && (
                            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
                              <div className="flex items-center justify-between text-[10px] text-slate-400">
                                <span>Threats in this cluster ({hoveredCountry.findings.length}):</span>
                                <span className="font-mono">#{activeFindingIndex + 1} of {hoveredCountry.findings.length}</span>
                              </div>
                              <div className="flex items-center space-x-1 overflow-x-auto pb-0.5">
                                {hoveredCountry.findings.map((f, idx) => (
                                  <button
                                    key={f.id || f.findingCode || idx}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveFindingIndex(idx);
                                    }}
                                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold transition cursor-pointer whitespace-nowrap ${
                                      activeFindingIndex === idx
                                        ? 'bg-rose-600 text-white shadow-xs'
                                        : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'
                                    }`}
                                  >
                                    {f.findingCode} ({f.overallConfidence}%)
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 6. Quick Action: Open Forensic Dossier */}
                          {onSelectFinding && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectFinding(activeFinding);
                              }}
                              className="w-full mt-1.5 py-1.5 px-3 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center space-x-1.5 transition cursor-pointer shadow-xs"
                            >
                              <span>Inspect Forensic Dossier</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })()
                  ) : hoveredCountry.totalIncidents > 0 ? (
                    <div className="space-y-1.5 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Critical / High:</span>
                        <span className="font-mono font-bold text-rose-400">
                          {hoveredCountry.criticalCount} / {hoveredCountry.highCount}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Average Risk Score:</span>
                        <span className="font-mono font-bold text-amber-400">
                          {hoveredCountry.averageRiskScore}/100
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-400 italic py-1">
                      Zero detected rogue hosting infrastructure or phishing vectors in this jurisdiction.
                    </div>
                  )}
                </div>
              )}

              {/* Floating Target HQ Tooltip */}
              {hoveredTargetHq && tooltipPos && (
                <div
                  role="tooltip"
                  className={`absolute z-30 pointer-events-none p-3.5 rounded-2xl border shadow-2xl text-xs space-y-2 backdrop-blur-md ${
                    isLight
                      ? 'bg-white/95 border-indigo-200 text-slate-800 shadow-slate-400/20'
                      : 'bg-slate-950/95 border-indigo-500/50 text-slate-100 shadow-black/80'
                  }`}
                  style={{
                    left: `${Math.max(12, Math.min(tooltipPos.x + 16, (containerDimensions.width || 800) - 280))}px`,
                    top: `${Math.max(12, Math.min(tooltipPos.y - 20, (containerDimensions.height || 480) - 200))}px`,
                    width: '270px'
                  }}
                >
                  <div className="flex items-center justify-between pb-1.5 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center space-x-1.5 font-bold text-indigo-500 dark:text-indigo-400">
                      <ShieldCheck className="w-4 h-4 text-indigo-500" />
                      <span>{protectedHqLocation.name}</span>
                    </div>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      Target Protected
                    </span>
                  </div>
                  <div className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Target Role:</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-200">Corporate HQ & Ingress</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Coordinates:</span>
                      <span className="font-mono text-[10px]">1.3521° N, 103.8198° E</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Perimeter Status:</span>
                      <span className="text-emerald-500 dark:text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        0 Ingress Breaches
                      </span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-800/80 text-[10px]">
                      <span className="text-slate-400">Monitored Ingress Routes:</span>
                      <span className="font-mono font-bold text-indigo-400">{rankedCountries.length} Foreign Arcs</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Comprehensive Threat Cartography Legend Component */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <ThreatMapLegend
              isLight={isLight}
              protectedHqName={protectedHqLocation.name}
              activeExfiltrationCount={legendTelemetry.activeExfiltrationCount}
              passiveMonitoringCount={legendTelemetry.passiveMonitoringCount}
              totalActiveVectors={legendTelemetry.totalActiveVectors}
              criticalHostsCount={legendTelemetry.criticalHostsCount}
              elevatedHostsCount={legendTelemetry.elevatedHostsCount}
              clusteringActive={legendTelemetry.clusteringActive}
              showArcs={legendTelemetry.showArcs}
              selectedCountryCode={selectedCountryCode}
            />
          </div>
        </div>

        {/* Side Panel: Top Origin Jurisdictions (4 cols) */}
        <div className={`col-span-12 lg:col-span-4 rounded-2xl border p-4 sm:p-5 flex flex-col justify-between shadow-xs ${
          isLight
            ? 'bg-white border-slate-200 text-slate-900'
            : 'bg-slate-900/90 border-slate-800 text-slate-100'
        }`}>
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <Server className="w-4 h-4 text-rose-500" />
                <h4 className="text-xs font-bold uppercase tracking-wider">
                  Top Origin Jurisdictions
                </h4>
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                {rankedCountries.length} Foreign Regions
              </span>
            </div>

            {/* Active Density Filter Status Banner */}
            {densityMode !== 'ALL' && (
              <div className="mt-2.5 p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-between text-[11px]">
                <span className="text-indigo-400 font-semibold flex items-center gap-1.5">
                  <Filter className="w-3 h-3 text-indigo-400" />
                  <span>
                    Filtered: {densityMode === 'HIGH' ? 'High-Intensity (≥2 threats)' : densityMode === 'LOW' ? 'Low-Intensity (1 threat)' : `Density [${densityRange[0]}–${densityRange[1]}]`}
                  </span>
                </span>
                <button
                  onClick={() => {
                    setDensityMode('ALL');
                    setDensityRange([1, Math.max(maxIncidents, 10)]);
                  }}
                  className="text-[10px] text-slate-400 hover:text-white cursor-pointer font-bold underline"
                  title="Clear threat density filter"
                >
                  Clear
                </button>
              </div>
            )}

            {/* Jurisdictions Leaderboard */}
            <div className="mt-3.5 space-y-2.5">
              {rankedCountries.slice(0, 5).map((c, i) => {
                const isSelected = selectedCountryCode === c.iso2;
                const matchesDensity = isCountryMatchingDensity(c);
                const pct = Math.min(100, Math.round((c.totalIncidents / maxIncidents) * 100));

                return (
                  <div
                    key={c.iso2}
                    onClick={() => {
                      const willSelect = selectedCountryCode !== c.iso2;
                      setSelectedCountryCode(prev => prev === c.iso2 ? null : c.iso2);
                      if (willSelect && c.lat && c.lon) {
                        handleFocusCluster(c.lat, c.lon, 3.4);
                      }
                    }}
                    className={`p-2.5 rounded-xl border transition cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-500/15 border-indigo-500/50 text-slate-100 ring-1 ring-indigo-500/30'
                        : isLight
                        ? 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                        : 'bg-slate-800/40 hover:bg-slate-800 border-slate-800 text-slate-200'
                    } ${densityMode !== 'ALL' && !matchesDensity ? 'opacity-40 hover:opacity-100' : ''}`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2 min-w-0">
                        <span className="font-mono text-[11px] font-bold text-slate-400 w-4">
                          #{i + 1}
                        </span>
                        <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                          {c.name}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
                          [{c.iso2}]
                        </span>
                      </div>

                      <div className="flex items-center space-x-1.5 shrink-0">
                        <span className={`text-[9px] font-mono px-1 py-0.2 rounded font-semibold ${
                          c.totalIncidents >= 2
                            ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                        }`}>
                          {c.totalIncidents >= 2 ? 'High' : 'Low'}
                        </span>
                        <span className="font-mono font-black text-rose-500">
                          {c.totalIncidents}
                        </span>
                        <span className="text-[10px] text-slate-400">threats</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCountryCode(c.iso2);
                            handleFocusCluster(c.lat, c.lon, 3.4);
                          }}
                          className="p-1 rounded text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 cursor-pointer ml-1"
                          title={`Zoom into ${c.name} cluster`}
                          aria-label={`Zoom into ${c.name} cluster`}
                        >
                          <Crosshair className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-2 h-1.5 w-full bg-slate-200 dark:bg-slate-700/60 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          c.criticalCount > 0 ? 'bg-rose-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                      <span className="truncate max-w-[150px]">ASN: {c.topAsn}</span>
                      <span>Avg Risk: <strong className="text-rose-400 font-mono">{c.averageRiskScore}</strong></span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Surveillance Notice */}
            <div className="mt-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200 space-y-1">
              <div className="flex items-center space-x-1.5 font-bold text-amber-400">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Bulletproof Host Surveillance</span>
              </div>
              <p className="text-[11px] text-amber-300/90 leading-relaxed">
                Autonomous threat telemetry maps verified rogue registrar hubs and bulletproof hosting networks impersonating enterprise brand assets.
              </p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Data: RFC 6962 CT & IP2Location</span>
            {selectedCountryCode && (
              <button
                onClick={() => setSelectedCountryCode(null)}
                className="font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Filtered Incident Records Table from Selected Geographic Jurisdiction */}
      {selectedCountryCode && (
        <div className={`p-4 sm:p-5 rounded-2xl border transition-all ${
          isLight
            ? 'bg-white border-slate-200 text-slate-900'
            : 'bg-slate-900/90 border-slate-800 text-slate-100'
        }`}>
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center space-x-2">
              <MapPin className="w-4 h-4 text-indigo-400" />
              <h4 className="text-xs font-bold uppercase tracking-wider">
                Threat Dossiers Originating in {COUNTRY_NAMES[selectedCountryCode] || selectedCountryCode}
              </h4>
            </div>
            <div className="flex items-center space-x-2">
              <button
                id="threat-map-dossiers-show-timeline-btn"
                onClick={() => setShowThreatTimeline(true)}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center space-x-1.5 cursor-pointer transition shadow-xs"
                title="Open Threat Timeline side panel for this region"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Show Threat Timeline</span>
              </button>
              <span className="text-xs font-mono text-slate-400">
                {displayFindings.length} Active Records
              </span>
            </div>
          </div>

          {displayFindings.length > 0 ? (
            <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-800/80">
              {displayFindings.map(item => (
                <div
                  key={item.id}
                  onClick={() => onSelectFinding?.(item)}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-800/30 px-2 rounded-lg transition cursor-pointer"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center space-x-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-rose-400 truncate">
                        {item.targetDomain}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-slate-800 text-slate-300 border border-slate-700">
                        {item.findingType}
                      </span>
                      {item.domainIntel?.emailSecurity?.hasMx && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                          <Mail className="w-2.5 h-2.5" />
                          Active MX Relay
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center space-x-3">
                      <span>Registrar: <strong className="text-slate-300 font-medium">{item.domainIntel?.registrar || 'Porkbun LLC'}</strong></span>
                      <span>ASN: <strong className="text-slate-300 font-medium">{item.domainIntel?.asn || 'AS13335'}</strong></span>
                      <span>Discovered: {new Date(item.firstSeen).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 shrink-0">
                    <div className="text-right">
                      <span className="text-xs font-mono font-bold text-rose-400">
                        {item.riskScore?.totalScore || 85}/100
                      </span>
                      <span className="block text-[9px] text-slate-400 uppercase font-semibold">Risk Score</span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectFinding?.(item);
                      }}
                      className="p-1.5 rounded-lg border text-indigo-400 hover:bg-indigo-950/60 border-indigo-800 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-6 text-center text-xs text-slate-500 italic">
              No threat findings originating from {COUNTRY_NAMES[selectedCountryCode] || selectedCountryCode} under current severity filter.
            </div>
          )}
        </div>
      )}

      {/* Historical Threat Timeline Side Panel for Normal Mode */}
      <BrandGuardThreatTimelinePanel
        isOpen={showThreatTimeline}
        onClose={() => setShowThreatTimeline(false)}
        selectedCountryCode={selectedCountryCode}
        onSelectCountryCode={(code) => setSelectedCountryCode(code)}
        findings={findings}
        isLight={isLight}
        onSelectFinding={onSelectFinding}
        protectedHqName={protectedHqLocation.name}
      />
    </div>
  );
};
