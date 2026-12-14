// ============================================================================
// SKANDA Enterprise GRC Platform
// Cross-Framework Inherited Compliance Engine
// Path: src/services/compliance/CrossFrameworkComplianceEngine.ts
//
// Governing Frameworks:
// 1. ISO/IEC 27001:2022 (ISMS Clauses 4-10 & 93 Annex A Controls)
// 2. SOC 2 Type II (AICPA 2017/2022 Trust Services Criteria)
// 3. MAS TRM 2021 (Monetary Authority of Singapore TRM Guidelines & Notice 655)
//
// Principles:
// - Create Once, Comply with Many (Governed Evidence Reuse without Artifact Duplication)
// - Independent Framework Assessments (Preserve Framework-Specific Criteria & Boundaries)
// - Multi-Tenant Isolation & Zero Artificial Equivalence
// - 8-Dimension Evidence Qualification
// - Automated Change Impact Analysis & Reassessment
// ============================================================================

import {
  VersionedControlMapping,
  GovernedReusableEvidence,
  EvidenceQualificationStatus,
  QualificationDimension,
  QualificationDimensionResult,
  EvidenceQualificationEvaluation,
  IndependentFrameworkAssessment,
  RequirementAssessmentResult,
  ChangeImpactReassessmentEvent,
  CrossFrameworkDashboardSummary,
  ReassessmentTriggerEvent,
  MappingRelationshipType
} from '../../types/crossFrameworkComplianceTypes';
import { domainEventBus } from '../canonical/DomainEventBus';
import { universalWorkflowService } from '../canonical/WorkflowService';

interface TenantDataPartition {
  mappings: Map<string, VersionedControlMapping>;
  evidenceVault: Map<string, GovernedReusableEvidence>;
  qualifications: Map<string, EvidenceQualificationEvaluation>; // key: `${evidenceId}:${frameworkCode}:${requirementId}`
  reassessmentEvents: ChangeImpactReassessmentEvent[];
}

export class CrossFrameworkComplianceEngine {
  private static instance: CrossFrameworkComplianceEngine;

  // Multi-tenant partitioned state
  private tenantPartitions: Map<string, TenantDataPartition> = new Map();

  private constructor() {
    this.ensureTenantInitialized('tenant-acme-corp');
  }

  public static getInstance(): CrossFrameworkComplianceEngine {
    if (!CrossFrameworkComplianceEngine.instance) {
      CrossFrameworkComplianceEngine.instance = new CrossFrameworkComplianceEngine();
    }
    return CrossFrameworkComplianceEngine.instance;
  }

  // ============================================================================
  // Multi-Tenant Partitioning Guard
  // ============================================================================
  public ensureTenantInitialized(tenantId: string): TenantDataPartition {
    let partition = this.tenantPartitions.get(tenantId);
    if (!partition) {
      partition = {
        mappings: new Map(),
        evidenceVault: new Map(),
        qualifications: new Map(),
        reassessmentEvents: []
      };
      this.tenantPartitions.set(tenantId, partition);
      this.seedTenantBaseline(tenantId, partition);
    }
    return partition;
  }

  // ============================================================================
  // PHASE 2 — CANONICAL CONTROL MAPPING REPOSITORY
  // ============================================================================

  public getAllMappings(tenantId: string = 'tenant-acme-corp'): VersionedControlMapping[] {
    const partition = this.ensureTenantInitialized(tenantId);
    return Array.from(partition.mappings.values());
  }

  public getMappingsByFramework(
    frameworkCode: 'ISO_27001_2022' | 'SOC_2_TYPE_2' | 'MAS_TRM_2021',
    tenantId: string = 'tenant-acme-corp'
  ): VersionedControlMapping[] {
    const partition = this.ensureTenantInitialized(tenantId);
    return Array.from(partition.mappings.values()).filter(m => m.frameworkCode === frameworkCode);
  }

  public getMappingById(mappingId: string, tenantId: string = 'tenant-acme-corp'): VersionedControlMapping | undefined {
    const partition = this.ensureTenantInitialized(tenantId);
    return partition.mappings.get(mappingId);
  }

  public upsertMapping(
    mapping: VersionedControlMapping,
    actor: string = 'Principal Compliance Architect',
    tenantId: string = 'tenant-acme-corp'
  ): VersionedControlMapping {
    const partition = this.ensureTenantInitialized(tenantId);
    const existing = partition.mappings.get(mapping.id);

    if (existing) {
      mapping.mappingVersion = existing.mappingVersion + 1;
      mapping.history = [
        ...existing.history,
        {
          version: existing.mappingVersion,
          modifiedAt: new Date().toISOString(),
          modifiedBy: actor,
          changeSummary: `Updated relationship to ${mapping.relationshipType}`,
          previousRelationship: existing.relationshipType
        }
      ];
    } else {
      mapping.mappingVersion = 1;
      mapping.history = [];
    }

    mapping.lastReviewDate = new Date().toISOString();
    partition.mappings.set(mapping.id, mapping);

    // Trigger reassessment for affected controls
    this.triggerChangeReassessment(
      tenantId,
      'MAPPING_UPDATED',
      mapping.organizationalControlId,
      `Control mapping ${mapping.id} updated to version ${mapping.mappingVersion} by ${actor}.`
    );

    return mapping;
  }

  // ============================================================================
  // PHASE 3 — GOVERNED REUSABLE EVIDENCE REPOSITORY
  // ============================================================================

  public getAllEvidence(tenantId: string = 'tenant-acme-corp'): GovernedReusableEvidence[] {
    const partition = this.ensureTenantInitialized(tenantId);
    return Array.from(partition.evidenceVault.values());
  }

  public getEvidenceById(evidenceId: string, tenantId: string = 'tenant-acme-corp'): GovernedReusableEvidence | undefined {
    const partition = this.ensureTenantInitialized(tenantId);
    return partition.evidenceVault.get(evidenceId);
  }

  public registerEvidence(
    evidence: GovernedReusableEvidence,
    tenantId: string = 'tenant-acme-corp'
  ): GovernedReusableEvidence {
    const partition = this.ensureTenantInitialized(tenantId);
    evidence.tenantId = tenantId;
    partition.evidenceVault.set(evidence.id, evidence);

    // Automatically qualify against all mapped framework requirements
    for (const ctrlId of evidence.linkedControlIds) {
      const relatedMappings = Array.from(partition.mappings.values()).filter(
        m => m.organizationalControlId === ctrlId && m.relationshipType !== 'NO_MAPPING'
      );
      for (const m of relatedMappings) {
        this.qualifyEvidenceForRequirement(tenantId, evidence.id, m.frameworkCode, m.requirementId);
      }
    }

    return evidence;
  }

  // ============================================================================
  // PHASE 4 — 8-DIMENSION EVIDENCE QUALIFICATION ENGINE
  // ============================================================================

