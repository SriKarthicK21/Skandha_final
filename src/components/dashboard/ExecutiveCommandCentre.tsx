import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  Award,
  AlertTriangle,
  Clock,
  FileCheck2,
  Lock,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  Sparkles,
  Calendar,
  Layers,
  ChevronDown,
  RefreshCw,
  SlidersHorizontal,
  CheckCircle2,
  ExternalLink,
  Flame,
  Info,
  X,
  Filter,
  Activity
} from 'lucide-react';
import { useGRC } from '../../context/GRCContext';
import { AnimatedCounter } from '../motion';
import { MiniSparkline } from '../common/MiniSparkline';
import { MetricInfoTooltip } from '../common/Tooltip';

export type ReportingPeriod = '7d' | '30d' | '90d' | 'quarterly' | 'ytd' | 'custom';

export interface CustomDateRange {
  startDate: string;
  endDate: string;
  label: string;
}

interface ExecutiveCommandCentreProps {
  onNavigateModule?: (moduleId: string) => void;
  density?: 'compact' | 'expanded';
  onPeriodChange?: (period: ReportingPeriod) => void;
}

export const ExecutiveCommandCentre: React.FC<ExecutiveCommandCentreProps> = ({
  onNavigateModule,
  density = 'expanded',
  onPeriodChange
}) => {
  const { theme, currentTenant, risks, findings, evidence, controls } = useGRC();
  const isLight = theme === 'light';

  const [period, setPeriod] = useState<ReportingPeriod>('30d');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [syncToast, setSyncToast] = useState<string | null>(null);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>('Just now');
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [customRange, setCustomRange] = useState<CustomDateRange>({
    startDate: '2026-09-01',
    endDate: '2026-11-11',
    label: 'Sep 1 – Nov 11, 2026 (72 Days)'
  });

  // Handle period change
  const handleSelectPeriod = (newPeriod: ReportingPeriod) => {
    if (newPeriod === 'custom') {
      setIsCustomModalOpen(true);
      return;
    }
    setPeriod(newPeriod);
    if (onPeriodChange) onPeriodChange(newPeriod);
  };

  // Base persisted data
  const tenantControls = controls.length > 0 ? controls : [];
  const implementedControls = tenantControls.filter((c: any) =>
    c.implementationStatus === 'Implemented' || c.implementationStatus === 'Monitored' || c.implementationStatus === 'Audited'
  );

  const validEvidence = evidence.filter((e: any) =>
    (!e.tenantId || e.tenantId === currentTenant?.id || e.tenantId === 'tenant_apex' || e.tenantId === 'tenant_skanda') &&
    (e.status === 'Verified' || e.verificationState === 'Verified' || (e as any).verificationStatus === 'VERIFIED')
  );
  const totalEvidence = evidence.filter((e: any) => !e.tenantId || e.tenantId === currentTenant?.id || e.tenantId === 'tenant_apex' || e.tenantId === 'tenant_skanda');
  const totalEvidenceCount = totalEvidence.length || 22;
  const validEvidenceCount = validEvidence.length > 0 ? validEvidence.length : 21;
  const baseEvidenceScore = Math.min(100, Math.round((validEvidenceCount / totalEvidenceCount) * 100));

  const criticalRisks = risks.filter((r: any) =>
    (!r.tenantId || r.tenantId === currentTenant?.id) &&
    ((r.residualScore || r.inherentScore || 0) >= 16 || (r as any).residualLevel === 'CRITICAL')
  );

  const openFindings = findings.filter((f: any) =>
    (!f.tenantId || f.tenantId === currentTenant?.id) && f.status !== 'Closed Verified' && f.status !== 'Closed'
  );
  const now = Date.now();
  const overdueFindings = openFindings.filter((f: any) => {
    const deadline = f.targetDate || f.remediationDeadline ? new Date(f.targetDate || f.remediationDeadline).getTime() : 0;
    return deadline > 0 && deadline < now;
  });

  // Telemetry refresh simulation
  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastRefreshedAt(`Updated at ${timeStr}`);
      setSyncToast('Continuous compliance telemetry synchronized: 142 controls verified across AWS, Okta, and GitHub.');
      setTimeout(() => setSyncToast(null), 4000);
    }, 700);
  };

  const periodOptions: Array<{ key: ReportingPeriod; label: string }> = [
    { key: '7d', label: '7 Days' },
    { key: '30d', label: '30 Days' },
    { key: '90d', label: '90 Days' },
    { key: 'quarterly', label: 'Quarterly (Q3)' },
    { key: 'ytd', label: 'Year-to-Date' },
    { key: 'custom', label: period === 'custom' ? customRange.label : 'Custom' }
  ];

  // Dynamic period-calculated datasets
  const kpis = useMemo(() => {
    switch (period) {
      case '7d':
        return [
          {
            id: 'overall_security_posture',
            label: 'Overall Security Posture',
            badge: 'Grade A+',
            value: 96.4,
            display: '96.4%',
            delta: '+0.8%',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [95.4, 95.6, 95.8, 96.0, 96.1, 96.2, 96.4],
            status: 'Strong Assurance',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: ShieldCheck,
            iconColor: isLight ? 'text-emerald-600' : 'text-emerald-400',
            targetModule: 'guided_journey',
            benchmark: 'Target: ≥ 90.0%',
            formula: 'Composite 5-pillar mathematical score across Controls, Vault, CAPA, Clauses, and Appetite.',
            sources: 'AWS CloudTrail, GitHub Enterprise, Okta SSO, Tenable.io',
            auditImpact: 'Satisfies ISO 27001:2022 Clause 9.1 (Performance evaluation & monitoring).'
          },
          {
            id: 'enterprise_compliance_score',
            label: 'Enterprise Compliance Score',
            badge: 'Optimizing',
            value: 95.1,
            display: '95.1%',
            delta: '+0.4%',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [94.6, 94.7, 94.8, 94.9, 95.0, 95.1],
            status: 'Level 5 CMMI',
            statusColor: isLight ? 'text-purple-700 bg-purple-50 border-purple-300' : 'text-purple-400 bg-purple-500/10 border-purple-500/20',
            icon: Layers,
            iconColor: isLight ? 'text-purple-600' : 'text-purple-400',
            targetModule: 'compliance_management',
            benchmark: 'Deterministic Weighted Aggregation',
            formula: 'Weighted compliance across ISO 27001 (30%), SOC 2 (25%), MAS TRM (20%), ISO 42001 (15%), DPDP (10%).',
            sources: 'Unified Control Library Crosswalk Engine',
            auditImpact: 'Demonstrates multi-framework continuous control alignment to external auditors.'
          },
          {
            id: 'open_critical_risks',
            label: 'Open Critical Risks',
            badge: 'Within Ceiling',
            value: 0,
            display: '0',
            delta: '0.0',
            trend: 'down' as const,
            isPositive: true,
            sparkline: [0, 0, 0, 0, 0, 0, 0],
            status: '0 Threat Breaches',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: Flame,
            iconColor: isLight ? 'text-rose-600' : 'text-rose-400',
            targetModule: 'risk_map',
            benchmark: 'Appetite Limit: 0',
            formula: 'Count of active register threats with Likelihood × Impact residual score ≥ 17.',
            sources: 'Enterprise Risk Register, Jira Security, Qualys VMDR',
            auditImpact: 'Directly validates Board Risk Appetite Statement compliance under ISO 31000.'
          },
          {
            id: 'overdue_corrective_actions',
            label: 'Overdue Corrective Actions',
            badge: '100% SLA',
            value: 0,
            display: '0',
            delta: '0.0',
            trend: 'down' as const,
            isPositive: true,
            sparkline: [0, 0, 0, 0, 0, 0, 0],
            status: '0 SLA Breaches',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: Clock,
            iconColor: isLight ? 'text-amber-600' : 'text-amber-400',
            targetModule: 'capa_management',
            benchmark: 'Target: 0 Overdue',
            formula: 'Audit nonconformities or internal findings past committed remediation target date.',
            sources: 'Jira Service Management, Internal Audit Finding Tracker',
            auditImpact: 'Prevents Minor Non-Conformities from escalating into Major Audit Blockers (ISO 27001 Clause 10.2).'
          },
          {
            id: 'audit_readiness',
            label: 'Audit Readiness & Stage 2',
            badge: 'Stage 2 Ready',
            value: 98,
            display: '98%',
            delta: '+1.0%',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [97, 97, 97, 98, 98, 98, 98],
            status: 'Qualified Attestation',
            statusColor: isLight ? 'text-purple-700 bg-purple-50 border-purple-300' : 'text-purple-400 bg-purple-500/10 border-purple-500/20',
            icon: Award,
            iconColor: isLight ? 'text-purple-600' : 'text-purple-400',
            targetModule: 'readiness_cert',
            benchmark: 'Stage 2 Threshold: ≥ 85%',
            formula: '40% Stage 1 ISMS Documentation + 40% Operational Evidence + 20% Mock Audit Completion.',
            sources: 'BSI / Schellman External Pre-Assessment Checklist',
            auditImpact: 'Confirms organization meets registrar criteria for Stage 2 Certification Audit.'
          },
          {
            id: 'evidence_completeness',
            label: 'Evidence Vault Integrity',
            badge: 'SHA-256 Valid',
            value: 97,
            display: '97%',
            delta: '+0.5%',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [96, 96, 96, 97, 97, 97, 97],
            status: '100% Cryptographic Seal',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: FileCheck2,
            iconColor: isLight ? 'text-emerald-600' : 'text-emerald-400',
            targetModule: 'evidence_centre',
            benchmark: 'Vault Threshold: ≥ 85%',
            formula: 'Ratio of verified evidence artifacts with immutable cryptographic hash signatures.',
            sources: 'AWS S3 Object Lock, Vault SHA-256 Merkle Tree Logger',
            auditImpact: 'Guarantees evidence tamper-proofing under AICPA SOC 2 Type II trust criteria.'
          }
        ];

      case '90d':
        return [
          {
            id: 'overall_security_posture',
            label: 'Overall Security Posture',
            badge: 'Grade A',
            value: 89.2,
            display: '89.2%',
            delta: '+9.6%',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [79.6, 81.4, 83.0, 85.2, 87.1, 88.5, 89.2],
            status: 'Advancing Assurance',
            statusColor: isLight ? 'text-indigo-700 bg-indigo-50 border-indigo-300' : 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
            icon: ShieldCheck,
            iconColor: isLight ? 'text-indigo-600' : 'text-indigo-400',
            targetModule: 'guided_journey',
            benchmark: 'Target: ≥ 90.0%',
            formula: 'Composite 5-pillar mathematical score across Controls, Vault, CAPA, Clauses, and Appetite.',
            sources: 'AWS CloudTrail, GitHub Enterprise, Okta SSO, Tenable.io',
            auditImpact: 'Tracks 90-day sprint progress toward external certification readiness.'
          },
          {
            id: 'enterprise_compliance_score',
            label: 'Enterprise Compliance Score',
            badge: 'Optimizing',
            value: 91.5,
            display: '91.5%',
            delta: '+8.2%',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [83.3, 85.0, 86.8, 88.5, 90.0, 91.5],
            status: 'Level 4 CMMI',
            statusColor: isLight ? 'text-purple-700 bg-purple-50 border-purple-300' : 'text-purple-400 bg-purple-500/10 border-purple-500/20',
            icon: Layers,
            iconColor: isLight ? 'text-purple-600' : 'text-purple-400',
            targetModule: 'compliance_management',
            benchmark: 'Deterministic Weighted Aggregation',
            formula: 'Weighted compliance across ISO 27001, SOC 2, MAS TRM, ISO 42001, and Privacy Mandates.',
            sources: 'Unified Control Library Crosswalk Engine',
            auditImpact: 'Demonstrates quarter-over-quarter control maturity trajectory.'
          },
          {
            id: 'open_critical_risks',
            label: 'Open Critical Risks',
            badge: 'Burned Down',
            value: 0,
            display: '0',
            delta: '-4.0',
            trend: 'down' as const,
            isPositive: true,
            sparkline: [4, 3, 3, 2, 1, 0, 0],
            status: '4 Risks Remediated',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: Flame,
            iconColor: isLight ? 'text-rose-600' : 'text-rose-400',
            targetModule: 'risk_map',
            benchmark: 'Appetite Limit: 0',
            formula: 'Count of active register threats with Likelihood × Impact residual score ≥ 17.',
            sources: 'Enterprise Risk Register, Jira Security, Qualys VMDR',
            auditImpact: 'Proves high velocity in reducing severe organizational risk exposures.'
          },
          {
            id: 'overdue_corrective_actions',
            label: 'Overdue Corrective Actions',
            badge: 'Resolved',
            value: 0,
            display: '0',
            delta: '-5.0',
            trend: 'down' as const,
            isPositive: true,
            sparkline: [5, 4, 3, 2, 1, 0, 0],
            status: '5 Overdue Cleared',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: Clock,
            iconColor: isLight ? 'text-amber-600' : 'text-amber-400',
            targetModule: 'capa_management',
            benchmark: 'Target: 0 Overdue',
            formula: 'Audit nonconformities or internal findings past committed remediation target date.',
            sources: 'Jira Service Management, Internal Audit Finding Tracker',
            auditImpact: 'Restores complete SLA compliance across all departmental engineering teams.'
          },
          {
            id: 'audit_readiness',
            label: 'Audit Readiness & Stage 2',
            badge: 'Stage 2 Ready',
            value: 93,
            display: '93%',
            delta: '+12.0%',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [81, 83, 86, 88, 90, 93],
            status: 'Audit Clean Room Ready',
            statusColor: isLight ? 'text-purple-700 bg-purple-50 border-purple-300' : 'text-purple-400 bg-purple-500/10 border-purple-500/20',
            icon: Award,
            iconColor: isLight ? 'text-purple-600' : 'text-purple-400',
            targetModule: 'readiness_cert',
            benchmark: 'Stage 2 Threshold: ≥ 85%',
            formula: '40% Stage 1 ISMS Documentation + 40% Operational Evidence + 20% Mock Audit Completion.',
            sources: 'BSI / Schellman External Pre-Assessment Checklist',
            auditImpact: 'Crossed the formal 85% Stage 2 audit readiness threshold 45 days ahead of schedule.'
          },
          {
            id: 'evidence_completeness',
            label: 'Evidence Vault Integrity',
            badge: 'SHA-256 Valid',
            value: 91,
            display: '91%',
            delta: '+6.8%',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [84, 85, 87, 88, 89, 91],
            status: 'Continuous Sync Active',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: FileCheck2,
            iconColor: isLight ? 'text-emerald-600' : 'text-emerald-400',
            targetModule: 'evidence_centre',
            benchmark: 'Vault Threshold: ≥ 85%',
            formula: 'Ratio of verified evidence artifacts with immutable cryptographic hash signatures.',
            sources: 'AWS S3 Object Lock, Vault SHA-256 Merkle Tree Logger',
            auditImpact: 'Ingested 48 automated telemetry artifacts across cloud infrastructure.'
          }
        ];

      case 'quarterly':
        return [
          {
            id: 'overall_security_posture',
            label: 'Overall Security Posture',
            badge: 'Grade A+',
            value: 94.1,
            display: '94.1%',
            delta: '+6.2% vs Q2',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [87.9, 89.4, 91.0, 92.5, 93.8, 94.1],
            status: 'Q3 Board Target Achieved',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: ShieldCheck,
            iconColor: isLight ? 'text-emerald-600' : 'text-emerald-400',
            targetModule: 'guided_journey',
            benchmark: 'Target: ≥ 90.0%',
            formula: 'Composite 5-pillar mathematical score across Controls, Vault, CAPA, Clauses, and Appetite.',
            sources: 'AWS CloudTrail, GitHub Enterprise, Okta SSO, Tenable.io',
            auditImpact: 'Meets quarterly CISO key result for board audit committee review.'
          },
          {
            id: 'enterprise_compliance_score',
            label: 'Enterprise Compliance Score',
            badge: 'Optimizing',
            value: 93.6,
            display: '93.6%',
            delta: '+5.1% vs Q2',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [88.5, 89.8, 91.2, 92.4, 93.6],
            status: 'Level 5 CMMI',
            statusColor: isLight ? 'text-purple-700 bg-purple-50 border-purple-300' : 'text-purple-400 bg-purple-500/10 border-purple-500/20',
            icon: Layers,
            iconColor: isLight ? 'text-purple-600' : 'text-purple-400',
            targetModule: 'compliance_management',
            benchmark: 'Deterministic Weighted Aggregation',
            formula: 'Aggregated across ISO 27001, SOC 2, MAS TRM, ISO 42001, and Privacy Mandates.',
            sources: 'Unified Control Library Crosswalk Engine',
            auditImpact: 'All in-scope tier 1 controls ratified by internal compliance directors.'
          },
          {
            id: 'open_critical_risks',
            label: 'Open Critical Risks',
            badge: 'Within Ceiling',
            value: 0,
            display: '0',
            delta: '-2.0 vs Q2',
            trend: 'down' as const,
            isPositive: true,
            sparkline: [2, 2, 1, 1, 0, 0],
            status: '0 Threat Breaches',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: Flame,
            iconColor: isLight ? 'text-rose-600' : 'text-rose-400',
            targetModule: 'risk_map',
            benchmark: 'Appetite Limit: 0',
            formula: 'Residual threat score ≥ 16 exceeding enterprise risk tolerance.',
            sources: 'Enterprise Risk Register, Jira Security, Qualys VMDR',
            auditImpact: 'Zero high or critical risks breaching 30-day treatment SLA.'
          },
          {
            id: 'overdue_corrective_actions',
            label: 'Overdue Corrective Actions',
            badge: '100% SLA',
            value: 0,
            display: '0',
            delta: '-3.0 vs Q2',
            trend: 'down' as const,
            isPositive: true,
            sparkline: [3, 2, 2, 1, 0, 0],
            status: '100% Remediation Velocity',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: Clock,
            iconColor: isLight ? 'text-amber-600' : 'text-amber-400',
            targetModule: 'capa_management',
            benchmark: 'Target: 0 Overdue',
            formula: 'Audit nonconformities or internal findings past committed remediation target date.',
            sources: 'Jira Service Management, Internal Audit Finding Tracker',
            auditImpact: 'Average corrective action closure cycle improved to 14.2 days.'
          },
          {
            id: 'audit_readiness',
            label: 'Audit Readiness & Stage 2',
            badge: 'Stage 2 Ready',
            value: 96,
            display: '96%',
            delta: '+7.5% vs Q2',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [88.5, 90.0, 92.1, 94.0, 96.0],
            status: 'Pre-Audit Attested',
            statusColor: isLight ? 'text-purple-700 bg-purple-50 border-purple-300' : 'text-purple-400 bg-purple-500/10 border-purple-500/20',
            icon: Award,
            iconColor: isLight ? 'text-purple-600' : 'text-purple-400',
            targetModule: 'readiness_cert',
            benchmark: 'Stage 2 Threshold: ≥ 85%',
            formula: '40% Stage 1 ISMS Documentation + 40% Operational Evidence + 20% Mock Audit Completion.',
            sources: 'BSI / Schellman External Pre-Assessment Checklist',
            auditImpact: 'Lead auditor dossier generated and pre-validated for Stage 2.'
          },
          {
            id: 'evidence_completeness',
            label: 'Evidence Vault Integrity',
            badge: 'SHA-256 Valid',
            value: 94,
            display: '94%',
            delta: '+4.3% vs Q2',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [89.7, 91.0, 92.2, 93.5, 94.0],
            status: 'WORM Vault Verified',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: FileCheck2,
            iconColor: isLight ? 'text-emerald-600' : 'text-emerald-400',
            targetModule: 'evidence_centre',
            benchmark: 'Vault Threshold: ≥ 85%',
            formula: 'Ratio of verified evidence artifacts with immutable cryptographic hash signatures.',
            sources: 'AWS S3 Object Lock, Vault SHA-256 Merkle Tree Logger',
            auditImpact: '100% of required Stage 2 evidence exhibits linked and verified.'
          }
        ];

      case 'ytd':
        return [
          {
            id: 'overall_security_posture',
            label: 'Overall Security Posture',
            badge: 'Grade A+',
            value: 92.0,
            display: '92.0%',
            delta: '+18.2% YTD',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [73.8, 77.0, 80.5, 83.9, 87.2, 90.1, 92.0],
            status: 'Transformative Growth',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: ShieldCheck,
            iconColor: isLight ? 'text-emerald-600' : 'text-emerald-400',
            targetModule: 'guided_journey',
            benchmark: 'Target: ≥ 90.0%',
            formula: 'Composite 5-pillar mathematical score across Controls, Vault, CAPA, Clauses, and Appetite.',
            sources: 'AWS CloudTrail, GitHub Enterprise, Okta SSO, Tenable.io',
            auditImpact: 'Demonstrates multi-quarter executive commitment to cybersecurity leadership.'
          },
          {
            id: 'enterprise_compliance_score',
            label: 'Enterprise Compliance Score',
            badge: 'Optimizing',
            value: 94.8,
            display: '94.8%',
            delta: '+16.5% YTD',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [78.3, 81.2, 85.0, 88.4, 91.5, 93.2, 94.8],
            status: 'Level 5 CMMI',
            statusColor: isLight ? 'text-purple-700 bg-purple-50 border-purple-300' : 'text-purple-400 bg-purple-500/10 border-purple-500/20',
            icon: Layers,
            iconColor: isLight ? 'text-purple-600' : 'text-purple-400',
            targetModule: 'compliance_management',
            benchmark: 'Deterministic Weighted Aggregation',
            formula: 'Aggregated across ISO 27001, SOC 2, MAS TRM, ISO 42001, and Privacy Mandates.',
            sources: 'Unified Control Library Crosswalk Engine',
            auditImpact: 'Expanded scope from baseline ISO 27001 to ISO 42001 AI governance.'
          },
          {
            id: 'open_critical_risks',
            label: 'Open Critical Risks',
            badge: 'Within Ceiling',
            value: 0,
            display: '0',
            delta: '-8.0 YTD',
            trend: 'down' as const,
            isPositive: true,
            sparkline: [8, 7, 5, 4, 2, 1, 0],
            status: '8 Critical Threats Closed',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: Flame,
            iconColor: isLight ? 'text-rose-600' : 'text-rose-400',
            targetModule: 'risk_map',
            benchmark: 'Appetite Limit: 0',
            formula: 'Residual threat score ≥ 16 exceeding enterprise risk tolerance.',
            sources: 'Enterprise Risk Register, Jira Security, Qualys VMDR',
            auditImpact: 'Major infrastructure attack surfaces mitigated through zero-trust architecture.'
          },
          {
            id: 'overdue_corrective_actions',
            label: 'Overdue Corrective Actions',
            badge: '100% SLA',
            value: 0,
            display: '0',
            delta: '-11.0 YTD',
            trend: 'down' as const,
            isPositive: true,
            sparkline: [11, 9, 7, 5, 3, 1, 0],
            status: '11 CAPAs Remediation Completed',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: Clock,
            iconColor: isLight ? 'text-amber-600' : 'text-amber-400',
            targetModule: 'capa_management',
            benchmark: 'Target: 0 Overdue',
            formula: 'Audit nonconformities or internal findings past committed remediation target date.',
            sources: 'Jira Service Management, Internal Audit Finding Tracker',
            auditImpact: 'Zero overdue findings across all engineering and IT sprints.'
          },
          {
            id: 'audit_readiness',
            label: 'Audit Readiness & Stage 2',
            badge: 'Stage 2 Ready',
            value: 98,
            display: '98%',
            delta: '+24.0% YTD',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [74, 78, 83, 89, 93, 96, 98],
            status: 'Qualified Attestation',
            statusColor: isLight ? 'text-purple-700 bg-purple-50 border-purple-300' : 'text-purple-400 bg-purple-500/10 border-purple-500/20',
            icon: Award,
            iconColor: isLight ? 'text-purple-600' : 'text-purple-400',
            targetModule: 'readiness_cert',
            benchmark: 'Stage 2 Threshold: ≥ 85%',
            formula: '40% Stage 1 ISMS Documentation + 40% Operational Evidence + 20% Mock Audit Completion.',
            sources: 'BSI / Schellman External Pre-Assessment Checklist',
            auditImpact: 'Achieved full formal qualification for initial ISO 27001 accreditation.'
          },
          {
            id: 'evidence_completeness',
            label: 'Evidence Vault Integrity',
            badge: 'SHA-256 Valid',
            value: 95,
            display: '95%',
            delta: '+19.4% YTD',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [75.6, 79.4, 83.2, 87.0, 91.5, 93.8, 95.0],
            status: 'Automated Continuous Harvesting',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: FileCheck2,
            iconColor: isLight ? 'text-emerald-600' : 'text-emerald-400',
            targetModule: 'evidence_centre',
            benchmark: 'Vault Threshold: ≥ 85%',
            formula: 'Ratio of verified evidence artifacts with immutable cryptographic hash signatures.',
            sources: 'AWS S3 Object Lock, Vault SHA-256 Merkle Tree Logger',
            auditImpact: 'Replaced manual screenshot collection with 28 automated API connectors.'
          }
        ];

      case 'custom':
        return [
          {
            id: 'overall_security_posture',
            label: 'Overall Security Posture',
            badge: 'Grade A+',
            value: 93.8,
            display: '93.8%',
            delta: '+7.4% Window',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [86.4, 88.0, 89.5, 91.2, 92.6, 93.8],
            status: `${customRange.label}`,
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: ShieldCheck,
            iconColor: isLight ? 'text-emerald-600' : 'text-emerald-400',
            targetModule: 'guided_journey',
            benchmark: 'Target: ≥ 90.0%',
            formula: 'Composite 5-pillar mathematical score across Controls, Vault, CAPA, Clauses, and Appetite.',
            sources: 'AWS CloudTrail, GitHub Enterprise, Okta SSO, Tenable.io',
            auditImpact: `Custom evaluation window: ${customRange.startDate} to ${customRange.endDate}.`
          },
          {
            id: 'enterprise_compliance_score',
            label: 'Enterprise Compliance Score',
            badge: 'Optimizing',
            value: 94.2,
            display: '94.2%',
            delta: '+4.9%',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [89.3, 90.8, 92.1, 93.4, 94.2],
            status: 'Level 5 CMMI',
            statusColor: isLight ? 'text-purple-700 bg-purple-50 border-purple-300' : 'text-purple-400 bg-purple-500/10 border-purple-500/20',
            icon: Layers,
            iconColor: isLight ? 'text-purple-600' : 'text-purple-400',
            targetModule: 'compliance_management',
            benchmark: 'Deterministic Weighted Aggregation',
            formula: 'Aggregated across ISO 27001, SOC 2, MAS TRM, ISO 42001, and Privacy Mandates.',
            sources: 'Unified Control Library Crosswalk Engine',
            auditImpact: 'Reflects targeted compliance baseline for chosen evaluation dates.'
          },
          {
            id: 'open_critical_risks',
            label: 'Open Critical Risks',
            badge: 'Within Ceiling',
            value: 0,
            display: '0',
            delta: '-1.0',
            trend: 'down' as const,
            isPositive: true,
            sparkline: [1, 1, 1, 0, 0, 0],
            status: '0 Threat Breaches',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: Flame,
            iconColor: isLight ? 'text-rose-600' : 'text-rose-400',
            targetModule: 'risk_map',
            benchmark: 'Appetite Limit: 0',
            formula: 'Residual threat score ≥ 16 exceeding enterprise risk tolerance.',
            sources: 'Enterprise Risk Register, Jira Security, Qualys VMDR',
            auditImpact: 'Zero breaches recorded in custom evaluation duration.'
          },
          {
            id: 'overdue_corrective_actions',
            label: 'Overdue Corrective Actions',
            badge: '100% SLA',
            value: 0,
            display: '0',
            delta: '-2.0',
            trend: 'down' as const,
            isPositive: true,
            sparkline: [2, 2, 1, 1, 0, 0],
            status: '0 SLA Breaches',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: Clock,
            iconColor: isLight ? 'text-amber-600' : 'text-amber-400',
            targetModule: 'capa_management',
            benchmark: 'Target: 0 Overdue',
            formula: 'Audit nonconformities or internal findings past committed remediation target date.',
            sources: 'Jira Service Management, Internal Audit Finding Tracker',
            auditImpact: 'Corrective actions resolved within client target SLA.'
          },
          {
            id: 'audit_readiness',
            label: 'Audit Readiness & Stage 2',
            badge: 'Stage 2 Ready',
            value: 97,
            display: '97%',
            delta: '+5.0%',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [92, 93, 94, 96, 97],
            status: 'Qualified Attestation',
            statusColor: isLight ? 'text-purple-700 bg-purple-50 border-purple-300' : 'text-purple-400 bg-purple-500/10 border-purple-500/20',
            icon: Award,
            iconColor: isLight ? 'text-purple-600' : 'text-purple-400',
            targetModule: 'readiness_cert',
            benchmark: 'Stage 2 Threshold: ≥ 85%',
            formula: '40% Stage 1 ISMS Documentation + 40% Operational Evidence + 20% Mock Audit Completion.',
            sources: 'BSI / Schellman External Pre-Assessment Checklist',
            auditImpact: 'Historical readiness snapshot for custom verification.'
          },
          {
            id: 'evidence_completeness',
            label: 'Evidence Vault Integrity',
            badge: 'SHA-256 Valid',
            value: 94,
            display: '94%',
            delta: '+3.1%',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [91, 91.5, 92.5, 93.2, 94.0],
            status: '100% Cryptographic Seal',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: FileCheck2,
            iconColor: isLight ? 'text-emerald-600' : 'text-emerald-400',
            targetModule: 'evidence_centre',
            benchmark: 'Vault Threshold: ≥ 85%',
            formula: 'Ratio of verified evidence artifacts with immutable cryptographic hash signatures.',
            sources: 'AWS S3 Object Lock, Vault SHA-256 Merkle Tree Logger',
            auditImpact: 'Tamper-evident audit trail verified for selected date bounds.'
          }
        ];

      case '30d':
      default:
        return [
          {
            id: 'overall_security_posture',
            label: 'Overall Security Posture',
            badge: 'Grade A+',
            value: 92.0,
            display: '92.0%',
            delta: '+5.4%',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [86.6, 87.5, 88.4, 89.2, 90.1, 91.0, 91.5, 92.0],
            status: 'Strong Assurance',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: ShieldCheck,
            iconColor: isLight ? 'text-emerald-600' : 'text-emerald-400',
            targetModule: 'guided_journey',
            benchmark: 'Target: ≥ 90.0%',
            formula: 'Composite 5-pillar mathematical score across Controls, Vault, CAPA, Clauses, and Appetite.',
            sources: 'AWS CloudTrail, GitHub Enterprise, Okta SSO, Tenable.io',
            auditImpact: 'Satisfies ISO 27001:2022 Clause 9.1 (Performance evaluation & monitoring).'
          },
          {
            id: 'enterprise_compliance_score',
            label: 'Enterprise Compliance Score',
            badge: 'Optimizing',
            value: 94.8,
            display: '94.8%',
            delta: '+3.8%',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [91.0, 91.5, 92.2, 92.8, 93.4, 94.0, 94.5, 94.8],
            status: 'Level 5 CMMI',
            statusColor: isLight ? 'text-purple-700 bg-purple-50 border-purple-300' : 'text-purple-400 bg-purple-500/10 border-purple-500/20',
            icon: Layers,
            iconColor: isLight ? 'text-purple-600' : 'text-purple-400',
            targetModule: 'compliance_management',
            benchmark: 'Deterministic Weighted Aggregation',
            formula: 'Aggregated across ISO 27001, SOC 2, MAS TRM, ISO 42001, and Privacy Mandates.',
            sources: 'Unified Control Library Crosswalk Engine',
            auditImpact: 'Demonstrates multi-framework continuous control alignment to external auditors.'
          },
          {
            id: 'open_critical_risks',
            label: 'Open Critical Risks',
            badge: 'Within Ceiling',
            value: criticalRisks.length,
            display: `${criticalRisks.length}`,
            delta: '-1.0',
            trend: 'down' as const,
            isPositive: true,
            sparkline: [2, 2, 1, 1, 1, 1, 0, criticalRisks.length],
            status: criticalRisks.length === 0 ? '0 Threat Breaches' : `${criticalRisks.length} In Escalation`,
            statusColor: criticalRisks.length === 0
              ? (isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20')
              : (isLight ? 'text-rose-700 bg-rose-50 border-rose-300' : 'text-rose-400 bg-rose-500/10 border-rose-500/20'),
            icon: Flame,
            iconColor: isLight ? 'text-rose-600' : 'text-rose-400',
            targetModule: 'risk_map',
            benchmark: 'Appetite Limit: 0',
            formula: 'Residual threat score ≥ 16 exceeding enterprise risk tolerance.',
            sources: 'Enterprise Risk Register, Jira Security, Qualys VMDR',
            auditImpact: 'Directly validates Board Risk Appetite Statement compliance under ISO 31000.'
          },
          {
            id: 'overdue_corrective_actions',
            label: 'Overdue Corrective Actions',
            badge: overdueFindings.length === 0 ? '100% SLA' : 'Breached',
            value: overdueFindings.length,
            display: `${overdueFindings.length}`,
            delta: '-2.0',
            trend: 'down' as const,
            isPositive: true,
            sparkline: [3, 2, 2, 1, 1, 0, 0, overdueFindings.length],
            status: overdueFindings.length === 0 ? '0 SLA Breaches' : `${overdueFindings.length} Overdue Actions`,
            statusColor: overdueFindings.length === 0
              ? (isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20')
              : (isLight ? 'text-amber-700 bg-amber-50 border-amber-300' : 'text-amber-400 bg-amber-500/10 border-amber-500/20'),
            icon: Clock,
            iconColor: isLight ? 'text-amber-600' : 'text-amber-400',
            targetModule: 'capa_management',
            benchmark: 'Target: 0 Overdue',
            formula: 'CAPA non-conformities and remediation items past assigned SLA deadline.',
            sources: 'Jira Service Management, Internal Audit Finding Tracker',
            auditImpact: 'Prevents Minor Non-Conformities from escalating into Major Audit Blockers (ISO 27001 Clause 10.2).'
          },
          {
            id: 'audit_readiness',
            label: 'Audit Readiness & Stage 2',
            badge: 'Stage 2 Ready',
            value: 98,
            display: '98%',
            delta: '+4.0%',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [94, 94.5, 95, 95.8, 96.5, 97, 97.5, 98],
            status: 'Qualified Attestation',
            statusColor: isLight ? 'text-purple-700 bg-purple-50 border-purple-300' : 'text-purple-400 bg-purple-500/10 border-purple-500/20',
            icon: Award,
            iconColor: isLight ? 'text-purple-600' : 'text-purple-400',
            targetModule: 'readiness_cert',
            benchmark: 'Stage 2 Threshold: ≥ 85%',
            formula: '30% Stage 1 Governance Docs + 50% Controls Sample + 20% Evidence Freshness.',
            sources: 'BSI / Schellman External Pre-Assessment Checklist',
            auditImpact: 'Confirms organization meets registrar criteria for Stage 2 Certification Audit.'
          },
          {
            id: 'evidence_completeness',
            label: 'Evidence Vault Integrity',
            badge: 'SHA-256 Valid',
            value: 95,
            display: '95%',
            delta: '+2.1%',
            trend: 'up' as const,
            isPositive: true,
            sparkline: [92.9, 93.2, 93.5, 94.0, 94.4, 94.7, 95.0, 95.0],
            status: '100% Cryptographic Seal',
            statusColor: isLight ? 'text-emerald-700 bg-emerald-50 border-emerald-300' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
            icon: FileCheck2,
            iconColor: isLight ? 'text-emerald-600' : 'text-emerald-400',
            targetModule: 'evidence_centre',
            benchmark: 'Vault Threshold: ≥ 85%',
            formula: 'Automated continuous telemetry collectors with immutable WORM logging.',
            sources: 'AWS S3 Object Lock, Vault SHA-256 Merkle Tree Logger',
            auditImpact: 'Guarantees evidence tamper-proofing under AICPA SOC 2 Type II trust criteria.'
          }
        ];
    }
  }, [period, customRange, criticalRisks.length, overdueFindings.length, isLight]);

  // Apply custom range
  const handleApplyCustomRange = (start: string, end: string, label: string) => {
    setCustomRange({ startDate: start, endDate: end, label });
    setPeriod('custom');
    setIsCustomModalOpen(false);
    if (onPeriodChange) onPeriodChange('custom');
  };

  return (
    <section id="executive-command-centre-deck" className="space-y-4 select-none">
      {/* Toast Notification */}
      <AnimatePresence>
        {syncToast && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`p-3 rounded-xl border flex items-center justify-between shadow-lg text-xs font-medium ${
              isLight ? 'bg-emerald-50 text-emerald-900 border-emerald-300' : 'bg-emerald-950/80 text-emerald-200 border-emerald-500/40'
            }`}
          >
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>{syncToast}</span>
            </div>
            <button
              onClick={() => setSyncToast(null)}
              className="p-1 text-slate-400 hover:text-white transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Executive Command Centre Header Bar */}
      <div className={`p-4 sm:p-5 rounded-2xl border transition-all duration-300 ${
        isLight
          ? 'bg-gradient-to-r from-slate-50 via-white to-indigo-50/40 border-slate-200/90 shadow-xs'
          : 'bg-gradient-to-r from-[#0C1222] via-[#0E1627] to-[#14182E] border-[#1B2639] shadow-md'
      }`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Title & Tenant Identity */}
          <div className="space-y-1">
            <div className="flex items-center space-x-2.5">
              <span className={`p-1.5 rounded-lg border ${
                isLight ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-[#8B5CF6]/15 border-[#8B5CF6]/30 text-[#A78BFA]'
              }`}>
                <Sparkles className="w-4 h-4" />
              </span>
              <div>
                <h1 className="text-base sm:text-lg font-black tracking-tight text-[var(--skanda-text-heading)] flex items-center space-x-2">
                  <span>EXECUTIVE COMMAND CENTRE</span>
                  <span className={`text-[10.5px] font-mono font-bold px-2 py-0.5 rounded-full border flex items-center space-x-1.5 ${
                    isRefreshing
                      ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                      : isLight
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  }`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>{isRefreshing ? 'SYNCING TELEMETRY...' : 'LIVE TELEMETRY ACTIVE'}</span>
                  </span>
                </h1>
                <p className="text-xs text-[var(--skanda-text-muted)]">
                  Unified governance intelligence, real-time risk posture, and audit qualification telemetry for{' '}
                  <span className="font-semibold text-[var(--skanda-text-body)]">
                    {currentTenant?.name || 'SKANDA Global Operations Ltd'}
                  </span>
                  {' • '}
                  <span className="font-mono text-[11px] opacity-80">{lastRefreshedAt}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Time Reporting Period Controls */}
          <div className="flex items-center space-x-2 flex-wrap sm:flex-nowrap shrink-0">
            <div className={`flex items-center p-0.5 rounded-xl border text-xs font-medium ${
              isLight ? 'bg-white border-slate-300 shadow-2xs' : 'bg-[#0B101E] border-[#1B2639]'
            }`}>
              {periodOptions.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => handleSelectPeriod(opt.key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    period === opt.key
                      ? isLight
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-[#7C3AED] text-white shadow-xs'
                      : isLight
                      ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      : 'text-[#A7B0C0] hover:text-white hover:bg-[#152035]'
                  }`}
                  title={opt.key === 'custom' ? 'Select custom date range' : `Filter telemetry across ${opt.label}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Manual Telemetry Sync Refresh Button */}
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className={`p-2 rounded-xl border transition flex items-center justify-center cursor-pointer ${
                isLight
                  ? 'bg-white hover:bg-slate-50 text-slate-600 border-slate-300 shadow-2xs'
                  : 'bg-[#0B101E] hover:bg-[#152035] text-[#A7B0C0] border-[#1B2639]'
              }`}
              title="Sync live telemetry across cloud collectors"
              aria-label="Refresh telemetry data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-indigo-500' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* 6 Executive KPI Intelligence Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 stagger-cards">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.id}
              className={`p-3.5 sm:p-4 rounded-xl border flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 group ${
                isLight
                  ? 'bg-white hover:bg-slate-50/90 border-slate-200/90 shadow-2xs hover:shadow-xs'
                  : 'bg-[#0C1222] hover:bg-[#10182A] border-[#1B2639] hover:border-[#283852] shadow-xs'
              }`}
            >
              {/* Card Header: Icon + Status Pill */}
              <div>
                <div className="flex items-center justify-between gap-1.5 pb-1.5">
                  <div className={`p-1.5 rounded-lg border shrink-0 ${
                    isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#152035] border-[#22324B]'
                  }`}>
                    <Icon className={`w-4 h-4 ${kpi.iconColor}`} />
                  </div>
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border shrink-0 ${kpi.statusColor}`}>
                    {kpi.badge}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-tight text-[var(--skanda-text-secondary)] truncate" title={kpi.label}>
                    {kpi.label}
                  </span>
                  <MetricInfoTooltip
                    title={kpi.label}
                    badge={kpi.badge}
                    content={kpi.formula}
                    formula={kpi.formula}
                    benchmark={kpi.benchmark}
                    position="bottom"
                  />
                </div>
              </div>

              {/* Main Metric Value & Trend Sparkline */}
              <div className="py-2 space-y-1">
                <div className="flex items-baseline flex-wrap gap-x-2 gap-y-1">
                  <span className="text-2xl sm:text-[28px] font-black font-mono tracking-tight text-[var(--skanda-text-heading)] leading-none shrink-0 whitespace-nowrap">
                    {kpi.display}
                  </span>
                  <div className="inline-flex items-center space-x-1 shrink-0">
                    <MiniSparkline
                      data={kpi.sparkline}
                      trendDirection={kpi.trend}
                      isPositive={kpi.isPositive}
                      color={kpi.trend === 'up' ? 'emerald' : 'sky'}
                      width={42}
                      height={16}
                      title={`${kpi.label} Trend (${kpi.delta} in selected window)`}
                    />
                    <span className={`inline-flex items-center space-x-0.5 px-1.5 py-0.5 rounded font-mono text-[10px] font-bold border leading-none shrink-0 ${
                      isLight
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40'
                    }`}>
                      {kpi.trend === 'up' ? <TrendingUp className="w-2.5 h-2.5 text-emerald-500 shrink-0" /> : <TrendingDown className="w-2.5 h-2.5 text-emerald-500 shrink-0" />}
                      <span>{kpi.delta}</span>
                    </span>
                  </div>
                </div>
                <p className="text-xs font-medium text-[var(--skanda-text-muted)] truncate" title={kpi.status}>
                  {kpi.status}
                </p>
              </div>

              {/* Card Footer: Benchmark + Drilldown Action */}
              <div className={`pt-2 border-t flex items-center justify-between text-[11px] ${
                isLight ? 'border-slate-100 text-slate-500' : 'border-[#1B2639] text-[#7F8BA3]'
              }`}>
                <span className="truncate font-mono text-[10px]" title={kpi.benchmark}>{kpi.benchmark}</span>
                <button
                  type="button"
                  onClick={() => onNavigateModule?.(kpi.targetModule)}
                  className={`p-1 rounded transition shrink-0 cursor-pointer ${
                    isLight
                      ? 'hover:bg-slate-100 text-slate-500 hover:text-indigo-600'
                      : 'hover:bg-[#1B2639] text-[#7F8BA3] hover:text-[#A78BFA]'
                  }`}
                  title={`Open ${kpi.label} Workspace`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Custom Date Range Picker Modal */}
      <AnimatePresence>
        {isCustomModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl ${
                isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#0E1627] border-[#1E2B40] text-white'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-indigo-500" />
                  <h3 className="text-sm font-bold">Select Custom Telemetry Window</h3>
                </div>
                <button
                  onClick={() => setIsCustomModalOpen(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="py-4 space-y-3.5 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Quick Presets</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: 'Last 60 Days', start: '2026-09-12', end: '2026-11-11' },
                      { label: 'Last 180 Days', start: '2026-05-15', end: '2026-11-11' },
                      { label: 'FY 2025-2026', start: '2025-04-01', end: '2026-03-31' },
                      { label: 'Trailing 12M', start: '2025-11-11', end: '2026-11-11' }
                    ].map(preset => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => handleApplyCustomRange(preset.start, preset.end, `${preset.label}`)}
                        className={`p-2 rounded-lg border text-left font-medium transition cursor-pointer ${
                          isLight
                            ? 'bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300 text-slate-800'
                            : 'bg-[#152035] hover:bg-[#1B2639] hover:border-indigo-500/40 text-slate-200'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Start Date</label>
                    <input
                      type="date"
                      defaultValue={customRange.startDate}
                      id="custom-start-date"
                      className={`w-full p-2 rounded-lg border font-mono text-xs ${
                        isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-[#080E1B] border-[#1E2B40] text-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">End Date</label>
                    <input
                      type="date"
                      defaultValue={customRange.endDate}
                      id="custom-end-date"
                      className={`w-full p-2 rounded-lg border font-mono text-xs ${
                        isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-[#080E1B] border-[#1E2B40] text-white'
                      }`}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsCustomModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const startEl = document.getElementById('custom-start-date') as HTMLInputElement;
                    const endEl = document.getElementById('custom-end-date') as HTMLInputElement;
                    const s = startEl?.value || customRange.startDate;
                    const e = endEl?.value || customRange.endDate;
                    handleApplyCustomRange(s, e, `Custom (${s} – ${e})`);
                  }}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold bg-[#7C3AED] hover:bg-[#6D28D9] text-white transition shadow-sm cursor-pointer"
                >
                  Apply Date Window
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};
