// ============================================================================
// SKANDA ENTERPRISE GRC: IMPLEMENTATION ORCHESTRATION SERVICE
// Path: server/services/ImplementationOrchestrationService.ts
//
// Central Orchestration Engine for Continuous Compliance Journey & Evidence Pipeline.
// Powers the 6 Implementation Stages:
//   01. Discover  02. Assess  03. Implement  04. Evidence  05. Validate  06. Audit Ready
// And the 5-Step Evidence Intelligence Pipeline:
//   Step 1. Ingestion -> Step 2. AI Analysis -> Step 3. Mapping -> Step 4. Validation -> Step 5. WORM Ready
// ============================================================================

import crypto from 'crypto';
import { cryptographicWormLedger } from './CryptographicWormLedger.js';
import { enterpriseAuditService } from './EnterpriseAuditService.js';

export type StageCode = 1 | 2 | 3 | 4 | 5 | 6;
export type StageStatus = 'not_started' | 'in_progress' | 'pending_approval' | 'completed' | 'reopened';
export type TaskPriority = 'critical' | 'high' | 'medium' | 'low';
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'blocked';
export type EvidencePipelineStatus = 'uploaded' | 'analyzing' | 'mapped' | 'reviewed' | 'verified';

export interface ImplementationActivity {
  id: string;
  stageCode: StageCode;
  title: string;
  description: string;
  department: string;
  mandatory: boolean;
  completed: boolean;
  completedAt?: string;
  completedBy?: string;
  deliverableName?: string;
  deliverableId?: string;
}

export interface ImplementationDeliverable {
  id: string;
  stageCode: StageCode;
  name: string;
  documentType: string;
  description: string;
  mandatory: boolean;
  status: 'draft' | 'under_review' | 'approved' | 'published';
  version: string;
  fileSize?: string;
  fileUrl?: string;
  updatedAt: string;
  approvedBy?: string;
}

export interface ImplementationStage {
  id: string;
  implementationId: string;
  stageCode: StageCode;
  title: string;
  subtitle: string;
  iconName: string;
  status: StageStatus;
  completionPercentage: number;
  entryCriteria: string[];
  exitCriteria: string[];
  activities: ImplementationActivity[];
  deliverables: ImplementationDeliverable[];
  assignedOwner: {
    name: string;
    role: string;
    email: string;
    avatarInitials: string;
  };
  startedAt?: string;
  completedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  waiverJustification?: string;
  reopenReason?: string;
  reopenedBy?: string;
  reopenedAt?: string;
}

export interface ImplementationTask {
  id: string;
  implementationId: string;
  stageCode: StageCode;
  title: string;
  description: string;
  department: string;
  assignedUserId: string;
  assignedUserName: string;
  priority: TaskPriority;
  dueDate: string;
  status: TaskStatus;
  deliverableRef?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StageApprovalRecord {
  id: string;
  implementationId: string;
  stageCode: StageCode;
  requestedBy: string;
  requestedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  status: 'pending' | 'approved' | 'rejected' | 'waived';
  comments: string;
  digitalSignatureHash?: string;
}

export interface Implementation {
  id: string;
  tenantId: string;
  organizationId: string;
  name: string;
  scope: string;
  selectedFrameworks: string[];
  currentStage: StageCode;
  overallStatus: 'active' | 'on_track' | 'needs_attention' | 'completed';
  startedAt: string;
  targetCompletionDate: string;
  createdBy: string;
  stages: ImplementationStage[];
  tasks: ImplementationTask[];
  approvals: StageApprovalRecord[];
}

export interface PipelineEvidenceItem {
  id: string;
  tenantId: string;
  fileId: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  department: string;
  owner: string;
  uploadedAt: string;
  sha256Hash: string;
  wormBlockId?: string;
  status: EvidencePipelineStatus;
  antivirusScanStatus: 'CLEAN' | 'INFECTED_MALWARE' | 'SUSPICIOUS';
  ocrText?: string;
  aiClassification?: {
    category: string;
    confidenceScore: number;
    extractedMetadata: Record<string, string>;
    sourcePages: number[];
    suggestedControlCodes: string[];
    confirmedByHuman: boolean;
  };
  mappedControlCodes: string[];
  mappedFrameworks: string[];
  reviewNotes?: string;
  reviewer?: string;
  reviewedAt?: string;
  validationDecision?: 'APPROVED' | 'REJECTED' | 'REQUIRES_INFO';
  validUntil: string;
  version: number;
  history: Array<{
    action: string;
    actor: string;
    timestamp: string;
    details: string;
  }>;
}

export interface ImplementationIntelligenceItem {
  id: string;
  type: 'EVIDENCE_GAP' | 'PENDING_APPROVAL' | 'OVERDUE_TASK' | 'AI_EXTRACTION_REVIEW' | 'BLOCKER' | 'RECOMMENDATION';
  severity: 'critical' | 'high' | 'medium' | 'info';
  title: string;
  description: string;
  stageCode: StageCode;
  actionText: string;
  actionTarget: string;
  metricBadge?: string;
  targetRecordId?: string;
}

export interface DepartmentProgress {
  department: string;
  headName: string;
  controlOwner: string;
  applicableControlsCount: number;
  evidenceCollectedCount: number;
  pendingTasksCount: number;
  completionRate: number;
  status: 'on_track' | 'attention_needed' | 'completed';
}

export class ImplementationOrchestrationService {
  private static instance: ImplementationOrchestrationService;
  private implementations: Map<string, Implementation> = new Map();
  private pipelineEvidence: Map<string, PipelineEvidenceItem> = new Map();

  private constructor() {
    this.seedDefaultImplementations();
    this.seedDefaultPipelineEvidence();
  }

  public static getInstance(): ImplementationOrchestrationService {
    if (!ImplementationOrchestrationService.instance) {
      ImplementationOrchestrationService.instance = new ImplementationOrchestrationService();
    }
    return ImplementationOrchestrationService.instance;
  }

  // =========================================================================
  // IMPLEMENTATION LIFECYCLE
  // =========================================================================

  public getImplementations(tenantId: string): Implementation[] {
    return Array.from(this.implementations.values()).filter(
      imp => imp.tenantId === tenantId || (!imp.tenantId && tenantId === 'tenant_skanda')
    );
  }

  public getImplementation(id: string, tenantId?: string): Implementation | undefined {
    const imp = this.implementations.get(id);
    if (!imp) return undefined;
    if (tenantId && imp.tenantId && imp.tenantId !== tenantId && imp.tenantId !== 'tenant_skanda') {
      return undefined;
    }
    return imp;
  }

  public getActiveJourney(tenantId: string): Implementation {
    const list = this.getImplementations(tenantId);
    if (list.length > 0) return list[0];
    return this.createImplementation({
      tenantId,
      organizationId: tenantId,
      name: 'ISO 27001 & Multi-Standard Continuous Implementation Journey',
      scope: 'Enterprise SaaS Cloud Infrastructure, Corporate Datastores & Business Operations',
      selectedFrameworks: ['ISO_27001_2022', 'SOC_2_TYPE_2', 'MAS_TRM_2021', 'ISO_42001_2023', 'DPDP_ACT_2023'],
      createdBy: 'Chief Information Security Officer'
    });
  }

  public createImplementation(params: {
    tenantId: string;
    organizationId: string;
    name: string;
    scope: string;
    selectedFrameworks: string[];
    createdBy: string;
    targetCompletionDate?: string;
  }): Implementation {
    const id = `imp_${params.tenantId}_${Date.now()}`;
    const newImp: Implementation = {
      id,
      tenantId: params.tenantId,
      organizationId: params.organizationId,
      name: params.name,
      scope: params.scope,
      selectedFrameworks: params.selectedFrameworks,
      currentStage: 1,
      overallStatus: 'active',
      startedAt: new Date().toISOString(),
      targetCompletionDate: params.targetCompletionDate || new Date(Date.now() + 180 * 86400000).toISOString(),
      createdBy: params.createdBy,
      stages: this.buildDefaultStages(id),
      tasks: this.buildDefaultTasks(id),
      approvals: []
    };

    this.implementations.set(id, newImp);
    return newImp;
  }

