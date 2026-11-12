import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Sparkles,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Calendar,
  CheckCircle2,
  FileCheck2,
  ArrowUpRight,
  TrendingUp,
  Flame,
  Layers,
  ChevronRight,
  Building2,
  CheckCircle,
  ExternalLink,
  Info,
  RefreshCw
} from 'lucide-react';
import { useGRC } from '../../context/GRCContext';
import { MetricInfoTooltip } from '../common/Tooltip';

interface ExecutiveIntelligenceInsightsSectionProps {
  onNavigateModule?: (moduleId: string) => void;
}

export const ExecutiveIntelligenceInsightsSection: React.FC<ExecutiveIntelligenceInsightsSectionProps> = ({
  onNavigateModule
}) => {
  const { theme, currentTenant, risks, findings } = useGRC();
  const isLight = theme === 'light';

  const [activeTab, setActiveTab] = useState<'risks' | 'attention' | 'gaps' | 'milestones'>('risks');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const handleAction = (msg: string) => {
    setActionFeedback(msg);
    setTimeout(() => setActionFeedback(null), 3500);
  };

  const topRisks = [
    {
      id: 'RSK-001',
      title: 'Privileged Access Over-Retention in Cloud Infrastructure',
      threatVector: 'IAM & Okta Admin Session Invalidation',
      department: 'Cloud Platform Engineering',
      owner: 'Vikram Joshi (Lead DevOps)',
      inherentScore: 16,
      residualScore: 4,
      severity: 'Medium' as const,
      treatment: 'Mitigate (PAM Auto-Revoke)',
      sla: 'SLA: 12 Days Remaining',
      slaStatus: 'on-track'
    },
    {
      id: 'RSK-002',
      title: 'Third-Party SaaS Vendor Sub-Processor Exposure',
      threatVector: 'Vendor Data Breach & Supply Chain Dependency',
      department: 'Procurement & Legal',
      owner: 'Ananya Roy (Legal Counsel)',
      inherentScore: 20,
      residualScore: 6,
      severity: 'Medium' as const,
      treatment: 'Transfer (Vendor DPA & Cyber Insurance)',
      sla: 'SLA: 21 Days Remaining',
      slaStatus: 'on-track'
    },
    {
      id: 'RSK-003',
      title: 'Customer PII Exposure during Cross-Border Telemetry Sync',
      threatVector: 'Data Subject Privacy Breach (DPDP & GDPR)',
      department: 'Data Engineering',
      owner: 'Priya Raman (Data Protection Lead)',
      inherentScore: 18,
      residualScore: 5,
      severity: 'Medium' as const,
      treatment: 'Mitigate (Tokenization & Masking)',
      sla: 'SLA: 30 Days Remaining',
      slaStatus: 'on-track'
    },
    {
      id: 'RSK-004',
      title: 'Large Language Model Prompt Injection & Model Poisoning',
      threatVector: 'Adversarial Prompt Evasion (ISO 42001 A.6.2)',
      department: 'AI Platform Engineering',
      owner: 'Dr. Arjun Mehta (AI Security Architect)',
      inherentScore: 15,
      residualScore: 3,
      severity: 'Low' as const,
      treatment: 'Mitigate (NeMo Guardrails & Input Scrubbing)',
      sla: 'SLA: 45 Days Remaining',
      slaStatus: 'on-track'
    },
    {
      id: 'RSK-005',
      title: 'Critical Production Database Backup Replication Lag',
      threatVector: 'Ransomware Recovery & RPO Breach',
      department: 'Infrastructure Operations',
      owner: 'Karthik Raja (DBA Architect)',
      inherentScore: 16,
      residualScore: 2,
      severity: 'Low' as const,
      treatment: 'Mitigate (Multi-Region S3 Cross-Replication)',
      sla: 'SLA: 60 Days Remaining',
      slaStatus: 'on-track'
    }
  ];

  const immediateAttention = [
    {
      id: 'ATT-1',
      title: 'Quarterly Okta Privileged Access Recertification',
      description: '2 legacy administrator service accounts require four-eyes sign-off before Stage 2 audit freeze.',
      urgency: 'HIGH',
      deadline: 'Due in 3 Days (14 Nov 2026)',
      actionText: 'Launch Access Review',
      actionTarget: 'capa_management'
    },
    {
      id: 'ATT-2',
      title: 'AWS KMS Key Annual Encryption Rotation Verification',
      description: 'Customer Master Key (CMK) arn:aws:kms:ap-south-1:992:key/c4 requires cryptographic verification hash.',
      urgency: 'MEDIUM',
      deadline: 'Due in 7 Days (18 Nov 2026)',
      actionText: 'Verify Key Hash',
      actionTarget: 'evidence_centre'
    },
    {
      id: 'ATT-3',
      title: 'Third-Party Payroll Provider SOC 2 Type II Ingestion',
      description: 'Annual SOC 2 bridge letter needed to maintain vendor risk assessment at Tier-1 certified status.',
      urgency: 'MEDIUM',
      deadline: 'Due in 11 Days (22 Nov 2026)',
      actionText: 'Ingest Vendor Pack',
      actionTarget: 'evidence_centre'
    }
  ];

  const complianceGaps = [
    {
      framework: 'ISO 27001:2022',
      clause: 'Annex A.8.24',
      title: 'Use of Cryptography',
      gap: 'Automated policy key lifecycle rotation documentation requires formal CISO ratification in SoA.',
      remediation: 'Attach AWS KMS automatic annual rotation CloudTrail telemetry to Evidence Vault.',
      status: 'In Progress (92%)'
    },
    {
      framework: 'MAS TRM 2024',
      clause: 'Section 8.1',
      title: 'Privileged Session Telemetry',
      gap: 'Terminal session audit logging active across 91% of production bastion jump hosts (mandate requires 100%).',
      remediation: 'Deploy Teleport eBPF session recording daemon to remaining 2 staging bastions.',
      status: 'Pending Verification'
    },
    {
      framework: 'SOC 2 Type II',
      clause: 'CC6.1 / CC6.2',
      title: 'Secondary MFA Token Lifecycle',
      gap: 'Service tokens for secondary CI/CD webhook pipelines require FIDO2 hardware enforcement validation.',
      remediation: 'Configure GitHub Enterprise branch protection rule with mandatory signed commits.',
      status: 'Remediated (Awaiting Review)'
    }
  ];

  const auditMilestones = [
    {
      milestone: 'ISO 27001:2022 Stage 2 Surveillance Audit',
      date: '23 December 2026',
      daysLeft: 42,
      auditor: 'Marcus Vance, Lead Auditor (BSI Americas)',
      readiness: '98% Ready',
      status: 'ON TRACK'
    },
    {
      milestone: 'Board Audit & Risk Committee Q3 Briefing',
      date: '29 November 2026',
      daysLeft: 18,
      auditor: 'Evelyn Reed, Chief Risk Officer',
      readiness: '100% Prepared',
      status: 'DECK READY'
    },
    {
      milestone: 'Annual Red Team Penetration Testing',
      date: '15 January 2027',
      daysLeft: 65,
      auditor: 'Bishop Fox Cybersecurity Labs',
      readiness: 'Scope Approved',
      status: 'SCHEDULED'
    }
  ];

  return (
    <section id="executive-intelligence-insights-deck" className="space-y-4">
      {/* Toast Alert */}
      {actionFeedback && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center justify-between shadow-lg animate-in fade-in">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{actionFeedback}</span>
          </div>
        </div>
      )}

      {/* Section Container */}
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
                <Sparkles className="w-4 h-4" />
              </span>
              <div className="flex items-center space-x-2">
                <h2 className="text-base sm:text-lg font-black tracking-tight text-[var(--skanda-text-heading)]">
                  EXECUTIVE INTELLIGENCE & MANAGEMENT INSIGHTS
                </h2>
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                  isLight ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                }`}>
                  AI REVALIDATED
                </span>
              </div>
            </div>
            <p className="text-xs text-[var(--skanda-text-muted)]">
              Continuous threat evaluation, prioritized management actions, and audit readiness milestones for {currentTenant?.name || 'SKANDA Global Operations Ltd'}.
            </p>
          </div>

          {/* Quick Metrics & Positive Improvements Pill Strip */}
          <div className="flex items-center space-x-2 overflow-x-auto text-xs shrink-0">
            <div className={`px-2.5 py-1.5 rounded-xl border flex items-center space-x-1.5 ${
              isLight ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
            }`}>
              <TrendingUp className="w-3.5 h-3.5" />
              <span className="font-bold">+18.2%</span>
              <span className="opacity-80">6-Mo Posture Gain</span>
            </div>
            <div className={`px-2.5 py-1.5 rounded-xl border flex items-center space-x-1.5 ${
              isLight ? 'bg-indigo-50 border-indigo-200 text-indigo-800' : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
            }`}>
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="font-bold">0 Major NCs</span>
              <span className="opacity-80">Audit Clean</span>
            </div>
            <div className={`px-2.5 py-1.5 rounded-xl border flex items-center space-x-1.5 ${
              isLight ? 'bg-purple-50 border-purple-200 text-purple-800' : 'bg-purple-500/10 border-purple-500/20 text-purple-400'
            }`}>
              <Layers className="w-3.5 h-3.5" />
              <span className="font-bold">82% Control Reuse</span>
              <span className="opacity-80">240h Saved</span>
            </div>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex items-center space-x-1 sm:space-x-2 pt-3 pb-4 overflow-x-auto border-b border-slate-100 dark:border-slate-800/80">
          {[
            { id: 'risks', label: '1. Top 5 Organizational Risks', icon: Flame, count: topRisks.length },
            { id: 'attention', label: '2. Immediate Attention Items', icon: AlertTriangle, count: immediateAttention.length },
            { id: 'gaps', label: '3. Compliance Gaps & Remediation', icon: Layers, count: complianceGaps.length },
            { id: 'milestones', label: '4. Upcoming Audit Milestones', icon: Calendar, count: auditMilestones.length }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-2 transition cursor-pointer shrink-0 ${
                  isActive
                    ? isLight
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-[#7C3AED] text-white shadow-xs'
                    : isLight
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    : 'bg-[#152035] hover:bg-[#1B2639] text-[#A7B0C0] hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400'
                }`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Display */}
        <div className="pt-4">
          {/* TAB 1: Top 5 Organizational Risks */}
          {activeTab === 'risks' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--skanda-text-muted)]">
                <span>Evaluated under ISO 31000 & ISO 27001 calibrated risk formula (Residual Likelihood × Impact)</span>
                <button
                  type="button"
                  onClick={() => onNavigateModule?.('risk_map')}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center space-x-1"
                >
                  <span>Open Full Risk Register</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-xs text-left">
                  <thead className={`text-[10px] uppercase font-mono tracking-wider border-b ${
                    isLight ? 'bg-slate-50 text-slate-500 border-slate-200' : 'bg-[#0E1627] text-slate-400 border-slate-800'
                  }`}>
                    <tr>
                      <th className="py-2.5 px-3">Risk ID</th>
                      <th className="py-2.5 px-3">Risk Title & Threat Vector</th>
                      <th className="py-2.5 px-3">Department & Owner</th>
                      <th className="py-2.5 px-3 text-center">Inherent</th>
                      <th className="py-2.5 px-3 text-center">Residual</th>
                      <th className="py-2.5 px-3">Treatment Plan</th>
                      <th className="py-2.5 px-3">SLA Status</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-sans">
                    {topRisks.map(r => (
                      <tr key={r.id} className="hover:bg-slate-500/5 transition">
                        <td className="py-2.5 px-3 font-mono font-bold text-indigo-500">{r.id}</td>
                        <td className="py-2.5 px-3 max-w-xs">
                          <p className="font-bold text-[var(--skanda-text-heading)] truncate">{r.title}</p>
                          <p className="text-[11px] text-[var(--skanda-text-muted)] truncate">{r.threatVector}</p>
                        </td>
                        <td className="py-2.5 px-3">
                          <p className="font-semibold text-[var(--skanda-text-body)]">{r.department}</p>
                          <p className="text-[11px] text-[var(--skanda-text-muted)]">{r.owner}</p>
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono">
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-500 font-bold border border-rose-500/20">
                            {r.inherentScore}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono">
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 font-bold border border-emerald-500/20">
                            {r.residualScore}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold border border-indigo-500/20 text-indigo-400 bg-indigo-500/5">
                            {r.treatment}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-emerald-400">
                          {r.sla}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleAction(`Remediation audit trail opened for ${r.id}`)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#152035] hover:bg-[#1B2639] text-indigo-400 hover:text-white border border-[#22324B] transition cursor-pointer"
                          >
                            Remediate
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: Immediate Attention Items */}
          {activeTab === 'attention' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {immediateAttention.map(item => (
                <div
                  key={item.id}
                  className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 ${
                    isLight ? 'bg-amber-50/40 border-amber-200' : 'bg-[#151A2E] border-amber-500/30'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
                        {item.urgency} ATTENTION
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">{item.deadline}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[var(--skanda-text-heading)] leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[var(--skanda-text-muted)] leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      handleAction(`Action launched: ${item.title}`);
                      onNavigateModule?.(item.actionTarget);
                    }}
                    className="w-full py-2 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 transition flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs"
                  >
                    <span>{item.actionText}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: Compliance Gaps */}
          {activeTab === 'gaps' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {complianceGaps.map((gap, i) => (
                  <div
                    key={i}
                    className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 ${
                      isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0E1627] border-[#1B2639]'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                          {gap.framework} • {gap.clause}
                        </span>
                        <span className="text-[10px] font-semibold text-amber-400">{gap.status}</span>
                      </div>
                      <h4 className="text-xs font-bold text-[var(--skanda-text-heading)]">{gap.title}</h4>
                      <p className="text-[11.5px] text-rose-400/90 leading-relaxed font-medium">
                        <strong>Gap:</strong> {gap.gap}
                      </p>
                      <p className="text-[11.5px] text-[var(--skanda-text-muted)] leading-relaxed">
                        <strong>Remediation:</strong> {gap.remediation}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAction(`Remediation workflow initiated for ${gap.clause}`)}
                      className="py-1.5 px-3 rounded-lg text-xs font-semibold bg-[#152035] hover:bg-[#1B2639] text-indigo-400 hover:text-white border border-[#22324B] transition text-center"
                    >
                      Ratify SoA Remediation
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: Upcoming Audit Milestones */}
          {activeTab === 'milestones' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {auditMilestones.map((m, i) => (
                <div
                  key={i}
                  className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 ${
                    isLight ? 'bg-purple-50/40 border-purple-200' : 'bg-[#141228] border-purple-500/30'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30">
                        {m.status}
                      </span>
                      <span className="text-xs font-mono font-black text-purple-400">{m.daysLeft} Days Remaining</span>
                    </div>
                    <h3 className="text-sm font-bold text-[var(--skanda-text-heading)] leading-snug">
                      {m.milestone}
                    </h3>
                    <div className="text-xs space-y-1 text-[var(--skanda-text-muted)]">
                      <p><strong>Scheduled Date:</strong> {m.date}</p>
                      <p><strong>Lead Assessor:</strong> {m.auditor}</p>
                      <p><strong>Current Attestation:</strong> <span className="font-bold text-emerald-400">{m.readiness}</span></p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigateModule?.('readiness_cert')}
                    className="w-full py-2 rounded-lg text-xs font-bold bg-[#7C3AED] hover:bg-[#6D28D9] text-white transition flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs"
                  >
                    <span>View Audit Clean Room Dossier</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
