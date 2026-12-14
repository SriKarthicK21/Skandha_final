// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS (ZTNA) COMMAND CENTER
// Path: src/components/ztna/ZtnaCommandCenter.tsx
//
// Aligned with NIST SP 800-207, CISA ZTMM v2.0, ISO/IEC 27001:2022, SOC 2 Type II
// Multi-tenant, full-featured Policy Decision Point (PDP) & Governance Console.
// ============================================================================

import React, { useState, useEffect, useMemo } from 'react';
import { ZtnaPolicyLifecyclePanel, displayStage } from './ZtnaPolicyLifecyclePanel';
import { ZtnaDecisionIntelligence } from './ZtnaDecisionIntelligence';
import { ListTree } from 'lucide-react';
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  Lock,
  Unlock,
  Key,
  Laptop,
  Server,
  Network,
  Users,
  Activity,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Search,
  Filter,
  Download,
  ExternalLink,
  ChevronRight,
  Terminal,
  Cpu,
  Layers,
  FileCheck,
  Send,
  Zap,
  Globe,
  Radio,
  Eye,
  Sliders,
  Check,
  X,
  AlertCircle
} from 'lucide-react';
import { useGRC } from '../../context/GRCContext';
import {
  ZtnaApplication,
  ZtnaConnector,
  ZtnaIdentityLink,
  DevicePostureRecord,
  ZtnaPolicy,
  ZtnaSession,
  ZtnaAccessRequest,
  ZtnaAccessDecision,
  ZtnaSecurityEvent,
  ZtnaProviderCapabilityManifest,
  ZtnaOverviewKpis,
} from '../../types/ztnaTypes';

export type ZtnaTabId =
  | 'overview'
  | 'access_intel'
  | 'decision_intel'
  | 'identity_trust'
  | 'device_trust'
  | 'applications'
  | 'policy_engine'
  | 'sessions'
  | 'connectors'
  | 'third_party_jit'
  | 'network_intel'
  | 'threat_risk'
  | 'compliance'
  | 'integrations'
  | 'audit_history';

interface ZtnaCommandCenterProps {
  initialTab?: string;
}

/** Session token issued by SKANDA login (same lookup as other modules). Never a placeholder. */
function getAuthToken(): string {
  try {
    return (
      localStorage.getItem('grc_portal_state_v1_session_token') ||
      localStorage.getItem('skanda_auth_token') ||
      sessionStorage.getItem('skanda_auth_token') ||
      ''
    );
  } catch {
    return '';
  }
}

/**
 * Authorization headers. With a real token the tenant comes from its verified claims, so no
 * tenant header is sent. Without a token, only the server's non-production dev bypass can
 * authenticate the request; in production the API returns 401 and the UI shows the error state.
 */
function authHeaders(token: string, tenantId?: string): Record<string, string> {
  if (token) return { Authorization: `Bearer ${token}` };
  return { 'x-skanda-dev-test': 'true', ...(tenantId ? { 'x-tenant-id': tenantId } : {}) };
}

/** Status → colour tone. Colour is always paired with the status text (never colour alone). */
function toneFor(status?: string): string {
  const good = ['ENFORCEMENT_CONFIRMED', 'FULLY_PROTECTED', 'ONLINE', 'LOW', 'GOOD', 'ALLOW', 'COMPLIANT', 'PUBLISHED', 'ENFORCE'];
  const bad = ['ENFORCEMENT_FAILED', 'OFFLINE', 'REVOKED', 'HIGH', 'CRITICAL', 'BAD', 'DENY', 'QUARANTINED'];
  const warn = ['ENFORCEMENT_REQUESTED', 'ENFORCEMENT_UNSUPPORTED', 'DEGRADED', 'PENDING_ENROLLMENT', 'MEDIUM', 'UNVERIFIED', 'STEP_UP_AUTHENTICATION', 'ALLOW_RESTRICTED', 'NOT_ENFORCED', 'MONITORING_ONLY', 'NON_COMPLIANT', 'STALE_TELEMETRY', 'MONITOR', 'SIMULATE'];
  if (status && good.includes(status)) return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
  if (status && bad.includes(status)) return 'bg-rose-500/10 text-rose-300 border-rose-500/30';
  if (status && warn.includes(status)) return 'bg-amber-500/10 text-amber-300 border-amber-500/30';
  return 'bg-slate-700/40 text-[#e2e8f0] border-slate-600';
}

/** Accessible empty state (no decorative data). */
function EmptyState({ message }: { message: string }) {
  return (
    <div role="status" className="p-4 rounded-lg border border-dashed border-slate-700 text-xs text-[#cbd5e1] bg-slate-900/40">
      {message}
    </div>
  );
}