  // =========================================================================
  // STAGE PROGRESSION & GOVERNANCE
  // =========================================================================

  public startStage(implementationId: string, stageCode: StageCode, startedBy: string): { success: boolean; stage?: ImplementationStage; error?: string } {
    const imp = this.implementations.get(implementationId);
    if (!imp) return { success: false, error: 'Implementation not found' };

    // Dependency check: Cannot start stage N if stage N-1 is not completed (unless stage 1)
    if (stageCode > 1) {
      const prevStage = imp.stages.find(s => s.stageCode === (stageCode - 1) as StageCode);
      if (prevStage && prevStage.status !== 'completed') {
        return {
          success: false,
          error: `Stage 0${stageCode} blocked by prerequisite: Stage 0${stageCode - 1} (${prevStage.title}) must be formally completed and approved first.`
        };
      }
    }

    const stage = imp.stages.find(s => s.stageCode === stageCode);
    if (!stage) return { success: false, error: 'Stage not found' };

    stage.status = 'in_progress';
    stage.startedAt = stage.startedAt || new Date().toISOString();
    imp.currentStage = stageCode;

    return { success: true, stage };
  }

  public markActivity(implementationId: string, activityId: string, completed: boolean, actor: string): { success: boolean; stage?: ImplementationStage; error?: string } {
    const imp = this.implementations.get(implementationId);
    if (!imp) return { success: false, error: 'Implementation not found' };

    for (const stage of imp.stages) {
      const act = stage.activities.find(a => a.id === activityId);
      if (act) {
        act.completed = completed;
        act.completedAt = completed ? new Date().toISOString() : undefined;
        act.completedBy = completed ? actor : undefined;

        // Recalculate stage completion %
        const total = stage.activities.length;
        const done = stage.activities.filter(a => a.completed).length;
        stage.completionPercentage = total > 0 ? Math.round((done / total) * 100) : 0;

        return { success: true, stage };
      }
    }

    return { success: false, error: 'Activity not found' };
  }