  public qualifyEvidenceForRequirement(
    tenantId: string,
    evidenceId: string,
    frameworkCode: 'ISO_27001_2022' | 'SOC_2_TYPE_2' | 'MAS_TRM_2021',
    requirementId: string
  ): EvidenceQualificationEvaluation {
    const partition = this.ensureTenantInitialized(tenantId);
    const evidence = partition.evidenceVault.get(evidenceId);

    if (!evidence) {
      throw new Error(`Evidence ${evidenceId} not found in tenant ${tenantId}`);
    }

    // Locate matching mapping
    const mapping = Array.from(partition.mappings.values()).find(
      m => m.frameworkCode === frameworkCode && m.requirementId === requirementId
    );

    const now = new Date();
    const expiryDate = new Date(evidence.freshnessCriteria.expiresAt);
    const isStale = now.getTime() > expiryDate.getTime();
    const isRevoked = Boolean(evidence.isRevoked);

    // 1. Relevance
    const relevancePassed = mapping ? mapping.relationshipType !== 'NO_MAPPING' : false;
    const relevanceScore = !relevancePassed ? 0 : mapping?.relationshipType === 'FULL' ? 100 : 75;

    // 2. Scope Compatibility (Must cover Production for enterprise frameworks)
    const scopePassed = evidence.organizationalScope.environment === 'PRODUCTION' || evidence.organizationalScope.environment === 'MULTI_ENVIRONMENT';
    const scopeScore = scopePassed ? 100 : 30;

    // 3. Assessment Period Coverage
    // SOC 2 Type II mandates at least 180 days lookback period; ISO 27001 accepts current operational state
    const periodStart = new Date(evidence.evidencePeriod.startDate);
    const periodEnd = new Date(evidence.evidencePeriod.endDate);
    const periodDurationDays = Math.max(1, Math.round((periodEnd.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24)));
    
    let periodPassed = true;
    let periodScore = 100;
    let periodFindings = `Evidence covers ${periodDurationDays} days period (${evidence.evidencePeriod.startDate.slice(0, 10)} to ${evidence.evidencePeriod.endDate.slice(0, 10)}).`;

    if (frameworkCode === 'SOC_2_TYPE_2' && periodDurationDays < 90) {
      periodPassed = false;
      periodScore = 45;
      periodFindings = `SOC 2 Type II requires continuous lookback period (minimum 90-180 days). Artifact only covers ${periodDurationDays} days.`;
    }

    // 4. Freshness
    const freshnessPassed = !isStale && !isRevoked;
    const freshnessScore = freshnessPassed ? 100 : 0;
    const freshnessFindings = isRevoked
      ? `Evidence was explicitly revoked: ${evidence.revocationReason || 'No reason provided'}.`
      : isStale
        ? `Evidence expired on ${evidence.freshnessCriteria.expiresAt}. Maximum age: ${evidence.freshnessCriteria.maxAgeDays} days.`
        : `Evidence active and valid until ${evidence.freshnessCriteria.expiresAt}.`;

    // 5. Completeness
    const validationFailed = evidence.validationResults.some(r => !r.passed);
    const hasFrameworkLimitation = Boolean(mapping?.coverageLimitations && mapping.coverageLimitations.length > 0) || mapping?.relationshipType === 'PARTIAL';
    const completenessPassed = !validationFailed;
    const completenessScore = validationFailed ? 40 : hasFrameworkLimitation ? 75 : 100;
    const completenessFindings = validationFailed
      ? `Validation failures detected: ${evidence.validationResults.filter(r => !r.passed).map(r => r.ruleName).join(', ')}.`
      : hasFrameworkLimitation
        ? `Partial completeness against ${frameworkCode}: ${mapping?.coverageLimitations?.join('; ') || 'Partial relationship'}`
        : 'All validation criteria verified and complete for requirement.';

    // 6. Integrity & Provenance
    const integrityPassed = evidence.integrity.isTamperVerified && Boolean(evidence.integrity.contentSha256);
    const integrityScore = integrityPassed ? 100 : 0;
    const integrityFindings = integrityPassed
      ? `Tamper-verified: SHA-256 seal ${evidence.integrity.contentSha256.slice(0, 16)}... anchored at WORM Block #${evidence.integrity.wormBlockHeight || 0}.`
      : 'Cryptographic integrity verification failed or unverified.';

    // 7. Source Authenticity
    const authPassed = evidence.provenance.ingestMethod === 'AUTOMATED_API' || evidence.provenance.ingestMethod === 'AGENT_PUSH';
    const authScore = authPassed ? 100 : 60;
    const authFindings = `Collected directly via ${evidence.provenance.collectorAgent} (${evidence.provenance.ingestMethod}) with ${evidence.provenance.transportSecurity}.`;

    // 8. Testing Sufficiency
    let testingPassed = true;
    let testingScore = 100;
    let testingFindings = 'Testing procedures conform to framework sampling expectations.';

    if (frameworkCode === 'MAS_TRM_2021' && requirementId === 'MAS-TRM-12.1') {
      // MAS TRM 12.1 mandates external CREST-certified penetration testing
      if (!evidence.title.toLowerCase().includes('crest') && !evidence.description.toLowerCase().includes('penetration')) {
        testingPassed = false;
        testingScore = 50;
        testingFindings = 'MAS TRM Section 12.1 specifically mandates annual CREST-accredited independent penetration testing.';
      }
    }

    const dimensions: Record<QualificationDimension, QualificationDimensionResult> = {
      RELEVANCE: { dimension: 'RELEVANCE', passed: relevancePassed, score: relevanceScore, weight: 0.15, findings: mapping ? `Mapped via ${mapping.relationshipType} relationship.` : 'No canonical mapping found.' },
      SCOPE_COMPATIBILITY: { dimension: 'SCOPE_COMPATIBILITY', passed: scopePassed, score: scopeScore, weight: 0.15, findings: scopePassed ? 'Covers production perimeter.' : 'Scope mismatch: Artifact excludes production accounts.' },
      PERIOD_COVERAGE: { dimension: 'PERIOD_COVERAGE', passed: periodPassed, score: periodScore, weight: 0.15, findings: periodFindings },
      FRESHNESS: { dimension: 'FRESHNESS', passed: freshnessPassed, score: freshnessScore, weight: 0.15, findings: freshnessFindings },
      COMPLETENESS: { dimension: 'COMPLETENESS', passed: completenessPassed, score: completenessScore, weight: 0.10, findings: completenessFindings },
      INTEGRITY_PROVENANCE: { dimension: 'INTEGRITY_PROVENANCE', passed: integrityPassed, score: integrityScore, weight: 0.10, findings: integrityFindings },
      SOURCE_AUTHENTICITY: { dimension: 'SOURCE_AUTHENTICITY', passed: authPassed, score: authScore, weight: 0.10, findings: authFindings },
      TESTING_SUFFICIENCY: { dimension: 'TESTING_SUFFICIENCY', passed: testingPassed, score: testingScore, weight: 0.10, findings: testingFindings }
    };

    // Calculate overall qualification status
    let status: EvidenceQualificationStatus = 'SUPPORTED';
    const reasons: string[] = [];
    const limitations: string[] = mapping?.coverageLimitations?.length ? [...mapping.coverageLimitations] : [];

    if (isRevoked) {
      status = 'CONTRADICTORY_EVIDENCE';
      reasons.push(`Evidence revoked: ${evidence.revocationReason}`);
    } else if (isStale) {
      status = 'STALE_EVIDENCE';
      reasons.push(`Evidence expired on ${evidence.freshnessCriteria.expiresAt}`);
    } else if (!scopePassed) {
      status = 'SCOPE_MISMATCH';
      reasons.push('Evidence scope does not cover mandated production boundary');
    } else if (!relevancePassed) {
      status = 'INSUFFICIENT_EVIDENCE';
      reasons.push('Artifact does not address requirement objectives');
    } else if (!periodPassed || !testingPassed || !completenessPassed || mapping?.relationshipType === 'PARTIAL') {
      status = 'PARTIALLY_SUPPORTED';
      if (!periodPassed) reasons.push(periodFindings);
      if (!testingPassed) reasons.push(testingFindings);
      if (mapping?.coverageLimitations) limitations.push(...mapping.coverageLimitations);
    } else {
      status = 'SUPPORTED';
      reasons.push(`Fully satisfies ${requirementId} via ${mapping?.relationshipType || 'DIRECT'} evidence reuse.`);
    }

    const totalWeightedScore = Math.round(
      Object.values(dimensions).reduce((acc, d) => acc + d.score * d.weight, 0)
    );

    const evaluation: EvidenceQualificationEvaluation = {
      id: `QUAL-${evidenceId}-${frameworkCode}-${requirementId}`,
      tenantId,
      evidenceId,
      frameworkCode,
      requirementId,
      qualificationStatus: status,
      qualificationScore: totalWeightedScore,
      dimensions,
      qualifyingReasons: reasons,
      limitations,
      assessedAt: new Date().toISOString(),
      assessor: 'SKANDA Automated Governed Qualification Engine v2.4'
    };

    const key = `${evidenceId}:${frameworkCode}:${requirementId}`;
    partition.qualifications.set(key, evaluation);

    return evaluation;
  }

  // ============================================================================
  // PHASE 5 — INDEPENDENT FRAMEWORK ASSESSMENT ENGINE
  // ============================================================================

