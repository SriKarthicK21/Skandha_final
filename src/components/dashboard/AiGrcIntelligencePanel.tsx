import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  AlertTriangle,
  Flame,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  ShieldAlert,
  Cpu,
  Brain,
  Zap,
  ChevronRight,
  UserCheck,
  FileCheck2,
  Layers,
  TrendingDown
} from 'lucide-react';
import { useGRC } from '../../context/GRCContext';
import { Tooltip, MetricInfoTooltip } from '../common/Tooltip';

interface AiGrcIntelligencePanelProps {
  onNavigateModule?: (moduleId: string) => void;
  density?: 'compact' | 'expanded';
}

export const AiGrcIntelligencePanel: React.FC<AiGrcIntelligencePanelProps> = ({
  onNavigateModule,
  density = 'expanded'
}) => {
  const { theme, currentTenant } = useGRC();
  const isLight = theme === 'light';

  const [activeTab, setActiveTab] = useState<'insights' | 'actions' | 'predictive'>('insights');
  const [executedActions, setExecutedActions] = useState<Record<string, boolean>>({});

  const handleExecuteAction = (actionId: string, targetModule: string) => {
    setExecutedActions(prev => ({ ...prev, [actionId]: true }));
    if (onNavigateModule) {
      setTimeout(() => onNavigateModule(targetModule), 400);
    }
  };

  const criticalInsights = [
    {
      id: 'ins-001',
      rank: 1,
      severity: 'CRITICAL',
      title: 'Privileged Access Recertification Gap on Okta Admin Tier',
      category: 'Identity & Access Control',
      impactScore: '9.2 / 10',
      rationale: 'Telemetry indicates 3 temporary DevOps admin entitlements have persisted beyond the 14-day break-glass window, creating an Annex A.5.15 and MAS TRM 5.1 non-conformity risk.',
      resolution: 'Execute automated Okta token deprovisioning workflow and review IAM group memberships immediately.',
      framework: 'ISO 27001 / MAS TRM',
      controlCode: 'A.5.15',
      confidence: '98.4%',
      targetModule: 'access_control'
    },
    {
      id: 'ins-002',
      rank: 2,
      severity: 'HIGH',
      title: 'Cryptographic Key Rotation Attestation Expiring in 28 Days',
      category: 'Cryptographic Controls',
      impactScore: '8.6 / 10',
      rationale: 'AWS KMS customer-managed key (CMK) annual rotation report in Evidence Vault will breach the 90-day validity window on 15 Oct 2026.',
      resolution: 'Trigger AWS CloudTrail auto-ingestion hook to pull fresh rotation cryptographic log into Vault.',
      framework: 'PCI DSS / ISO 27001',
      controlCode: 'A.8.24',
      confidence: '96.1%',
      targetModule: 'evidence_library'
    },
    {
      id: 'ins-003',
      rank: 3,
      severity: 'ELEVATED',
      title: 'Third-Party Cloud Vendor SOC 2 Re-attestation Pending (AWS EMEA)',
      category: 'Supply Chain Risk',
      impactScore: '7.9 / 10',
      rationale: 'Primary cloud infrastructure vendor renewal window opens in 30 days. Updated Type II bridge letter required for external audit pack.',
      resolution: 'Dispatch automated TPRM evidence request questionnaire to AWS Enterprise Support.',
      framework: 'SOC 2 / ISO 27001',
      controlCode: 'A.5.19',
      confidence: '94.8%',
      targetModule: 'tprm'
    }
  ];

  const recommendedActions = [
    {
      id: 'act-001',
      title: 'Revoke 3 Stale Break-Glass IAM Admin Tokens in Okta',
      priority: 'P1',
      impact: '+2.4% Audit Readiness',
      department: 'SecOps',
      framework: 'ISO 27001:2022',
      controlCode: 'A.5.15',
      evidenceNeeded: 'Okta IAM user deprovisioning event log with SHA-256 seal',
      owner: 'SriKarthiK (CISO)',
      deadline: '28 Sep 2026 (SLA: 48h)',
      targetModule: 'access_control'
    },
    {
      id: 'act-002',
      title: 'Ingest AWS KMS Cryptographic Key Annual Rotation Proof',
      priority: 'P2',
      impact: '+1.8% Evidence Freshness',
      department: 'DevOps',
      framework: 'PCI DSS v4.0.1',
      controlCode: 'A.8.24',
      evidenceNeeded: 'AWS KMS key state JSON attestation from CloudTrail',
      owner: 'Sarah Chen (Cloud Lead)',
      deadline: '05 Oct 2026 (SLA: 7d)',
      targetModule: 'evidence_library'
    },
    {
      id: 'act-003',
      title: 'Ratify Q3 2026 Management Review Meeting Minutes',
      priority: 'P2',
      impact: '100% Clause 9.3 Conformance',
      department: 'Executive Governance',
      framework: 'ISO 27001:2022',
      controlCode: 'Clause 9.3',
      evidenceNeeded: 'Executive Board signed meeting minutes & action ledger',
      owner: 'Marcus Aurelius (CEO)',
      deadline: '02 Oct 2026 (SLA: 5d)',
      targetModule: 'management_reviews'
    },
    {
      id: 'act-004',
      title: 'Verify DPDP Data Subject Consent Orphanage Remediations',
      priority: 'P3',
      impact: '+3.0% Privacy Compliance',
      department: 'Legal & Risk',
      framework: 'India DPDP Act 2023',
      controlCode: 'DPDP-Sec-6',
      evidenceNeeded: 'User consent revocation webhook telemetry audit trail',
      owner: 'Priya Sharma (DPO)',
      deadline: '15 Oct 2026 (SLA: 14d)',
      targetModule: 'privacy_dpdp'
    }
  ];

  const predictiveWarnings = [
    {
      id: 'pred-001',
      type: 'Control Deterioration Risk',
      probability: '84% Probability',
      horizon: 'Next 14 Days',
      summary: 'Control A.8.7 (Malware Protection) shows telemetry drift due to 4 offline remote laptops running outdated CrowdStrike Falcon definitions.',
      preemption: 'Trigger automated MDM compliance quarantine on endpoints inactive for > 10 days.',
      controls: ['A.8.7', 'MAS TRM 8.2']
    },
    {
      id: 'pred-002',
      type: 'Evidence Expiration Window',
      probability: '92% Probability',
      horizon: 'Next 21 Days',
      summary: '5 critical evidence items in Evidence Vault reach 90-day validity threshold between 10 Oct and 20 Oct 2026.',
      preemption: 'Continuous automated collector cron scheduled to execute on 01 Oct 2026.',
      controls: ['A.5.15', 'A.8.24', 'A.8.8']
    },
    {
      id: 'pred-003',
      type: 'Recurring Non-Conformity Pattern',
      probability: '76% Probability',
      horizon: 'Next 30 Days',
      summary: 'Historical audit pattern indicates Vendor Risk assessments consistently receive Minor NCs during Stage 2 sampling due to unratified residual risk waivers.',
      preemption: 'Run TPRM Pre-Audit Verification Wizard to audit all 18 active suppliers before external sampling.',
      controls: ['A.5.19', 'A.5.20']
    }
  ];

  return (
    <div id="ai-grc-intelligence-panel" className={`p-4 sm:p-5 rounded-2xl border transition-all ${
      isLight ? 'bg-white border-slate-200 shadow-2xs' : 'bg-[#0C1222] border-[#1B2639] shadow-md'
    }`}>
      {/* Panel Header */}
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b gap-3 ${
        isLight ? 'border-slate-200' : 'border-[#1B2639]'
      }`}>
        <div className="flex items-center space-x-2.5">
          <div className={`p-2 rounded-xl border ${
            isLight ? 'bg-purple-50 border-purple-200 text-purple-700' : 'bg-[#8B5CF6]/15 border-[#8B5CF6]/30 text-[#A78BFA]'
          }`}>
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-sm sm:text-base font-bold tracking-tight text-[var(--skanda-text-heading)]">
                AI GRC INTELLIGENCE & RECOMMENDATIONS
              </h2>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                isLight ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-[#8B5CF6]/20 text-[#C4B5FD] border-[#8B5CF6]/30'
              }`}>
                ISO 42001 AUDITED
              </span>
            </div>
            <p className="text-xs text-[var(--skanda-text-muted)]">
              Continuous autonomous compliance copilot analyzing telemetry signals, control drifts, and audit readiness.
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className={`flex items-center p-0.5 rounded-xl border text-xs font-medium self-start sm:self-auto ${
          isLight ? 'bg-slate-100 border-slate-300' : 'bg-[#0B101E] border-[#1B2639]'
        }`}>
          <button
            type="button"
            onClick={() => setActiveTab('insights')}
            className={`px-3 py-1 rounded-lg transition font-semibold cursor-pointer ${
              activeTab === 'insights'
                ? isLight ? 'bg-indigo-600 text-white shadow-xs' : 'bg-[#7C3AED] text-white shadow-xs'
                : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-[#A7B0C0] hover:text-white'
            }`}
          >
            Top 3 Critical Insights
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('actions')}
            className={`px-3 py-1 rounded-lg transition font-semibold cursor-pointer ${
              activeTab === 'actions'
                ? isLight ? 'bg-indigo-600 text-white shadow-xs' : 'bg-[#7C3AED] text-white shadow-xs'
                : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-[#A7B0C0] hover:text-white'
            }`}
          >
            Recommended Actions ({recommendedActions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('predictive')}
            className={`px-3 py-1 rounded-lg transition font-semibold cursor-pointer ${
              activeTab === 'predictive'
                ? isLight ? 'bg-indigo-600 text-white shadow-xs' : 'bg-[#7C3AED] text-white shadow-xs'
                : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-[#A7B0C0] hover:text-white'
            }`}
          >
            Predictive Signals
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="pt-4">
        {/* Tab 1: Critical Insights */}
        {activeTab === 'insights' && (
          <div className="space-y-3">
            {criticalInsights.map((insight) => (
              <div
                key={insight.id}
                className={`p-3.5 sm:p-4 rounded-xl border transition-all duration-200 ${
                  insight.severity === 'CRITICAL'
                    ? isLight ? 'bg-rose-50/40 border-rose-200' : 'bg-rose-950/20 border-rose-500/30'
                    : insight.severity === 'HIGH'
                    ? isLight ? 'bg-amber-50/40 border-amber-200' : 'bg-amber-950/20 border-amber-500/30'
                    : isLight ? 'bg-indigo-50/30 border-indigo-200' : 'bg-indigo-950/20 border-indigo-500/30'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border uppercase ${
                        insight.severity === 'CRITICAL'
                          ? isLight ? 'bg-rose-100 text-rose-800 border-rose-300' : 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                          : insight.severity === 'HIGH'
                          ? isLight ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                          : isLight ? 'bg-indigo-100 text-indigo-800 border-indigo-300' : 'bg-indigo-500/20 text-indigo-400 border-indigo-500/40'
                      }`}>
                        #{insight.rank} {insight.severity} SEVERITY
                      </span>
                      <span className="text-xs font-semibold text-[var(--skanda-text-secondary)]">
                        {insight.category}
                      </span>
                      <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {insight.controlCode} ({insight.framework})
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-[var(--skanda-text-heading)]">
                      {insight.title}
                    </h3>
                    <p className="text-xs text-[var(--skanda-text-body)] leading-relaxed">
                      {insight.rationale}
                    </p>
                    <div className={`p-2 rounded-lg border text-xs flex items-center space-x-2 ${
                      isLight ? 'bg-white border-slate-200 text-slate-700' : 'bg-[#0B101E] border-[#1B2639] text-[#A7B0C0]'
                    }`}>
                      <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span><strong className="text-[var(--skanda-text-heading)]">Recommended Resolution:</strong> {insight.resolution}</span>
                    </div>
                  </div>

                  {/* Actions & Metrics */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between shrink-0 gap-2">
                    <div className="text-right">
                      <span className="text-[10px] text-[var(--skanda-text-muted)] block uppercase">Impact Score</span>
                      <span className="text-base font-black font-mono text-[var(--skanda-text-heading)]">{insight.impactScore}</span>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono block">Confidence {insight.confidence}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigateModule?.(insight.targetModule)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center space-x-1 cursor-pointer ${
                        isLight
                          ? 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-700 shadow-2xs'
                          : 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white border-[#7C3AED] shadow-xs'
                      }`}
                    >
                      <span>Remediate</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 2: Prioritized Recommended Actions */}
        {activeTab === 'actions' && (
          <div className="space-y-2.5">
            {recommendedActions.map((action) => {
              const isExecuted = executedActions[action.id];
              return (
                <div
                  key={action.id}
                  className={`p-3 sm:p-3.5 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors ${
                    isLight ? 'bg-slate-50/70 border-slate-200 hover:bg-slate-50' : 'bg-[#0E1627] border-[#1B2639] hover:bg-[#121B30]'
                  }`}
                >
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                      <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                        action.priority === 'P1'
                          ? isLight ? 'bg-rose-100 text-rose-800 border-rose-300' : 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                          : isLight ? 'bg-indigo-100 text-indigo-800 border-indigo-300' : 'bg-indigo-500/20 text-indigo-400 border-indigo-500/40'
                      }`}>
                        {action.priority}
                      </span>
                      <span className="text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400">
                        {action.impact}
                      </span>
                      <span className="text-xs text-[var(--skanda-text-muted)]">
                        • {action.department} • {action.framework} ({action.controlCode})
                      </span>
                    </div>

                    <h4 className="text-xs sm:text-sm font-semibold text-[var(--skanda-text-heading)] truncate">
                      {action.title}
                    </h4>
                    <p className="text-xs text-[var(--skanda-text-muted)]">
                      Evidence: {action.evidenceNeeded}
                    </p>
                  </div>

                  <div className="flex items-center justify-between md:justify-end space-x-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-200 dark:border-slate-800">
                    <div className="text-left md:text-right text-xs">
                      <span className="text-[11px] text-[var(--skanda-text-secondary)] block">Owner: {action.owner}</span>
                      <span className="text-[10.5px] font-mono text-[var(--skanda-text-muted)] block">Due: {action.deadline}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleExecuteAction(action.id, action.targetModule)}
                      disabled={isExecuted}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center space-x-1.5 cursor-pointer ${
                        isExecuted
                          ? 'bg-emerald-600 text-white border-emerald-600 opacity-80 cursor-default'
                          : isLight
                          ? 'bg-white hover:bg-slate-100 text-indigo-600 border-slate-300 shadow-2xs'
                          : 'bg-[#152035] hover:bg-[#1C2C47] text-[#A78BFA] border-[#22324B]'
                      }`}
                    >
                      {isExecuted ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Initiated</span>
                        </>
                      ) : (
                        <>
                          <span>Execute Workflow</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 3: Predictive Signals */}
        {activeTab === 'predictive' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {predictiveWarnings.map((pred) => (
              <div
                key={pred.id}
                className={`p-3.5 rounded-xl border flex flex-col justify-between space-y-2.5 ${
                  isLight ? 'bg-slate-50/70 border-slate-200' : 'bg-[#0E1627] border-[#1B2639]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded border bg-purple-500/10 text-purple-400 border-purple-500/20">
                      {pred.probability}
                    </span>
                    <span className="text-[11px] font-mono text-[var(--skanda-text-muted)]">
                      {pred.horizon}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-[var(--skanda-text-heading)]">
                    {pred.type}
                  </h4>
                  <p className="text-xs text-[var(--skanda-text-body)] leading-relaxed">
                    {pred.summary}
                  </p>
                </div>

                <div className={`p-2 rounded-lg border text-[11px] space-y-1 ${
                  isLight ? 'bg-white border-slate-200 text-slate-700' : 'bg-[#0B101E] border-[#1B2639] text-[#A7B0C0]'
                }`}>
                  <span className="font-semibold block text-[var(--skanda-text-heading)]">Preemptive Countermeasure:</span>
                  <p>{pred.preemption}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
