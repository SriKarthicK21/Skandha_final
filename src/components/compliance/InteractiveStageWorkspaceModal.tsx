// ============================================================================
// SKANDA ENTERPRISE GRC: INTERACTIVE STAGE WORKSPACE MODAL
// Path: src/components/compliance/InteractiveStageWorkspaceModal.tsx
// ============================================================================

import { useToast } from '../common/ToastContainer';
import React, { useState, useEffect } from 'react';
import { useGRC } from '../../context/GRCContext';
import {
  implementationClientService,
  StageCode,
  ImplementationStageDetails,
  StageActivity,
  TaskStatus
} from '../../services/compliance/implementationOrchestrationService';
import {
  Compass,
  FileSearch,
  Wrench,
  FileCheck2,
  ShieldCheck,
  Award,
  CheckCircle2,
  Clock,
  AlertCircle,
  Lock,
  Unlock,
  ChevronRight,
  Download,
  Upload,
  UserCheck,
  FileText,
  Building2,
  ArrowRight,
  RotateCcw,
  Sparkles,
  X,
  ExternalLink,
  ShieldAlert,
  Layers,
  Check
} from 'lucide-react';

interface InteractiveStageWorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialStageCode?: StageCode;
  onStageChange?: (newStageCode: StageCode) => void;
}

const STAGE_META: Record<
  StageCode,
  { number: number; name: string; tagline: string; icon: React.FC<{ className?: string }> }
> = {
  DISCOVER: { number: 1, name: 'Discover', tagline: 'Scope & Entity Context', icon: Compass },
  ASSESS: { number: 2, name: 'Assess', tagline: 'Gap & Risk Analysis', icon: FileSearch },
  IMPLEMENT: { number: 3, name: 'Implement', tagline: 'Policies & Controls', icon: Wrench },
  EVIDENCE: { number: 4, name: 'Evidence', tagline: 'Ingestion & Linking', icon: FileCheck2 },
  VALIDATE: { number: 5, name: 'Validate', tagline: 'Internal Audit & Testing', icon: ShieldCheck },
  AUDIT_READY: { number: 6, name: 'Audit Ready', tagline: 'Stage 1/2 Clean Room', icon: Award }
};

const ALL_STAGE_CODES: StageCode[] = ['DISCOVER', 'ASSESS', 'IMPLEMENT', 'EVIDENCE', 'VALIDATE', 'AUDIT_READY'];