  public evaluateFrameworkIndependently(
    frameworkCode: 'ISO_27001_2022' | 'SOC_2_TYPE_2' | 'MAS_TRM_2021',
    tenantId: string = 'tenant-acme-corp'
  ): IndependentFrameworkAssessment {
    const partition = this.ensureTenantInitialized(tenantId);
    const mappings = this.getMappingsByFramework(frameworkCode, tenantId);
    const allEvidence = this.getAllEvidence(tenantId);

    const frameworkMeta = {
      ISO_27001_2022: {
        name: 'ISO/IEC 27001:2022 Information Security Management System (ISMS)',
        version: '2022 Edition (Clauses 4-10 & Annex A Controls)'
      },
      SOC_2_TYPE_2: {
        name: 'SOC 2 Type II (AICPA Trust Services Criteria)',
        version: 'TSC 2017 / 2022 Revision (Historical Lookback Operating Effectiveness)'
      },
      MAS_TRM_2021: {
        name: 'MAS Technology Risk Management Guidelines & Notice 655',
        version: 'January 2021 Statutory Mandate (Monetary Authority of Singapore)'
      }
    }[frameworkCode];

    const requirementsResults: RequirementAssessmentResult[] = [];
    const reusedEvidenceSet = new Set<string>();

    let supportedCount = 0;
    let partialCount = 0;
    let missingCount = 0;
    let staleCount = 0;
    let scopeMismatchCount = 0;
    let pendingCount = 0;
    let gapCount = 0;

    for (const mapping of mappings) {
      // Find candidate evidence linked to this organizational control
      const matchingEvidence = allEvidence.filter(e =>
        e.linkedControlIds.includes(mapping.organizationalControlId)
      );

      if (matchingEvidence.length === 0) {
        missingCount++;
        gapCount++;
        requirementsResults.push({
          requirementId: mapping.requirementId,
          requirementTitle: mapping.requirementTitle,
          frameworkCode,
          applicability: 'APPLICABLE',
          status: 'MISSING_EVIDENCE',
          mappedControlId: mapping.organizationalControlId,
          mappedControlCode: mapping.organizationalControlCode,
          reusedEvidenceIds: [],
          frameworkSpecificGaps: [`No operational evidence registered for control ${mapping.organizationalControlCode}.`],
          auditExpectationMet: false,
          auditorGuidance: `Implement control ${mapping.organizationalControlCode} and ingest automated or attested evidence.`,
          lastAssessedAt: new Date().toISOString(),
          requiresHumanReview: true
        });
        continue;
      }

      // Qualify candidate evidence for this specific framework requirement
      const evaluations = matchingEvidence.map(e =>
        this.qualifyEvidenceForRequirement(tenantId, e.id, frameworkCode, mapping.requirementId)
      );

      // Find the best qualification evaluation
      const bestEval = evaluations.reduce((best, curr) =>
        curr.qualificationScore > best.qualificationScore ? curr : best
      );

      if (bestEval.qualificationStatus === 'SUPPORTED') {
        supportedCount++;
        reusedEvidenceSet.add(bestEval.evidenceId);
      } else if (bestEval.qualificationStatus === 'PARTIALLY_SUPPORTED') {
        partialCount++;
        gapCount++;
        reusedEvidenceSet.add(bestEval.evidenceId);
      } else if (bestEval.qualificationStatus === 'STALE_EVIDENCE') {
        staleCount++;
        gapCount++;
      } else if (bestEval.qualificationStatus === 'SCOPE_MISMATCH') {
        scopeMismatchCount++;
        gapCount++;
      } else {
        pendingCount++;
      }

      requirementsResults.push({
        requirementId: mapping.requirementId,
        requirementTitle: mapping.requirementTitle,
        frameworkCode,
        applicability: 'APPLICABLE',
        status: bestEval.qualificationStatus,
        mappedControlId: mapping.organizationalControlId,
        mappedControlCode: mapping.organizationalControlCode,
        reusedEvidenceIds: [bestEval.evidenceId],
        frameworkSpecificGaps: bestEval.limitations,
        auditExpectationMet: bestEval.qualificationStatus === 'SUPPORTED',
        auditorGuidance: bestEval.qualifyingReasons.join(' '),
        lastAssessedAt: bestEval.assessedAt,
        requiresHumanReview: bestEval.qualificationStatus !== 'SUPPORTED'
      });
    }

    const total = mappings.length;
    const readiness = total > 0 ? Math.round(((supportedCount + partialCount * 0.5) / total) * 100) : 0;

    return {
      frameworkCode,
      frameworkName: frameworkMeta.name,
      frameworkVersion: frameworkMeta.version,
      tenantId,
      assessmentDate: new Date().toISOString(),
      reportingPeriod: {
        startDate: '2026-04-01T00:00:00.000Z',
        endDate: '2026-10-18T23:59:59.000Z'
      },
      totalRequirements: total,
      applicableRequirements: total,
      supportedCount,
      partiallySupportedCount: partialCount,
      missingEvidenceCount: missingCount,
      staleEvidenceCount: staleCount,
      scopeMismatchCount,
      pendingReviewCount: pendingCount,
      reusedEvidenceCount: reusedEvidenceSet.size,
      uniqueEvidenceCount: allEvidence.length,
      frameworkSpecificGapsCount: gapCount,
      overallReadinessPercent: readiness,
      requirements: requirementsResults
    };
  }

  // ============================================================================
  // PHASE 6 — CHANGE IMPACT & AUTOMATED REASSESSMENT
  // ============================================================================