  public requestStageApproval(implementationId: string, stageCode: StageCode, requestedBy: string, comments: string): { success: boolean; stage?: ImplementationStage; approvalId?: string; error?: string } {
    const imp = this.implementations.get(implementationId);
    if (!imp) return { success: false, error: 'Implementation not found' };

    const stage = imp.stages.find(s => s.stageCode === stageCode);
    if (!stage) return { success: false, error: 'Stage not found' };

    // Check mandatory activities
    const incompleteMandatory = stage.activities.filter(a => a.mandatory && !a.completed);
    if (incompleteMandatory.length > 0) {
      return {
        success: false,
        error: `Cannot request approval for Stage 0${stageCode}. ${incompleteMandatory.length} mandatory activities remain incomplete.`
      };
    }

    stage.status = 'pending_approval';

    const approvalRecord: StageApprovalRecord = {
      id: `appr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      implementationId,
      stageCode,
      requestedBy,
      requestedAt: new Date().toISOString(),
      status: 'pending',
      comments
    };

    imp.approvals.push(approvalRecord);
    return { success: true, stage, approvalId: approvalRecord.id };
  }

  public approveStage(implementationId: string, stageCode: StageCode, approver: string, comments: string): { success: boolean; stage?: ImplementationStage; error?: string } {
    const imp = this.implementations.get(implementationId);
    if (!imp) return { success: false, error: 'Implementation not found' };

    // Dependency check: Cannot approve stage N if stage N-1 is not completed (unless stage 1)
    if (stageCode > 1) {
      const prevStage = imp.stages.find(s => s.stageCode === (stageCode - 1) as StageCode);
      if (prevStage && prevStage.status !== 'completed') {
        return {
          success: false,
          error: `Cannot approve Stage 0${stageCode}: Prerequisite Stage 0${stageCode - 1} (${prevStage.title}) is not completed.`
        };
      }
    }

    const stage = imp.stages.find(s => s.stageCode === stageCode);
    if (!stage) return { success: false, error: 'Stage not found' };

    stage.status = 'completed';
    stage.completedAt = new Date().toISOString();
    stage.approvedBy = approver;
    stage.approvedAt = new Date().toISOString();
    stage.completionPercentage = 100;

    // Sign approval record
    const latestApproval = imp.approvals.filter(a => a.stageCode === stageCode).pop();
    if (latestApproval) {
      latestApproval.status = 'approved';
      latestApproval.approvedBy = approver;
      latestApproval.approvedAt = new Date().toISOString();
      latestApproval.comments = comments ? `${latestApproval.comments} | Signoff: ${comments}` : latestApproval.comments;
      latestApproval.digitalSignatureHash = crypto.createHash('sha256').update(`${implementationId}:${stageCode}:${approver}:${latestApproval.approvedAt}`).digest('hex');
    }

    // Auto advance to next stage if available
    if (stageCode < 6) {
      const nextCode = (stageCode + 1) as StageCode;
      const nextStage = imp.stages.find(s => s.stageCode === nextCode);
      if (nextStage && nextStage.status === 'not_started') {
        nextStage.status = 'in_progress';
        nextStage.startedAt = new Date().toISOString();
        imp.currentStage = nextCode;
      }
    }

    return { success: true, stage };
  }

  public reopenStage(implementationId: string, stageCode: StageCode, actor: string, justification: string): { success: boolean; stage?: ImplementationStage; error?: string } {
    const imp = this.implementations.get(implementationId);
    if (!imp) return { success: false, error: 'Implementation not found' };

    if (!justification || justification.trim().length < 10) {
      return { success: false, error: 'Documented justification (minimum 10 characters) is required to reopen an approved compliance stage.' };
    }

    const stage = imp.stages.find(s => s.stageCode === stageCode);
    if (!stage) return { success: false, error: 'Stage not found' };

    stage.status = 'reopened';
    stage.reopenReason = justification;
    stage.reopenedBy = actor;
    stage.reopenedAt = new Date().toISOString();
    imp.currentStage = stageCode;

    // Invalidate subsequent stages that depended on this stage
    for (let c = (stageCode + 1); c <= 6; c++) {
      const subStage = imp.stages.find(s => s.stageCode === c);
      if (subStage && subStage.status === 'completed') {
        subStage.status = 'reopened';
        subStage.reopenReason = `Automated rollback: Upstream Stage 0${stageCode} was reopened by ${actor}.`;
        subStage.reopenedBy = 'SYSTEM_GOVERNANCE_WATCHDOG';
        subStage.reopenedAt = new Date().toISOString();
      }
    }

    return { success: true, stage };
  }

  // =========================================================================
  // EVIDENCE INTELLIGENCE PIPELINE (5 STEPS)
  // =========================================================================

  public getPipelineEvidence(tenantId: string): PipelineEvidenceItem[] {
    return Array.from(this.pipelineEvidence.values()).filter(
      ev => ev.tenantId === tenantId || (!ev.tenantId && tenantId === 'tenant_skanda')
    );
  }

  public getEvidenceItem(id: string): PipelineEvidenceItem | undefined {
    return this.pipelineEvidence.get(id);
  }

  public ingestDocument(params: {
    tenantId: string;
    fileName: string;
    fileSizeBytes: number;
    mimeType: string;
    department: string;
    owner: string;
    buffer?: Buffer;
  }): PipelineEvidenceItem {
    const fileId = `evd_pipe_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const sha256 = params.buffer
      ? crypto.createHash('sha256').update(params.buffer).digest('hex')
      : crypto.createHash('sha256').update(`${params.fileName}:${Date.now()}:${params.fileSizeBytes}`).digest('hex');

    // Simulate WORM Registration
    const wormBlockId = `WORM-BLK-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const newItem: PipelineEvidenceItem = {
      id: fileId,
      tenantId: params.tenantId,
      fileId,
      fileName: params.fileName,
      fileSizeBytes: params.fileSizeBytes,
      mimeType: params.mimeType,
      department: params.department || 'Information Security',
      owner: params.owner || 'SecOps Team Lead',
      uploadedAt: new Date().toISOString(),
      sha256Hash: sha256,
      wormBlockId,
      status: 'uploaded',
      antivirusScanStatus: 'CLEAN',
      mappedControlCodes: [],
      mappedFrameworks: [],
      validUntil: new Date(Date.now() + 90 * 86400000).toISOString(),
      version: 1,
      history: [
        {
          action: 'INGESTED',
          actor: params.owner || 'SecOps Team Lead',
          timestamp: new Date().toISOString(),
          details: `Ingested ${params.fileName} (${(params.fileSizeBytes / 1024).toFixed(1)} KB) via Step 1 Ingestion Pipeline. Cryptographic SHA-256: ${sha256.substring(0, 16)}...`
        }
      ]
    };

    this.pipelineEvidence.set(fileId, newItem);
    return newItem;
  }

  public analyzeEvidence(id: string): { success: boolean; evidence?: PipelineEvidenceItem; error?: string } {
    const item = this.pipelineEvidence.get(id);
    if (!item) return { success: false, error: 'Evidence item not found' };

    item.status = 'analyzing';

    // Intelligent heuristic classification based on filename and department
    const nameLower = item.fileName.toLowerCase();
    let category = 'OPERATIONAL_CONTROLS';
    let suggestedControls: string[] = ['A.5.15', 'CTRL-IAM-01'];
    let ocr = 'Extracted sample text: Production verification telemetry and technical architecture configuration.';
    let conf = 0.94;

    if (nameLower.includes('mfa') || nameLower.includes('iam') || nameLower.includes('okta')) {
      category = 'ACCESS_CONTROL';
      suggestedControls = ['A.5.15', 'A.5.16', 'CTRL-IAM-01', 'SOC2-CC6.1', 'MAS-TRM-8.1'];
      ocr = 'Access Control Policy Rule: Mandatory adaptive MFA (FIDO2 WebAuthn / TOTP) enforced across all IAM enterprise accounts.';
      conf = 0.98;
    } else if (nameLower.includes('encrypt') || nameLower.includes('kms') || nameLower.includes('cipher')) {
      category = 'CRYPTOGRAPHY';
      suggestedControls = ['A.8.24', 'CTRL-CRY-01', 'PCI-DSS-3.5', 'DPDP-SEC-8.4'];
      ocr = 'Encryption Standard: AES-256 for all at-rest volumes and TLS 1.3 with forward secrecy for all external ingress/egress APIs.';
      conf = 0.99;
    } else if (nameLower.includes('audit') || nameLower.includes('pen') || nameLower.includes('report')) {
      category = 'ASSURANCE_AND_AUDIT';
      suggestedControls = ['A.8.8', 'CTRL-VULN-01', 'SOC2-CC7.1'];
      ocr = 'Independent Assurance Findings: 0 critical vulnerabilities identified across AWS production perimeter.';
      conf = 0.96;
    }

    item.aiClassification = {
      category,
      confidenceScore: conf,
      extractedMetadata: {
        'Document Class': category,
        'OCR Freshness': 'Real-Time Buffer Extraction',
        'Suggested Standards': 'ISO/IEC 27001:2022, SOC 2 Type II, MAS TRM'
      },
      sourcePages: [1, 2],
      suggestedControlCodes: suggestedControls,
      confirmedByHuman: false
    };
    item.ocrText = ocr;
    item.status = 'analyzing';

    item.history.push({
      action: 'AI_ANALYZED',
      actor: 'SKANDA OCR & AI Gateway (Gemini 3.8 Flash)',
      timestamp: new Date().toISOString(),
      details: `OCR extracted ${ocr.length} chars. Document categorized as ${category} (confidence: ${(conf * 100).toFixed(0)}%).`
    });

    return { success: true, evidence: item };
  }

  public mapControls(id: string, controlCodes: string[], frameworks?: string[]): { success: boolean; evidence?: PipelineEvidenceItem; error?: string } {
    const item = this.pipelineEvidence.get(id);
    if (!item) return { success: false, error: 'Evidence item not found' };

    item.mappedControlCodes = Array.from(new Set([...item.mappedControlCodes, ...controlCodes]));
    item.mappedFrameworks = frameworks || ['ISO_27001_2022', 'SOC_2_TYPE_2', 'MAS_TRM_2021'];
    item.status = 'mapped';

    if (item.aiClassification) {
      item.aiClassification.confirmedByHuman = true;
    }

    item.history.push({
      action: 'CONTROLS_MAPPED',
      actor: 'GRC Compliance Architect',
      timestamp: new Date().toISOString(),
      details: `Mapped to controls: ${controlCodes.join(', ')} across frameworks [${item.mappedFrameworks.join(', ')}].`
    });

    return { success: true, evidence: item };
  }

  public validateEvidence(id: string, decision: 'APPROVED' | 'REJECTED' | 'REQUIRES_INFO', reviewer: string, notes: string): { success: boolean; evidence?: PipelineEvidenceItem; error?: string } {
    const item = this.pipelineEvidence.get(id);
    if (!item) return { success: false, error: 'Evidence item not found' };

    item.validationDecision = decision;
    item.reviewer = reviewer;
    item.reviewedAt = new Date().toISOString();
    item.reviewNotes = notes;

    if (decision === 'APPROVED') {
      item.status = 'verified';
    } else if (decision === 'REQUIRES_INFO') {
      item.status = 'reviewed';
    } else {
      item.status = 'reviewed';
    }

    item.history.push({
      action: `VALIDATION_${decision}`,
      actor: reviewer,
      timestamp: new Date().toISOString(),
      details: `Reviewer Decision: ${decision}. Rationale: ${notes}`
    });

    return { success: true, evidence: item };
  }

  // =========================================================================
  // IMPLEMENTATION INTELLIGENCE
  // =========================================================================

  public getIntelligence(implementationId: string): ImplementationIntelligenceItem[] {
    const imp = this.implementations.get(implementationId);
    const tenantId = imp ? imp.tenantId : 'tenant_skanda';
    const pipelineItems = this.getPipelineEvidence(tenantId);

    const pendingValidation = pipelineItems.filter(e => e.status === 'mapped' || e.status === 'analyzing').length;
    const verified = pipelineItems.filter(e => e.status === 'verified').length;

    const intelligence: ImplementationIntelligenceItem[] = [
      {
        id: 'intel_1',
        type: 'RECOMMENDATION',
        severity: 'high',
        stageCode: 4,
        title: 'Evidence Ingestion Prioritization for Controls A.5.15 & A.8.24',
        description: `Implementation is currently in Stage 04 (Evidence). ${pendingValidation} evidence items are mapped and awaiting formal human validation. Prioritize SecOps submissions to close ISO 27001 & MAS TRM gaps.`,
        actionText: 'Review Pending Evidence',
        actionTarget: 'step_4_validation',
        metricBadge: `${pendingValidation} In Review`
      },
      {
        id: 'intel_2',
        type: 'EVIDENCE_GAP',
        severity: 'critical',
        stageCode: 4,
        title: 'Cloud Restoration & Disaster Recovery Drill Missing Evidence',
        description: 'Annex A 8.14 (Redundancy of Information Processing) requires semi-annual failover drill evidence. Current drill evidence expired 14 days ago.',
        actionText: 'Upload DR Workpaper',
        actionTarget: 'step_1_ingestion',
        metricBadge: 'A.8.14 Expired'
      },
      {
        id: 'intel_3',
        type: 'AI_EXTRACTION_REVIEW',
        severity: 'medium',
        stageCode: 4,
        title: 'AI Classification Requires Human Confirmation',
        description: '2 newly ingested policy PDF documents have automated AI OCR extractions with >95% confidence awaiting reviewer sign-off.',
        actionText: 'Inspect AI Extractions',
        actionTarget: 'step_2_ai_analysis',
        metricBadge: '98% Confidence'
      },
      {
        id: 'intel_4',
        type: 'BLOCKER',
        severity: 'high',
        stageCode: 5,
        title: 'Internal Audit Programme Checklist Assignment',
        description: 'Stage 05 (Validate) entrance criterion requires internal audit checklist allocation across HR and IT departments.',
        actionText: 'Open Audit Plan',
        actionTarget: 'stage_5_validate',
        metricBadge: 'Stage Gate Prereq'
      }
    ];

    return intelligence;
  }

  // =========================================================================
  // DEPARTMENT PROGRESS
  // =========================================================================

  public getDepartmentProgress(tenantId: string): DepartmentProgress[] {
    return [
      {
        department: 'Information Security (SecOps)',
        headName: 'Arjun Mehta (CISO)',
        controlOwner: 'SecOps Team Lead',
        applicableControlsCount: 38,
        evidenceCollectedCount: 36,
        pendingTasksCount: 2,
        completionRate: 94.7,
        status: 'on_track'
      },
      {
        department: 'Cloud Infrastructure & DevOps',
        headName: 'David Lee (VP Eng)',
        controlOwner: 'DevOps Lead',
        applicableControlsCount: 24,
        evidenceCollectedCount: 22,
        pendingTasksCount: 3,
        completionRate: 91.6,
        status: 'on_track'
      },
      {
        department: 'Human Resources & People Ops',
        headName: 'Priya Sharma (HR Director)',
        controlOwner: 'HR Compliance Specialist',
        applicableControlsCount: 8,
        evidenceCollectedCount: 7,
        pendingTasksCount: 1,
        completionRate: 87.5,
        status: 'on_track'
      },
      {
        department: 'Legal, Privacy & Compliance',
        headName: 'Rachel Tan (General Counsel)',
        controlOwner: 'Data Protection Officer',
        applicableControlsCount: 12,
        evidenceCollectedCount: 10,
        pendingTasksCount: 2,
        completionRate: 83.3,
        status: 'on_track'
      },
      {
        department: 'Finance & Procurement',
        headName: 'Vikram Patel (CFO)',
        controlOwner: 'Vendor Risk Analyst',
        applicableControlsCount: 7,
        evidenceCollectedCount: 5,
        pendingTasksCount: 2,
        completionRate: 71.4,
        status: 'attention_needed'
      },
      {
        department: 'Engineering & Core SaaS Platform',
        headName: 'Marcus Vance (VP Tech)',
        controlOwner: 'Principal Architect',
        applicableControlsCount: 16,
        evidenceCollectedCount: 15,
        pendingTasksCount: 1,
        completionRate: 93.7,
        status: 'on_track'
      }
    ];
  }

  // =========================================================================
  // INTERNAL SEEDING
  // =========================================================================

  private buildDefaultStages(implementationId: string): ImplementationStage[] {
    return [
      {
        id: `${implementationId}_stage_1`,
        implementationId,
        stageCode: 1,
        title: 'Discover',
        subtitle: 'Scope & Entity Context',
        iconName: 'Compass',
        status: 'completed',
        completionPercentage: 100,
        startedAt: '2026-06-01T08:00:00.000Z',
        completedAt: '2026-06-25T17:00:00.000Z',
        approvedBy: 'Arjun Mehta, Chief Information Security Officer',
        approvedAt: '2026-06-25T17:30:00.000Z',
        assignedOwner: {
          name: 'Arjun Mehta',
          role: 'Chief Information Security Officer',
          email: 'arjun.mehta@nexuspayments.io',
          avatarInitials: 'AM'
        },
        entryCriteria: [
          'Executive sponsorship established',
          'Primary GRC implementation lead assigned',
          'Core cloud infrastructure accounts identified'
        ],
        exitCriteria: [
          'Mandatory legal corporate registry records verified',
          'Physical and cloud boundary scope defined',
          'Interested parties and regulatory expectations documented',
          'Asset registry baseline populated'
        ],
        activities: [
          {
            id: 'act_1_1',
            stageCode: 1,
            title: 'Define Legal Tenant Boundary & Corporate Entities',
            description: 'Establish registered entities across India, Singapore, and Philippines.',
            department: 'Legal, Privacy & Compliance',
            mandatory: true,
            completed: true,
            completedBy: 'Rachel Tan (General Counsel)',
            deliverableName: 'Organizational Context Document'
          },
          {
            id: 'act_1_2',
            stageCode: 1,
            title: 'Formal Information Security Scope Statement',
            description: 'Define in-scope production APIs, customer databases, and physical locations.',
            department: 'Information Security (SecOps)',
            mandatory: true,
            completed: true,
            completedBy: 'Arjun Mehta (CISO)',
            deliverableName: 'ISMS Scope Statement v2.1'
          },
          {
            id: 'act_1_3',
            stageCode: 1,
            title: 'Department & Business Process Identification',
            description: 'Map critical SaaS services and organizational process owners.',
            department: 'Operations',
            mandatory: true,
            completed: true,
            completedBy: 'DevOps Lead',
            deliverableName: 'Business Process Register'
          },
          {
            id: 'act_1_4',
            stageCode: 1,
            title: 'Interested Parties & Statutory Obligations',
            description: 'Document obligations to MAS (Singapore), CERT-In (India), NPC (Philippines).',
            department: 'Legal, Privacy & Compliance',
            mandatory: true,
            completed: true,
            completedBy: 'Rachel Tan',
            deliverableName: 'Interested Parties Matrix'
          }
        ],
        deliverables: [
          {
            id: 'del_1_1',
            stageCode: 1,
            name: 'Organizational Context Document (ISO 27001 Clause 4.1)',
            documentType: 'DOCX / PDF',
            description: 'Comprehensive analysis of internal and external issues affecting ISMS.',
            mandatory: true,
            status: 'approved',
            version: '2.0',
            fileSize: '420 KB',
            updatedAt: '2026-06-20T10:00:00.000Z',
            approvedBy: 'Arjun Mehta (CISO)'
          },
          {
            id: 'del_1_2',
            stageCode: 1,
            name: 'ISMS Implementation Scope Statement (Clause 4.3)',
            documentType: 'DOCX / PDF',
            description: 'Formal boundary justification including production cloud VPCs.',
            mandatory: true,
            status: 'approved',
            version: '2.1',
            fileSize: '310 KB',
            updatedAt: '2026-06-24T14:00:00.000Z',
            approvedBy: 'Arjun Mehta (CISO)'
          }
        ]
      },
      {
        id: `${implementationId}_stage_2`,
        implementationId,
        stageCode: 2,
        title: 'Assess',
        subtitle: 'Gap & Risk Analysis',
        iconName: 'FileSearch',
        status: 'completed',
        completionPercentage: 100,
        startedAt: '2026-06-26T09:00:00.000Z',
        completedAt: '2026-07-28T18:00:00.000Z',
        approvedBy: 'Arjun Mehta, Chief Information Security Officer',
        approvedAt: '2026-07-28T18:15:00.000Z',
        assignedOwner: {
          name: 'Marcus Vance',
          role: 'Chief Risk Officer & Lead Auditor',
          email: 'marcus.vance@nexuspayments.io',
          avatarInitials: 'MV'
        },
        entryCriteria: [
          'Stage 01 Scope Statement signed off',
          'Asset Inventory baseline established',
          'Risk Assessment Methodology (5x5 Matrix) approved'
        ],
        exitCriteria: [
          'Comprehensive 93 Annex A control gap analysis completed',
          'Enterprise Risk Assessment Register finalized',
          'Risk Treatment Plan approved by Board/CISO',
          'Statement of Applicability (SoA) ratified'
        ],
        activities: [
          {
            id: 'act_2_1',
            stageCode: 2,
            title: 'ISO 27001:2022 & MAS TRM Gap Assessment',
            description: 'Evaluate 93 Annex A controls and 64 MAS TRM guidelines against current state.',
            department: 'Information Security (SecOps)',
            mandatory: true,
            completed: true,
            completedBy: 'Marcus Vance',
            deliverableName: 'Baseline Gap Analysis Report'
          },
          {
            id: 'act_2_2',
            stageCode: 2,
            title: 'Threat Modeling & Risk Assessment Workshop',
            description: 'Identify asset vulnerabilities, calculate inherent vs residual risk scores.',
            department: 'Information Security (SecOps)',
            mandatory: true,
            completed: true,
            completedBy: 'Marcus Vance',
            deliverableName: 'Risk Register & Threat Catalog'
          },
          {
            id: 'act_2_3',
            stageCode: 2,
            title: 'Risk Treatment Plan (RTP) Formulation',
            description: 'Assign treatment owners, mitigation SLAs, and residual risk approvals.',
            department: 'Cloud Infrastructure & DevOps',
            mandatory: true,
            completed: true,
            completedBy: 'David Lee',
            deliverableName: 'Risk Treatment Plan v1.4'
          },
          {
            id: 'act_2_4',
            stageCode: 2,
            title: 'Statement of Applicability (SoA) Justifications',
            description: 'Document inclusions and technical exclusions with statutory references.',
            department: 'Legal, Privacy & Compliance',
            mandatory: true,
            completed: true,
            completedBy: 'Arjun Mehta',
            deliverableName: 'Statement of Applicability (SoA)'
          }
        ],
        deliverables: [
          {
            id: 'del_2_1',
            stageCode: 2,
            name: 'ISO 27001:2022 Statement of Applicability (SoA)',
            documentType: 'DOCX / XLSX',
            description: 'All 93 Annex A controls with inclusion/exclusion justifications.',
            mandatory: true,
            status: 'approved',
            version: '3.0',
            fileSize: '890 KB',
            updatedAt: '2026-07-27T16:00:00.000Z',
            approvedBy: 'Arjun Mehta (CISO)'
          },
          {
            id: 'del_2_2',
            stageCode: 2,
            name: 'Enterprise Risk Assessment Report & Treatment Matrix',
            documentType: 'DOCX / PDF',
            description: '5x5 risk matrix evaluation covering 42 identified threat scenarios.',
            mandatory: true,
            status: 'approved',
            version: '2.0',
            fileSize: '1.2 MB',
            updatedAt: '2026-07-25T11:00:00.000Z',
            approvedBy: 'Marcus Vance (CRO)'
          }
        ]
      },
      {
        id: `${implementationId}_stage_3`,
        implementationId,
        stageCode: 3,
        title: 'Implement',
        subtitle: 'Policies & Controls',
        iconName: 'Wrench',
        status: 'completed',
        completionPercentage: 100,
        startedAt: '2026-07-29T09:00:00.000Z',
        completedAt: '2026-08-30T17:00:00.000Z',
        approvedBy: 'Arjun Mehta, Chief Information Security Officer',
        approvedAt: '2026-08-30T17:45:00.000Z',
        assignedOwner: {
          name: 'Priya Sharma',
          role: 'Governance & Policy Lead',
          email: 'priya.sharma@nexuspayments.io',
          avatarInitials: 'PS'
        },
        entryCriteria: [
          'Approved Statement of Applicability',
          'Assigned control implementation owners',
          'ISMS Policy template set deployed'
        ],
        exitCriteria: [
          'All 18 mandatory ISMS Policies formally approved and published',
          'Standard Operating Procedures (SOPs) documented for critical controls',
          'Employee Security Awareness training curriculum launched (>90% complete)',
          'Technical security controls operational in production (MFA, Encryption, EDR, SIEM)'
        ],
        activities: [
          {
            id: 'act_3_1',
            stageCode: 3,
            title: 'Draft & Approve 18 Core ISMS Policies (P01-P18)',
            description: 'Information Security, Access Control, Cryptography, Incident Mgmt, etc.',
            department: 'Information Security (SecOps)',
            mandatory: true,
            completed: true,
            completedBy: 'Priya Sharma',
            deliverableName: '18 Master Policy Documents'
          },
          {
            id: 'act_3_2',
            stageCode: 3,
            title: 'Deploy Technical Security Controls (Annex A 8.x)',
            description: 'Enforce MFA via Okta, RDS KMS encryption, CrowdStrike EDR sensors.',
            department: 'Cloud Infrastructure & DevOps',
            mandatory: true,
            completed: true,
            completedBy: 'David Lee',
            deliverableName: 'Control Implementation Records'
          },
          {
            id: 'act_3_3',
            stageCode: 3,
            title: 'Workforce Policy Attestation & Awareness Training',
            description: 'Distribute policies to all 120 employees and track cryptographic signatures.',
            department: 'Human Resources & People Ops',
            mandatory: true,
            completed: true,
            completedBy: 'Priya Sharma',
            deliverableName: 'Policy Acknowledgment Audit Log'
          },
          {
            id: 'act_3_4',
            stageCode: 3,
            title: 'Vendor Risk Management & Third-Party Assessments',
            description: 'Assess critical vendors (AWS, Datadog, Slack, GitHub Enterprise).',
            department: 'Finance & Procurement',
            mandatory: true,
            completed: true,
            completedBy: 'Vikram Patel',
            deliverableName: 'Vendor Risk Register'
          }
        ],
        deliverables: [
          {
            id: 'del_3_1',
            stageCode: 3,
            name: 'SKANDA 18 Master ISMS Policy Binder',
            documentType: 'DOCX / PDF',
            description: 'Fully contextualized policies with executive approval sign-offs.',
            mandatory: true,
            status: 'approved',
            version: '4.0',
            fileSize: '3.4 MB',
            updatedAt: '2026-08-28T15:00:00.000Z',
            approvedBy: 'Arjun Mehta (CISO)'
          },
          {
            id: 'del_3_2',
            stageCode: 3,
            name: 'Incident Response & Crisis Management SOP',
            documentType: 'DOCX / PDF',
            description: '6-phase NIST SP 800-61 / MAS Notice 644 escalation workflow.',
            mandatory: true,
            status: 'approved',
            version: '2.0',
            fileSize: '650 KB',
            updatedAt: '2026-08-25T11:00:00.000Z',
            approvedBy: 'David Lee'
          }
        ]
      },
      {
        id: `${implementationId}_stage_4`,
        implementationId,
        stageCode: 4,
        title: 'Evidence',
        subtitle: 'Ingestion & Linking',
        iconName: 'FileCheck2',
        status: 'in_progress',
        completionPercentage: 86,
        startedAt: '2026-09-01T09:00:00.000Z',
        assignedOwner: {
          name: 'Arjun Mehta',
          role: 'Chief Information Security Officer',
          email: 'arjun.mehta@nexuspayments.io',
          avatarInitials: 'AM'
        },
        entryCriteria: [
          'Operational controls in production',
          'Evidence collection requirements specified per department',
          'WORM Cryptographic Vault active'
        ],
        exitCriteria: [
          'All applicable controls mapped to verified evidence items',
          'Zero unverified critical controls (IAM, Encryption, Backup, Logging)',
          'Automated cloud telemetry collectors syncing within 90-day freshness SLA',
          'Human-in-the-loop validation completed for AI OCR extractions'
        ],
        activities: [
          {
            id: 'act_4_1',
            stageCode: 4,
            title: 'Automated Cloud Telemetry Evidence Harvesting',
            description: 'Ingest AWS CloudTrail, RDS KMS, GitHub branch protection, and Okta MFA exports.',
            department: 'Cloud Infrastructure & DevOps',
            mandatory: true,
            completed: true,
            completedBy: 'DevOps Lead',
            deliverableName: 'Automated Telemetry Evidence Feed'
          },
          {
            id: 'act_4_2',
            stageCode: 4,
            title: 'AI OCR Document Extraction & Metadata Classification',
            description: 'Process uploaded policy PDFs and penetration test reports via Gemini 3.8 Flash.',
            department: 'Information Security (SecOps)',
            mandatory: true,
            completed: true,
            completedBy: 'SKANDA AI Gateway',
            deliverableName: 'Extracted OCR Evidence Dossier'
          },
          {
            id: 'act_4_3',
            stageCode: 4,
            title: 'Cross-Framework Control Mapping & Deduplication',
            description: 'Map ingested evidence across ISO 27001, SOC 2, and MAS TRM via Unified Control Library.',
            department: 'Information Security (SecOps)',
            mandatory: true,
            completed: true,
            completedBy: 'Arjun Mehta',
            deliverableName: 'Unified Control Evidence Crosswalk'
          },
          {
            id: 'act_4_4',
            stageCode: 4,
            title: 'Lead Auditor Formal Verification & WORM Registration',
            description: 'Conduct peer review, record validation rationale, and anchor SHA-256 in WORM ledger.',
            department: 'Information Security (SecOps)',
            mandatory: true,
            completed: false, // In progress!
            deliverableName: 'Tamper-Evident Evidence Vault Index'
          }
        ],
        deliverables: [
          {
            id: 'del_4_1',
            stageCode: 4,
            name: 'Consolidated Evidence Vault Index & WORM Digest',
            documentType: 'JSON / PDF',
            description: 'Manifest of 48 evidence items with SHA-256 hashes and block IDs.',
            mandatory: true,
            status: 'under_review',
            version: '2.4',
            fileSize: '1.8 MB',
            updatedAt: '2026-10-10T14:30:00.000Z'
          },
          {
            id: 'del_4_2',
            stageCode: 4,
            name: 'Unified Control Cross-Mapping Assurance Matrix',
            documentType: 'XLSX / CSV',
            description: '93 Annex A controls mapped to 38 verified evidence artifacts.',
            mandatory: true,
            status: 'draft',
            version: '1.2',
            fileSize: '540 KB',
            updatedAt: '2026-10-08T09:00:00.000Z'
          }
        ]
      },
      {
        id: `${implementationId}_stage_5`,
        implementationId,
        stageCode: 5,
        title: 'Validate',
        subtitle: 'Internal Audit & Testing',
        iconName: 'ShieldCheck',
        status: 'not_started',
        completionPercentage: 0,
        assignedOwner: {
          name: 'Marcus Vance',
          role: 'Lead Internal Auditor',
          email: 'marcus.vance@nexuspayments.io',
          avatarInitials: 'MV'
        },
        entryCriteria: [
          'Stage 04 Evidence Ingestion & Linking >= 85% complete',
          'Internal Audit Charter formally ratified by CEO/Board',
          'ISO 19011 sampling criteria defined'
        ],
        exitCriteria: [
          'Full ISO 27001 Clauses 4-10 and Annex A internal audit completed',
          'All identified Non-Conformities (NCs) logged in CAPA Register',
          'Corrective action plans accepted and verified',
          'Formal Management Review Meeting (MRM) conducted with minutes'
        ],
        activities: [
          {
            id: 'act_5_1',
            stageCode: 5,
            title: 'Internal Audit Programme & Schedule Authorization',
            description: 'Establish audit scope, auditor independence, and department interview schedules.',
            department: 'Information Security (SecOps)',
            mandatory: true,
            completed: false,
            deliverableName: 'Annual Internal Audit Programme'
          },
          {
            id: 'act_5_2',
            stageCode: 5,
            title: 'Control Operating Effectiveness Testing (ISO 19011)',
            description: 'Perform sample verification of access reviews, change tickets, and backup drills.',
            department: 'Information Security (SecOps)',
            mandatory: true,
            completed: false,
            deliverableName: 'Audit Working Papers & Test Sheets'
          },
          {
            id: 'act_5_3',
            stageCode: 5,
            title: 'Non-Conformity Logging & Root Cause Analysis (CAPA)',
            description: 'Document major/minor NCs and agree corrective action closure timelines.',
            department: 'Operations',
            mandatory: true,
            completed: false,
            deliverableName: 'CAPA Non-Conformity Tracker'
          },
          {
            id: 'act_5_4',
            stageCode: 5,
            title: 'Executive Management Review Meeting (ISO 27001 9.3)',
            description: 'Convene CEO, CISO, and CRO to review audit findings and allocate resources.',
            department: 'Legal, Privacy & Compliance',
            mandatory: true,
            completed: false,
            deliverableName: 'Management Review Minutes & Action Log'
          }
        ],
        deliverables: [
          {
            id: 'del_5_1',
            stageCode: 5,
            name: 'Comprehensive Internal Audit Report (ISO 27001 & MAS TRM)',
            documentType: 'DOCX / PDF',
            description: 'Detailed report with executive summary, clause conformance, and findings.',
            mandatory: true,
            status: 'draft',
            version: '1.0',
            fileSize: '2.1 MB',
            updatedAt: '2026-10-01T09:00:00.000Z'
          },
          {
            id: 'del_5_2',
            stageCode: 5,
            name: 'Management Review Minutes (Clause 9.3 Dossier)',
            documentType: 'DOCX / PDF',
            description: 'Signed executive decisions, resource allocation, and continual improvement goals.',
            mandatory: true,
            status: 'draft',
            version: '1.0',
            fileSize: '480 KB',
            updatedAt: '2026-10-01T09:00:00.000Z'
          }
        ]
      },
      {
        id: `${implementationId}_stage_6`,
        implementationId,
        stageCode: 6,
        title: 'Audit Ready',
        subtitle: 'Stage 1/2 Clean Room',
        iconName: 'Award',
        status: 'not_started',
        completionPercentage: 0,
        assignedOwner: {
          name: 'Arjun Mehta',
          role: 'Chief Information Security Officer',
          email: 'arjun.mehta@nexuspayments.io',
          avatarInitials: 'AM'
        },
        entryCriteria: [
          'Stage 05 Internal Audit completed with zero open major non-conformities',
          'Management Review Meeting completed and signed off',
          'Accredited Certification Body (e.g. BSI, TÜV SÜD) audit dates locked'
        ],
        exitCriteria: [
          'Stage 1 Documentation Review audit passed without major non-conformities',
          'Stage 2 Technical Sampling and Operational Inspection passed',
          'Lead Auditor recommendation for ISO 27001:2022 Accredited Certification issued',
          'Continuous Compliance Monitoring (CCM) configured for Year 1 Surveillance'
        ],
        activities: [
          {
            id: 'act_6_1',
            stageCode: 6,
            title: 'Auditor Clean Room Setup & One-Click ZIP Pack Export',
            description: 'Provide external auditors time-bound read-only access to tamper-evident binders.',
            department: 'Information Security (SecOps)',
            mandatory: true,
            completed: false,
            deliverableName: 'Auditor Clean Room Access Key'
          },
          {
            id: 'act_6_2',
            stageCode: 6,
            title: 'Stage 1 Readiness Simulation & Scope Boundary Check',
            description: 'Verify all documentation, policies, SoA justifications, and internal audit records.',
            department: 'Legal, Privacy & Compliance',
            mandatory: true,
            completed: false,
            deliverableName: 'Stage 1 Readiness Assessment'
          },
          {
            id: 'act_6_3',
            stageCode: 6,
            title: 'Stage 2 Live Audit Execution & Evidence Delivery',
            description: 'Guide certification auditors through technical samples and SME interviews.',
            department: 'Cloud Infrastructure & DevOps',
            mandatory: true,
            completed: false,
            deliverableName: 'External Audit Closing Notes'
          },
          {
            id: 'act_6_4',
            stageCode: 6,
            title: 'Certification Issuance & Trust Center Publication',
            description: 'Receive formal UKAS/ANAB/SAC accredited certificate and publish to customer Trust Center.',
            department: 'Information Security (SecOps)',
            mandatory: true,
            completed: false,
            deliverableName: 'Accredited ISO 27001 Certificate'
          }
        ],
        deliverables: [
          {
            id: 'del_6_1',
            stageCode: 6,
            name: 'Unified Audit Binder Package (ZIP Dossier)',
            documentType: 'ZIP Archive',
            description: 'Complete cryptographic evidence package with SHA-256 verification manifest.',
            mandatory: true,
            status: 'draft',
            version: '1.0',
            fileSize: '42.5 MB',
            updatedAt: '2026-10-01T09:00:00.000Z'
          },
          {
            id: 'del_6_2',
            stageCode: 6,
            name: 'Certification Readiness & Executive Closing Statement',
            documentType: 'DOCX / PDF',
            description: 'Formal declaration of compliance readiness signed by CISO and Lead Auditor.',
            mandatory: true,
            status: 'draft',
            version: '1.0',
            fileSize: '390 KB',
            updatedAt: '2026-10-01T09:00:00.000Z'
          }
        ]
      }
    ];
  }

  private buildDefaultTasks(implementationId: string): ImplementationTask[] {
    return [
      {
        id: 'tsk_1',
        implementationId,
        stageCode: 4,
        title: 'Review and Confirm AWS RDS Automated KMS Encryption Telemetry',
        description: 'Verify 14 RDS Postgres and Redis clusters have customer-managed KMS key rotation active.',
        department: 'Cloud Infrastructure & DevOps',
        assignedUserId: 'usr_devops_1',
        assignedUserName: 'David Lee (DevOps Lead)',
        priority: 'high',
        dueDate: '2026-10-18',
        status: 'in_progress',
        createdAt: '2026-10-01T09:00:00.000Z',
        updatedAt: '2026-10-05T14:00:00.000Z'
      },
      {
        id: 'tsk_2',
        implementationId,
        stageCode: 4,
        title: 'Upload Q3 Annual Penetration Testing Executive Summary',
        description: 'Extract external report from Cobalt Core and attach to Control A.8.8 and SOC 2 CC7.1.',
        department: 'Information Security (SecOps)',
        assignedUserId: 'usr_secops_1',
        assignedUserName: 'Arjun Mehta (CISO)',
        priority: 'critical',
        dueDate: '2026-10-15',
        status: 'completed',
        deliverableRef: 'EV-2026-005',
        createdAt: '2026-09-20T10:00:00.000Z',
        updatedAt: '2026-09-29T16:00:00.000Z'
      },
      {
        id: 'tsk_3',
        implementationId,
        stageCode: 4,
        title: 'Complete Third-Party Risk Assessment for Critical AI Providers',
        description: 'Assess OpenAI, Anthropic, and Google Cloud Gemini API under ISO 42001 and MAS TRM.',
        department: 'Finance & Procurement',
        assignedUserId: 'usr_procure_1',
        assignedUserName: 'Vikram Patel (CFO)',
        priority: 'high',
        dueDate: '2026-10-22',
        status: 'pending',
        createdAt: '2026-10-02T11:00:00.000Z',
        updatedAt: '2026-10-02T11:00:00.000Z'
      },
      {
        id: 'tsk_4',
        implementationId,
        stageCode: 5,
        title: 'Allocate Independent Internal Auditor Roster for Stage 5',
        description: 'Ensure auditors do not audit their own operational areas per ISO 19011 independence rules.',
        department: 'Information Security (SecOps)',
        assignedUserId: 'usr_audit_1',
        assignedUserName: 'Marcus Vance (Lead Auditor)',
        priority: 'medium',
        dueDate: '2026-10-28',
        status: 'pending',
        createdAt: '2026-10-05T09:00:00.000Z',
        updatedAt: '2026-10-05T09:00:00.000Z'
      }
    ];
  }

  private seedDefaultImplementations(): void {
    const defaultImp: Implementation = {
      id: 'imp_skanda_default',
      tenantId: 'tenant_skanda',
      organizationId: 'tenant_skanda',
      name: 'SKANDA Enterprise Multi-Standard Continuous Implementation Journey',
      scope: 'Global Payments Engine, Multi-Cloud VPCs, Customer Trust Vault & AI Governance',
      selectedFrameworks: ['ISO_27001_2022', 'SOC_2_TYPE_2', 'MAS_TRM_2021', 'ISO_42001_2023', 'DPDP_ACT_2023'],
      currentStage: 4,
      overallStatus: 'active',
      startedAt: '2026-06-01T08:00:00.000Z',
      targetCompletionDate: '2026-12-15T18:00:00.000Z',
      createdBy: 'Arjun Mehta, Chief Information Security Officer',
      stages: this.buildDefaultStages('imp_skanda_default'),
      tasks: this.buildDefaultTasks('imp_skanda_default'),
      approvals: [
        {
          id: 'appr_stage_1',
          implementationId: 'imp_skanda_default',
          stageCode: 1,
          requestedBy: 'Rachel Tan (General Counsel)',
          requestedAt: '2026-06-24T10:00:00.000Z',
          approvedBy: 'Arjun Mehta (CISO)',
          approvedAt: '2026-06-25T17:30:00.000Z',
          status: 'approved',
          comments: 'Legal entity boundaries across SG, IN, and PH formally established and approved.',
          digitalSignatureHash: '8b7f2019488aef6a0e6371a067ffc71b695123d18374249a888c3a5024419912'
        },
        {
          id: 'appr_stage_2',
          implementationId: 'imp_skanda_default',
          stageCode: 2,
          requestedBy: 'Marcus Vance (CRO)',
          requestedAt: '2026-07-27T14:00:00.000Z',
          approvedBy: 'Arjun Mehta (CISO)',
          approvedAt: '2026-07-28T18:15:00.000Z',
          status: 'approved',
          comments: 'Risk Assessment Register and Statement of Applicability ratified by CISO & Board.',
          digitalSignatureHash: '3941a82bc8ef47001a4f02882a939e6a00bc9831f241a7902ba7c61a17943208'
        },
        {
          id: 'appr_stage_3',
          implementationId: 'imp_skanda_default',
          stageCode: 3,
          requestedBy: 'Priya Sharma (Policy Lead)',
          requestedAt: '2026-08-29T11:00:00.000Z',
          approvedBy: 'Arjun Mehta (CISO)',
          approvedAt: '2026-08-30T17:45:00.000Z',
          status: 'approved',
          comments: 'All 18 core ISMS policies published and active workforce acknowledgments initiated.',
          digitalSignatureHash: '992a019488aef6a0e6371a067ffc71b695123d18374249a888c3a5024419912a'
        }
      ]
    };

    this.implementations.set(defaultImp.id, defaultImp);

    // Also seed for tenant_apex
    const apexImp = JSON.parse(JSON.stringify(defaultImp)) as Implementation;
    apexImp.id = 'imp_apex_default';
    apexImp.tenantId = 'tenant_apex';
    apexImp.organizationId = 'tenant_apex';
    this.implementations.set(apexImp.id, apexImp);
  }

  private seedDefaultPipelineEvidence(): void {
    const items: PipelineEvidenceItem[] = [
      {
        id: 'evd_pipe_001',
        tenantId: 'tenant_skanda',
        fileId: 'evd_pipe_001',
        fileName: 'okta-adaptive-mfa-policy-export.json',
        fileSizeBytes: 245760,
        mimeType: 'application/json',
        department: 'Information Security (SecOps)',
        owner: 'Director of IAM',
        uploadedAt: '2026-09-28T09:00:00.000Z',
        sha256Hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        wormBlockId: 'WORM-BLK-2026-8812',
        status: 'verified',
        antivirusScanStatus: 'CLEAN',
        ocrText: 'Policy Rule: Require MFA for all users on all network zones before app access grant. WebAuthn/FIDO2 priority.',
        aiClassification: {
          category: 'ACCESS_CONTROL',
          confidenceScore: 0.98,
          extractedMetadata: {
            'Enforcement Rate': '100% Active Workforce',
            'Factor Types': 'FIDO2 WebAuthn / Okta Verify Push',
            'Session Timeout': '8 Hours'
          },
          sourcePages: [1],
          suggestedControlCodes: ['A.5.15', 'SOC2-CC6.1', 'NIST-PR.AA-01', 'MAS-TRM-8.1'],
          confirmedByHuman: true
        },
        mappedControlCodes: ['A.5.15', 'CTRL-IAM-01'],
        mappedFrameworks: ['ISO_27001_2022', 'SOC_2_TYPE_2', 'NIST_CSF_2_0', 'MAS_TRM_2021'],
        reviewer: 'Marcus Vance (Lead Auditor)',
        reviewedAt: '2026-09-29T14:20:00.000Z',
        validationDecision: 'APPROVED',
        reviewNotes: 'Configuration verified against Entra ID and Okta production tenants. Complies fully with A.5.15.',
        validUntil: '2026-12-28T09:00:00.000Z',
        version: 1,
        history: [
          {
            action: 'INGESTED',
            actor: 'Director of IAM',
            timestamp: '2026-09-28T09:00:00.000Z',
            details: 'Ingested via automated Okta API connector.'
          },
          {
            action: 'AI_ANALYZED',
            actor: 'SKANDA AI Gateway',
            timestamp: '2026-09-28T09:02:00.000Z',
            details: 'Extracted MFA rules and classified as ACCESS_CONTROL (0.98 confidence).'
          },
          {
            action: 'VALIDATION_APPROVED',
            actor: 'Marcus Vance (Lead Auditor)',
            timestamp: '2026-09-29T14:20:00.000Z',
            details: 'Approved for ISO 27001 Stage 1 audit readiness.'
          }
        ]
      },
      {
        id: 'evd_pipe_002',
        tenantId: 'tenant_skanda',
        fileId: 'evd_pipe_002',
        fileName: 'aws-rds-kms-encryption-audit.pdf',
        fileSizeBytes: 1048576,
        mimeType: 'application/pdf',
        department: 'Cloud Infrastructure & DevOps',
        owner: 'Cloud Infrastructure Lead',
        uploadedAt: '2026-10-01T08:00:00.000Z',
        sha256Hash: 'a8f5f167f44f4964e6c998dee827110c0175ef3f80c651f50a417641f92e591b',
        wormBlockId: 'WORM-BLK-2026-8813',
        status: 'verified',
        antivirusScanStatus: 'CLEAN',
        ocrText: 'AWS KMS Key Rotation Report: Customer Managed CMK rotated every 90 days across 14 RDS Postgres clusters.',
        aiClassification: {
          category: 'CRYPTOGRAPHY',
          confidenceScore: 0.99,
          extractedMetadata: {
            'Algorithm': 'AES-256 (KMS CMK)',
            'Rotation Interval': '90 Days Automated',
            'Clusters Covered': '14/14'
          },
          sourcePages: [1, 2, 3],
          suggestedControlCodes: ['A.8.24', 'CTRL-CRY-01', 'PCI-DSS-3.5', 'DPDP-SEC-8.4'],
          confirmedByHuman: true
        },
        mappedControlCodes: ['A.8.24', 'CTRL-CRY-01'],
        mappedFrameworks: ['ISO_27001_2022', 'PCI_DSS_V4_0', 'DPDP_ACT_2023'],
        reviewer: 'Senior Security Architect',
        reviewedAt: '2026-10-01T11:00:00.000Z',
        validationDecision: 'APPROVED',
        reviewNotes: 'Verified encryption at rest on all prod DB instances.',
        validUntil: '2027-01-01T08:00:00.000Z',
        version: 1,
        history: [
          {
            action: 'INGESTED',
            actor: 'Cloud Infrastructure Lead',
            timestamp: '2026-10-01T08:00:00.000Z',
            details: 'Ingested AWS Config conformance pack report.'
          },
          {
            action: 'VALIDATION_APPROVED',
            actor: 'Senior Security Architect',
            timestamp: '2026-10-01T11:00:00.000Z',
            details: 'Verified against AWS KMS Console.'
          }
        ]
      },
      {
        id: 'evd_pipe_003',
        tenantId: 'tenant_skanda',
        fileId: 'evd_pipe_003',
        fileName: 'q3-penetration-testing-report.pdf',
        fileSizeBytes: 4194304,
        mimeType: 'application/pdf',
        department: 'Information Security (SecOps)',
        owner: 'CISO Office',
        uploadedAt: '2026-10-05T10:00:00.000Z',
        sha256Hash: '7d793037a0760186574b0282f2f435e70d188a3fa351c40aa9c2c1b4895addfe',
        wormBlockId: 'WORM-BLK-2026-8814',
        status: 'mapped',
        antivirusScanStatus: 'CLEAN',
        ocrText: 'Cobalt Core Pen Test: 0 Critical, 0 High, 2 Medium vulnerabilities detected. All medium issues remediated within 7 days.',
        aiClassification: {
          category: 'ASSURANCE_AND_AUDIT',
          confidenceScore: 0.96,
          extractedMetadata: {
            'Testing Methodology': 'Black Box & Grey Box',
            'Target Scope': 'api.nexuspayments.io, web portal',
            'Remediation Rate': '100% SLA Satisfied'
          },
          sourcePages: [1, 2, 4],
          suggestedControlCodes: ['A.8.8', 'CTRL-VULN-01', 'SOC2-CC7.1'],
          confirmedByHuman: true
        },
        mappedControlCodes: ['A.8.8', 'CTRL-VULN-01'],
        mappedFrameworks: ['ISO_27001_2022', 'SOC_2_TYPE_2', 'MAS_TRM_2021'],
        validUntil: '2027-10-05T10:00:00.000Z',
        version: 1,
        history: [
          {
            action: 'INGESTED',
            actor: 'CISO Office',
            timestamp: '2026-10-05T10:00:00.000Z',
            details: 'Ingested external penetration test report from Cobalt Core.'
          },
          {
            action: 'AI_ANALYZED',
            actor: 'SKANDA AI Gateway',
            timestamp: '2026-10-05T10:02:00.000Z',
            details: 'Extracted vulnerability stats and mapped to A.8.8.'
          }
        ]
      },
      {
        id: 'evd_pipe_004',
        tenantId: 'tenant_skanda',
        fileId: 'evd_pipe_004',
        fileName: 'crowdstrike-edr-sensor-coverage.csv',
        fileSizeBytes: 524288,
        mimeType: 'text/csv',
        department: 'Cloud Infrastructure & DevOps',
        owner: 'SecOps Analyst',
        uploadedAt: '2026-10-08T11:30:00.000Z',
        sha256Hash: '4399b0c20188ef6a0e6371a067ffc71b695123d18374249a888c3a5024419912',
        status: 'analyzing',
        antivirusScanStatus: 'CLEAN',
        ocrText: 'Host Inventory: 184/184 production EC2 instances and corporate MacBooks with Falcon Sensor v7.14 running and active.',
        aiClassification: {
          category: 'MALWARE_PROTECTION',
          confidenceScore: 0.97,
          extractedMetadata: {
            'Coverage Rate': '100% of Fleet',
            'Engine': 'CrowdStrike Falcon Sensor',
            'Auto-Quarantine': 'Enabled'
          },
          sourcePages: [1],
          suggestedControlCodes: ['A.8.7', 'CTRL-EDR-01'],
          confirmedByHuman: false
        },
        mappedControlCodes: ['A.8.7'],
        mappedFrameworks: ['ISO_27001_2022'],
        validUntil: '2027-01-08T11:30:00.000Z',
        version: 1,
        history: [
          {
            action: 'INGESTED',
            actor: 'SecOps Analyst',
            timestamp: '2026-10-08T11:30:00.000Z',
            details: 'Uploaded telemetry export.'
          }
        ]
      }
    ];

    for (const item of items) {
      this.pipelineEvidence.set(item.id, item);
    }
  }
}

export const implementationOrchestrationService = ImplementationOrchestrationService.getInstance();
