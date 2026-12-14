// ============================================================================
// SKANDA ENTERPRISE GRC: PCI DSS v4.0.1 COMPLIANCE WORKBENCH
// Path: src/components/pci/PCIDSSComplianceModule.tsx
//
// Full-lifecycle workbench covering Requirements 1–12, Customized Approach
// rationale governance, CDE Asset & Req 8.4.2 MFA scoping, ASV/Pentest
// scan tracking, SAQ/RoC profiling, and Req 12.3.1 Targeted Risk Analyses.
// ============================================================================

import React, { useCallback, useEffect, useState } from 'react';
import {
  CreditCard,
  ShieldCheck,
  Server,
  ScanSearch,
  ClipboardCheck,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Lock,
  Plus,
  ExternalLink,
  RefreshCw,
  Download,
  Code2,
  Building2,
} from 'lucide-react';
import { PCI_REQUIREMENTS, PCI_PRINCIPAL_REQUIREMENTS } from '../../data/pciDssMasterData';

type PciTab = 'overview' | 'requirements' | 'cde_scope' | 'scans' | 'tpsp_scripts' | 'saq_tra';

type PciReqStatus =
  | 'NOT_ASSESSED'
  | 'IN_PLACE'
  | 'CUSTOMIZED_APPROACH'
  | 'COMPENSATING_CONTROL'
  | 'IN_PROGRESS'
  | 'NOT_IN_PLACE'
  | 'NOT_APPLICABLE';

interface PciReqItem {
  id: string;
  reqNumber: string;
  principalReq: number;
  goalCategory: string;
  title: string;
  description: string;
  testingProcedureSummary: string;
  approachSupport: 'DEFINED_ONLY' | 'DEFINED_OR_CUSTOMIZED';
  isV4MandatoryNew: boolean;
  frequency: string;
  ownerRole: string;
  evidenceRequired: string[];
  crosswalk: { iso27001?: string[]; nist80053?: string[]; soc2?: string[] };
  status: PciReqStatus;
  customizedRationale: string;
  ownerName: string;
  evidenceRef: string;
  lastReviewedBy: string | null;
  updatedAt: string | null;
}

interface PciCdeAsset {
  id: string;
  assetName: string;
  environmentZone: 'IN_SCOPE_CDE' | 'CONNECTED_TO_CDE' | 'OUT_OF_SCOPE_SEGMENTED';
  cardDataTreatment: 'TOKENIZED_VAULT' | 'AES256_ENCRYPTED' | 'TRANSIENT_MEMORY_ONLY' | 'NO_CHD';
  networkSegmentVlan: string;
  mfaEnforcedReq842: boolean;
  encryptionAtRestVerified: boolean;
  segmentationVerified: boolean;
  owner: string;
  notes: string;
}

interface PciScan {
  id: string;
  scanType: 'ASV_EXTERNAL' | 'INTERNAL_VULN' | 'CDE_PENTEST' | 'SEGMENTATION_PENTEST';
  vendorOrQsa: string;
  scanDate: string;
  nextDueDate: string;
  openCvss4PlusVulns: number;
  scanResult: 'PASS' | 'FAIL' | 'REMEDIATING';
  attestationRef: string;
  notes: string;
}

interface PciTra {
  id: string;
  requirementRef: string;
  controlActivity: string;
  definedFrequency: string;
  likelihood: number;
  impact: number;
  riskScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  justification: string;
  approvedBy: string;
  reviewDate: string;
  status: 'DRAFT' | 'APPROVED' | 'EXPIRED';
}

interface PciSaqProfile {
  entityRole: 'MERCHANT' | 'SERVICE_PROVIDER';
  merchantLevel: 'LEVEL_1' | 'LEVEL_2' | 'LEVEL_3' | 'LEVEL_4';
  saqType: string;
  acquirerName: string;
  qsaFirm: string;
  annualScopeConfirmedDate: string | null;
  targetAocDate: string | null;
}

interface PciOverview {
  standardVersion: string;
  totalRequirements: number;
  v4MandatoryNewCount: number;
  satisfiedCount: number;
  customizedApproachCount: number;
  inProgressCount: number;
  gapCount: number;
  notAssessedCount: number;
  overallReadinessPercent: number;
  principalBreakdown: {
    req: number;
    title: string;
    goal: string;
    totalReqs: number;
    satisfiedReqs: number;
    inProgressReqs: number;
    gapReqs: number;
    notAssessedReqs: number;
    readinessPercent: number;
  }[];
  cdeInScopeAssets: number;
  cdeMfaCoveredCount: number;
  latestAsvStatus: 'PASS' | 'FAIL' | 'REMEDIATING' | 'NONE';
  failingScansCount: number;
  approvedTraCount: number;
  totalTraCount: number;
  tpspCurrentCount: number;
  tpspTotalCount: number;
  authorizedScriptsCount: number;
  totalScriptsCount: number;
  aocReady: boolean;
  saqProfile: PciSaqProfile;
}

interface PciTpspVendor {
  id: string;
  vendorName: string;
  serviceScope: string;
  epaymentsHandled: boolean;
  aocStatus: 'CURRENT' | 'PENDING_RENEWAL' | 'EXPIRED' | 'MISSING';
  aocExpiryDate: string | null;
  req1285MatrixSigned: boolean;
  owner: string;
}

interface PciPaymentScript {
  id: string;
  pagePath: string;
  scriptUrl: string;
  providerName: string;
  businessJustification: string;
  integrityMethod: 'SRI_HASH' | 'CSP_HASH_NONCE' | 'SELF_HOSTED' | 'PENDING';
  sriDigestSha384: string;
  tamperAlertActive: boolean;
  approvalStatus: 'AUTHORIZED' | 'PENDING_REVIEW' | 'BLOCKED';
}

interface PciAocReadiness {
  readyForAttestation: boolean;
  passedGatesCount: number;
  totalGatesCount: number;
  gates: {
    gateId: string;
    requirementRef: string;
    title: string;
    passed: boolean;
    detail: string;
    remediationAction: string;
  }[];
}

