import React, { useState, useEffect } from 'react';
import { useGRC } from '../../context/GRCContext';
import {
  FileText,
  Cpu,
  GitMerge,
  ShieldCheck,
  CheckCircle,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import {
  implementationClientService,
  EvidencePipelineMetrics
} from '../../services/compliance/implementationOrchestrationService';
import { EvidencePipelineWorkspaceModal } from '../compliance/EvidencePipelineWorkspaceModal';

interface EvidenceIntelligencePipelineProps {
  className?: string;
  onNavigateModule?: (moduleId: string) => void;
}

export const EvidenceIntelligencePipeline: React.FC<EvidenceIntelligencePipelineProps> = ({
  className = '',
  onNavigateModule
}) => {
  const { theme, evidence, currentTenant } = useGRC();
  const isLight = theme === 'light';

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [activeStep, setActiveStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [pipelineMetrics, setPipelineMetrics] = useState<EvidencePipelineMetrics>({
    totalIngested: 48,
    inAiAnalysis: 4,
    controlsMapped: 93,
    pendingValidation: 6,
    cryptographicallyVerified: 38
  });

  useEffect(() => {
    implementationClientService.getEvidencePipeline().then(res => {
      if (res?.metrics) {
        setPipelineMetrics(res.metrics);
      }
    }).catch(() => {
      // ignore
    });
  }, []);

  const openStepModal = (stepNum: 1 | 2 | 3 | 4 | 5) => {
    setActiveStep(stepNum);
    setIsModalOpen(true);
  };

  const steps = [
    {
      id: 'docs',
      stepNum: 1 as const,
      title: 'Documents',
      sub: 'Policy, Logs, PDFs',
      icon: FileText,
      metric: `${pipelineMetrics.totalIngested} Ingested`
    },
    {
      id: 'ai',
      stepNum: 2 as const,
      title: 'AI Analysis',
      sub: 'OCR & Data Extraction',
      icon: Cpu,
      metric: `${pipelineMetrics.inAiAnalysis} Processing`
    },
    {
      id: 'map',
      stepNum: 3 as const,
      title: 'Control Mapping',
      sub: 'Multi-Framework Tagging',
      icon: GitMerge,
      metric: `${pipelineMetrics.controlsMapped} Controls Linked`
    },
    {
      id: 'val',
      stepNum: 4 as const,
      title: 'Validation',
      sub: 'Auditor & Peer Review',
      icon: ShieldCheck,
      metric: `${pipelineMetrics.pendingValidation} In Review`
    },
    {
      id: 'ready',
      stepNum: 5 as const,
      title: 'Evidence Ready',
      sub: 'Cryptographic Integrity',
      icon: CheckCircle,
      metric: `${pipelineMetrics.cryptographicallyVerified} Verified`
    }
  ];

  return (
    <>
      <div
        className={`w-full rounded-2xl border p-4 sm:p-5 transition-all select-none ${
          isLight
            ? 'bg-white border-slate-200 shadow-2xs'
            : 'bg-slate-900/90 border-slate-800 shadow-xs'
        } ${className}`}
      >
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <span>Evidence Intelligence Pipeline</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 font-semibold">
                Automated OCR & Mapping
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Continuous ingestion from document upload to tamper-evident audit readiness
            </p>
          </div>

          <button
            type="button"
            data-testid="view-evidence-vault"
            onClick={() => openStepModal(5)}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            View Evidence Vault →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <button
                key={step.id}
                type="button"
                data-step={step.stepNum}
                onClick={() => openStepModal(step.stepNum)}
                className={`p-3 rounded-xl border flex flex-col justify-between transition-colors cursor-pointer text-left group ${
                  isLight
                    ? 'bg-slate-50/70 border-slate-200/80 hover:bg-slate-100/80 hover:border-slate-300'
                    : 'bg-slate-800/40 border-slate-700/60 hover:bg-slate-800/80 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center border ${
                    step.stepNum === 5
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/60'
                      : 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800/60'
                  }`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">Step {step.stepNum}</span>
                </div>

                <div>
                  <span className={`text-xs font-bold truncate block ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
                    {step.title}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate block mt-0.5">
                    {step.sub}
                  </span>
                </div>

                <div className="mt-2.5 pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-slate-700 dark:text-slate-300">
                    {step.metric}
                  </span>
                  <ArrowRight className="w-3 h-3 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Evidence Pipeline Workspace Modal */}
      <EvidencePipelineWorkspaceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialStep={activeStep}
      />
    </>
  );
};

export default EvidenceIntelligencePipeline;