export const ZtnaCommandCenter: React.FC<ZtnaCommandCenterProps> = ({ initialTab = 'overview' }) => {
  const { currentTenant, currentUser } = useGRC();
  const [activeTab, setActiveTab] = useState<ZtnaTabId>((initialTab as ZtnaTabId) || 'overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<string>(new Date().toLocaleTimeString());
  const [moduleState, setModuleState] = useState<'UNKNOWN' | 'ENABLED' | 'DISABLED' | 'ERROR'>('UNKNOWN');
  const [lastRefreshedAtMs, setLastRefreshedAtMs] = useState<number | null>(null);

  // Data States
  const [kpis, setKpis] = useState<ZtnaOverviewKpis>({
    protectedApplications: 0,
    activeSessions: 0,
    activeUsers: 0,
    verifiedDevices: 0,
    untrustedDevices: 0,
    accessRequests24h: 0,
    grantedRequests24h: 0,
    deniedRequests24h: 0,
    highRiskAttempts24h: 0,
    activeSecurityIncidents: null,
    connectedGateways: 0,
    policyViolations24h: 0,
    p95EvaluationLatencyMs: null,
  });

  const [applications, setApplications] = useState<ZtnaApplication[]>([]);
  const [connectors, setConnectors] = useState<ZtnaConnector[]>([]);
  const [identities, setIdentities] = useState<ZtnaIdentityLink[]>([]);
  const [devices, setDevices] = useState<DevicePostureRecord[]>([]);
  const [policies, setPolicies] = useState<ZtnaPolicy[]>([]);
  const [sessions, setSessions] = useState<ZtnaSession[]>([]);
  const [accessRequests, setAccessRequests] = useState<ZtnaAccessRequest[]>([]);
  const [decisions, setDecisions] = useState<ZtnaAccessDecision[]>([]);
  const [securityEvents, setSecurityEvents] = useState<ZtnaSecurityEvent[]>([]);
  const [manifests, setManifests] = useState<ZtnaProviderCapabilityManifest[]>([]);
  const [complianceSummary, setComplianceSummary] = useState<any[]>([]);
  const [sloReport, setSloReport] = useState<{ computedAt: string; windowHours: number; metrics: Array<{ metric: string; providerType: string; samples: number; p50Ms: number | null; p95Ms: number | null; targetP95Ms: number; status: string }> } | null>(null);

  // Simulation & Modal States
  const [showSimModal, setShowSimModal] = useState(false);
  const [showKillSwitchModal, setShowKillSwitchModal] = useState(false);
  const [showJitModal, setShowJitModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [selectedSession, setSelectedSession] = useState<ZtnaSession | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Simulation Form
  const [simUserId, setSimUserId] = useState('');
  const [simAppId, setSimAppId] = useState('');
  const [simDeviceId, setSimDeviceId] = useState('');
  const [simSourceIp, setSimSourceIp] = useState('');
  const [simCountry, setSimCountry] = useState('');
  const [simResult, setSimResult] = useState<any>(null);

  // JIT Form
  const [jitApplicantEmail, setJitApplicantEmail] = useState('');
  const [jitTargetAppId, setJitTargetAppId] = useState('');
  const [jitDuration, setJitDuration] = useState(4);
  const [jitJustification, setJitJustification] = useState('');

  // Connector Form
  const [connectorName, setConnectorName] = useState('');
  const [connectorLocation, setConnectorLocation] = useState('');
  const [connectorIp, setConnectorIp] = useState('');

  // Load All Data from API
  const fetchData = async () => {
    setIsLoading(true);
    try {
      const token = getAuthToken();
      const headers = {
        'Content-Type': 'application/json',
        ...authHeaders(token, currentTenant?.id),
      };

      // Overview
      const ovRes = await fetch('/api/v1/ztna/overview', { headers });
      if (ovRes.ok) {
        const json = await ovRes.json();
        if (json.data?.kpis) setKpis(json.data.kpis);
        setModuleState('ENABLED');
      } else {
        let code = '';
        try { code = (await ovRes.json())?.code || ''; } catch { /* ignore */ }
        setModuleState(code === 'ZTNA_FEATURE_DISABLED' ? 'DISABLED' : 'ERROR');
      }

      // Apps
      const appRes = await fetch('/api/v1/ztna/applications', { headers });
      if (appRes.ok) {
        const json = await appRes.json();
        setApplications(json.data || []);
        if (json.data && json.data.length > 0 && !simAppId) {
          setSimAppId(json.data[0].id);
        }
      }

      // Connectors
      const connRes = await fetch('/api/v1/ztna/connectors', { headers });
      if (connRes.ok) {
        const json = await connRes.json();
        setConnectors(json.data || []);
      }

      // Identities
      const idRes = await fetch('/api/v1/ztna/identities', { headers });
      if (idRes.ok) {
        const json = await idRes.json();
        setIdentities(json.data || []);
      }

      // Devices
      const devRes = await fetch('/api/v1/ztna/devices', { headers });
      if (devRes.ok) {
        const json = await devRes.json();
        setDevices(json.data || []);
      }

      // Policies
      const polRes = await fetch('/api/v1/ztna/policies', { headers });
      if (polRes.ok) {
        const json = await polRes.json();
        setPolicies(json.data || []);
      }

      // Sessions
      const sessRes = await fetch('/api/v1/ztna/sessions', { headers });
      if (sessRes.ok) {
        const json = await sessRes.json();
        setSessions(json.data || []);
      }

      // JIT Requests
      const reqRes = await fetch('/api/v1/ztna/access-requests', { headers });
      if (reqRes.ok) {
        const json = await reqRes.json();
        setAccessRequests(json.data || []);
      }

      // Decisions
      const decRes = await fetch('/api/v1/ztna/decisions', { headers });
      if (decRes.ok) {
        const json = await decRes.json();
        setDecisions(json.data || []);
      }

      // Security Events
      const evtRes = await fetch('/api/v1/ztna/events', { headers });
      if (evtRes.ok) {
        const json = await evtRes.json();
        setSecurityEvents(json.data || []);
      }

      // Manifests
      const manRes = await fetch('/api/v1/ztna/providers/manifests', { headers });
      if (manRes.ok) {
        const json = await manRes.json();
        setManifests(json.data || []);
      }

      // Compliance
      const compRes = await fetch('/api/v1/ztna/compliance', { headers });
      if (compRes.ok) {
        const json = await compRes.json();
        setComplianceSummary(json.data || []);
      }

      // Measured SLOs (P0 item 5)
      const sloRes = await fetch('/api/v1/ztna/slo', { headers });
      setSloReport(sloRes.ok ? (await sloRes.json()).data || null : null);

      setLastRefreshed(new Date().toLocaleTimeString());
      setLastRefreshedAtMs(Date.now());
    } catch (err: any) {
      console.error('Failed to load ZTNA data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentTenant?.id]);

  const showToast = (msg: string) => {
    setActionMessage(msg);
    setTimeout(() => setActionMessage(null), 6000);
  };

  /** Explains an API failure using the server's machine-readable code (never claims success). */
  const toastApiFailure = async (res: Response, action: string) => {
    let code = '';
    let message = '';
    try {
      const json = await res.json();
      code = json?.code || '';
      message = json?.error || '';
    } catch { /* non-JSON body */ }
    const hints: Record<string, string> = {
      STEP_UP_REQUIRED: 'recent MFA (step-up) is required — re-authenticate with MFA and retry',
      PERMISSION_DENIED: 'you do not have the required ZTNA permission',
      ZTNA_FEATURE_DISABLED: 'ZTNA is not enabled for this tenant',
      SOD_VIOLATION: 'separation of duties prevents this action for your account',
      INVALID_STATE: 'the record is not in a state that allows this action',
      PERSISTENCE_UNAVAILABLE: 'durable storage is unavailable; nothing was changed',
    };
    showToast(`${action} failed: ${hints[code] || message || `HTTP ${res.status}`}`);
  };

  /** Human-readable, non-colour-only enforcement outcome. */
  const enforcementLabel = (status?: string) => ({
    ENFORCEMENT_CONFIRMED: 'CONFIRMED by provider',
    ENFORCEMENT_REQUESTED: 'REQUESTED – awaiting provider confirmation',
    ENFORCEMENT_FAILED: 'FAILED – session still active',
    ENFORCEMENT_UNSUPPORTED: 'UNSUPPORTED – provider integration not available; session still active',
    NOT_REQUESTED: 'NOT REQUESTED',
  } as Record<string, string>)[status || ''] || (status || 'UNKNOWN');

  // ── Actions ──────────────────────────────────────────────────────────────
  const handleTerminateSession = async (sessionId: string) => {
    try {
      const token = getAuthToken();
      const res = await fetch(`/api/v1/ztna/sessions/${sessionId}/terminate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(token, currentTenant?.id),
        },
        body: JSON.stringify({ reason: 'Terminated from ZTNA Command Center' }),
      });
      if (res.ok) {
        const json = await res.json();
        showToast(`Session termination: ${enforcementLabel(json.data?.enforcement?.status)}.`);
        fetchData();
        setSelectedSession(null);
      } else {
        await toastApiFailure(res, 'Session termination');
      }
    } catch {
      showToast('Error terminating session');
    }
  };

  const handleChallengeMfa = async (sessionId: string) => {
    try {
      const token = getAuthToken();
      const res = await fetch(`/api/v1/ztna/sessions/${sessionId}/challenge-mfa`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(token, currentTenant?.id),
        },
      });
      if (res.ok) {
        const json = await res.json();
        showToast(`Re-authentication challenge: ${enforcementLabel(json.data?.enforcement?.status)}.`);
        fetchData();
      } else {
        await toastApiFailure(res, 'Re-authentication challenge');
      }
    } catch {
      showToast('Error initiating MFA challenge');
    }
  };

  const handleEmergencyKillSwitch = async () => {
    try {
      const token = getAuthToken();
      const res = await fetch('/api/v1/ztna/sessions/emergency-disconnect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(token, currentTenant?.id),
        },
        body: JSON.stringify({
          allTenant: true,
          reason: 'Emergency Kill Switch Triggered by Administrator',
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const d = json.data || {};
        showToast(`Emergency disconnect: ${d.targetedSessions ?? 0} targeted — ${d.confirmed ?? 0} confirmed, ${d.requested ?? 0} pending, ${d.failed ?? 0} failed, ${d.unsupported ?? 0} unsupported.`);
        setShowKillSwitchModal(false);
        fetchData();
      } else {
        await toastApiFailure(res, 'Emergency disconnect');
      }
    } catch {
      showToast('Failed to trigger emergency kill switch');
    }
  };

  const handleSimulate = async () => {
    try {
      const token = getAuthToken();
      const res = await fetch('/api/v1/ztna/simulate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(token, currentTenant?.id),
        },
        body: JSON.stringify({
          userId: simUserId,
          applicationId: simAppId,
          deviceId: simDeviceId,
          sourceIp: simSourceIp,
          country: simCountry,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setSimResult(json.data);
      } else {
        await toastApiFailure(res, 'Simulation');
      }
    } catch {
      showToast('Simulation failed');
    }
  };

  const handleJitSubmit = async () => {
    try {
      const token = getAuthToken();
      const res = await fetch('/api/v1/ztna/access-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(token, currentTenant?.id),
        },
        // The applicant is always the authenticated user (enforced server-side).
        body: JSON.stringify({
          applicantType: 'VENDOR',
          sponsorEmail: jitApplicantEmail || undefined,
          targetApplicationId: jitTargetAppId || applications[0]?.id,
          justification: jitJustification,
          requestedDurationHours: jitDuration,
        }),
      });
      if (res.ok) {
        showToast('JIT access request submitted; awaiting sponsor approval.');
        setShowJitModal(false);
        setJitApplicantEmail('');
        setJitJustification('');
        fetchData();
      } else {
        await toastApiFailure(res, 'JIT request');
      }
    } catch {
      showToast('Failed to submit JIT request');
    }
  };

  const handleApproveSponsor = async (reqId: string) => {
    try {
      const token = getAuthToken();
      const res = await fetch(`/api/v1/ztna/access-requests/${reqId}/approve-sponsor`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(token, currentTenant?.id),
        },
      });
      if (res.ok) {
        showToast('Sponsor approval recorded; awaiting independent security approval.');
        fetchData();
      } else {
        await toastApiFailure(res, 'Sponsor approval');
      }
    } catch {
      showToast('Error approving sponsor vouch');
    }
  };

  const handleApproveSecurity = async (reqId: string) => {
    try {
      const token = getAuthToken();
      const res = await fetch(`/api/v1/ztna/access-requests/${reqId}/approve-security`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(token, currentTenant?.id),
        },
      });
      if (res.ok) {
        showToast('JIT access approved in SKANDA. Provider provisioning is NOT available (no provider integration) — grant is not enforced at a PEP.');
        fetchData();
      } else {
        await toastApiFailure(res, 'Security approval');
      }
    } catch {
      showToast('Error approving security authorization');
    }
  };

  const handleEnrollConnector = async () => {
    try {
      const token = getAuthToken();
      const res = await fetch('/api/v1/ztna/connectors/enroll', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(token, currentTenant?.id),
        },
        body: JSON.stringify({
          name: connectorName,
          deploymentLocation: connectorLocation,
          hostPlatform: 'LINUX_CONTAINER',
        }),
      });
      if (res.ok) {
        showToast('Enrollment token issued. Connector stays PENDING_ENROLLMENT until it reports a heartbeat.');
        setShowEnrollModal(false);
        setConnectorName('');
        fetchData();
      } else {
        await toastApiFailure(res, 'Connector enrollment');
      }
    } catch {
      showToast('Error enrolling connector');
    }
  };

  const handleExportAuditPack = async (framework: string) => {
    try {
      const token = getAuthToken();
      const res = await fetch('/api/v1/ztna/compliance/export-pack', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(token, currentTenant?.id),
        },
        body: JSON.stringify({ framework }),
      });
      if (res.ok) {
        const json = await res.json();
        showToast(`Evidence snapshot generated (SHA-256 digest ${json.data?.integritySha256?.substring(0, 16)}…). Not a compliance attestation.`);
      } else {
        await toastApiFailure(res, 'Evidence export');
      }
    } catch {
      showToast('Export failed');
    }
  };

  // ── Tab Navigation Config ─────────────────────────────────────────────────
  const tabs = [
    { id: 'overview', label: 'Command Center', icon: LayoutDashboardIcon },
    { id: 'access_intel', label: 'Access Intelligence', icon: Activity },
    { id: 'decision_intel', label: 'Decision Intelligence', icon: ListTree },
    { id: 'identity_trust', label: 'Identity Trust', icon: Users },
    { id: 'device_trust', label: 'Device Trust', icon: Laptop },
    { id: 'applications', label: 'Private Apps', icon: Server },
    { id: 'policy_engine', label: 'Policy Engine', icon: Sliders },
    { id: 'sessions', label: 'Active Sessions', icon: Radio },
    { id: 'connectors', label: 'Gateways & Edges', icon: Network },
    { id: 'third_party_jit', label: 'Third-Party & JIT', icon: Key },
    { id: 'network_intel', label: 'Network Intelligence', icon: Globe },
    { id: 'threat_risk', label: 'Threat & Risk', icon: ShieldAlert },
    { id: 'compliance', label: 'Compliance & Audit', icon: FileCheck },
    { id: 'integrations', label: 'PEP Providers', icon: Zap },
    { id: 'audit_history', label: 'Audit History', icon: Terminal },
  ];

  function LayoutDashboardIcon(props: any) {
    return <Layers {...props} />;
  }

  return (
    <div data-theme-surface="dark" className="dark-surface min-h-screen bg-[#080E1B] text-[#f1f5f9] p-4 md:p-6 space-y-6">
      {/* Module state: not-enabled / error banners (no decorative data is shown in these states) */}
      {isLoading && moduleState === 'UNKNOWN' && (
        <div role="status" aria-live="polite" className="p-3 rounded-xl border border-slate-700 bg-slate-900/60 text-[#cbd5e1] text-sm">
          Loading ZTNA data…
        </div>
      )}
      {moduleState === 'DISABLED' && (
        <div role="status" className="p-4 rounded-xl border border-amber-700 bg-amber-950/40 text-amber-200 text-sm">
          <strong>ZTNA is not enabled for this tenant.</strong> All ZTNA capabilities are off by default. An integration
          administrator can enable them under feature flags (step-up MFA required). Figures below show no data until then.
        </div>
      )}
      {moduleState === 'ERROR' && (
        <div role="alert" className="p-4 rounded-xl border border-rose-700 bg-rose-950/40 text-rose-200 text-sm">
          <strong>ZTNA data could not be loaded.</strong> Check your permissions and the API status; figures below are not current.
        </div>
      )}
      {/* Toast Notification */}
      {actionMessage && (
        <div className="fixed top-5 right-5 z-50 bg-violet-600/90 text-slate-50 px-4 py-3 rounded-lg shadow-2xl border border-violet-400 backdrop-blur-md flex items-center space-x-3 text-sm animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-300" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* Top Banner & Control Plane Bar */}
      <div className="bg-[#101827] border border-[#1E2B40] rounded-xl p-5 shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-violet-600/5 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-lg bg-violet-600/20 border border-violet-500/40 flex items-center justify-center text-violet-400">
                <Network className="w-5 h-5" />
              </div>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-50">
                SKANDA Zero Trust Network Access (ZTNA)
              </h1>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1 border ${moduleState === 'ENABLED' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-amber-500/10 text-amber-300 border-amber-500/30'}`}>
                <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full ${moduleState === 'ENABLED' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                {moduleState === 'ENABLED' ? 'PDP ACTIVE (deny by default)' : moduleState === 'DISABLED' ? 'MODULE NOT ENABLED' : 'STATUS UNKNOWN'}
              </span>
            </div>
            <p className="text-xs text-slate-400 flex items-center gap-2">
              <span>Tenant: <strong className="text-[#e2e8f0]">{currentTenant?.name || 'SKANDA Global Operations'}</strong></span>
              <span>•</span>
              <span>p95 Evaluation Latency (24h): <strong className="text-emerald-400">{kpis.p95EvaluationLatencyMs === null ? 'No data' : `${kpis.p95EvaluationLatencyMs}ms`}</strong></span>
              <span>•</span>
              <span>Decision model: <strong className="text-violet-400">deny by default · most restrictive wins</strong></span>
              <span>•</span>
              <span>Last Sync: {lastRefreshed}{lastRefreshedAtMs && Date.now() - lastRefreshedAtMs > 5 * 60 * 1000 ? ' (STALE — refresh)' : ''}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setShowSimModal(true)}
              className="px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-slate-50 text-xs font-medium transition flex items-center gap-1.5 shadow-md shadow-violet-900/30"
            >
              <Zap className="w-4 h-4" />
              What-If Simulator
            </button>

            <button
              onClick={() => setShowJitModal(true)}
              className="px-3.5 py-2 rounded-lg bg-[#1E2B40] hover:bg-slate-700 text-[#e2e8f0] text-xs font-medium border border-slate-700 transition flex items-center gap-1.5"
            >
              <Key className="w-4 h-4 text-amber-400" />
              Request JIT Access
            </button>

            <button
              onClick={() => setShowKillSwitchModal(true)}
              className="px-3.5 py-2 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 text-xs font-medium border border-rose-800/60 transition flex items-center gap-1.5"
            >
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              Emergency Kill Switch
            </button>

            <button
              onClick={fetchData}
              disabled={isLoading}
              className="p-2 rounded-lg bg-[#1E2B40] hover:bg-slate-700 text-[#cbd5e1] text-xs border border-slate-700 transition"
              title="Refresh Telemetry"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Regulatory Scope Pill Badges */}
        <div className="mt-4 pt-3 border-t border-[#1E2B40]/80 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="font-semibold text-[#cbd5e1]">Reference frameworks (design alignment, not a compliance claim):</span>
          <span className="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700 text-[#cbd5e1]">NIST SP 800-207</span>
          <span className="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700 text-[#cbd5e1]">CISA ZTMM v2.0</span>
          <span className="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700 text-[#cbd5e1]">ISO 27001 (A.5.15, A.8.20, A.8.24)</span>
          <span className="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700 text-[#cbd5e1]">SOC 2 (CC6.1, CC6.6)</span>
          <span className="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700 text-[#cbd5e1]">PCI DSS v4.0.1 (Req 7/8/10)</span>
          <span className="px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700 text-[#cbd5e1]">DPDP Act 2023 §8</span>
        </div>
      </div>

      {/* Navigation Sub-Tabs Bar */}
      <div className="flex overflow-x-auto no-scrollbar gap-1.5 bg-[#101827] border border-[#1E2B40] p-1.5 rounded-xl shadow-inner">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as ZtnaTabId)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150 ${
                isActive
                  ? 'bg-violet-600 text-slate-50 shadow-md shadow-violet-900/40 font-semibold'
                  : 'text-slate-400 hover:text-[#e2e8f0] hover:bg-[#1E2B40]/60'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-slate-50' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT RENDERING */}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 1. OVERVIEW VIEW */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Measured latency SLOs — computed from recorded timestamps only */}
          <section aria-labelledby="ztna-slo-heading" className="bg-[#101827] border border-[#1E2B40] p-4 rounded-xl">
            <div className="flex items-center justify-between mb-2">
              <h2 id="ztna-slo-heading" className="text-sm font-semibold text-[#e2e8f0]">Measured latency SLOs (last {sloReport?.windowHours ?? 24}h)</h2>
              <span className="text-xs text-slate-400">{sloReport ? `Computed ${new Date(sloReport.computedAt).toLocaleString()}` : 'No data'}</span>
            </div>
            {!sloReport || sloReport.metrics.every(m => m.samples === 0) ? (
              <p className="text-xs text-slate-400">No data: no decisions or event-driven enforcement recorded in this window. Targets are proposed and pending sign-off.</p>
            ) : (
              <table className="w-full text-xs">
                <caption className="sr-only">Latency percentiles per metric and provider</caption>
                <thead>
                  <tr className="text-slate-400 text-left">
                    <th scope="col" className="py-1 pr-2">Metric</th><th scope="col" className="py-1 pr-2">Provider</th>
                    <th scope="col" className="py-1 pr-2 text-right">Samples</th><th scope="col" className="py-1 pr-2 text-right">p50</th>
                    <th scope="col" className="py-1 pr-2 text-right">p95</th><th scope="col" className="py-1 pr-2 text-right">Target p95</th>
                    <th scope="col" className="py-1">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sloReport.metrics.map(m => (
                    <tr key={`${m.metric}-${m.providerType}`} className="border-t border-slate-800 text-[#e2e8f0]">
                      <td className="py-1 pr-2">{m.metric}</td><td className="py-1 pr-2">{m.providerType}</td>
                      <td className="py-1 pr-2 text-right">{m.samples}</td>
                      <td className="py-1 pr-2 text-right">{m.p50Ms === null ? '—' : `${m.p50Ms} ms`}</td>
                      <td className="py-1 pr-2 text-right">{m.p95Ms === null ? '—' : `${m.p95Ms} ms`}</td>
                      <td className="py-1 pr-2 text-right">{m.targetP95Ms} ms</td>
                      <td className="py-1">{m.status === 'MET' ? 'MET' : m.status === 'BREACHED' ? 'BREACHED' : 'NO DATA'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
          {/* 12 Key Performance Indicator Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            <div className="bg-[#101827] border border-[#1E2B40] p-4 rounded-xl">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Protected Apps</span>
              <div className="text-2xl font-bold text-slate-50 mt-1">{kpis.protectedApplications}</div>
              <span className="text-xs text-emerald-400 flex items-center gap-1 mt-1">
                <CheckCircle2 className="w-3 h-3" /> {applications.filter(a => a.enforcementStatus === 'FULLY_PROTECTED').length} with verified enforcement
              </span>
            </div>

            <div className="bg-[#101827] border border-[#1E2B40] p-4 rounded-xl">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Active Sessions</span>
              <div className="text-2xl font-bold text-slate-50 mt-1">{kpis.activeSessions}</div>
              <span className="text-xs text-violet-400 flex items-center gap-1 mt-1">
                <Radio className="w-3 h-3" /> CAE {moduleState === 'ENABLED' ? 'per tenant flag' : 'not enabled'}
              </span>
            </div>

            <div className="bg-[#101827] border border-[#1E2B40] p-4 rounded-xl">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Active Users</span>
              <div className="text-2xl font-bold text-slate-50 mt-1">{kpis.activeUsers}</div>
              <span className="text-xs text-emerald-400 flex items-center gap-1 mt-1">
                <ShieldCheck className="w-3 h-3" /> {identities.filter(i => i.mfaEnrolled).length}/{identities.length} identities MFA-enrolled
              </span>
            </div>

            <div className="bg-[#101827] border border-[#1E2B40] p-4 rounded-xl">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Verified Devices</span>
              <div className="text-2xl font-bold text-emerald-400 mt-1">{kpis.verifiedDevices}</div>
              <span className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                <Laptop className="w-3 h-3" /> Compliant &amp; fresh telemetry
              </span>
            </div>

            <div className="bg-[#101827] border border-[#1E2B40] p-4 rounded-xl">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Untrusted Devices</span>
              <div className="text-2xl font-bold text-amber-400 mt-1">{kpis.untrustedDevices}</div>
              <span className="text-xs text-amber-400 flex items-center gap-1 mt-1">
                <AlertCircle className="w-3 h-3" /> Not compliant, stale or unverified
              </span>
            </div>

            <div className="bg-[#101827] border border-[#1E2B40] p-4 rounded-xl">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Connected Edges</span>
              <div className="text-2xl font-bold text-slate-50 mt-1">{kpis.connectedGateways}</div>
              <span className="text-xs text-emerald-400 flex items-center gap-1 mt-1">
                <Network className="w-3 h-3" /> Heartbeat in last 5 min
              </span>
            </div>

            <div className="bg-[#101827] border border-[#1E2B40] p-4 rounded-xl">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Requests (24h)</span>
              <div className="text-2xl font-bold text-slate-50 mt-1">{kpis.accessRequests24h}</div>
              <span className="text-xs text-slate-400 mt-1 block">JIT requests submitted</span>
            </div>

            <div className="bg-[#101827] border border-[#1E2B40] p-4 rounded-xl">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Granted (24h)</span>
              <div className="text-2xl font-bold text-emerald-400 mt-1">{kpis.grantedRequests24h}</div>
              <span className="text-xs text-emerald-400 mt-1 block">JIT approved in SKANDA</span>
            </div>

            <div className="bg-[#101827] border border-[#1E2B40] p-4 rounded-xl">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Denied (24h)</span>
              <div className="text-2xl font-bold text-rose-400 mt-1">{kpis.deniedRequests24h}</div>
              <span className="text-xs text-rose-400 mt-1 block">JIT requests rejected</span>
            </div>

            <div className="bg-[#101827] border border-[#1E2B40] p-4 rounded-xl">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">High Risk Attempts</span>
              <div className="text-2xl font-bold text-emerald-400 mt-1">{kpis.highRiskAttempts24h}</div>
              <span className="text-xs text-slate-400 mt-1 block">HIGH/CRITICAL events (24h)</span>
            </div>

            <div className="bg-[#101827] border border-[#1E2B40] p-4 rounded-xl">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Policy Violations</span>
              <div className="text-2xl font-bold text-amber-400 mt-1">{kpis.policyViolations24h}</div>
              <span className="text-xs text-amber-400 mt-1 block">DENY decisions (24h)</span>
            </div>

            <div className="bg-[#101827] border border-[#1E2B40] p-4 rounded-xl">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">p95 Latency</span>
              <div className={`text-2xl font-bold mt-1 ${kpis.p95EvaluationLatencyMs === null ? 'text-slate-400' : 'text-emerald-400'}`}>{kpis.p95EvaluationLatencyMs === null ? 'No data' : `${kpis.p95EvaluationLatencyMs}ms`}</div>
              <span className="text-xs text-slate-400 mt-1 block">PDP evaluation, proposed target 25 ms</span>
            </div>
          </div>

          {/* Architecture Flow Banner */}
          <div className="bg-[#101827] border border-[#1E2B40] p-5 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-50 flex items-center gap-2">
                <Layers className="w-4 h-4 text-violet-400" />
                NIST SP 800-207 Zero Trust Architecture (Control Plane vs Data Plane)
              </h2>
              <span className="text-xs text-slate-400">Deterministic Policy Decision Point</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#080E1B] border border-slate-800">
                <div className="font-semibold text-violet-300 flex items-center gap-1.5 mb-1">
                  <Users className="w-3.5 h-3.5" /> 1. Subject Signals
                </div>
                <p className="text-slate-400 text-xs">
                  Identity links (Entra/Okta), MFA attestation, continuous identity risk scoring, device health posture.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-[#080E1B] border border-violet-800/40 relative">
                <div className="font-semibold text-violet-400 flex items-center gap-1.5 mb-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-violet-400" /> 2. SKANDA Policy Engine
                </div>
                <p className="text-slate-400 text-xs">
                  NIST SP 800-207 PDP evaluates rules with DENY_OVERRIDES. Returns Allow, Deny, Step-Up MFA, or Remediation.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-[#080E1B] border border-slate-800">
                <div className="font-semibold text-emerald-400 flex items-center gap-1.5 mb-1">
                  <Network className="w-3.5 h-3.5" /> 3. Policy Enforcement Points (provider integration required)
                </div>
                <p className="text-slate-400 text-xs">
                  Enforcement happens only in a connected provider or hardened connector. No provider integration is connected yet, so SKANDA decisions are not enforced.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-[#080E1B] border border-slate-800">
                <div className="font-semibold text-[#cbd5e1] flex items-center gap-1.5 mb-1">
                  <Server className="w-3.5 h-3.5" /> 4. Protected Workloads
                </div>
                <p className="text-slate-400 text-xs">
                  Architecture target: applications reachable only through a ZTNA path. Exposure is not measured by SKANDA (no network scanning from core services).
                </p>
              </div>
            </div>
          </div>

          {/* Dual Panel: Active Sessions + Live Security Events */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Live Active Sessions */}
            <div className="bg-[#101827] border border-[#1E2B40] rounded-xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-50 flex items-center gap-2">
                  <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
                  Sessions reported ACTIVE ({sessions.filter(s => s.state === 'ACTIVE').length})
                </h3>
                <button
                  onClick={() => setActiveTab('sessions')}
                  className="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1"
                >
                  View All Sessions <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2">
                {sessions.filter(s => s.state === 'ACTIVE').length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">No active sessions at this moment.</p>
                ) : (
                  sessions.filter(s => s.state === 'ACTIVE').slice(0, 4).map((s) => (
                    <div
                      key={s.id}
                      className="p-3 rounded-lg bg-[#080E1B] border border-slate-800/80 flex items-center justify-between text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="font-semibold text-[#e2e8f0]">{s.subjectUserEmail}</div>
                        <div className="text-xs text-slate-400 flex items-center gap-2">
                          <span>App: <strong className="text-[#cbd5e1]">{s.applicationName}</strong></span>
                          <span>•</span>
                          <span>IP: {s.sourceIp} ({s.sourceCountry})</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium border ${toneFor(s.enforcementStatus)}`}>
                          {enforcementLabel(s.enforcementStatus)}
                        </span>
                        <button
                          onClick={() => handleTerminateSession(s.id)}
                          className="px-2 py-1 rounded bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 text-xs font-medium border border-rose-800"
                        >
                          Terminate
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Live Security Event Pipeline (CAE Triggers) */}
            <div className="bg-[#101827] border border-[#1E2B40] rounded-xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-50 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-violet-400" />
                  CAE Security Events &amp; Re-evaluations
                </h3>
                <span className="text-xs text-slate-400">Automated Pipeline</span>
              </div>

              <div className="space-y-2">
                {securityEvents.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">No anomalous security events ingested in 24h.</p>
                ) : (
                  securityEvents.slice(0, 4).map((evt) => (
                    <div
                      key={evt.eventId}
                      className="p-3 rounded-lg bg-[#080E1B] border border-slate-800 flex items-center justify-between text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="font-semibold text-[#e2e8f0] flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-amber-400" />
                          {evt.eventType}
                        </div>
                        <div className="text-xs text-slate-400">
                          Subject: {evt.subjectUserId || 'Tenant Scope'} • Source: {evt.source}
                        </div>
                      </div>

                      <span className="px-2 py-0.5 rounded text-xs bg-slate-800 text-[#cbd5e1] border border-slate-700">
                        {new Date(evt.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 2. ACCESS INTELLIGENCE VIEW */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* P1 item 7 — Access Decision Intelligence (ADR-010) */}
      {activeTab === 'decision_intel' && (
        <ZtnaDecisionIntelligence
          headers={() => authHeaders(getAuthToken(), currentTenant?.id)}
          applications={applications}
          policies={policies}
          notify={showToast}
        />
      )}

      {activeTab === 'access_intel' && (
        <div className="bg-[#101827] border border-[#1E2B40] rounded-xl p-5 space-y-4">
          {!isLoading && sessions.length === 0 && <EmptyState message="No sessions recorded. Sessions appear once a provider integration reports them." />}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-50 flex items-center gap-2">
                <Activity className="w-4 h-4 text-violet-400" />
                Access Intelligence Matrix
              </h2>
              <p className="text-xs text-slate-400">
                Recorded access decisions and sessions. Session data appears only once a provider integration reports it.
              </p>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search user, IP, app..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-3 py-1.5 rounded-lg bg-[#080E1B] border border-slate-700 text-xs text-slate-50 placeholder-slate-500 focus:outline-none focus:border-violet-500 w-64"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#1E2B40] text-slate-400 uppercase text-xs tracking-wider">
                  <th className="py-2.5 px-3">Subject User</th>
                  <th className="py-2.5 px-3">Target Application</th>
                  <th className="py-2.5 px-3">Source IP &amp; Geo</th>
                  <th className="py-2.5 px-3">Auth Strength</th>
                  <th className="py-2.5 px-3">Device Posture</th>
                  <th className="py-2.5 px-3">Session State</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2B40]/60">
                {sessions
                  .filter((s) => s.subjectUserEmail.toLowerCase().includes(searchQuery.toLowerCase()) || s.applicationName.toLowerCase().includes(searchQuery.toLowerCase()))
                  .map((s) => (
                    <tr key={s.id} className="hover:bg-slate-800/30 transition">
                      <td className="py-3 px-3">
                        <div className="font-medium text-[#e2e8f0]">{s.subjectUserEmail}</div>
                        <div className="text-xs text-slate-400">{s.subjectUserId}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-[#e2e8f0] font-medium">{s.applicationName}</div>
                        <div className="text-xs text-violet-400">{s.providerType}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-[#e2e8f0]">{s.sourceIp}</div>
                        <div className="text-xs text-slate-400">{s.sourceCountry}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium border ${toneFor('NEUTRAL')}`}>
                          {s.authMethod}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-700/40 text-[#e2e8f0] border border-slate-600">
                          {(s.deviceId && devices.find(d => d.deviceId === s.deviceId)?.postureStatus) || 'NO DEVICE RECORD'}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            s.state === 'ACTIVE'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          }`}
                        >
                          {s.state}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right space-x-2">
                        {s.state === 'ACTIVE' && (
                          <>
                            <button
                              onClick={() => handleChallengeMfa(s.id)}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[#e2e8f0] text-xs border border-slate-700"
                            >
                              Step-Up MFA
                            </button>
                            <button
                              onClick={() => handleTerminateSession(s.id)}
                              className="px-2 py-1 rounded bg-rose-950/60 hover:bg-rose-900 text-rose-300 text-xs border border-rose-800"
                            >
                              Terminate
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 3. IDENTITY TRUST VIEW */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'identity_trust' && (
        <div className="bg-[#101827] border border-[#1E2B40] rounded-xl p-5 space-y-4">
          {!isLoading && identities.length === 0 && <EmptyState message="No identities linked yet. Connect an IdP or submit identities via the API." />}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-50 flex items-center gap-2">
                <Users className="w-4 h-4 text-violet-400" />
                Identity Trust &amp; Directory Synchronization
              </h2>
              <p className="text-xs text-slate-400">
                Identities linked to the ZTNA directory, with their source. Suspension changes SKANDA decisions immediately; session termination is shown per session and only confirmed by a provider.
              </p>
            </div>
            <button
              disabled
              aria-disabled="true"
              title="No identity provider integration is connected (pilot IdP not selected)."
              className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-400 text-xs font-medium border border-slate-700 cursor-not-allowed flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              IdP sync — not connected
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#1E2B40] text-slate-400 uppercase text-xs tracking-wider">
                  <th className="py-2.5 px-3">Identity / Email</th>
                  <th className="py-2.5 px-3">IdP Provider</th>
                  <th className="py-2.5 px-3">MFA Status</th>
                  <th className="py-2.5 px-3">Risk Level</th>
                  <th className="py-2.5 px-3">Account Status</th>
                  <th className="py-2.5 px-3 text-right">Lifecycle Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2B40]/60">
                {identities.map((idLink) => (
                  <tr key={idLink.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#e2e8f0]">{idLink.userEmail}</div>
                      <div className="text-xs text-slate-400">Roles: {idLink.assignedRoles.join(', ')}</div>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-violet-400">
                      {idLink.idpProvider}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium border ${toneFor(idLink.mfaEnrolled ? 'GOOD' : 'BAD')}`}>
                        {idLink.mfaEnrolled ? `MFA ENROLLED${idLink.mfaMethods?.length ? ` (${idLink.mfaMethods.join(', ')})` : ''}` : 'NO MFA ENROLLED'}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          idLink.identityRiskLevel === 'LOW'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {idLink.identityRiskLevel} (Score: {idLink.currentRiskScore})
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold ${
                          idLink.accountStatus === 'ACTIVE'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {idLink.accountStatus}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right space-x-2">
                      {idLink.accountStatus === 'ACTIVE' ? (
                        <button
                          onClick={async () => {
                            const token = getAuthToken();
                            const res = await fetch(`/api/v1/ztna/identities/${idLink.userId}/lifecycle`, {
                              method: 'POST',
                              headers: {
                                'Content-Type': 'application/json',
                                ...authHeaders(token, currentTenant?.id),
                              },
                              body: JSON.stringify({ action: 'SUSPEND' }),
                            });
                            if (res.ok) {
                              const json = await res.json();
                              const e = json.data?.enforcement || {};
                              showToast(`User ${idLink.userEmail} suspended in SKANDA. Sessions: ${e.confirmed ?? 0} confirmed terminated, ${(e.failed ?? 0) + (e.unsupported ?? 0) + (e.requested ?? 0)} NOT confirmed (still active).`);
                            } else {
                              await toastApiFailure(res, 'Suspension');
                            }
                            fetchData();
                          }}
                          className="px-2.5 py-1 rounded bg-amber-950/60 hover:bg-amber-900 text-amber-300 text-xs font-medium border border-amber-800"
                        >
                          Suspend User
                        </button>
                      ) : (
                        <span className="text-xs text-slate-500">Access Deprovisioned</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 4. DEVICE TRUST VIEW */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'device_trust' && (
        <div className="bg-[#101827] border border-[#1E2B40] rounded-xl p-5 space-y-4">
          {!isLoading && devices.length === 0 && <EmptyState message="No device posture records. Connect an MDM/EDR source or submit posture via the API." />}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-50 flex items-center gap-2">
                <Laptop className="w-4 h-4 text-violet-400" />
                Device Trust Intelligence &amp; Posture Verification
              </h2>
              <p className="text-xs text-slate-400">
                Deterministic classification (Compliant, Non-Compliant, Quarantined, Stale). Freshness TTL enforced.
              </p>
            </div>
            <button
              disabled
              aria-disabled="true"
              title="No MDM/EDR device source is connected (pilot device source not selected)."
              className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-400 text-xs font-medium border border-slate-700 cursor-not-allowed"
            >
              Device source — not connected
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#1E2B40] text-slate-400 uppercase text-xs tracking-wider">
                  <th className="py-2.5 px-3">Device Hostname</th>
                  <th className="py-2.5 px-3">OS &amp; Platform</th>
                  <th className="py-2.5 px-3">Management Source</th>
                  <th className="py-2.5 px-3">Encryption &amp; EDR</th>
                  <th className="py-2.5 px-3">Posture Classification</th>
                  <th className="py-2.5 px-3">Telemetry Freshness</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2B40]/60">
                {devices.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#e2e8f0]">{d.deviceHostname}</div>
                      <div className="text-xs text-slate-400">Serial: {d.hardwareSerial}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-[#e2e8f0]">{d.osName} {d.osVersion}</div>
                      <div className="text-xs text-slate-400">{d.deviceType}</div>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-violet-400">
                      {d.telemetrySource}
                    </td>
                    <td className="py-3 px-3 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className={d.isEncrypted ? 'text-emerald-400' : 'text-rose-400'}>
                          {d.isEncrypted ? '✓ Disk encrypted (reported)' : '✗ Not encrypted'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className={d.endpointProtectionActive ? 'text-emerald-400' : 'text-rose-400'}>
                          {d.endpointProtectionActive ? `✓ EDR active${d.edrAgentVersion ? ` (${d.edrAgentVersion})` : ''}` : '✗ EDR not active'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                          d.postureStatus === 'COMPLIANT'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : d.postureStatus === 'QUARANTINED'
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        }`}
                      >
                        {d.postureStatus}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-400">
                      TTL {Math.floor(d.freshnessTtlSeconds / 60)}m · attested {new Date(d.sourceAttestationTimestamp).toLocaleString()} · {d.postureStatus === 'STALE_TELEMETRY' ? 'STALE' : 'within TTL at last load'}{d.recordSource ? ` · source ${d.recordSource}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 5. PRIVATE APPLICATIONS VIEW */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'applications' && (
        <div className="bg-[#101827] border border-[#1E2B40] rounded-xl p-5 space-y-4">
          {!isLoading && applications.length === 0 && <EmptyState message="No private applications registered." />}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-50 flex items-center gap-2">
                <Server className="w-4 h-4 text-violet-400" />
                Protected Private Applications Registry
              </h2>
              <p className="text-xs text-slate-400">
                Registered private resources with explicit ports. Registration does not imply protection; enforcement status shows what is verified.
              </p>
            </div>
            <button
              disabled
              aria-disabled="true"
              title="The registration form is not built yet; register applications via POST /api/v1/ztna/applications (policy admin)."
              className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-400 text-xs font-medium border border-slate-700 cursor-not-allowed"
            >
              Register via API (form pending)
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {applications.map((app) => (
              <div
                key={app.id}
                className="p-4 rounded-xl bg-[#080E1B] border border-slate-800 space-y-3 relative overflow-hidden"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded text-xs font-semibold bg-violet-500/20 text-violet-300 border border-violet-500/30">
                    {app.protocol}:{app.internalPort}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-xs font-bold border ${toneFor(app.enforcementStatus)}`}>
                    {app.enforcementStatus}
                  </span>
                </div>

                <div>
                  <h3 className="font-semibold text-[#f1f5f9] text-sm">{app.name}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{app.description}</p>
                </div>

                <div className="pt-2 border-t border-slate-800 text-xs space-y-1 text-slate-400">
                  <div className="flex justify-between">
                    <span>Internal IP:</span>
                    <strong className="text-[#cbd5e1] font-mono">{app.internalHostOrIp}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Sensitivity:</span>
                    <span className="text-amber-400 font-semibold">{app.sensitivity}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Data Classification:</span>
                    <span className="text-violet-300">{app.dataClassification}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Assigned Gateway:</span>
                    <span className="text-[#cbd5e1] font-mono">{app.assignedConnectorIds?.length ? app.assignedConnectorIds.join(', ') : 'None assigned'}</span>
                  </div>
                </div>

                <div className="pt-2 flex justify-between items-center">
                  <span className="text-xs text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Health: {app.healthCheckResult}{app.lastHealthCheckAt ? ` (${new Date(app.lastHealthCheckAt).toLocaleString()})` : ''}
                  </span>
                  <button
                    onClick={async () => {
                      const token = getAuthToken();
                      const res = await fetch(`/api/v1/ztna/applications/${app.id}/health`, {
                        headers: {
                          ...authHeaders(token, currentTenant?.id),
                        },
                      });
                      if (res.ok) {
                        const json = await res.json();
                        showToast(`Health: ${app.name} is ${json.data?.healthStatus}${json.data?.latencyMs != null ? ` (${json.data.latencyMs}ms)` : ''}. ${json.data?.note || ''}`);
                      } else {
                        await toastApiFailure(res, 'Health check');
                      }
                    }}
                    className="text-xs text-violet-400 hover:text-violet-300"
                  >
                    Probe Health
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 6. POLICY ENGINE VIEW */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'policy_engine' && (
        <div className="bg-[#101827] border border-[#1E2B40] rounded-xl p-5 space-y-5">
          {!isLoading && policies.length === 0 && <EmptyState message="No policies authored. Access is denied by default until a published policy permits it." />}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-50 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-violet-400" />
                NIST SP 800-207 Policy Engine &amp; Rule Builder
              </h2>
              <p className="text-xs text-slate-400">
                Deterministic, deny-by-default Policy Decision Point. Only the enforced version of each policy grants or denies access; MONITOR versions are shadow-evaluated and logged only. Legacy policies without stored rules are never evaluated.
              </p>
            </div>
            <button
              onClick={() => setShowSimModal(true)}
              className="px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-slate-50 text-xs font-semibold flex items-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5" />
              Launch What-If Sandbox
            </button>
          </div>

          <div className="space-y-4">
            {policies.map((p) => (
              <div key={p.id} className="p-4 rounded-xl bg-[#080E1B] border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span aria-hidden="true" className={`w-2 h-2 rounded-full ${p.enforcedVersion && displayStage(p) !== 'RETIRED' ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                    <h3 className="font-semibold text-[#e2e8f0] text-sm">{p.name}</h3>
                    <span className="px-2 py-0.5 rounded text-xs bg-slate-800 text-[#cbd5e1] border border-slate-700">
                      v{p.currentVersion} • {displayStage(p)}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400 font-mono">
                    Algorithm: <strong className="text-violet-400">{p.ruleCombiningAlgorithm}</strong>
                  </span>
                </div>

                <p className="text-xs text-slate-400">{p.description}</p>

                <div className="space-y-2 pt-2">
                  <h4 className="text-xs font-bold text-[#cbd5e1] uppercase tracking-wider">Configured Rules</h4>
                  {p.rules.map((rule) => (
                    <div
                      key={rule.ruleId}
                      className="p-3 rounded-lg bg-[#101827] border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="font-semibold text-[#e2e8f0] flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-xs font-bold border ${toneFor(rule.effect)}`}>
                            EFFECT: {rule.effect}
                          </span>
                          <span>{rule.name}</span>
                        </div>
                        <div className="text-xs text-slate-400">
                          Conditions: {Object.keys(rule.conditions || {}).length === 0
                            ? 'none (applies to every request)'
                            : Object.entries(rule.conditions || {}).map(([k, v]) => `${k}=${Array.isArray(v) ? v.join('|') : String(v)}`).join(' • ')}
                        </div>
                      </div>

                      <div className="text-right text-xs text-slate-400">
                        <span>Obligations: {Object.keys(rule.obligations || {}).length === 0
                          ? 'none'
                          : Object.entries(rule.obligations || {}).map(([k, v]) => `${k}=${String(v)}`).join(' • ')}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <ZtnaPolicyLifecyclePanel
                  policy={p}
                  headers={() => authHeaders(getAuthToken(), currentTenant?.id)}
                  onChanged={fetchData}
                  notify={showToast}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 7. ACTIVE SESSIONS VIEW */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'sessions' && (
        <div className="bg-[#101827] border border-[#1E2B40] rounded-xl p-5 space-y-4">
          {!isLoading && sessions.length === 0 && <EmptyState message="No sessions recorded. Sessions appear once a provider integration reports them." />}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-50 flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-400" />
                Active Sessions &amp; Dynamic Revocation
              </h2>
              <p className="text-xs text-slate-400">
                Sessions reported by connected providers. Actions are recorded as REQUESTED / CONFIRMED / FAILED / UNSUPPORTED — a session is shown terminated only after provider confirmation.
              </p>
            </div>
            <button
              onClick={() => setShowKillSwitchModal(true)}
              className="px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 text-rose-300 text-xs font-semibold border border-rose-800 flex items-center gap-1.5"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Emergency Kill Switch
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#1E2B40] text-slate-400 uppercase text-xs tracking-wider">
                  <th className="py-2.5 px-3">Subject</th>
                  <th className="py-2.5 px-3">Protected Application</th>
                  <th className="py-2.5 px-3">Client Endpoint</th>
                  <th className="py-2.5 px-3">Risk &amp; Posture</th>
                  <th className="py-2.5 px-3">State</th>
                  <th className="py-2.5 px-3">Enforcement Outcome</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2B40]/60">
                {sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#e2e8f0]">{s.subjectUserEmail}</div>
                      <div className="text-xs text-slate-400">{s.subjectUserId}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-[#e2e8f0] font-medium">{s.applicationName}</div>
                      <div className="text-xs text-slate-400 font-mono">{s.providerType}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-[#e2e8f0]">{s.sourceIp} ({s.sourceCountry})</div>
                      <div className="text-xs text-slate-400">{s.deviceHostname}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium border ${toneFor(s.sessionRiskLevel)}`}>
                        Score: {s.sessionRiskScore} ({s.sessionRiskLevel} risk)
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold ${
                          s.state === 'ACTIVE'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {s.state}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-xs font-mono text-emerald-400 bg-slate-800">
                        {s.enforcementStatus}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right space-x-2">
                      {s.state === 'ACTIVE' && (
                        <>
                          <button
                            onClick={() => handleChallengeMfa(s.id)}
                            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[#e2e8f0] text-xs border border-slate-700"
                          >
                            Step-Up
                          </button>
                          <button
                            onClick={() => handleTerminateSession(s.id)}
                            className="px-2.5 py-1 rounded bg-rose-950/60 hover:bg-rose-900 text-rose-300 text-xs border border-rose-800"
                          >
                            Terminate
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 8. GATEWAYS & CONNECTORS VIEW */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'connectors' && (
        <div className="bg-[#101827] border border-[#1E2B40] rounded-xl p-5 space-y-4">
          {!isLoading && connectors.length === 0 && <EmptyState message="No connectors enrolled." />}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-50 flex items-center gap-2">
                <Network className="w-4 h-4 text-violet-400" />
                Service Edge Connectors &amp; Gateways
              </h2>
              <p className="text-xs text-slate-400">
                Connector enrollment records. A connector is PENDING_ENROLLMENT until it reports a heartbeat (connector agent not yet available).
              </p>
            </div>
            <button
              onClick={() => setShowEnrollModal(true)}
              className="px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-slate-50 text-xs font-semibold flex items-center gap-1.5"
            >
              + Enroll New Connector
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {connectors.map((conn) => (
              <div key={conn.id} className="p-4 rounded-xl bg-[#080E1B] border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span aria-hidden="true" className={`w-2.5 h-2.5 rounded-full ${conn.status === 'ONLINE' ? 'bg-emerald-400' : conn.status === 'DEGRADED' ? 'bg-amber-400' : 'bg-slate-500'}`} />
                    <h3 className="font-semibold text-[#e2e8f0] text-sm">{conn.name}</h3>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-xs font-bold border ${toneFor(conn.status)}`}>
                    {conn.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-400 pt-2 border-t border-slate-800">
                  <div>
                    <span className="text-xs text-slate-500 uppercase block">Deployment</span>
                    <strong className="text-[#cbd5e1]">{conn.deploymentLocation}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 uppercase block">Host Platform</span>
                    <strong className="text-[#cbd5e1]">{conn.hostPlatform}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 uppercase block">Public Egress IP</span>
                    <strong className="text-[#cbd5e1] font-mono">{conn.outboundIpAddress || 'Not reported'}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 uppercase block">mTLS Active</span>
                    <strong className="text-[#cbd5e1]">{conn.isMutualTlsActive ? 'Yes (reported)' : 'Not established'}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 uppercase block">CPU / RAM</span>
                    <strong className="text-[#cbd5e1]">{conn.cpuUtilizationPercent == null ? 'No data' : `${conn.cpuUtilizationPercent}% / ${conn.memoryUtilizationPercent}%`}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 uppercase block">Certificate Expiry</span>
                    <strong className="text-[#cbd5e1]">{conn.certificateExpiresAt ? new Date(conn.certificateExpiresAt).toLocaleDateString() : 'No certificate'}</strong>
                  </div>
                </div>

                <div className="pt-2 flex justify-between items-center text-xs text-slate-400">
                  <span>Enrolled by: {conn.enrolledBy}</span>
                  <span className="text-[#cbd5e1]">Status: {conn.status} · Last heartbeat: {conn.lastHeartbeatAt ? new Date(conn.lastHeartbeatAt).toLocaleString() : 'never'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 9. THIRD-PARTY & JIT ACCESS VIEW */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'third_party_jit' && (
        <div className="bg-[#101827] border border-[#1E2B40] rounded-xl p-5 space-y-4">
          {!isLoading && accessRequests.length === 0 && <EmptyState message="No JIT access requests." />}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-50 flex items-center gap-2">
                <Key className="w-4 h-4 text-amber-400" />
                Third-Party &amp; Just-In-Time (JIT) Access Requests
              </h2>
              <p className="text-xs text-slate-400">
                Time-boxed access (1–8 h) requiring two independent approvals: sponsor, then security. On expiry SKANDA marks the grant EXPIRED and requests session revocation; provider-side provisioning is not available yet.
              </p>
            </div>
            <button
              onClick={() => setShowJitModal(true)}
              className="px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-slate-50 text-xs font-semibold flex items-center gap-1.5"
            >
              + New JIT Request
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#1E2B40] text-slate-400 uppercase text-xs tracking-wider">
                  <th className="py-2.5 px-3">Request Number</th>
                  <th className="py-2.5 px-3">Applicant &amp; Type</th>
                  <th className="py-2.5 px-3">Target Workload</th>
                  <th className="py-2.5 px-3">Duration &amp; Justification</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Approval Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2B40]/60">
                {accessRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-3 font-mono font-bold text-[#e2e8f0]">
                      {req.requestNumber}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#e2e8f0]">{req.applicantEmail}</div>
                      <div className="text-xs text-amber-400">{req.applicantType}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-[#e2e8f0] font-medium">{req.targetApplicationName || req.targetApplicationId}</div>
                      <div className="text-xs text-slate-400 font-mono">{req.targetApplicationId}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-[#e2e8f0]">{req.requestedDurationHours} h{req.expiresAt ? ` · expires ${new Date(req.expiresAt).toLocaleString()}` : ' · starts at final approval'}</div>
                      <div className="text-xs text-slate-400 truncate max-w-xs">{req.justification}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold ${
                          req.status === 'APPROVED' || req.status === 'PROVISIONED'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : req.status === 'PENDING_SECURITY_APPROVAL'
                            ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                            : req.status === 'PENDING_SPONSOR_APPROVAL'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        }`}
                      >
                        {req.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right space-x-2">
                      {req.status === 'PENDING_SPONSOR_APPROVAL' && (
                        <button
                          onClick={() => handleApproveSponsor(req.id)}
                          className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-slate-50 text-xs font-semibold"
                        >
                          Sponsor approve
                        </button>
                      )}
                      {req.status === 'PENDING_SECURITY_APPROVAL' && (
                        <button
                          onClick={() => handleApproveSecurity(req.id)}
                          className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-slate-50 text-xs font-semibold"
                        >
                          Security approve
                        </button>
                      )}
                      {req.status === 'APPROVED' && (
                        <span className="text-xs text-emerald-400 font-medium">Active JIT Grant</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 10. NETWORK INTELLIGENCE VIEW */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'network_intel' && (() => {
        const protectedCount = applications.filter(a => a.enforcementStatus === 'FULLY_PROTECTED').length;
        const totalApps = applications.length;
        const totalProto = applications.length || 1; // percentages shown only when applications exist
        const httpsPct = Math.round((applications.filter(a => a.protocol === 'HTTPS').length / totalProto) * 100);
        const tcpPct = Math.round((applications.filter(a => a.protocol === 'TCP').length / totalProto) * 100);
        const sshPct = Math.round((applications.filter(a => a.protocol === 'SSH').length / totalProto) * 100);
        const rdpPct = Math.round((applications.filter(a => a.protocol === 'RDP').length / totalProto) * 100);

        return (
          <div className="bg-[#101827] border border-[#1E2B40] rounded-xl p-5 space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-50 flex items-center gap-2">
                <Globe className="w-4 h-4 text-violet-400" />
                Network &amp; Resource Intelligence
              </h2>
              <p className="text-xs text-slate-400">
                Discovered vs. Protected asset reconciliation and shadow IT detection.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-[#080E1B] border border-slate-800 space-y-2">
                <span className="text-xs text-slate-400 uppercase font-semibold">Protected Private Workloads</span>
                <div className="text-2xl font-bold text-emerald-400">{protectedCount} Workloads</div>
                <p className="text-xs text-slate-400">Applications whose enforcement is verified at a provider.</p>
              </div>

              <div className="p-4 rounded-xl bg-[#080E1B] border border-slate-800 space-y-2">
                <span className="text-xs text-slate-400 uppercase font-semibold">Registered Applications</span>
                <div className="text-2xl font-bold text-[#e2e8f0]">{totalApps} Total</div>
                <p className="text-xs text-slate-400">Registered in the ZTNA application registry.</p>
              </div>

              <div className="p-4 rounded-xl bg-[#080E1B] border border-slate-800 space-y-2">
                <span className="text-xs text-slate-400 uppercase font-semibold">Shadow IT / Unmanaged Assets</span>
                <div className="text-2xl font-bold text-slate-400">Not connected</div>
                <p className="text-xs text-slate-400">No discovery source is connected; SKANDA does not scan networks.</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#080E1B] border border-slate-800 space-y-3">
              <h3 className="text-xs font-bold text-[#cbd5e1] uppercase tracking-wider">Protocol Distribution of Registered Applications</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#101827] border border-slate-800">
                  <span className="text-slate-400">HTTPS (Web Apps)</span>
                  <div className="text-lg font-bold text-slate-50 mt-1">{httpsPct}%</div>
                </div>
                <div className="p-3 rounded-lg bg-[#101827] border border-slate-800">
                  <span className="text-slate-400">TCP (Databases)</span>
                  <div className="text-lg font-bold text-slate-50 mt-1">{tcpPct}%</div>
                </div>
                <div className="p-3 rounded-lg bg-[#101827] border border-slate-800">
                  <span className="text-slate-400">SSH / Bastion</span>
                  <div className="text-lg font-bold text-slate-50 mt-1">{sshPct}%</div>
                </div>
                <div className="p-3 rounded-lg bg-[#101827] border border-slate-800">
                  <span className="text-slate-400">RDP (Windows)</span>
                  <div className="text-lg font-bold text-slate-50 mt-1">{rdpPct}%</div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 11. THREAT & RISK VIEW */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'threat_risk' && (() => {
        const highRiskAccounts = identities.filter(i => i.identityRiskLevel === 'HIGH' || i.identityRiskLevel === 'CRITICAL').length;
        const nonCompliantDevices = devices.filter(d => d.postureStatus === 'QUARANTINED' || d.postureStatus === 'NON_COMPLIANT').length;
        const revokedSessionsCount = sessions.filter(s => (s.state === 'REVOKED' || s.state === 'TERMINATED') && s.enforcementStatus === 'ENFORCEMENT_CONFIRMED').length;

        return (
          <div className="bg-[#101827] border border-[#1E2B40] rounded-xl p-5 space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-50 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                Zero Trust Threat &amp; Risk Analytics
              </h2>
              <p className="text-xs text-slate-400">
                Correlated telemetry from IdP risk detection, endpoint compromise signals, and anomalous network behaviors.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-[#080E1B] border border-slate-800 space-y-2">
                <span className="text-xs text-slate-400 uppercase font-semibold">Active High-Risk Identifiers</span>
                <div className={`text-2xl font-bold ${highRiskAccounts > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {highRiskAccounts} Accounts
                </div>
                <p className="text-xs text-slate-400">Identities with HIGH or CRITICAL risk level in SKANDA.</p>
              </div>

              <div className="p-4 rounded-xl bg-[#080E1B] border border-slate-800 space-y-2">
                <span className="text-xs text-slate-400 uppercase font-semibold">Compromised / Quarantined Endpoints</span>
                <div className={`text-2xl font-bold ${nonCompliantDevices > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {nonCompliantDevices} Devices
                </div>
                <p className="text-xs text-slate-400">Devices QUARANTINED or NON_COMPLIANT.</p>
              </div>

              <div className="p-4 rounded-xl bg-[#080E1B] border border-slate-800 space-y-2">
                <span className="text-xs text-slate-400 uppercase font-semibold">CAE Auto-Revocations</span>
                <div className="text-2xl font-bold text-violet-400">{revokedSessionsCount} Confirmed</div>
                <p className="text-xs text-slate-400">Sessions revoked/terminated with provider confirmation.</p>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 12. COMPLIANCE & GOVERNANCE VIEW */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'compliance' && (
        <div className="bg-[#101827] border border-[#1E2B40] rounded-xl p-5 space-y-5">
          {!isLoading && complianceSummary.length === 0 && <EmptyState message="No evidence data available." />}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-50 flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-400" />
                GRC &amp; Continuous Compliance Evidence Mapping
              </h2>
              <p className="text-xs text-slate-400">
                Observed ZTNA data points offered as evidence for example control mappings. No compliance score is computed.
              </p>
            </div>
            <button
              onClick={() => handleExportAuditPack('ISO_27001_2022')}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-slate-50 text-xs font-semibold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Export Evidence Snapshot (SHA-256 digest)
            </button>
          </div>

          <div className="space-y-4">
            {complianceSummary.map((fw) => (
              <div key={fw.frameworkCode} className="p-4 rounded-xl bg-[#080E1B] border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-[#e2e8f0] text-sm">{fw.frameworkName}</h3>
                  </div>
                  <span className="px-2.5 py-0.5 rounded text-xs font-bold bg-slate-700/40 text-[#cbd5e1] border border-slate-600">
                    Effectiveness: NOT ASSESSED
                  </span>
                </div>

                {(fw as any).disclaimer && <p className="text-xs text-amber-300/90">{(fw as any).disclaimer}</p>}
                <div className="space-y-2 pt-2">
                  {fw.evidenceItems.map((ev: any) => (
                    <div
                      key={ev.controlCode}
                      className="p-3 rounded-lg bg-[#101827] border border-slate-800 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <strong className="text-violet-400 font-semibold">{ev.controlCode} • {ev.controlTitle}</strong>
                        <span className="text-xs text-slate-400 font-mono">{ev.mappingStatus}</span>
                      </div>
                      <p className="text-[#cbd5e1] text-xs">{ev.observation}</p>
                      <p className="text-slate-400 text-xs font-mono">{Object.entries(ev.dataPoints || {}).map(([k, v]) => `${k}=${v ?? 'no data'}`).join(' · ')}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 13. PEP PROVIDERS VIEW */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'integrations' && (
        <div className="bg-[#101827] border border-[#1E2B40] rounded-xl p-5 space-y-5">
          {!isLoading && manifests.length === 0 && <EmptyState message="No provider adapters registered." />}
          <div>
            <h2 className="text-base font-bold text-slate-50 flex items-center gap-2">
              <Zap className="w-4 h-4 text-violet-400" />
              Provider Adapters &amp; Capability Manifests
            </h2>
            <p className="text-xs text-slate-400">
              Capabilities are shown exactly as each adapter declares them. NOT_IMPLEMENTED adapters make no provider calls and enforce nothing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {manifests.map((man) => (
              <div key={man.provider} className="p-4 rounded-xl bg-[#080E1B] border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-[#e2e8f0] text-sm">{man.providerDisplayName}</h3>
                  <span className={`px-2 py-0.5 rounded text-xs font-bold border ${man.verificationStatus === 'VERIFIED_API' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-amber-500/10 text-amber-300 border-amber-500/30'}`}>
                    {man.verificationStatus}
                  </span>
                </div>

                <div className="text-xs text-slate-400 space-y-1">
                  <div>
                    <span>Documentation: </span>
                    <a
                      href={man.documentationUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-violet-400 hover:underline break-all inline-flex items-center gap-1"
                    >
                      {man.documentationUrl} <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <div>Verification: <strong className="text-[#cbd5e1]">{man.verificationStatus}{man.verifiedAt ? ` (${man.verifiedAt})` : ' — not verified'}</strong></div>
                  {(man as any).verificationNotes && <div className="text-amber-300/90">{(man as any).verificationNotes}</div>}
                  <div>Auth Methods: {man.supportedAuthMethods.length ? man.supportedAuthMethods.join(', ') : 'None declared'}</div>
                </div>

                <div className="pt-2 border-t border-slate-800">
                  <h4 className="text-xs font-bold text-[#cbd5e1] uppercase tracking-wider mb-2">Supported Capabilities</h4>
                  <div className="grid grid-cols-2 gap-1.5 text-xs">
                    <span className={man.capabilities.userGroupSync ? 'text-emerald-400' : 'text-slate-500'}>
                      {man.capabilities.userGroupSync ? '✓' : '✗'} User/Group Sync
                    </span>
                    <span className={man.capabilities.policyPushSupported ? 'text-emerald-400' : 'text-slate-500'}>
                      {man.capabilities.policyPushSupported ? '✓' : '✗'} Policy Push
                    </span>
                    <span className={man.capabilities.sessionRevocationSupported ? 'text-emerald-400' : 'text-slate-500'}>
                      {man.capabilities.sessionRevocationSupported ? '✓' : '✗'} Session Revocation
                    </span>
                    <span className={man.capabilities.continuousAccessEvaluation ? 'text-emerald-400' : 'text-slate-500'}>
                      {man.capabilities.continuousAccessEvaluation ? '✓' : '✗'} Real-time CAE
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={async () => {
                      const token = getAuthToken();
                      const res = await fetch('/api/v1/ztna/providers/test', {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          ...authHeaders(token, currentTenant?.id),
                        },
                        body: JSON.stringify({ providerType: man.provider }),
                      });
                      if (res.ok) {
                        const json = await res.json();
                        showToast(json.data?.success
                          ? `Connection to ${man.providerDisplayName} succeeded (${json.data?.latencyMs}ms).`
                          : `Connection to ${man.providerDisplayName} NOT available: ${json.data?.errorMessage || 'unknown error'}`);
                      } else {
                        await toastApiFailure(res, 'Connection test');
                      }
                    }}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[#e2e8f0] text-xs border border-slate-700"
                  >
                    Test Connection
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 14. AUDIT HISTORY VIEW */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === 'audit_history' && (
        <div className="bg-[#101827] border border-[#1E2B40] rounded-xl p-5 space-y-4">
          {!isLoading && decisions.length === 0 && <EmptyState message="No access decisions recorded yet." />}
          <div>
            <h2 className="text-base font-bold text-slate-50 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-violet-400" />
              PDP Decision Ledger
            </h2>
            <p className="text-xs text-slate-400">
              Recorded (non-simulated) access decisions with reasons and evaluation latency. Platform audit trail integrity is verified server-side.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#1E2B40] text-slate-400 uppercase text-xs tracking-wider">
                  <th className="py-2.5 px-3">Decision ID</th>
                  <th className="py-2.5 px-3">Subject</th>
                  <th className="py-2.5 px-3">Decision</th>
                  <th className="py-2.5 px-3">Reasons</th>
                  <th className="py-2.5 px-3">Latency</th>
                  <th className="py-2.5 px-3">Evaluated At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2B40]/60">
                {decisions.map((dec) => (
                  <tr key={dec.decisionId} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 px-3 font-mono text-violet-400">{dec.decisionId.substring(0, 12)}...</td>
                    <td className="py-3 px-3 text-[#e2e8f0]">{dec.subjectUserId}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold ${
                          dec.decision === 'ALLOW'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {dec.decision}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-400 text-xs max-w-xs truncate">
                      {dec.reasons.join('; ')}
                    </td>
                    <td className="py-3 px-3 text-emerald-400 font-mono">{dec.evaluationLatencyMs}ms</td>
                    <td className="py-3 px-3 text-slate-400">{new Date(dec.evaluatedAt).toLocaleTimeString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* MODALS */}
      {/* ─────────────────────────────────────────────────────────────────── */}

      {/* What-If Policy Simulation Modal */}
      {showSimModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#101827] border border-[#1E2B40] rounded-xl max-w-xl w-full p-6 space-y-4 shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between border-b border-[#1E2B40] pb-3">
              <h3 className="font-bold text-slate-50 text-base flex items-center gap-2">
                <Zap className="w-5 h-5 text-violet-400" />
                What-If Policy Simulation Sandbox
              </h3>
              <button onClick={() => setShowSimModal(false)} className="text-slate-400 hover:text-slate-50">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[#cbd5e1] block mb-1">Subject User Identifier</label>
                <input
                  type="text"
                  value={simUserId}
                  onChange={(e) => setSimUserId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080E1B] border border-slate-700 text-slate-50"
                />
              </div>

              <div>
                <label className="text-[#cbd5e1] block mb-1">Target Application</label>
                <select
                  value={simAppId}
                  onChange={(e) => setSimAppId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080E1B] border border-slate-700 text-slate-50"
                >
                  {applications.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[#cbd5e1] block mb-1">Device ID</label>
                  <input
                    type="text"
                    value={simDeviceId}
                    onChange={(e) => setSimDeviceId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#080E1B] border border-slate-700 text-slate-50"
                  />
                </div>
                <div>
                  <label className="text-[#cbd5e1] block mb-1">Source IP</label>
                  <input
                    type="text"
                    value={simSourceIp}
                    onChange={(e) => setSimSourceIp(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#080E1B] border border-slate-700 text-slate-50"
                  />
                </div>
              </div>

              <button
                onClick={handleSimulate}
                className="w-full py-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-slate-50 font-semibold transition"
              >
                Run What-If Simulation
              </button>

              {simResult && (
                <div className="p-4 rounded-lg bg-[#080E1B] border border-violet-800/60 space-y-2 mt-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-violet-400 text-xs">SIMULATION OUTCOME</span>
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold ${
                        simResult.decision?.decision === 'ALLOW'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {simResult.decision?.decision}
                    </span>
                  </div>
                  <p className="text-[#cbd5e1] text-xs">{simResult.policyImpactSummary}</p>
                  <div className="text-xs text-slate-400">
                    Reasons: {simResult.decision?.reasons?.join(', ') || 'Met all policy baseline conditions'}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Emergency Kill Switch Modal */}
      {showKillSwitchModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#101827] border border-rose-800 rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-scale-in">
            <div className="flex items-center space-x-3 text-rose-400">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="font-bold text-slate-50 text-base">EMERGENCY KILL SWITCH</h3>
            </div>

            <p className="text-xs text-[#cbd5e1] leading-relaxed">
              This action immediately terminates <strong>ALL active ZTNA sessions</strong> across all PEP providers (Entra, Cloudflare, Zscaler, Prisma, Twingate) for tenant <strong>{currentTenant?.name}</strong>.
            </p>

            <div className="p-3 rounded bg-rose-950/40 border border-rose-900/60 text-rose-300 text-xs">
              ⚠ This is an auditable incident command action. All active connections will be severed instantly.
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowKillSwitchModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-[#cbd5e1] text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleEmergencyKillSwitch}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-slate-50 font-bold text-xs"
              >
                EXECUTE KILL SWITCH
              </button>
            </div>
          </div>
        </div>
      )}

      {/* JIT Request Modal */}
      {showJitModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#101827] border border-[#1E2B40] rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#1E2B40] pb-3">
              <h3 className="font-bold text-slate-50 text-base flex items-center gap-2">
                <Key className="w-5 h-5 text-amber-400" />
                Request Just-In-Time (JIT) Access
              </h3>
              <button onClick={() => setShowJitModal(false)} className="text-slate-400 hover:text-slate-50">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <p className="text-[#cbd5e1] mb-2">You are the applicant (taken from your sign-in). Optionally name the sponsor who must approve first.</p>
                <label htmlFor="ztna-jit-sponsor" className="text-[#cbd5e1] block mb-1">Designated sponsor email (optional)</label>
                <input
                  id="ztna-jit-sponsor"
                  type="email"
                  placeholder="sponsor@your-company.com"
                  value={jitApplicantEmail}
                  onChange={(e) => setJitApplicantEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080E1B] border border-slate-700 text-slate-50"
                />
              </div>

              <div>
                <label className="text-[#cbd5e1] block mb-1">Target Application</label>
                <select
                  value={jitTargetAppId}
                  onChange={(e) => setJitTargetAppId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080E1B] border border-slate-700 text-slate-50"
                >
                  {applications.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[#cbd5e1] block mb-1">Requested Validity Duration (Hours, Max 8h)</label>
                <input
                  type="number"
                  min="1"
                  max="8"
                  value={jitDuration}
                  onChange={(e) => setJitDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[#080E1B] border border-slate-700 text-slate-50"
                />
              </div>

              <div>
                <label className="text-[#cbd5e1] block mb-1">Business Justification</label>
                <textarea
                  rows={3}
                  placeholder="Specify engagement statement of work and necessity..."
                  value={jitJustification}
                  onChange={(e) => setJitJustification(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080E1B] border border-slate-700 text-slate-50"
                />
              </div>

              <button
                onClick={handleJitSubmit}
                className="w-full py-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-slate-50 font-semibold transition"
              >
                Submit for sponsor approval
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enroll Connector Modal */}
      {showEnrollModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#101827] border border-[#1E2B40] rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#1E2B40] pb-3">
              <h3 className="font-bold text-slate-50 text-base flex items-center gap-2">
                <Network className="w-5 h-5 text-violet-400" />
                Enroll Service Edge Connector
              </h3>
              <button onClick={() => setShowEnrollModal(false)} className="text-slate-400 hover:text-slate-50">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[#cbd5e1] block mb-1">Connector Name</label>
                <input
                  type="text"
                  placeholder="e.g. AWS Frankfurt VPC Connector"
                  value={connectorName}
                  onChange={(e) => setConnectorName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080E1B] border border-slate-700 text-slate-50"
                />
              </div>

              <div>
                <label className="text-[#cbd5e1] block mb-1">Deployment Location</label>
                <input
                  type="text"
                  value={connectorLocation}
                  onChange={(e) => setConnectorLocation(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080E1B] border border-slate-700 text-slate-50"
                />
              </div>

              <div>
                <label className="text-[#cbd5e1] block mb-1">Outbound Public IP</label>
                <input
                  type="text"
                  value={connectorIp}
                  onChange={(e) => setConnectorIp(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#080E1B] border border-slate-700 text-slate-50"
                />
              </div>

              <div className="p-3 rounded bg-slate-800 text-xs text-[#cbd5e1] space-y-1">
                <p>• Issues a one-time enrollment token (shown once; only its hash is stored).</p>
                <p>• The connector agent, mTLS issuance and heartbeat endpoint are not yet available; the connector stays PENDING_ENROLLMENT.</p>
              </div>

              <button
                onClick={handleEnrollConnector}
                className="w-full py-2.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-slate-50 font-semibold transition"
              >
                Issue Enrollment Token
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