export const InteractiveStageWorkspaceModal: React.FC<InteractiveStageWorkspaceModalProps> = ({
  isOpen,
  onClose,
  initialStageCode = 'EVIDENCE',
  onStageChange
}) => {
  const {theme } = useGRC();
  const { showToast: pushToast } = useToast();
  const showToast = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => pushToast({ title: message, type });
  const isLight = theme === 'light';

  const [activeStageCode, setActiveStageCode] = useState<StageCode>(initialStageCode);
  const [stageDetails, setStageDetails] = useState<ImplementationStageDetails | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'activities' | 'deliverables' | 'departments' | 'governance'>('activities');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  // Reopen stage prompt
  const [isReopenDialogOpen, setIsReopenDialogOpen] = useState<boolean>(false);
  const [reopenReason, setReopenReason] = useState<string>('');

  // Approval prompt
  const [isApprovalDialogOpen, setIsApprovalDialogOpen] = useState<boolean>(false);
  const [approvalComments, setApprovalComments] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setActiveStageCode(initialStageCode);
    }
  }, [isOpen, initialStageCode]);

  useEffect(() => {
    if (isOpen) {
      loadStage(activeStageCode);
    }
  }, [isOpen, activeStageCode]);

  const loadStage = async (code: StageCode) => {
    setLoading(true);
    try {
      const details = await implementationClientService.getStageDetails(code);
      setStageDetails(details);
    } catch (err) {
      console.error('Failed to load stage:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActivity = async (activity: StageActivity) => {
    if (!stageDetails) return;
    const nextStatus: TaskStatus = activity.status === 'COMPLETED' ? 'IN_PROGRESS' : 'COMPLETED';

    // Optimistic UI update
    const updatedActivities = stageDetails.activities.map(a =>
      a.id === activity.id ? { ...a, status: nextStatus, completedAt: nextStatus === 'COMPLETED' ? new Date().toISOString() : undefined } : a
    );
    const completedCount = updatedActivities.filter(a => a.status === 'COMPLETED').length;
    const newProgress = Math.round((completedCount / updatedActivities.length) * 100);

    setStageDetails({
      ...stageDetails,
      activities: updatedActivities,
      progressPercent: newProgress
    });

    try {
      await implementationClientService.updateActivity(activity.id, nextStatus);
      showToast?.(`Activity "${activity.title}" marked ${nextStatus.toLowerCase()}`, 'success');
    } catch {
      // Revert if error
      loadStage(activeStageCode);
    }
  };

  const handleStartStage = async () => {
    if (!stageDetails) return;
    setActionLoading(true);
    try {
      await implementationClientService.startStage(activeStageCode);
      showToast?.(`Stage ${activeStageCode} started successfully`, 'success');
      await loadStage(activeStageCode);
    } catch (err: any) {
      showToast?.(err.message || 'Failed to start stage', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestApproval = async () => {
    if (!stageDetails) return;
    setActionLoading(true);
    try {
      await implementationClientService.requestApproval(activeStageCode, 'All mandatory activities completed');
      showToast?.('Stage approval request submitted to CISO & Lead Auditor', 'success');
      await loadStage(activeStageCode);
    } catch (err: any) {
      showToast?.(err.message || 'Failed to request approval', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleApproveStage = async () => {
    if (!stageDetails) return;
    setActionLoading(true);
    try {
      const digitalSig = `SIG-CISO-${Date.now().toString(16)}-VERIFIED`;
      await implementationClientService.approveStage(
        activeStageCode,
        'Arjun Mehta (CISO)',
        digitalSig,
        approvalComments || 'All deliverables and controls verified against ISO/IEC 27001:2022'
      );
      showToast?.(`Stage ${activeStageCode} approved and ratified!`, 'success');
      setIsApprovalDialogOpen(false);
      setApprovalComments('');
      await loadStage(activeStageCode);

      // Advance to next stage if available
      const currentIndex = ALL_STAGE_CODES.indexOf(activeStageCode);
      if (currentIndex < ALL_STAGE_CODES.length - 1) {
        const nextCode = ALL_STAGE_CODES[currentIndex + 1];
        setActiveStageCode(nextCode);
        onStageChange?.(nextCode);
      }
    } catch (err: any) {
      showToast?.(err.message || 'Approval failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReopenStage = async () => {
    if (!reopenReason.trim()) {
      showToast?.('Please specify a regulatory justification for reopening', 'warning');
      return;
    }
    setActionLoading(true);
    try {
      await implementationClientService.reopenStage(activeStageCode, reopenReason, 'Reopened for remediation');
      showToast?.(`Stage ${activeStageCode} reopened for remediation`, 'info');
      setIsReopenDialogOpen(false);
      setReopenReason('');
      await loadStage(activeStageCode);
    } catch (err: any) {
      showToast?.(err.message || 'Failed to reopen stage', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  if (!isOpen) return null;

  const currentMeta = STAGE_META[activeStageCode];
  const CurrentIcon = currentMeta.icon;

  const filteredActivities = stageDetails?.activities.filter(a => {
    if (selectedDeptFilter === 'ALL') return true;
    return a.department === selectedDeptFilter;
  }) || [];

  const uniqueDepartments = Array.from(new Set(stageDetails?.activities.map(a => a.department) || []));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div
        className={`relative w-full max-w-6xl max-h-[92vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden transition-all ${
          isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-slate-950 border-slate-800 text-slate-100'
        }`}
      >
        {/* TOP HEADER */}
        <div
          className={`flex items-center justify-between px-6 py-4 border-b shrink-0 ${
            isLight ? 'bg-slate-50/80 border-slate-200' : 'bg-slate-900/80 border-slate-800'
          }`}
        >
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md">
              <CurrentIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
                  STAGE 0{currentMeta.number} OF 06
                </span>
                <span
                  className={`text-xs font-mono px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                    stageDetails?.status === 'COMPLETED'
                      ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30'
                      : stageDetails?.status === 'IN_PROGRESS'
                      ? 'bg-blue-500/10 text-blue-500 border border-blue-500/30'
                      : stageDetails?.status === 'PENDING_APPROVAL'
                      ? 'bg-amber-500/10 text-amber-500 border border-amber-500/30'
                      : stageDetails?.status === 'REOPENED'
                      ? 'bg-rose-500/10 text-rose-500 border border-rose-500/30'
                      : 'bg-slate-500/10 text-slate-400 border border-slate-500/30'
                  }`}
                >
                  {stageDetails?.status?.replace('_', ' ') || 'NOT STARTED'}
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight mt-0.5 flex items-center space-x-2">
                <span>{currentMeta.name}:</span>
                <span className="text-slate-400 dark:text-slate-400 font-medium text-base">
                  {currentMeta.tagline}
                </span>
              </h1>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Quick Stage Switcher */}
            <div className="hidden md:flex items-center space-x-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              {ALL_STAGE_CODES.map((code, idx) => {
                const isActive = code === activeStageCode;
                return (
                  <button
                    key={code}
                    onClick={() => {
                      setActiveStageCode(code);
                      onStageChange?.(code);
                    }}
                    className={`px-2.5 py-1 text-xs font-mono font-bold rounded-lg transition-all cursor-pointer ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-xs'
                        : isLight
                        ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    0{idx + 1}
                  </button>
                );
              })}
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* STAGE METRIC BAR */}
        <div
          className={`px-6 py-3 border-b flex flex-wrap items-center justify-between gap-4 text-xs ${
            isLight ? 'bg-slate-100/60 border-slate-200' : 'bg-slate-900/40 border-slate-800/80'
          }`}
        >
          <div className="flex items-center space-x-6">
            <div>
              <span className="text-slate-400 block text-xs uppercase font-mono">Stage Progress</span>
              <div className="flex items-center space-x-2 mt-0.5">
                <div className="w-32 bg-slate-200 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${stageDetails?.progressPercent || 0}%` }}
                  />
                </div>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {stageDetails?.progressPercent || 0}%
                </span>
              </div>
            </div>

            <div>
              <span className="text-slate-400 block text-xs uppercase font-mono">Stage Lead</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 block">
                {stageDetails?.ownerName || 'Arjun Mehta'} <span className="text-slate-400 font-normal">({stageDetails?.ownerTitle || 'CISO'})</span>
              </span>
            </div>

            <div className="hidden sm:block">
              <span className="text-slate-400 block text-xs uppercase font-mono">Target Frameworks</span>
              <div className="flex items-center space-x-1.5 mt-0.5">
                <span className="px-1.5 py-0.5 rounded text-xs font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20">ISO 27001</span>
                <span className="px-1.5 py-0.5 rounded text-xs font-mono bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">SOC 2</span>
                <span className="px-1.5 py-0.5 rounded text-xs font-mono bg-purple-500/10 text-purple-400 border border-purple-500/20">MAS TRM</span>
                <span className="px-1.5 py-0.5 rounded text-xs font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">ISO 42001</span>
              </div>
            </div>
          </div>

          {/* Quick Stage Actions */}
          <div className="flex items-center space-x-2">
            {stageDetails?.status === 'NOT_STARTED' && (
              <button
                onClick={handleStartStage}
                disabled={actionLoading}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-semibold flex items-center space-x-1.5 shadow-sm transition-colors cursor-pointer text-xs"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Start Stage</span>
              </button>
            )}

            {stageDetails?.status === 'IN_PROGRESS' && (
              <button
                onClick={handleRequestApproval}
                disabled={actionLoading}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-semibold flex items-center space-x-1.5 shadow-sm transition-colors cursor-pointer text-xs"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Request Approval</span>
              </button>
            )}

            {stageDetails?.status === 'PENDING_APPROVAL' && (
              <button
                onClick={() => setIsApprovalDialogOpen(true)}
                disabled={actionLoading}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold flex items-center space-x-1.5 shadow-sm transition-colors cursor-pointer text-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Approve & Advance</span>
              </button>
            )}

            {stageDetails?.status === 'COMPLETED' && (
              <button
                onClick={() => setIsReopenDialogOpen(true)}
                disabled={actionLoading}
                className="px-3 py-1.5 bg-slate-800 hover:bg-rose-900/60 text-slate-300 hover:text-rose-200 border border-slate-700 hover:border-rose-700 rounded-lg font-medium flex items-center space-x-1.5 transition-colors cursor-pointer text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reopen Stage</span>
              </button>
            )}
          </div>
        </div>

        {/* TAB NAVIGATION */}
        <div className="flex border-b px-6 space-x-1 bg-slate-900/20 border-slate-800 shrink-0">
          {[
            { id: 'activities', label: `Activities (${stageDetails?.activities.length || 0})` },
            { id: 'deliverables', label: `Deliverables (${stageDetails?.deliverables.length || 0})` },
            { id: 'departments', label: 'Department Matrix' },
            { id: 'overview', label: 'Objectives & Criteria' },
            { id: 'governance', label: 'Governance & Audit' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3 px-3.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-500 dark:text-blue-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* WORKSPACE BODY */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: ACTIVITIES */}
          {activeTab === 'activities' && (
            <div className="space-y-4">
              {/* Filter by Department */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-mono text-slate-400">Department:</span>
                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => setSelectedDeptFilter('ALL')}
                      className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer font-medium ${
                        selectedDeptFilter === 'ALL'
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      All ({stageDetails?.activities.length || 0})
                    </button>
                    {uniqueDepartments.map(dept => (
                      <button
                        key={dept}
                        onClick={() => setSelectedDeptFilter(dept)}
                        className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer font-medium ${
                          selectedDeptFilter === dept
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {dept}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="text-xs text-slate-400">
                  <span className="font-mono font-bold text-emerald-400">
                    {stageDetails?.activities.filter(a => a.status === 'COMPLETED').length || 0}
                  </span>{' '}
                  of {stageDetails?.activities.length || 0} completed
                </div>
              </div>

              {/* Activity Cards */}
              <div className="space-y-2.5">
                {filteredActivities.map(activity => {
                  const isDone = activity.status === 'COMPLETED';
                  return (
                    <div
                      key={activity.id}
                      className={`p-4 rounded-xl border transition-all flex items-start justify-between gap-4 ${
                        isDone
                          ? isLight
                            ? 'bg-emerald-50/40 border-emerald-200 text-slate-800'
                            : 'bg-emerald-950/20 border-emerald-900/40 text-slate-200'
                          : isLight
                          ? 'bg-white border-slate-200 shadow-2xs hover:border-slate-300'
                          : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start space-x-3.5">
                        <button
                          onClick={() => handleToggleActivity(activity)}
                          className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-all cursor-pointer ${
                            isDone
                              ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                              : 'border-slate-600 hover:border-blue-500 bg-slate-800/60'
                          }`}
                        >
                          {isDone && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </button>

                        <div>
                          <div className="flex items-center space-x-2">
                            <span
                              className={`text-sm font-semibold ${
                                isDone ? 'line-through text-slate-500 dark:text-slate-400' : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {activity.title}
                            </span>
                            {activity.mandatory && (
                              <span className="text-xs font-mono px-1.5 py-0.2 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded">
                                MANDATORY
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 mt-1">{activity.description}</p>

                          <div className="flex items-center space-x-3 mt-2 text-xs text-slate-400">
                            <span className="flex items-center space-x-1">
                              <Building2 className="w-3 h-3 text-slate-500" />
                              <span className="font-medium text-slate-300">{activity.department}</span>
                            </span>
                            {activity.owner && (
                              <span>
                                Owner: <span className="text-slate-300 font-medium">{activity.owner}</span>
                              </span>
                            )}
                            {activity.completedAt && (
                              <span className="text-emerald-400 font-mono">
                                Completed: {new Date(activity.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 flex items-center space-x-2">
                        <span
                          className={`text-xs font-mono px-2 py-0.5 rounded font-bold ${
                            isDone
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          }`}
                        >
                          {activity.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: DELIVERABLES */}
          {activeTab === 'deliverables' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {stageDetails?.deliverables.map(deliv => (
                  <div
                    key={deliv.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between ${
                      isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/70 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <FileText className="w-4 h-4 text-blue-400" />
                          <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                            {deliv.type}
                          </span>
                        </div>
                        <span
                          className={`text-xs font-mono px-2 py-0.5 rounded font-bold ${
                            deliv.status === 'APPROVED'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}
                        >
                          {deliv.status}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-slate-100">{deliv.name}</h4>
                      <p className="text-xs text-slate-400 mt-1">
                        Official workpaper ratified against ISO 27001:2022 clauses and SOC 2 Trust Services Criteria.
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                      <div className="text-slate-400 font-mono text-xs">
                        {deliv.version} • {deliv.fileSize || '1.8 MB'}
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => showToast?.(`Downloading official template for ${deliv.name}`, 'info')}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center space-x-1 cursor-pointer transition-colors"
                        >
                          <Download className="w-3 h-3" />
                          <span>Template</span>
                        </button>
                        <button
                          onClick={() => showToast?.(`Viewing verified dossier for ${deliv.name}`, 'info')}
                          className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center space-x-1 cursor-pointer transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>View</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: DEPARTMENTS */}
          {activeTab === 'departments' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                Departmental accountability matrix ensures no single operational silo blocks the enterprise certification roadmap.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {stageDetails?.departments.map(dept => (
                  <div
                    key={dept.department}
                    className="p-4 rounded-xl border border-slate-800 bg-slate-900/60 flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <Building2 className="w-4 h-4 text-blue-400" />
                        <h4 className="text-sm font-bold text-slate-200">{dept.department}</h4>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        {dept.pendingCount === 0 ? 'All stage tasks complete' : `${dept.pendingCount} implementation items pending`}
                      </p>
                    </div>

                    <span
                      className={`text-xs font-mono font-bold px-2.5 py-1 rounded ${
                        dept.status === 'COMPLETED'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}
                    >
                      {dept.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: OVERVIEW & CRITERIA */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-200 uppercase font-mono tracking-wider">
                  Stage Purpose & Regulatory Justification
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">{stageDetails?.purpose}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Entry Criteria */}
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40">
                  <div className="flex items-center space-x-2 mb-3">
                    <Lock className="w-4 h-4 text-amber-400" />
                    <h4 className="text-xs font-bold uppercase font-mono tracking-wider text-slate-200">
                      Entry Criteria (Gating Conditions)
                    </h4>
                  </div>
                  <ul className="space-y-2 text-xs">
                    {stageDetails?.entryCriteria.map((crit, idx) => (
                      <li key={idx} className="flex items-start space-x-2">
                        {crit.satisfied ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        )}
                        <span className={crit.satisfied ? 'text-slate-300' : 'text-slate-400'}>{crit.criterion}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Exit Criteria */}
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40">
                  <div className="flex items-center space-x-2 mb-3">
                    <Unlock className="w-4 h-4 text-blue-400" />
                    <h4 className="text-xs font-bold uppercase font-mono tracking-wider text-slate-200">
                      Exit Criteria (Advancement Conditions)
                    </h4>
                  </div>
                  <ul className="space-y-2 text-xs">
                    {stageDetails?.exitCriteria.map((crit, idx) => (
                      <li key={idx} className="flex items-start space-x-2">
                        {crit.satisfied ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                        )}
                        <span className={crit.satisfied ? 'text-slate-300' : 'text-slate-400'}>{crit.criterion}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: GOVERNANCE & AUDIT TRAIL */}
          {activeTab === 'governance' && (
            <div className="space-y-6">
              <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/70 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-200">Executive & Auditor Sign-Off Status</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Formal cryptographic attestation required before transitioning to the next compliance phase.
                    </p>
                  </div>
                  <span
                    className={`text-xs font-mono font-bold px-3 py-1 rounded-full ${
                      stageDetails?.approvals.status === 'APPROVED'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : stageDetails?.approvals.status === 'REQUESTED'
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {stageDetails?.approvals.status}
                  </span>
                </div>

                {stageDetails?.approvals.approvedBy && (
                  <div className="p-3 rounded-lg bg-slate-800/80 border border-slate-700/80 text-xs space-y-1 font-mono">
                    <div className="text-slate-400">
                      Sign-Off Authority: <span className="text-emerald-400 font-bold">{stageDetails.approvals.approvedBy}</span>
                    </div>
                    <div className="text-slate-400">
                      Timestamp: <span className="text-slate-200">{stageDetails.approvals.approvedAt}</span>
                    </div>
                    {stageDetails.approvals.signatureHash && (
                      <div className="text-slate-400 truncate">
                        SHA-256 Ledger: <span className="text-blue-400">{stageDetails.approvals.signatureHash}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* APPROVE DIALOG MODAL */}
        {isApprovalDialogOpen && (
          <div className="absolute inset-0 z-20 flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-md p-6 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Ratify & Advance Stage {currentMeta.number}</h3>
                  <p className="text-xs text-slate-400">Execute CISO digital sign-off and unlock next phase</p>
                </div>
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">
                  Executive Auditor Rationale / Comments
                </label>
                <textarea
                  value={approvalComments}
                  onChange={e => setApprovalComments(e.target.value)}
                  placeholder="e.g. All mandatory deliverables verified against ISO 27001:2022 clauses. Evidence items cross-referenced."
                  rows={3}
                  className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-3">
                <button
                  onClick={() => setIsApprovalDialogOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  onClick={handleApproveStage}
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md cursor-pointer"
                >
                  {actionLoading ? 'Signing...' : 'Sign & Advance Stage'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* REOPEN DIALOG MODAL */}
        {isReopenDialogOpen && (
          <div className="absolute inset-0 z-20 flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-md p-6 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-lg bg-rose-600 text-white flex items-center justify-center">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Reopen Stage {currentMeta.number}</h3>
                  <p className="text-xs text-slate-400">Formal remediation workflow requires documented justification</p>
                </div>
              </div>

              <div>
                <label className="text-xs font-mono text-slate-300 block mb-1">
                  Regulatory Justification <span className="text-rose-400">*</span>
                </label>
                <textarea
                  value={reopenReason}
                  onChange={e => setReopenReason(e.target.value)}
                  placeholder="Specify findings, audit non-conformities, or updated scope requiring rework..."
                  rows={3}
                  className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-rose-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-3">
                <button
                  onClick={() => setIsReopenDialogOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReopenStage}
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-md cursor-pointer"
                >
                  {actionLoading ? 'Reopening...' : 'Confirm Reopen'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default InteractiveStageWorkspaceModal;