const STATUS_BADGE: Record<PciReqStatus, { label: string; cls: string }> = {
  NOT_ASSESSED: {
    label: 'Not Assessed',
    cls: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
  IN_PLACE: {
    label: 'In Place',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  },
  CUSTOMIZED_APPROACH: {
    label: 'Customized Approach',
    cls: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  },
  COMPENSATING_CONTROL: {
    label: 'Compensating Control',
    cls: 'bg-cyan-50 text-cyan-800 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  },
  NOT_IN_PLACE: {
    label: 'Not in Place (Gap)',
    cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
  },
  NOT_APPLICABLE: {
    label: 'N/A (Out of Scope)',
    cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
  },
};

export const PCIDSSComplianceModule: React.FC = () => {
  const [activeTab, setActiveTab] = useState<PciTab>('overview');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [overview, setOverview] = useState<PciOverview | null>(null);
  const [requirements, setRequirements] = useState<PciReqItem[]>([]);
  const [cdeAssets, setCdeAssets] = useState<PciCdeAsset[]>([]);
  const [scans, setScans] = useState<PciScan[]>([]);
  const [tras, setTras] = useState<PciTra[]>([]);
  const [tpsps, setTpsps] = useState<PciTpspVendor[]>([]);
  const [paymentScripts, setPaymentScripts] = useState<PciPaymentScript[]>([]);
  const [aocReadiness, setAocReadiness] = useState<PciAocReadiness | null>(null);
  const [saqProfile, setSaqProfile] = useState<PciSaqProfile>({
    entityRole: 'MERCHANT',
    merchantLevel: 'LEVEL_2',
    saqType: 'SAQ_A_EP',
    acquirerName: '',
    qsaFirm: '',
    annualScopeConfirmedDate: '',
    targetAocDate: '',
  });

  // Filters for Requirements Matrix
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPrincipalReq, setSelectedPrincipalReq] = useState<string>('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('ALL');
  const [v4NewOnly, setV4NewOnly] = useState(false);

  // Requirement Assessment Modal
  const [editingReq, setEditingReq] = useState<PciReqItem | null>(null);
  const [editStatus, setEditStatus] = useState<PciReqStatus>('NOT_ASSESSED');
  const [editRationale, setEditRationale] = useState('');
  const [editOwner, setEditOwner] = useState('');
  const [editEvidence, setEditEvidence] = useState('');

  // Create forms
  const [showAssetForm, setShowAssetForm] = useState(false);
  const [assetForm, setAssetForm] = useState({
    assetName: '',
    environmentZone: 'IN_SCOPE_CDE' as PciCdeAsset['environmentZone'],
    cardDataTreatment: 'TOKENIZED_VAULT' as PciCdeAsset['cardDataTreatment'],
    networkSegmentVlan: '',
    mfaEnforcedReq842: true,
    encryptionAtRestVerified: true,
    segmentationVerified: true,
    owner: '',
    notes: '',
  });

  const [showScanForm, setShowScanForm] = useState(false);
  const [scanForm, setScanForm] = useState({
    scanType: 'ASV_EXTERNAL' as PciScan['scanType'],
    vendorOrQsa: '',
    scanDate: new Date().toISOString().split('T')[0],
    openCvss4PlusVulns: 0,
    scanResult: 'PASS' as PciScan['scanResult'],
    attestationRef: '',
    notes: '',
  });

  const [showTraForm, setShowTraForm] = useState(false);
  const [traForm, setTraForm] = useState({
    requirementRef: '10.4.1.1',
    controlActivity: '',
    definedFrequency: 'Daily automated SIEM review',
    likelihood: 2,
    impact: 4,
    justification: '',
    approvedBy: '',
  });

  const [showTpspForm, setShowTpspForm] = useState(false);
  const [tpspForm, setTpspForm] = useState({
    vendorName: '',
    serviceScope: '',
    aocStatus: 'CURRENT' as PciTpspVendor['aocStatus'],
    aocExpiryDate: '',
    req1285MatrixSigned: true,
    owner: '',
  });

  const [showScriptForm, setShowScriptForm] = useState(false);
  const [scriptForm, setScriptForm] = useState({
    pagePath: '/checkout',
    scriptUrl: 'https://js.stripe.com/v3/',
    providerName: '',
    businessJustification: '',
    integrityMethod: 'SRI_HASH' as PciPaymentScript['integrityMethod'],
    sriDigestSha384: '',
    tamperAlertActive: true,
    approvalStatus: 'AUTHORIZED' as PciPaymentScript['approvalStatus'],
  });

  const showMessage = useCallback((kind: 'success' | 'error', text: string) => {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 5000);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, reqRes, cdeRes, scanRes, traRes, saqRes, tpspRes, scriptRes, aocRes] = await Promise.all([
        fetch('/api/v1/pci-dss/overview'),
        fetch('/api/v1/pci-dss/requirements'),
        fetch('/api/v1/pci-dss/cde-assets'),
        fetch('/api/v1/pci-dss/scans'),
        fetch('/api/v1/pci-dss/tras'),
        fetch('/api/v1/pci-dss/saq-profile'),
        fetch('/api/v1/pci-dss/tpsp-vendors'),
        fetch('/api/v1/pci-dss/payment-scripts'),
        fetch('/api/v1/pci-dss/aoc-readiness'),
      ]);

      if (!ovRes.ok) {
        const errJson = await ovRes.json().catch(() => ({}));
        throw new Error(errJson.error || `Failed to load PCI DSS overview (${ovRes.status})`);
      }

      const [ovJson, reqJson, cdeJson, scanJson, traJson, saqJson, tpspJson, scriptJson, aocJson] = await Promise.all([
        ovRes.json(),
        reqRes.json(),
        cdeRes.json(),
        scanRes.json(),
        traRes.json(),
        saqRes.json(),
        tpspRes.json(),
        scriptRes.json(),
        aocRes.json(),
      ]);

      setOverview(ovJson.data);
      setRequirements(reqJson.data || []);
      setCdeAssets(cdeJson.data || []);
      setScans(scanJson.data || []);
      setTras(traJson.data || []);
      setTpsps(tpspJson.data || []);
      setPaymentScripts(scriptJson.data || []);
      setAocReadiness(aocJson.data || null);
      if (saqJson.data) {
        setSaqProfile({
          entityRole: saqJson.data.entityRole || 'MERCHANT',
          merchantLevel: saqJson.data.merchantLevel || 'LEVEL_2',
          saqType: saqJson.data.saqType || 'SAQ_A_EP',
          acquirerName: saqJson.data.acquirerName || '',
          qsaFirm: saqJson.data.qsaFirm || '',
          annualScopeConfirmedDate: saqJson.data.annualScopeConfirmedDate || '',
          targetAocDate: saqJson.data.targetAocDate || '',
        });
      }
    } catch (err: any) {
      showMessage('error', err?.message || 'Unable to load PCI DSS module data');
    } finally {
      setLoading(false);
    }
  }, [showMessage]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openEditReq = (req: PciReqItem) => {
    setEditingReq(req);
    setEditStatus(req.status);
    setEditRationale(req.customizedRationale || '');
    setEditOwner(req.ownerName || req.ownerRole);
    setEditEvidence(req.evidenceRef || '');
  };

  const handleSaveRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReq) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/pci-dss/requirements/${editingReq.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: editStatus,
          customizedRationale: editRationale,
          ownerName: editOwner,
          evidenceRef: editEvidence,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `Failed (${res.status})`);
      setEditingReq(null);
      showMessage('success', `Saved PCI DSS Req ${editingReq.reqNumber} (${editStatus}).`);
      await loadAll();
    } catch (err: any) {
      showMessage('error', err?.message || 'Failed to update PCI DSS requirement');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/v1/pci-dss/cde-assets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(assetForm),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `Failed (${res.status})`);
      setShowAssetForm(false);
      setAssetForm({
        assetName: '',
        environmentZone: 'IN_SCOPE_CDE',
        cardDataTreatment: 'TOKENIZED_VAULT',
        networkSegmentVlan: '',
        mfaEnforcedReq842: true,
        encryptionAtRestVerified: true,
        segmentationVerified: true,
        owner: '',
        notes: '',
      });
      showMessage('success', 'CDE scope component registered.');
      await loadAll();
    } catch (err: any) {
      showMessage('error', err?.message || 'Failed to create CDE asset');
    } finally {
      setSaving(false);
    }
  };

  const toggleAssetFlag = async (
    asset: PciCdeAsset,
    field: 'mfaEnforcedReq842' | 'encryptionAtRestVerified' | 'segmentationVerified'
  ) => {
    try {
      const res = await fetch(`/api/v1/pci-dss/cde-assets/${asset.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: !asset[field] }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `Failed (${res.status})`);
      await loadAll();
    } catch (err: any) {
      showMessage('error', err?.message || 'Failed to update asset flag');
    }
  };

  const handleCreateScan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/v1/pci-dss/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(scanForm),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `Failed (${res.status})`);
      setShowScanForm(false);
      setScanForm({
        scanType: 'ASV_EXTERNAL',
        vendorOrQsa: '',
        scanDate: new Date().toISOString().split('T')[0],
        openCvss4PlusVulns: 0,
        scanResult: 'PASS',
        attestationRef: '',
        notes: '',
      });
      showMessage('success', `Logged ${json.data.scanType} scan (${json.data.scanResult}).`);
      await loadAll();
    } catch (err: any) {
      showMessage('error', err?.message || 'Failed to log scan');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateScanStatus = async (scan: PciScan, scanResult: PciScan['scanResult']) => {
    try {
      const res = await fetch(`/api/v1/pci-dss/scans/${scan.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scanResult,
          openCvss4PlusVulns: scanResult === 'PASS' ? 0 : scan.openCvss4PlusVulns,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `Failed (${res.status})`);
      await loadAll();
    } catch (err: any) {
      showMessage('error', err?.message || 'Failed to update scan result');
    }
  };

  const handleCreateTra = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/v1/pci-dss/tras', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(traForm),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `Failed (${res.status})`);
      setShowTraForm(false);
      setTraForm({
        requirementRef: '10.4.1.1',
        controlActivity: '',
        definedFrequency: 'Daily automated SIEM review',
        likelihood: 2,
        impact: 4,
        justification: '',
        approvedBy: '',
      });
      showMessage('success', 'Targeted Risk Analysis (Req 12.3.1) recorded.');
      await loadAll();
    } catch (err: any) {
      showMessage('error', err?.message || 'Failed to create TRA');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSaqProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/v1/pci-dss/saq-profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(saqProfile),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `Failed (${res.status})`);
      showMessage('success', 'PCI DSS SAQ / RoC merchant scope profile saved.');
      await loadAll();
    } catch (err: any) {
      showMessage('error', err?.message || 'Failed to save SAQ profile');
    } finally {
      setSaving(false);
    }
  };

  const handleExportAoc = async (format: 'json' | 'csv') => {
    try {
      const res = await fetch(`/api/v1/pci-dss/aoc-export?format=${format}`);
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `Export failed (${res.status})`);
      }
      const blob = await res.blob();
      const sha = res.headers.get('X-Skanda-Integrity-Sha256') || '';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `skanda-pci-dss-v4-aoc.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showMessage('success', `Exported PCI DSS AoC Dossier (${format.toUpperCase()}) · SHA-256: ${sha.slice(0, 12)}...`);
    } catch (err: any) {
      showMessage('error', err?.message || 'Failed to export AoC Dossier');
    }
  };

  const handleCreateTpsp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/v1/pci-dss/tpsp-vendors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tpspForm),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `Failed (${res.status})`);
      setShowTpspForm(false);
      setTpspForm({ vendorName: '', serviceScope: '', aocStatus: 'CURRENT', aocExpiryDate: '', req1285MatrixSigned: true, owner: '' });
      showMessage('success', 'TPSP vendor & Req 12.8.5 responsibility entry registered.');
      await loadAll();
    } catch (err: any) {
      showMessage('error', err?.message || 'Failed to register TPSP vendor');
    } finally {
      setSaving(false);
    }
  };

  const toggleTpsp1285 = async (vendor: PciTpspVendor) => {
    try {
      const res = await fetch(`/api/v1/pci-dss/tpsp-vendors/${vendor.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ req1285MatrixSigned: !vendor.req1285MatrixSigned }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || `Failed (${res.status})`);
      }
      await loadAll();
    } catch (err: any) {
      showMessage('error', err?.message || 'Failed to update TPSP vendor');
    }
  };

  const handleCreateScript = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/v1/pci-dss/payment-scripts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(scriptForm),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `Failed (${res.status})`);
      setShowScriptForm(false);
      setScriptForm({
        pagePath: '/checkout',
        scriptUrl: 'https://js.stripe.com/v3/',
        providerName: '',
        businessJustification: '',
        integrityMethod: 'SRI_HASH',
        sriDigestSha384: '',
        tamperAlertActive: true,
        approvalStatus: 'AUTHORIZED',
      });
      showMessage('success', 'Payment page script inventory record saved (Req 6.4.3).');
      await loadAll();
    } catch (err: any) {
      showMessage('error', err?.message || 'Failed to register payment script');
    } finally {
      setSaving(false);
    }
  };

  const toggleScriptTamper = async (sc: PciPaymentScript) => {
    try {
      const res = await fetch(`/api/v1/pci-dss/payment-scripts/${sc.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tamperAlertActive: !sc.tamperAlertActive }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || `Failed (${res.status})`);
      }
      await loadAll();
    } catch (err: any) {
      showMessage('error', err?.message || 'Failed to update script tamper monitoring');
    }
  };

  const filteredReqs = requirements.filter((r) => {
    if (selectedPrincipalReq !== 'ALL' && r.principalReq !== Number(selectedPrincipalReq)) return false;
    if (selectedStatusFilter !== 'ALL' && r.status !== selectedStatusFilter) return false;
    if (v4NewOnly && !r.isV4MandatoryNew) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      return (
        r.reqNumber.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const tabs: { id: PciTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview & 12 Requirements', icon: ShieldCheck },
    { id: 'requirements', label: `Requirements Matrix (${requirements.length || PCI_REQUIREMENTS.length})`, icon: ClipboardCheck },
    { id: 'cde_scope', label: `CDE Scope (${cdeAssets.length})`, icon: Server },
    { id: 'scans', label: `ASV & Pen Testing (${scans.length})`, icon: ScanSearch },
    { id: 'tpsp_scripts', label: `TPSP & Scripts (${tpsps.length + paymentScripts.length})`, icon: Code2 },
    { id: 'saq_tra', label: `SAQ / RoC & TRA (${tras.length})`, icon: CreditCard },
  ];

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-5 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 shrink-0">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  PCI-DSS v4.0.1 Payment Card Compliance Workbench
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
                  PCI SSC v4.0.1
                </span>
                {aocReadiness && (
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                      aocReadiness.readyForAttestation
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                        : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                    }`}
                  >
                    AoC Gates: {aocReadiness.passedGatesCount}/{aocReadiness.totalGatesCount}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-3xl leading-relaxed">
                Manage Requirements 1–12 ({PCI_REQUIREMENTS.length} operational controls), Customized Approach Controls Matrix rationales, CDE boundary & Req 8.4.2 MFA coverage, quarterly ASV scans, TPSP AoCs (12.8), payment scripts (6.4.3), and Targeted Risk Analyses (12.3.1). Zero raw PAN / CVV / Track data enforced (<code className="font-mono">422 RAW_PAN_PROHIBITED</code>).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleExportAoc('json')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              AoC JSON
            </button>
            <button
              type="button"
              onClick={() => handleExportAoc('csv')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              AoC CSV
            </button>
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh Posture
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-5">
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Readiness Score</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {overview ? `${overview.overallReadinessPercent}%` : '—'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {overview ? `${overview.satisfiedCount} / ${overview.totalRequirements} satisfied` : loading ? 'Loading...' : 'Unavailable'}
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">v4.0 Mandatory New</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {overview ? `${overview.v4MandatoryNewCount} Controls` : '—'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {overview ? `${overview.customizedApproachCount} customized approach` : ''}
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">CDE Assets & 8.4.2 MFA</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {overview ? `${overview.cdeMfaCoveredCount} / ${overview.cdeInScopeAssets}` : '0 / 0'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              In-scope nodes MFA verified
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Latest ASV Scan (11.3.2)</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {overview?.latestAsvStatus || 'NONE'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {overview ? `${overview.failingScansCount} failing scans logged` : ''}
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Attestation Scope</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {saqProfile.saqType.replace(/_/g, ' ')}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {overview ? `${overview.approvedTraCount} approved TRAs (12.3.1)` : ''}
            </div>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-xs font-semibold ${
            toast.kind === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-200'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.kind === 'error' ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      {/* Sub-Navigation Pills */}
      <div className="flex flex-wrap gap-2 bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                active
                  ? 'bg-blue-700 !text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── TAB 1: OVERVIEW & 12 PRINCIPAL REQUIREMENTS ────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(overview?.principalBreakdown || []).map((item) => (
              <div
                key={item.req}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-2xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400">
                      Requirement {item.req}
                    </span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {item.readinessPercent}%
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1 leading-snug">
                    {item.title}
                  </h3>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 mt-3 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all duration-300"
                      style={{ width: `${Math.min(100, item.readinessPercent)}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span>
                    {item.satisfiedReqs}/{item.totalReqs} satisfied · {item.gapReqs} gaps
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPrincipalReq(String(item.req));
                      setActiveTab('requirements');
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Inspect <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {aocReadiness && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Statutory AoC / QSA Certification Readiness Gates ({aocReadiness.passedGatesCount}/{aocReadiness.totalGatesCount} Passed)
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    aocReadiness.readyForAttestation
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                  }`}
                >
                  {aocReadiness.readyForAttestation ? 'READY FOR AOC' : 'ATTESTATION BLOCKED'}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {aocReadiness.gates.map((g) => (
                  <div
                    key={g.gateId}
                    className={`p-3 rounded-lg border text-xs ${
                      g.passed
                        ? 'bg-emerald-50/40 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-900'
                        : 'bg-rose-50/40 border-rose-200 dark:bg-rose-950/20 dark:border-rose-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        {g.passed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        )}
                        {g.title}
                      </span>
                      <span className="font-mono text-xs text-slate-500">{g.requirementRef}</span>
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">{g.detail}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 flex items-start gap-3">
            <Lock className="w-4 h-4 text-amber-700 dark:text-amber-400 mt-0.5 shrink-0" />
            <div className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              <strong>Zero-PAN / Non-Custodial Guard Active:</strong> SKANDA strictly prohibits storing raw Primary Account Numbers (13–19 digit Luhn-valid PANs), CVV2/CVC2, or magnetic stripe track data. Store only masked last-4 tokens, attestation IDs, and scan references; raw PAN/SAD inputs are rejected with HTTP <code className="font-mono">422 RAW_PAN_PROHIBITED</code>.
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: REQUIREMENTS MATRIX ─────────────────────────────────────────── */}
      {activeTab === 'requirements' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search PCI requirement number (e.g. 6.4.3, 8.4.2, 11.6.1) or control..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <select
              value={selectedPrincipalReq}
              onChange={(e) => setSelectedPrincipalReq(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="ALL">All 12 Principal Requirements</option>
              {PCI_PRINCIPAL_REQUIREMENTS.map((p) => (
                <option key={p.req} value={String(p.req)}>
                  Req {p.req}: {p.title.slice(0, 38)}...
                </option>
              ))}
            </select>

            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="NOT_ASSESSED">Not Assessed</option>
              <option value="IN_PLACE">In Place</option>
              <option value="CUSTOMIZED_APPROACH">Customized Approach</option>
              <option value="COMPENSATING_CONTROL">Compensating Control</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="NOT_IN_PLACE">Not in Place (Gap)</option>
              <option value="NOT_APPLICABLE">N/A (Out of Scope)</option>
            </select>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer px-2">
              <input
                type="checkbox"
                checked={v4NewOnly}
                onChange={(e) => setV4NewOnly(e.target.checked)}
                className="rounded border-slate-300"
              />
              v4.0 New Only
            </label>
          </div>

          <div className="space-y-2.5">
            {filteredReqs.map((req) => {
              const badge = STATUS_BADGE[req.status];
              return (
                <div
                  key={req.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-2xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100">
                        Req {req.reqNumber}
                      </span>
                      {req.isV4MandatoryNew && (
                        <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800">
                          v4.0 Mandatory New
                        </span>
                      )}
                      {req.approachSupport === 'DEFINED_ONLY' && (
                        <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          Defined-Only
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openEditReq(req)}
                      className="self-start sm:self-auto px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 !text-white transition cursor-pointer"
                    >
                      Assess / Update
                    </button>
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-2">{req.title}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{req.description}</p>

                  {req.customizedRationale && (
                    <div className="mt-2 px-3 py-2 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 text-xs text-indigo-900 dark:text-indigo-200">
                      <strong>Rationale / Controls Matrix:</strong> {req.customizedRationale}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <div>
                      Owner: <strong className="text-slate-700 dark:text-slate-300">{req.ownerName}</strong>
                      {req.evidenceRef && (
                        <> · Evidence: <strong className="text-slate-700 dark:text-slate-300">{req.evidenceRef}</strong></>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {req.crosswalk.iso27001 && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">
                          ISO: {req.crosswalk.iso27001.join(', ')}
                        </span>
                      )}
                      {req.crosswalk.nist80053 && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">
                          NIST: {req.crosswalk.nist80053.join(', ')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Requirement Assessment Modal */}
      {editingReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-2xl space-y-4">
            <div>
              <div className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400">
                PCI DSS v4.0.1 · Requirement {editingReq.reqNumber} ({editingReq.approachSupport})
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{editingReq.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{editingReq.testingProcedureSummary}</p>
            </div>

            <form onSubmit={handleSaveRequirement} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Compliance Status
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as PciReqStatus)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="NOT_ASSESSED">Not Assessed</option>
                  <option value="IN_PLACE">In Place (Defined Approach)</option>
                  <option
                    value="CUSTOMIZED_APPROACH"
                    disabled={editingReq.approachSupport === 'DEFINED_ONLY'}
                  >
                    Customized Approach (Appendix D Controls Matrix Required)
                  </option>
                  <option value="COMPENSATING_CONTROL">Compensating Control (Appendix B Worksheet)</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="NOT_IN_PLACE">Not in Place (Gap)</option>
                  <option value="NOT_APPLICABLE">N/A (Scope Exclusion Rationale Required)</option>
                </select>
              </div>

              {(editStatus === 'CUSTOMIZED_APPROACH' ||
                editStatus === 'COMPENSATING_CONTROL' ||
                editStatus === 'NOT_APPLICABLE') && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {editStatus === 'NOT_APPLICABLE'
                      ? 'Scope Exclusion Rationale (>= 10 chars)'
                      : 'Controls Matrix / Compensating Control Rationale (>= 15 chars)'}
                  </label>
                  <textarea
                    rows={3}
                    value={editRationale}
                    onChange={(e) => setEditRationale(e.target.value)}
                    placeholder="Document alternative security control design, TRA link, or segmentation justification..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Control Owner
                  </label>
                  <input
                    type="text"
                    value={editOwner}
                    onChange={(e) => setEditOwner(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Evidence Reference ID
                  </label>
                  <input
                    type="text"
                    value={editEvidence}
                    onChange={(e) => setEditEvidence(e.target.value)}
                    placeholder="e.g. evd-pci-mfa-2026"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingReq(null)}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 !text-white cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Assessment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── TAB 3: CDE SCOPE & SEGMENTATION ────────────────────────────────────── */}
      {activeTab === 'cde_scope' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Cardholder Data Environment (CDE) Inventory & Req 8.4.2 MFA Coverage
            </h3>
            <button
              type="button"
              onClick={() => setShowAssetForm(!showAssetForm)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 !text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Register CDE System
            </button>
          </div>

          {showAssetForm && (
            <form
              onSubmit={handleCreateAsset}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  required
                  placeholder="Asset / System Name (e.g. Checkout Tokenization API)"
                  value={assetForm.assetName}
                  onChange={(e) => setAssetForm({ ...assetForm, assetName: e.target.value })}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
                <select
                  value={assetForm.environmentZone}
                  onChange={(e) => setAssetForm({ ...assetForm, environmentZone: e.target.value as any })}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="IN_SCOPE_CDE">Category 1: In-Scope CDE</option>
                  <option value="CONNECTED_TO_CDE">Category 2: Connected-to / Security-Impacting</option>
                  <option value="OUT_OF_SCOPE_SEGMENTED">Category 3: Out-of-Scope Segmented</option>
                </select>
                <select
                  value={assetForm.cardDataTreatment}
                  onChange={(e) => setAssetForm({ ...assetForm, cardDataTreatment: e.target.value as any })}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="TOKENIZED_VAULT">Tokenized Vault (No Raw PAN Stored)</option>
                  <option value="AES256_ENCRYPTED">AES-256 + HSM Key Rotation</option>
                  <option value="TRANSIENT_MEMORY_ONLY">Transient Memory Only (Zero Disk CHD)</option>
                  <option value="NO_CHD">No Cardholder Data (Security/Logging System)</option>
                </select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  placeholder="VPC / VLAN Segment (e.g. prod-cde-vpc-10.42.0.0/20)"
                  value={assetForm.networkSegmentVlan}
                  onChange={(e) => setAssetForm({ ...assetForm, networkSegmentVlan: e.target.value })}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
                <input
                  placeholder="System Owner"
                  value={assetForm.owner}
                  onChange={(e) => setAssetForm({ ...assetForm, owner: e.target.value })}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex flex-wrap gap-4 text-xs text-slate-700 dark:text-slate-300">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={assetForm.mfaEnforcedReq842}
                    onChange={(e) => setAssetForm({ ...assetForm, mfaEnforcedReq842: e.target.checked })}
                  />
                  Req 8.4.2 Universal MFA Verified
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={assetForm.encryptionAtRestVerified}
                    onChange={(e) => setAssetForm({ ...assetForm, encryptionAtRestVerified: e.target.checked })}
                  />
                  Req 3.5.1 Strong Cryptography Verified
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={assetForm.segmentationVerified}
                    onChange={(e) => setAssetForm({ ...assetForm, segmentationVerified: e.target.checked })}
                  />
                  Req 1.4.1 / 11.4.5 Segmentation Verified
                </label>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 !text-white cursor-pointer"
                >
                  Save CDE Asset
                </button>
              </div>
            </form>
          )}

          {cdeAssets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No CDE scope components registered yet. Add payment gateways, tokenization services, and connected systems to prove Req 12.5.2 scope validation.
            </div>
          ) : (
            <div className="space-y-2.5">
              {cdeAssets.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">{a.assetName}</span>
                      <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                        {a.environmentZone}
                      </span>
                      <span className="px-2 py-0.5 rounded text-xs font-mono bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {a.cardDataTreatment}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Segment: {a.networkSegmentVlan || 'Not specified'} · Owner: {a.owner}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => toggleAssetFlag(a, 'mfaEnforcedReq842')}
                      className={`px-2.5 py-1 rounded text-xs font-semibold border cursor-pointer ${
                        a.mfaEnforcedReq842
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
                          : 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-300'
                      }`}
                    >
                      8.4.2 MFA: {a.mfaEnforcedReq842 ? 'YES' : 'MISSING'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleAssetFlag(a, 'segmentationVerified')}
                      className={`px-2.5 py-1 rounded text-xs font-semibold border cursor-pointer ${
                        a.segmentationVerified
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
                          : 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300'
                      }`}
                    >
                      Segmentation: {a.segmentationVerified ? 'Verified' : 'Unverified'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 4: ASV SCANS & PEN TESTING ─────────────────────────────────────── */}
      {activeTab === 'scans' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              ASV External Scans (90-Day Req 11.3.2) & CDE Penetration Tests (Req 11.4)
            </h3>
            <button
              type="button"
              onClick={() => setShowScanForm(!showScanForm)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 !text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Log ASV / Pentest Scan
            </button>
          </div>

          {showScanForm && (
            <form
              onSubmit={handleCreateScan}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
            >
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <select
                  value={scanForm.scanType}
                  onChange={(e) => setScanForm({ ...scanForm, scanType: e.target.value as any })}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="ASV_EXTERNAL">Quarterly ASV External (11.3.2)</option>
                  <option value="INTERNAL_VULN">Quarterly Internal Auth Scan (11.3.1)</option>
                  <option value="CDE_PENTEST">Annual CDE Pentest (11.4.2/3)</option>
                  <option value="SEGMENTATION_PENTEST">Segmentation Pentest (11.4.5/6)</option>
                </select>
                <input
                  required
                  placeholder="ASV Vendor or QSA Firm"
                  value={scanForm.vendorOrQsa}
                  onChange={(e) => setScanForm({ ...scanForm, vendorOrQsa: e.target.value })}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
                <input
                  type="date"
                  required
                  value={scanForm.scanDate}
                  onChange={(e) => setScanForm({ ...scanForm, scanDate: e.target.value })}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Open CVSS >= 4.0 Findings"
                  value={scanForm.openCvss4PlusVulns}
                  onChange={(e) =>
                    setScanForm({ ...scanForm, openCvss4PlusVulns: Number(e.target.value) || 0 })
                  }
                  className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  placeholder="Attestation Certificate / Report Ref"
                  value={scanForm.attestationRef}
                  onChange={(e) => setScanForm({ ...scanForm, attestationRef: e.target.value })}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
                <input
                  placeholder="Scope / Target Hosts Notes"
                  value={scanForm.notes}
                  onChange={(e) => setScanForm({ ...scanForm, notes: e.target.value })}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 !text-white cursor-pointer"
                >
                  Save Scan Record
                </button>
              </div>
            </form>
          )}

          {scans.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No ASV scans or penetration test records logged yet. Any open vulnerability with CVSS &gt;= 4.0 automatically forces a failing ASV status per PCI SSC rules.
            </div>
          ) : (
            <div className="space-y-2.5">
              {scans.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">{s.scanType}</span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border ${
                          s.scanResult === 'PASS'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
                            : s.scanResult === 'FAIL'
                              ? 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-300'
                              : 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {s.scanResult === 'PASS' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : s.scanResult === 'FAIL' ? (
                          <XCircle className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {s.scanResult}
                      </span>
                      <span className="text-xs font-mono text-slate-600 dark:text-slate-400">
                        CVSS&gt;=4.0 Open: {s.openCvss4PlusVulns}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Vendor/QSA: {s.vendorOrQsa} · Completed: {s.scanDate} · Next Due: <strong>{s.nextDueDate}</strong>
                      {s.attestationRef && <> · Ref: {s.attestationRef}</>}
                    </div>
                  </div>
                  <select
                    value={s.scanResult}
                    onChange={(e) => handleUpdateScanStatus(s, e.target.value as any)}
                    className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="PASS">PASS (Zero CVSS &gt;= 4.0)</option>
                    <option value="REMEDIATING">REMEDIATING</option>
                    <option value="FAIL">FAIL</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 5: SAQ / ROC & TARGETED RISK ANALYSIS (TRA) ─────────────────────── */}
      {activeTab === 'saq_tra' && (
        <div className="space-y-5">
          {/* SAQ / RoC Classification Profile */}
          <form
            onSubmit={handleSaveSaqProfile}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Merchant / Service Provider SAQ & RoC Attestation Scope
              </h3>
              <button
                type="submit"
                disabled={saving}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 !text-white cursor-pointer"
              >
                Save Scope Profile
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Entity Classification
                </label>
                <select
                  value={saqProfile.entityRole}
                  onChange={(e) => setSaqProfile({ ...saqProfile, entityRole: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="MERCHANT">Merchant</option>
                  <option value="SERVICE_PROVIDER">TPSP / Payment Service Provider</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Compliance Level
                </label>
                <select
                  value={saqProfile.merchantLevel}
                  onChange={(e) => setSaqProfile({ ...saqProfile, merchantLevel: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="LEVEL_1">Level 1 (&gt;6M Txns / RoC)</option>
                  <option value="LEVEL_2">Level 2 (1M–6M Txns)</option>
                  <option value="LEVEL_3">Level 3 (20k–1M eComm Txns)</option>
                  <option value="LEVEL_4">Level 4 (&lt;20k eComm Txns)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  SAQ / RoC Track
                </label>
                <select
                  value={saqProfile.saqType}
                  onChange={(e) => setSaqProfile({ ...saqProfile, saqType: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="SAQ_A">SAQ A (Outsourced Hosted Payment Page)</option>
                  <option value="SAQ_A_EP">SAQ A-EP (Direct Post / JS Script Impacting)</option>
                  <option value="SAQ_B">SAQ B (Imprint / Standalone Dial-Out Terminals)</option>
                  <option value="SAQ_C">SAQ C (Payment App Connected to Internet)</option>
                  <option value="SAQ_D_MERCHANT">SAQ D Merchant (Full Scope)</option>
                  <option value="SAQ_D_SERVICE_PROVIDER">SAQ D Service Provider</option>
                  <option value="QSA_ROC">QSA Report on Compliance (RoC)</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                placeholder="Acquiring Bank / Card Brand Reporting Entity"
                value={saqProfile.acquirerName}
                onChange={(e) => setSaqProfile({ ...saqProfile, acquirerName: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <input
                placeholder="Assigned QSA Assessor Firm (if applicable)"
                value={saqProfile.qsaFirm}
                onChange={(e) => setSaqProfile({ ...saqProfile, qsaFirm: e.target.value })}
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </form>

          {/* Targeted Risk Analysis Register */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Targeted Risk Analysis (TRA) Register (Req 12.3.1 / 12.3.2)
              </h3>
              <button
                type="button"
                onClick={() => setShowTraForm(!showTraForm)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 !text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add TRA Justification
              </button>
            </div>

            {showTraForm && (
              <form
                onSubmit={handleCreateTra}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    required
                    placeholder="PCI Req Ref (e.g. 5.3.2.1, 10.4.1.1)"
                    value={traForm.requirementRef}
                    onChange={(e) => setTraForm({ ...traForm, requirementRef: e.target.value })}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                  <input
                    required
                    placeholder="Control Activity (e.g. POI Tamper Check)"
                    value={traForm.controlActivity}
                    onChange={(e) => setTraForm({ ...traForm, controlActivity: e.target.value })}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                  <input
                    required
                    placeholder="TRA-Defined Frequency (e.g. Monthly)"
                    value={traForm.definedFrequency}
                    onChange={(e) => setTraForm({ ...traForm, definedFrequency: e.target.value })}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  placeholder="Risk factors, threat likelihood, compensating controls, and frequency justification..."
                  value={traForm.justification}
                  onChange={(e) => setTraForm({ ...traForm, justification: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs">
                    <label className="text-slate-700 dark:text-slate-300">
                      Likelihood (1-5):
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={traForm.likelihood}
                        onChange={(e) => setTraForm({ ...traForm, likelihood: Number(e.target.value) })}
                        className="ml-1.5 w-14 px-2 py-1 rounded border border-slate-300 dark:border-slate-700"
                      />
                    </label>
                    <label className="text-slate-700 dark:text-slate-300">
                      Impact (1-5):
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={traForm.impact}
                        onChange={(e) => setTraForm({ ...traForm, impact: Number(e.target.value) })}
                        className="ml-1.5 w-14 px-2 py-1 rounded border border-slate-300 dark:border-slate-700"
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 !text-white cursor-pointer"
                  >
                    Save TRA
                  </button>
                </div>
              </form>
            )}

            {tras.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No Targeted Risk Analyses logged yet. PCI DSS v4.0.1 mandates TRA records whenever control frequencies or Customized Approach controls are defined.
              </div>
            ) : (
              <div className="space-y-2.5">
                {tras.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400">
                          Req {t.requirementRef}
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">{t.controlActivity}</span>
                        <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {t.status} · Score {t.riskScore} ({t.riskLevel})
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                        Cadence: <strong>{t.definedFrequency}</strong> · {t.justification}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 6: TPSP VENDORS (12.8) & PAYMENT SCRIPTS (6.4.3 / 11.6.1) ─────── */}
      {activeTab === 'tpsp_scripts' && (
        <div className="space-y-6">
          {/* Payment Page Script Inventory (Reqs 6.4.3 & 11.6.1) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Code2 className="w-4 h-4 text-blue-700" />
                Payment Page Script Inventory & Tamper Monitor (Reqs 6.4.3 & 11.6.1)
              </h3>
              <button
                type="button"
                onClick={() => setShowScriptForm(!showScriptForm)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 !text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Authorize Payment Script
              </button>
            </div>

            {showScriptForm && (
              <form
                onSubmit={handleCreateScript}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    required
                    placeholder="Payment Page Path (e.g. /checkout)"
                    value={scriptForm.pagePath}
                    onChange={(e) => setScriptForm({ ...scriptForm, pagePath: e.target.value })}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                  <input
                    required
                    placeholder="HTTPS Script URL (e.g. https://js.stripe.com/v3/)"
                    value={scriptForm.scriptUrl}
                    onChange={(e) => setScriptForm({ ...scriptForm, scriptUrl: e.target.value })}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                  <select
                    value={scriptForm.integrityMethod}
                    onChange={(e) => setScriptForm({ ...scriptForm, integrityMethod: e.target.value as any })}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="SRI_HASH">Subresource Integrity (SRI SHA-384)</option>
                    <option value="CSP_HASH_NONCE">CSP Hash / Strict Nonce</option>
                    <option value="SELF_HOSTED">Self-Hosted Signed Bundle</option>
                    <option value="PENDING">Pending Integrity Verification</option>
                  </select>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Written Business Justification (Req 6.4.3 mandatory)"
                    value={scriptForm.businessJustification}
                    onChange={(e) => setScriptForm({ ...scriptForm, businessJustification: e.target.value })}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                  <input
                    placeholder="SHA-384 SRI Digest or CSP Policy Ref"
                    value={scriptForm.sriDigestSha384}
                    onChange={(e) => setScriptForm({ ...scriptForm, sriDigestSha384: e.target.value })}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={scriptForm.tamperAlertActive}
                      onChange={(e) => setScriptForm({ ...scriptForm, tamperAlertActive: e.target.checked })}
                    />
                    Req 11.6.1 Tamper & HTTP Header Change Monitor Active
                  </label>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 !text-white cursor-pointer"
                  >
                    Save Script Authorization
                  </button>
                </div>
              </form>
            )}

            {paymentScripts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No payment page client-side scripts registered yet (Req 6.4.3 / 11.6.1).
              </div>
            ) : (
              <div className="space-y-2.5">
                {paymentScripts.map((sc) => (
                  <div
                    key={sc.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400">
                          {sc.pagePath}
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">{sc.scriptUrl}</span>
                        <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {sc.integrityMethod}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                        Justification: {sc.businessJustification}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleScriptTamper(sc)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold border cursor-pointer shrink-0 ${
                        sc.tamperAlertActive
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
                          : 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-300'
                      }`}
                    >
                      11.6.1 Monitor: {sc.tamperAlertActive ? 'ACTIVE' : 'OFF'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* TPSP Vendor Register (Reqs 12.8.1–12.8.5) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-700" />
                Third-Party Service Providers (TPSP) & Req 12.8.5 Matrices
              </h3>
              <button
                type="button"
                onClick={() => setShowTpspForm(!showTpspForm)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 !text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Register TPSP Vendor
              </button>
            </div>

            {showTpspForm && (
              <form
                onSubmit={handleCreateTpsp}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
              >
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <input
                    required
                    placeholder="Provider Name (e.g. Stripe Payments)"
                    value={tpspForm.vendorName}
                    onChange={(e) => setTpspForm({ ...tpspForm, vendorName: e.target.value })}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                  <input
                    required
                    placeholder="Scope (e.g. Hosted Checkout & Token Vault)"
                    value={tpspForm.serviceScope}
                    onChange={(e) => setTpspForm({ ...tpspForm, serviceScope: e.target.value })}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                  <select
                    value={tpspForm.aocStatus}
                    onChange={(e) => setTpspForm({ ...tpspForm, aocStatus: e.target.value as any })}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="CURRENT">AoC Current (&lt; 12 mo)</option>
                    <option value="PENDING_RENEWAL">Pending Annual Renewal</option>
                    <option value="EXPIRED">Expired</option>
                    <option value="MISSING">Missing AoC</option>
                  </select>
                  <input
                    type="date"
                    placeholder="AoC Expiry Date"
                    value={tpspForm.aocExpiryDate}
                    onChange={(e) => setTpspForm({ ...tpspForm, aocExpiryDate: e.target.value })}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tpspForm.req1285MatrixSigned}
                      onChange={(e) => setTpspForm({ ...tpspForm, req1285MatrixSigned: e.target.checked })}
                    />
                    Req 12.8.5 Written Responsibility Matrix Signed
                  </label>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 !text-white cursor-pointer"
                  >
                    Save TPSP Record
                  </button>
                </div>
              </form>
            )}

            {tpsps.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No Third-Party Service Providers logged yet (Req 12.8.1–12.8.5).
              </div>
            ) : (
              <div className="space-y-2.5">
                {tpsps.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">{v.vendorName}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${
                            v.aocStatus === 'CURRENT'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
                              : 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-300'
                          }`}
                        >
                          AoC: {v.aocStatus}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Scope: {v.serviceScope} {v.aocExpiryDate ? `· AoC Expiry: ${v.aocExpiryDate}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleTpsp1285(v)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold border cursor-pointer shrink-0 ${
                        v.req1285MatrixSigned
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
                          : 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300'
                      }`}
                    >
                      12.8.5 Matrix: {v.req1285MatrixSigned ? 'SIGNED' : 'UNSIGNED'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