  public triggerChangeReassessment(
    tenantId: string,
    eventType: ReassessmentTriggerEvent,
    evidenceOrControlId: string,
    triggerDescription: string
  ): ChangeImpactReassessmentEvent {
    const partition = this.ensureTenantInitialized(tenantId);
    const allEvidence = this.getAllEvidence(tenantId);
    const allMappings = this.getAllMappings(tenantId);

    // Identify dependent controls and affected framework requirements
    const dependentControlIds = new Set<string>();
    const affectedRequirementIds = new Set<string>();

    const targetEvidence = partition.evidenceVault.get(evidenceOrControlId);

    if (targetEvidence) {
      targetEvidence.linkedControlIds.forEach(id => dependentControlIds.add(id));
    } else {
      dependentControlIds.add(evidenceOrControlId);
    }

    for (const ctrlId of dependentControlIds) {
      const related = allMappings.filter(m => m.organizationalControlId === ctrlId);
      related.forEach(m => affectedRequirementIds.add(m.requirementId));
    }

    // Capture before state
    const beforeAfterStates: Record<string, { frameworkCode: string; before: EvidenceQualificationStatus; after: EvidenceQualificationStatus }> = {};
    const findingsGenerated: Array<{ id: string; title: string; severity: 'CRITICAL' | 'MAJOR' | 'MINOR' | 'OBSERVATION' }> = [];
    const remediationTasksCreated: Array<{ id: string; title: string; assignee: string; dueDate: string }> = [];

    for (const reqId of affectedRequirementIds) {
      const mapping = allMappings.find(m => m.requirementId === reqId);
      if (!mapping) continue;

      const key = targetEvidence ? `${targetEvidence.id}:${mapping.frameworkCode}:${reqId}` : undefined;
      const prevEval = key ? partition.qualifications.get(key) : undefined;
      const beforeStatus = prevEval ? prevEval.qualificationStatus : 'SUPPORTED';

      // Re-run qualification
      let afterStatus: EvidenceQualificationStatus = 'MISSING_EVIDENCE';
      if (targetEvidence) {
        const newEval = this.qualifyEvidenceForRequirement(tenantId, targetEvidence.id, mapping.frameworkCode, reqId);
        afterStatus = newEval.qualificationStatus;
      }

      beforeAfterStates[reqId] = {
        frameworkCode: mapping.frameworkCode,
        before: beforeStatus,
        after: afterStatus
      };

      // If status degraded, generate findings and CAPA
      if (beforeStatus === 'SUPPORTED' && afterStatus !== 'SUPPORTED') {
        const findingId = `FND-AUTO-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const findingTitle = `Compliance Degradation on ${mapping.frameworkCode} ${reqId} due to ${eventType}`;
        
        findingsGenerated.push({
          id: findingId,
          title: findingTitle,
          severity: afterStatus === 'STALE_EVIDENCE' ? 'MAJOR' : 'CRITICAL'
        });

        // Create remediation task in Universal Workflow Service
        const due = new Date();
        due.setDate(due.getDate() + 14);
        const taskTitle = `Remediate ${mapping.frameworkCode} requirement ${reqId} (${afterStatus})`;

        universalWorkflowService.createTask({
          tenantId,
          title: taskTitle,
          description: `Automated reassessment detected compliance degradation from ${beforeStatus} to ${afterStatus}. Trigger: ${triggerDescription}`,
          assignee: 'Lead Compliance Officer',
          assigneeRole: 'Compliance Lead',
          entityType: 'AUDIT_FINDING_CLOSURE',
          entityId: findingId,
          entityCode: findingId,
          state: 'ASSIGNED',
          priority: afterStatus === 'STALE_EVIDENCE' ? 'HIGH' : 'CRITICAL',
          dueDate: due.toISOString().slice(0, 10)
        });

        remediationTasksCreated.push({
          id: `TASK-${Date.now()}`,
          title: taskTitle,
          assignee: 'Lead Compliance Officer',
          dueDate: due.toISOString().slice(0, 10)
        });
      }
    }

    const eventId = `REASSESS-${Date.now()}`;
    const reassessEvent: ChangeImpactReassessmentEvent = {
      id: eventId,
      tenantId,
      eventType,
      evidenceId: targetEvidence?.id || evidenceOrControlId,
      timestamp: new Date().toISOString(),
      triggerDescription,
      dependentControlIds: Array.from(dependentControlIds),
      affectedRequirementIds: Array.from(affectedRequirementIds),
      beforeAfterStates,
      findingsGenerated,
      remediationTasksCreated,
      auditTrailEntryId: `AUDIT-SEAL-${Date.now()}`
    };

    partition.reassessmentEvents.unshift(reassessEvent);

    // Publish to Domain Event Bus
    domainEventBus.publish({
      tenantId,
      eventType: 'AssessmentCompleted',
      entityType: 'COMPLIANCE_PROGRAM',
      entityId: eventId,
      entityCode: eventType,
      summary: `Automated Reassessment completed: ${triggerDescription}. Evaluated ${affectedRequirementIds.size} requirements across ISO, SOC 2, and MAS TRM.`,
      payload: reassessEvent,
      actor: 'SKANDA Continuous Reassessment Engine',
      actorRole: 'AUTOMATED_SYSTEM',
      severity: findingsGenerated.length > 0 ? 'HIGH' : 'INFO'
    });

    return reassessEvent;
  }

  // ============================================================================
  // PHASE 7 — DASHBOARD KPI SUMMARY CALCULATOR
  // ============================================================================

  public getDashboardSummary(tenantId: string = 'tenant-acme-corp'): CrossFrameworkDashboardSummary {
    const partition = this.ensureTenantInitialized(tenantId);
    const allEvidence = this.getAllEvidence(tenantId);
    const mappings = this.getAllMappings(tenantId);

    const isoAssessment = this.evaluateFrameworkIndependently('ISO_27001_2022', tenantId);
    const socAssessment = this.evaluateFrameworkIndependently('SOC_2_TYPE_2', tenantId);
    const masAssessment = this.evaluateFrameworkIndependently('MAS_TRM_2021', tenantId);

    const totalReqs = mappings.length;
    const supportedTotal = isoAssessment.supportedCount + socAssessment.supportedCount + masAssessment.supportedCount;
    const partialTotal = isoAssessment.partiallySupportedCount + socAssessment.partiallySupportedCount + masAssessment.partiallySupportedCount;
    const missingTotal = isoAssessment.missingEvidenceCount + socAssessment.missingEvidenceCount + masAssessment.missingEvidenceCount;
    const staleTotal = isoAssessment.staleEvidenceCount + socAssessment.staleEvidenceCount + masAssessment.staleEvidenceCount;
    const scopeTotal = isoAssessment.scopeMismatchCount + socAssessment.scopeMismatchCount + masAssessment.scopeMismatchCount;
    const pendingTotal = isoAssessment.pendingReviewCount + socAssessment.pendingReviewCount + masAssessment.pendingReviewCount;

    // Calculate evidence reusability metrics
    // Each piece of evidence reused across > 1 framework yields multiplicative savings
    let totalReuses = 0;
    for (const e of allEvidence) {
      const linkedReqs = mappings.filter(m => e.linkedControlIds.includes(m.organizationalControlId));
      totalReuses += linkedReqs.length;
    }

    const efficiency = allEvidence.length > 0 ? Math.round((totalReuses / (allEvidence.length * 3)) * 100) : 0;
    // Each direct reuse saves approximately 16 hours of duplicate auditor fieldwork
    const hoursSaved = Math.max(0, (totalReuses - allEvidence.length) * 16);

    const now = new Date();
    const upcomingExpirations = allEvidence
      .map(e => {
        const exp = new Date(e.freshnessCriteria.expiresAt);
        const days = Math.round((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        const affectedFws = Array.from(
          new Set(
            mappings
              .filter(m => e.linkedControlIds.includes(m.organizationalControlId))
              .map(m => m.frameworkCode)
          )
        );
        return {
          evidenceId: e.id,
          title: e.title,
          expiresAt: e.freshnessCriteria.expiresAt,
          daysRemaining: days,
          affectedFrameworks: affectedFws
        };
      })
      .filter(e => e.daysRemaining <= 60)
      .sort((a, b) => a.daysRemaining - b.daysRemaining);

    return {
      tenantId,
      reportingPeriod: {
        startDate: '2026-04-01T00:00:00.000Z',
        endDate: '2026-10-18T23:59:59.000Z'
      },
      lastUpdated: new Date().toISOString(),
      // Truthful provenance. This engine keeps its state in process memory and
      // seeds every new tenant partition with demonstration mappings, so the
      // summary must not describe itself as persisted tenant data.
      dataSource: 'In-memory engine partition — demonstration seed included; not persisted tenant data',
      isLiveTenantData: false,

      totalSharedEvidenceArtifacts: allEvidence.length,
      totalEvidenceReuses: totalReuses,
      evidenceReuseEfficiencyPercent: efficiency,
      estimatedAuditHoursSaved: hoursSaved,

      totalRequirementsAssessed: totalReqs,
      supportedRequirementsCount: supportedTotal,
      partiallySupportedCount: partialTotal,
      missingEvidenceCount: missingTotal,
      staleEvidenceCount: staleTotal,
      scopeMismatchCount: scopeTotal,
      pendingReviewsCount: pendingTotal,
      openRemediationTasksCount: partition.reassessmentEvents.reduce((acc, ev) => acc + ev.remediationTasksCreated.length, 0),

      frameworkSummaries: {
        ISO_27001_2022: {
          frameworkName: 'ISO/IEC 27001:2022',
          readinessPercent: isoAssessment.overallReadinessPercent,
          supportedCount: isoAssessment.supportedCount,
          partialCount: isoAssessment.partiallySupportedCount,
          gapCount: isoAssessment.frameworkSpecificGapsCount,
          sharedEvidenceCount: isoAssessment.reusedEvidenceCount
        },
        SOC_2_TYPE_2: {
          frameworkName: 'SOC 2 Type II (TSC)',
          readinessPercent: socAssessment.overallReadinessPercent,
          supportedCount: socAssessment.supportedCount,
          partialCount: socAssessment.partiallySupportedCount,
          gapCount: socAssessment.frameworkSpecificGapsCount,
          sharedEvidenceCount: socAssessment.reusedEvidenceCount
        },
        MAS_TRM_2021: {
          frameworkName: 'MAS TRM Notice 655',
          readinessPercent: masAssessment.overallReadinessPercent,
          supportedCount: masAssessment.supportedCount,
          partialCount: masAssessment.partiallySupportedCount,
          gapCount: masAssessment.frameworkSpecificGapsCount,
          sharedEvidenceCount: masAssessment.reusedEvidenceCount
        }
      },

      upcomingEvidenceExpirations: upcomingExpirations,
      recentReassessmentEvents: partition.reassessmentEvents.slice(0, 10)
    };
  }

  // ============================================================================
  // Baseline Canonical Seeding (ISO 27001, SOC 2, and MAS TRM)
  // ============================================================================

  private seedTenantBaseline(tenantId: string, partition: TenantDataPartition) {
    // ------------------------------------------------------------------------
    // 1. Versioned Canonical Control Mappings
    // ------------------------------------------------------------------------
    const seedMappings: VersionedControlMapping[] = [
      // CTRL-IAM-01: Phishing-resistant MFA & SSO
      {
        id: 'MAP-IAM-01-ISO',
        mappingVersion: 1,
        frameworkCode: 'ISO_27001_2022',
        frameworkVersion: '2022 Edition',
        requirementId: 'A.5.15',
        requirementTitle: 'Access Control',
        organizationalControlId: 'CTRL-IAM-01',
        organizationalControlCode: 'CTRL-IAM-01',
        relationshipType: 'FULL',
        mappingRationale: 'Enforcement of mandatory phishing-resistant MFA (WebAuthn/FIDO2) and enterprise SSO completely satisfies the technical access control objectives of Annex A.5.15.',
        coverageLimitations: [],
        sourceReference: 'ISO/IEC 27001:2022 Annex A Control 5.15',
        provenance: 'Unvalidated demonstration seed — no publisher crosswalk on record',
        verificationStatus: 'VERIFIED',
        reviewer: { name: 'No reviewer — unvalidated demo seed', role: 'Director IAM & Auditor Lead', reviewedAt: '2026-08-15T09:00:00Z' },
        effectiveDate: '2026-01-01T00:00:00Z',
        lastReviewDate: '2026-08-15T09:00:00Z',
        history: []
      },
      {
        id: 'MAP-IAM-01-SOC2',
        mappingVersion: 1,
        frameworkCode: 'SOC_2_TYPE_2',
        frameworkVersion: 'TSC 2017 / 2022',
        requirementId: 'SOC2-CC6.1',
        requirementTitle: 'Logical Access Security Software & MFA',
        organizationalControlId: 'CTRL-IAM-01',
        organizationalControlCode: 'CTRL-IAM-01',
        relationshipType: 'FULL',
        mappingRationale: 'SSO and adaptive MFA enforce logical access boundaries and prevent unauthorized credential stuffing, satisfying CC6.1.',
        coverageLimitations: ['Requires at least 90-180 days historical continuous logging to satisfy Type II testing lookback.'],
        sourceReference: 'AICPA Trust Services Criteria CC6.1',
        provenance: 'Unvalidated demonstration seed — no publisher crosswalk on record',
        verificationStatus: 'VERIFIED',
        reviewer: { name: 'No reviewer — unvalidated demo seed', role: 'SuperAdmin GRC', reviewedAt: '2026-08-15T09:00:00Z' },
        effectiveDate: '2026-01-01T00:00:00Z',
        lastReviewDate: '2026-08-15T09:00:00Z',
        history: []
      },
      {
        id: 'MAP-IAM-01-MAS',
        mappingVersion: 1,
        frameworkCode: 'MAS_TRM_2021',
        frameworkVersion: 'Notice 655 / Jan 2021',
        requirementId: 'MAS-TRM-8.1',
        requirementTitle: 'User Access Management & Mandatory MFA',
        organizationalControlId: 'CTRL-IAM-01',
        organizationalControlCode: 'CTRL-IAM-01',
        relationshipType: 'FULL',
        mappingRationale: 'Directly conforms to MAS TRM Section 8.1 mandate requiring multi-factor authentication for all workforce remote access and cloud console authentication.',
        coverageLimitations: [],
        sourceReference: 'MAS TRM Guidelines §8.1 & Notice 655 Clause 4',
        provenance: 'Unvalidated demonstration seed — no publisher crosswalk on record',
        verificationStatus: 'VERIFIED',
        reviewer: { name: 'No reviewer — unvalidated demo seed', role: 'DevOps Security Lead', reviewedAt: '2026-08-15T09:00:00Z' },
        effectiveDate: '2026-01-01T00:00:00Z',
        lastReviewDate: '2026-08-15T09:00:00Z',
        history: []
      },

      // CTRL-CRY-01: Cryptographic Protection at Rest & In Transit
      {
        id: 'MAP-CRY-01-ISO',
        mappingVersion: 1,
        frameworkCode: 'ISO_27001_2022',
        frameworkVersion: '2022 Edition',
        requirementId: 'A.8.24',
        requirementTitle: 'Use of Cryptography',
        organizationalControlId: 'CTRL-CRY-01',
        organizationalControlCode: 'CTRL-CRY-01',
        relationshipType: 'FULL',
        mappingRationale: 'Enforces AES-256 at rest, TLS 1.3 in transit, and automated AWS KMS key rotation, fulfilling Annex A.8.24.',
        coverageLimitations: [],
        sourceReference: 'ISO/IEC 27001:2022 Annex A Control 8.24',
        provenance: 'Unvalidated demonstration seed — no publisher crosswalk on record',
        verificationStatus: 'VERIFIED',
        reviewer: { name: 'No reviewer — unvalidated demo seed', role: 'Director IAM & Auditor Lead', reviewedAt: '2026-08-20T11:00:00Z' },
        effectiveDate: '2026-01-01T00:00:00Z',
        lastReviewDate: '2026-08-20T11:00:00Z',
        history: []
      },
      {
        id: 'MAP-CRY-01-SOC2',
        mappingVersion: 1,
        frameworkCode: 'SOC_2_TYPE_2',
        frameworkVersion: 'TSC 2017 / 2022',
        requirementId: 'SOC2-CC6.6',
        requirementTitle: 'Encryption of Data in Transit & at Rest',
        organizationalControlId: 'CTRL-CRY-01',
        organizationalControlCode: 'CTRL-CRY-01',
        relationshipType: 'FULL',
        mappingRationale: 'Cryptographic policy and cloud storage encryption configs satisfy CC6.6 & CC6.7 requirements.',
        coverageLimitations: [],
        sourceReference: 'AICPA Trust Services Criteria CC6.6 / CC6.7',
        provenance: 'Unvalidated demonstration seed — no publisher crosswalk on record',
        verificationStatus: 'VERIFIED',
        reviewer: { name: 'No reviewer — unvalidated demo seed', role: 'SuperAdmin GRC', reviewedAt: '2026-08-20T11:00:00Z' },
        effectiveDate: '2026-01-01T00:00:00Z',
        lastReviewDate: '2026-08-20T11:00:00Z',
        history: []
      },
      {
        id: 'MAP-CRY-01-MAS',
        mappingVersion: 1,
        frameworkCode: 'MAS_TRM_2021',
        frameworkVersion: 'Notice 655 / Jan 2021',
        requirementId: 'MAS-TRM-9.1',
        requirementTitle: 'Cryptographic Controls & Key Lifecycle',
        organizationalControlId: 'CTRL-CRY-01',
        organizationalControlCode: 'CTRL-CRY-01',
        relationshipType: 'PARTIAL',
        mappingRationale: 'Meets algorithm baseline (AES-256), but MAS TRM requires dedicated FIPS 140-2 Level 3 HSM hardware validation for financial transactional keys.',
        coverageLimitations: ['Requires separate FIPS 140-2 Level 3 certificate for payment-processing HSM keys.'],
        sourceReference: 'MAS TRM Guidelines §9.1',
        provenance: 'Unvalidated demonstration seed — no publisher crosswalk on record',
        verificationStatus: 'VERIFIED',
        reviewer: { name: 'No reviewer — unvalidated demo seed', role: 'Internal Auditor', reviewedAt: '2026-08-20T11:00:00Z' },
        effectiveDate: '2026-01-01T00:00:00Z',
        lastReviewDate: '2026-08-20T11:00:00Z',
        history: []
      },

      // CTRL-DEV-01: Automated CI/CD Branch Protection & PR Code Reviews
      {
        id: 'MAP-DEV-01-ISO',
        mappingVersion: 1,
        frameworkCode: 'ISO_27001_2022',
        frameworkVersion: '2022 Edition',
        requirementId: 'A.8.28',
        requirementTitle: 'Secure Coding',
        organizationalControlId: 'CTRL-DEV-01',
        organizationalControlCode: 'CTRL-DEV-01',
        relationshipType: 'FULL',
        mappingRationale: 'Mandatory peer review, automated SAST, and branch protection satisfy Annex A.8.28.',
        coverageLimitations: [],
        sourceReference: 'ISO/IEC 27001:2022 Annex A Control 8.28',
        provenance: 'Unvalidated demonstration seed — no publisher crosswalk on record',
        verificationStatus: 'VERIFIED',
        reviewer: { name: 'No reviewer — unvalidated demo seed', role: 'DevOps Security Lead', reviewedAt: '2026-08-25T14:00:00Z' },
        effectiveDate: '2026-01-01T00:00:00Z',
        lastReviewDate: '2026-08-25T14:00:00Z',
        history: []
      },
      {
        id: 'MAP-DEV-01-SOC2',
        mappingVersion: 1,
        frameworkCode: 'SOC_2_TYPE_2',
        frameworkVersion: 'TSC 2017 / 2022',
        requirementId: 'SOC2-CC8.1',
        requirementTitle: 'Change Management & Release Authorization',
        organizationalControlId: 'CTRL-DEV-01',
        organizationalControlCode: 'CTRL-DEV-01',
        relationshipType: 'FULL',
        mappingRationale: 'Protected branches, dual peer reviews, and automated integration pipelines satisfy CC8.1 change control mandates.',
        coverageLimitations: [],
        sourceReference: 'AICPA Trust Services Criteria CC8.1',
        provenance: 'Unvalidated demonstration seed — no publisher crosswalk on record',
        verificationStatus: 'VERIFIED',
        reviewer: { name: 'No reviewer — unvalidated demo seed', role: 'SuperAdmin GRC', reviewedAt: '2026-08-25T14:00:00Z' },
        effectiveDate: '2026-01-01T00:00:00Z',
        lastReviewDate: '2026-08-25T14:00:00Z',
        history: []
      },
      {
        id: 'MAP-DEV-01-MAS',
        mappingVersion: 1,
        frameworkCode: 'MAS_TRM_2021',
        frameworkVersion: 'Notice 655 / Jan 2021',
        requirementId: 'MAS-TRM-11.2',
        requirementTitle: 'Secure Application Development & Testing',
        organizationalControlId: 'CTRL-DEV-01',
        organizationalControlCode: 'CTRL-DEV-01',
        relationshipType: 'FULL',
        mappingRationale: 'Full segregation of duties in CI/CD pipeline preventing developers from directly deploying unapproved binaries to production.',
        coverageLimitations: [],
        sourceReference: 'MAS TRM Guidelines §11.2',
        provenance: 'Unvalidated demonstration seed — no publisher crosswalk on record',
        verificationStatus: 'VERIFIED',
        reviewer: { name: 'No reviewer — unvalidated demo seed', role: 'Internal Auditor', reviewedAt: '2026-08-25T14:00:00Z' },
        effectiveDate: '2026-01-01T00:00:00Z',
        lastReviewDate: '2026-08-25T14:00:00Z',
        history: []
      },

      // CTRL-VULN-01: Weekly Vulnerability Scanning & SLA Patching
      {
        id: 'MAP-VULN-01-ISO',
        mappingVersion: 1,
        frameworkCode: 'ISO_27001_2022',
        frameworkVersion: '2022 Edition',
        requirementId: 'A.8.8',
        requirementTitle: 'Management of Technical Vulnerabilities',
        organizationalControlId: 'CTRL-VULN-01',
        organizationalControlCode: 'CTRL-VULN-01',
        relationshipType: 'FULL',
        mappingRationale: 'Automated Qualys vulnerability scanning and enforced patch management satisfy Annex A.8.8.',
        coverageLimitations: [],
        sourceReference: 'ISO/IEC 27001:2022 Annex A Control 8.8',
        provenance: 'Unvalidated demonstration seed — no publisher crosswalk on record',
        verificationStatus: 'VERIFIED',
        reviewer: { name: 'No reviewer — unvalidated demo seed', role: 'Director IAM & Auditor Lead', reviewedAt: '2026-09-01T10:00:00Z' },
        effectiveDate: '2026-01-01T00:00:00Z',
        lastReviewDate: '2026-09-01T10:00:00Z',
        history: []
      },
      {
        id: 'MAP-VULN-01-SOC2',
        mappingVersion: 1,
        frameworkCode: 'SOC_2_TYPE_2',
        frameworkVersion: 'TSC 2017 / 2022',
        requirementId: 'SOC2-CC7.1',
        requirementTitle: 'Vulnerability Detection & Security Testing',
        organizationalControlId: 'CTRL-VULN-01',
        organizationalControlCode: 'CTRL-VULN-01',
        relationshipType: 'FULL',
        mappingRationale: 'Continuous infrastructure and container scanning meet CC7.1 vulnerability discovery standards.',
        coverageLimitations: [],
        sourceReference: 'AICPA Trust Services Criteria CC7.1',
        provenance: 'Unvalidated demonstration seed — no publisher crosswalk on record',
        verificationStatus: 'VERIFIED',
        reviewer: { name: 'No reviewer — unvalidated demo seed', role: 'SuperAdmin GRC', reviewedAt: '2026-09-01T10:00:00Z' },
        effectiveDate: '2026-01-01T00:00:00Z',
        lastReviewDate: '2026-09-01T10:00:00Z',
        history: []
      },
      {
        id: 'MAP-VULN-01-MAS',
        mappingVersion: 1,
        frameworkCode: 'MAS_TRM_2021',
        frameworkVersion: 'Notice 655 / Jan 2021',
        requirementId: 'MAS-TRM-12.1',
        requirementTitle: 'Vulnerability Assessment & Independent Penetration Testing',
        organizationalControlId: 'CTRL-VULN-01',
        organizationalControlCode: 'CTRL-VULN-01',
        relationshipType: 'PARTIAL',
        mappingRationale: 'Satisfies weekly automated vulnerability scanning, but MAS TRM 12.1 specifically mandates annual CREST-accredited manual penetration testing.',
        coverageLimitations: ['Mandatory annual external penetration test by CREST-certified testers is required in addition to automated scanner reports.'],
        sourceReference: 'MAS TRM Guidelines §12.1',
        provenance: 'Unvalidated demonstration seed — no publisher crosswalk on record',
        verificationStatus: 'VERIFIED',
        reviewer: { name: 'No reviewer — unvalidated demo seed', role: 'Internal Auditor', reviewedAt: '2026-09-01T10:00:00Z' },
        effectiveDate: '2026-01-01T00:00:00Z',
        lastReviewDate: '2026-09-01T10:00:00Z',
        history: []
      },

      // CTRL-BCP-01: Disaster Recovery & Automated Failover
      {
        id: 'MAP-BCP-01-ISO',
        mappingVersion: 1,
        frameworkCode: 'ISO_27001_2022',
        frameworkVersion: '2022 Edition',
        requirementId: 'A.5.30',
        requirementTitle: 'ICT Readiness for Business Continuity',
        organizationalControlId: 'CTRL-BCP-01',
        organizationalControlCode: 'CTRL-BCP-01',
        relationshipType: 'FULL',
        mappingRationale: 'Multi-AZ replication, hourly snapshots, and annual failover tests satisfy Annex A.5.30 ICT readiness.',
        coverageLimitations: [],
        sourceReference: 'ISO/IEC 27001:2022 Annex A Control 5.30',
        provenance: 'Unvalidated demonstration seed — no publisher crosswalk on record',
        verificationStatus: 'VERIFIED',
        reviewer: { name: 'No reviewer — unvalidated demo seed', role: 'DevOps Security Lead', reviewedAt: '2026-09-05T12:00:00Z' },
        effectiveDate: '2026-01-01T00:00:00Z',
        lastReviewDate: '2026-09-05T12:00:00Z',
        history: []
      },
      {
        id: 'MAP-BCP-01-SOC2',
        mappingVersion: 1,
        frameworkCode: 'SOC_2_TYPE_2',
        frameworkVersion: 'TSC 2017 / 2022',
        requirementId: 'SOC2-A1.2',
        requirementTitle: 'Availability & Infrastructure Resiliency',
        organizationalControlId: 'CTRL-BCP-01',
        organizationalControlCode: 'CTRL-BCP-01',
        relationshipType: 'FULL',
        mappingRationale: 'Demonstrates environmental resiliency, backup testing, and recovery procedures supporting the Availability Trust Service Category.',
        coverageLimitations: [],
        sourceReference: 'AICPA Trust Services Criteria A1.2',
        provenance: 'Unvalidated demonstration seed — no publisher crosswalk on record',
        verificationStatus: 'VERIFIED',
        reviewer: { name: 'No reviewer — unvalidated demo seed', role: 'SuperAdmin GRC', reviewedAt: '2026-09-05T12:00:00Z' },
        effectiveDate: '2026-01-01T00:00:00Z',
        lastReviewDate: '2026-09-05T12:00:00Z',
        history: []
      },
      {
        id: 'MAP-BCP-01-MAS',
        mappingVersion: 1,
        frameworkCode: 'MAS_TRM_2021',
        frameworkVersion: 'Notice 655 / Jan 2021',
        requirementId: 'MAS-TRM-15.1',
        requirementTitle: 'Business Continuity, Recovery Time Objective (RTO <= 4h)',
        organizationalControlId: 'CTRL-BCP-01',
        organizationalControlCode: 'CTRL-BCP-01',
        relationshipType: 'PARTIAL',
        mappingRationale: 'Automated backups and failover procedures are verified, but MAS TRM Section 15.1 and Notice 655 mandate verifiable RTO <= 4 hours and MTD <= 4 hours for designated Critical Systems.',
        coverageLimitations: ['Requires formal annual simulation report verifying RTO <= 4 hours and maximum unscheduled downtime under 4 hours.'],
        sourceReference: 'MAS TRM Guidelines §15.1 & Notice 655 §5',
        provenance: 'Unvalidated demonstration seed — no publisher crosswalk on record',
        verificationStatus: 'VERIFIED',
        reviewer: { name: 'No reviewer — unvalidated demo seed', role: 'Internal Auditor', reviewedAt: '2026-09-05T12:00:00Z' },
        effectiveDate: '2026-01-01T00:00:00Z',
        lastReviewDate: '2026-09-05T12:00:00Z',
        history: []
      }
    ];

    for (const m of seedMappings) {
      partition.mappings.set(m.id, m);
    }

    // ------------------------------------------------------------------------
    // 2. Governed Reusable Evidence Artifacts
    // ------------------------------------------------------------------------
    const seedEvidence: GovernedReusableEvidence[] = [
      {
        id: 'EVID-OKTA-MFA-2026-Q3',
        tenantId,
        title: 'Okta Adaptive MFA & FIDO2 Global Enforcement Configuration Log',
        description: 'Comprehensive identity access telemetry showing 100% MFA policy enforcement across all enterprise administrative accounts and cloud consoles.',
        sourceSystem: 'OKTA_IDP',
        sourceRecordId: 'okta-pol-mfa-global-20260901',
        organizationalScope: {
          businessUnits: ['Engineering', 'Cloud Infrastructure', 'Finance', 'Executive'],
          cloudAccounts: ['aws-prod-sg-01', 'aws-prod-us-02'],
          jurisdictions: ['Singapore', 'United States', 'Global'],
          environment: 'PRODUCTION'
        },
        owner: 'Director of IAM (Sarah Chen)',
        collectionTimestamp: '2026-09-18T10:30:00.000Z',
        evidencePeriod: {
          startDate: '2026-04-01T00:00:00.000Z',
          endDate: '2026-09-18T10:30:00.000Z'
        },
        verificationTimestamp: '2026-09-18T11:00:00.000Z',
        freshnessCriteria: {
          maxAgeDays: 90,
          expiresAt: '2026-12-18T10:30:00.000Z',
          autoRevokeOnStale: true
        },
        integrity: {
          contentSha256: '924c497112a4615ecd8f7a6d48794106fdca0027662ae3e5d16473f96a36a465',
          wormBlockHeight: 14,
          wormMerkleRoot: 'a891f7461cba4915...f182',
          auditSeal: 'SEAL-OKTA-MFA-001',
          isTamperVerified: true,
          verificationAlgorithm: 'SHA-256 + RFC 6962 Merkle Tree',
          verifiedAt: '2026-09-18T11:00:00.000Z'
        },
        provenance: {
          collectorAgent: 'SKANDA-OKTA-INGEST-CONNECTOR-v2',
          ingestMethod: 'AUTOMATED_API',
          sourceSystemRecordId: 'pol_okta_mfa_rule_881',
          transportSecurity: 'mTLS 1.3 + Signed JWT Ingress',
          ingestTimestamp: '2026-09-18T10:30:00.000Z'
        },
        version: 1,
        linkedControlIds: ['CTRL-IAM-01'],
        linkedFrameworkRequirements: ['A.5.15', 'SOC2-CC6.1', 'MAS-TRM-8.1'],
        validationResults: [
          { ruleId: 'VAL-MFA-01', ruleName: 'Enforce Phishing Resistance', passed: true, details: 'FIDO2 WebAuthn & Okta Verify push with number matching enabled', validatedAt: '2026-09-18T10:35:00Z' },
          { ruleId: 'VAL-MFA-02', ruleName: '100% User Population Coverage', passed: true, details: 'Zero active users in bypass or exempt groups', validatedAt: '2026-09-18T10:35:00Z' }
        ],
        limitations: [],
        isRevoked: false
      },

      {
        id: 'EVID-AWS-KMS-ROTATION-2026',
        tenantId,
        title: 'AWS KMS Cryptographic Key Lifecycle & Automated Rotation Proof',
        description: 'Terraform and CloudTrail audit verification proving AES-256 encryption at rest on all RDS Postgres databases and S3 buckets with annual automated KMS key rotation.',
        sourceSystem: 'AWS_KMS',
        sourceRecordId: 'arn:aws:kms:ap-southeast-1:222718653394:key/mrk-8849fbc2',
        organizationalScope: {
          businessUnits: ['Cloud Infrastructure', 'Data Platform'],
          cloudAccounts: ['aws-prod-sg-01', 'aws-prod-us-02'],
          jurisdictions: ['Singapore', 'United States'],
          environment: 'PRODUCTION'
        },
        owner: 'Cloud Security Architect (Alex Kumar)',
        collectionTimestamp: '2026-08-20T08:00:00.000Z',
        evidencePeriod: {
          startDate: '2026-01-01T00:00:00.000Z',
          endDate: '2026-08-20T08:00:00.000Z'
        },
        verificationTimestamp: '2026-08-20T08:30:00.000Z',
        freshnessCriteria: {
          maxAgeDays: 365,
          expiresAt: '2027-08-20T08:00:00.000Z',
          autoRevokeOnStale: false
        },
        integrity: {
          contentSha256: '566f7e8baa96742d08e7f20ef36e92088257224ef05abb133a9d53e4a6bcb45b',
          wormBlockHeight: 18,
          auditSeal: 'SEAL-AWS-KMS-002',
          isTamperVerified: true,
          verificationAlgorithm: 'SHA-256 + RFC 6962 Merkle Tree',
          verifiedAt: '2026-08-20T08:30:00.000Z'
        },
        provenance: {
          collectorAgent: 'SKANDA-AWS-CONFIG-CONNECTOR-v1',
          ingestMethod: 'AUTOMATED_API',
          sourceSystemRecordId: 'kms-rot-proof-2026',
          transportSecurity: 'AWS IAM SigV4 + TLS 1.3',
          ingestTimestamp: '2026-08-20T08:00:00.000Z'
        },
        version: 1,
        linkedControlIds: ['CTRL-CRY-01'],
        linkedFrameworkRequirements: ['A.8.24', 'SOC2-CC6.6', 'MAS-TRM-9.1'],
        validationResults: [
          { ruleId: 'VAL-CRY-01', ruleName: 'AES-256 Baseline', passed: true, details: 'SYMMETRIC_DEFAULT AES-GCM-256 enforced', validatedAt: '2026-08-20T08:05:00Z' }
        ],
        limitations: [
          'Covers cloud-native managed keys; does not certify standalone on-premise payment HSMs under FIPS 140-2 Level 3.'
        ],
        isRevoked: false
      },

      {
        id: 'EVID-GIT-PR-REVIEWS-2026-Q3',
        tenantId,
        title: 'GitHub Enterprise Protected Branch & Peer Review Enforcement Audit',
        description: 'Complete branch protection rules audit proving 100% of production code changes required 2 independent peer approvals and green SonarQube SAST gates before merging.',
        sourceSystem: 'GITHUB_ENTERPRISE',
        sourceRecordId: 'github-org-skanda-prod-repos-q3',
        organizationalScope: {
          businessUnits: ['Software Engineering', 'DevOps'],
          cloudAccounts: ['github.com/skanda-enterprise'],
          jurisdictions: ['Global'],
          environment: 'PRODUCTION'
        },
        owner: 'DevOps Security Lead (Priya Sharma)',
        collectionTimestamp: '2026-09-15T14:00:00.000Z',
        evidencePeriod: {
          startDate: '2026-04-01T00:00:00.000Z',
          endDate: '2026-09-15T14:00:00.000Z'
        },
        verificationTimestamp: '2026-09-15T14:30:00.000Z',
        freshnessCriteria: {
          maxAgeDays: 90,
          expiresAt: '2026-12-15T14:00:00.000Z',
          autoRevokeOnStale: true
        },
        integrity: {
          contentSha256: '4f7dff101a30293750cbd5e194a3b8eaf0ff3157d54263ff06b6d47c3aed14b8',
          wormBlockHeight: 22,
          auditSeal: 'SEAL-GIT-SDLC-003',
          isTamperVerified: true,
          verificationAlgorithm: 'SHA-256 + RFC 6962 Merkle Tree',
          verifiedAt: '2026-09-15T14:30:00.000Z'
        },
        provenance: {
          collectorAgent: 'SKANDA-GITHUB-API-COLLECTOR',
          ingestMethod: 'AUTOMATED_API',
          sourceSystemRecordId: 'repo-protection-export-q3',
          transportSecurity: 'GitHub App Private Key + mTLS 1.3',
          ingestTimestamp: '2026-09-15T14:00:00.000Z'
        },
        version: 1,
        linkedControlIds: ['CTRL-DEV-01'],
        linkedFrameworkRequirements: ['A.8.28', 'SOC2-CC8.1', 'MAS-TRM-11.2'],
        validationResults: [
          { ruleId: 'VAL-GIT-01', ruleName: 'Required Reviews >= 2', passed: true, details: 'Branch protection strictly enforces 2 reviews', validatedAt: '2026-09-15T14:05:00Z' },
          { ruleId: 'VAL-GIT-02', ruleName: 'Dismiss Stale Approvals', passed: true, details: 'New commits dismiss existing approvals', validatedAt: '2026-09-15T14:05:00Z' }
        ],
        limitations: [],
        isRevoked: false
      },

      {
        id: 'EVID-QUALYS-VULN-SCAN-2026-Q3',
        tenantId,
        title: 'Qualys VMDR Weekly Infrastructure Vulnerability Scan Dossier',
        description: 'Comprehensive vulnerability report across all production public-facing and private VPC subnets. Confirms zero unpatched Critical or High CVEs older than SLA (14 days).',
        sourceSystem: 'QUALYS_VMDR',
        sourceRecordId: 'qualys-scan-batch-20260920',
        organizationalScope: {
          businessUnits: ['Cloud Infrastructure', 'SecOps'],
          cloudAccounts: ['aws-prod-sg-01', 'aws-prod-us-02'],
          jurisdictions: ['Singapore', 'United States'],
          environment: 'PRODUCTION'
        },
        owner: 'SecOps Vulnerability Lead (Alex Kumar)',
        collectionTimestamp: '2026-09-20T04:00:00.000Z',
        evidencePeriod: {
          startDate: '2026-09-13T00:00:00.000Z',
          endDate: '2026-09-20T04:00:00.000Z'
        },
        verificationTimestamp: '2026-09-20T04:30:00.000Z',
        freshnessCriteria: {
          maxAgeDays: 30,
          expiresAt: '2026-10-20T04:00:00.000Z',
          autoRevokeOnStale: true
        },
        integrity: {
          contentSha256: '7c3aeda78bfa2563eb3b82f60d948814b8a606b6d422d3ee4f46e56366f19333',
          wormBlockHeight: 25,
          auditSeal: 'SEAL-QUALYS-VULN-004',
          isTamperVerified: true,
          verificationAlgorithm: 'SHA-256 + RFC 6962 Merkle Tree',
          verifiedAt: '2026-09-20T04:30:00.000Z'
        },
        provenance: {
          collectorAgent: 'SKANDA-QUALYS-API-CONNECTOR',
          ingestMethod: 'AUTOMATED_API',
          sourceSystemRecordId: 'scan-run-882910',
          transportSecurity: 'Qualys Cloud Gateway API + TLS 1.3',
          ingestTimestamp: '2026-09-20T04:00:00.000Z'
        },
        version: 1,
        linkedControlIds: ['CTRL-VULN-01'],
        linkedFrameworkRequirements: ['A.8.8', 'SOC2-CC7.1', 'MAS-TRM-12.1'],
        validationResults: [
          { ruleId: 'VAL-VULN-01', ruleName: 'Zero Critical CVEs > 14 Days', passed: true, details: 'All detected CVEs resolved within 7 days', validatedAt: '2026-09-20T04:10:00Z' }
        ],
        limitations: [
          'Automated scanner report only. Excludes manual business-logic penetration testing mandated by MAS TRM 12.1.'
        ],
        isRevoked: false
      },

      {
        id: 'EVID-AWS-DR-FAILOVER-2026',
        tenantId,
        title: 'Annual Multi-Region Disaster Recovery Tabletop & Automated Failover Report',
        description: 'Simulated Singapore to US region failover proving automated recovery of core financial ledger services with measured RTO = 2h 14m and RPO = 4m.',
        sourceSystem: 'AWS_BACKUP',
        sourceRecordId: 'aws-dr-drill-2026-sg-us',
        organizationalScope: {
          businessUnits: ['Cloud Infrastructure', 'Executive Management'],
          cloudAccounts: ['aws-prod-sg-01', 'aws-dr-us-01'],
          jurisdictions: ['Singapore', 'United States'],
          environment: 'PRODUCTION'
        },
        owner: 'Lead Infrastructure Architect (Alex Kumar)',
        collectionTimestamp: '2026-07-10T16:00:00.000Z',
        evidencePeriod: {
          startDate: '2026-07-10T08:00:00.000Z',
          endDate: '2026-07-10T16:00:00.000Z'
        },
        verificationTimestamp: '2026-07-12T09:00:00.000Z',
        freshnessCriteria: {
          maxAgeDays: 365,
          expiresAt: '2027-07-10T16:00:00.000Z',
          autoRevokeOnStale: false
        },
        integrity: {
          contentSha256: '06b6d422d3ee4f46e56366f19333eac084fc0d94882dd4bf3157d54f7dff4263',
          wormBlockHeight: 31,
          auditSeal: 'SEAL-AWS-DR-005',
          isTamperVerified: true,
          verificationAlgorithm: 'SHA-256 + RFC 6962 Merkle Tree',
          verifiedAt: '2026-07-12T09:00:00.000Z'
        },
        provenance: {
          collectorAgent: 'SKANDA-DR-AUDIT-SUBMITTER',
          ingestMethod: 'AGENT_PUSH',
          sourceSystemRecordId: 'dr-drill-signoff-2026',
          transportSecurity: 'HMAC-SHA256 Signed PDF Manifest',
          ingestTimestamp: '2026-07-10T16:00:00.000Z'
        },
        version: 1,
        linkedControlIds: ['CTRL-BCP-01'],
        linkedFrameworkRequirements: ['A.5.30', 'SOC2-A1.2', 'MAS-TRM-15.1'],
        validationResults: [
          { ruleId: 'VAL-DR-01', ruleName: 'Verifiable RTO <= 4 Hours', passed: true, details: 'Actual measured recovery: 2 hours 14 minutes', validatedAt: '2026-07-12T09:10:00Z' },
          { ruleId: 'VAL-DR-02', ruleName: 'Verifiable RPO <= 15 Minutes', passed: true, details: 'Actual data loss window: 4 minutes', validatedAt: '2026-07-12T09:10:00Z' }
        ],
        limitations: [],
        isRevoked: false
      }
    ];

    for (const e of seedEvidence) {
      partition.evidenceVault.set(e.id, e);
    }

    // Seed initial qualifications for all combinations
    for (const e of seedEvidence) {
      for (const ctrlId of e.linkedControlIds) {
        const matching = seedMappings.filter(m => m.organizationalControlId === ctrlId);
        for (const m of matching) {
          this.qualifyEvidenceForRequirement(tenantId, e.id, m.frameworkCode, m.requirementId);
        }
      }
    }
  }
}

export const crossFrameworkComplianceEngine = CrossFrameworkComplianceEngine.getInstance();
