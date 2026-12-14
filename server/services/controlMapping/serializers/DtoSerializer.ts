// ============================================================================
// SKANDA UCME: DTO SERIALIZER & LICENSE-AWARE CONTENT REDACTOR
// Path: server/services/controlMapping/serializers/DtoSerializer.ts
//
// Enforces explicit entity allowlists and license-aware redaction.
// Redacts copyrighted/restricted standard clauses unless tenant holds entitlement.
// ============================================================================

import type { RequestContext } from '../context/RequestContext.js';
import type { BusinessActivity, UnifiedControl, Mapping, ApplicabilityDecision, TenantControlOverride } from '../types.js';

export interface FrameworkRequirementDto {
  id: string;
  frameworkVersionId: string;
  requirementCode: string;
  title: string;
  officialText: string | null;
  paraphraseSummary: string;
  domain: string;
  category: string;
  licenceClass: string;
  isRedacted: boolean;
  redactionNotice?: string;
  citationUrl?: string;
}

export class DtoSerializer {
  /**
   * Serialize Requirement with license-aware redaction
   */
  public static serializeRequirement(req: any, ctx: RequestContext, frameworkCode?: string): FrameworkRequirementDto {
    const licenceClass = req.licence_class || req.licenceClass || 'PUBLIC_DOMAIN';
    const isRestricted = licenceClass === 'RESTRICTED_COMMERCIAL' || licenceClass === 'STATUTORY_PROTECTED';
    
    // Check if tenant has licence entitlement for this framework
    const normalizedFw = (frameworkCode || req.framework_code || req.frameworkCode || '').toLowerCase();
    const hasEntitlement = Boolean(ctx.licenceEntitlements[normalizedFw] || ctx.isPlatformAdmin);

    const shouldRedact = isRestricted && !hasEntitlement;

    return {
      id: req.id,
      frameworkVersionId: req.framework_version_id || req.frameworkVersionId,
      requirementCode: req.requirement_code || req.requirementCode,
      title: req.title,
      officialText: shouldRedact ? null : (req.official_text || req.officialText || null),
      paraphraseSummary: req.paraphrase_summary || req.paraphraseSummary || req.title,
      domain: req.domain || 'General',
      category: req.category || 'General',
      licenceClass,
      isRedacted: shouldRedact,
      redactionNotice: shouldRedact
        ? `Official clause text is restricted by ${licenceClass} copyright. Access is limited to authorized licensee organizations. Only paraphrase summary is visible.`
        : undefined,
      citationUrl: req.citation_url || req.citationUrl,
    };
  }

  /**
   * Serialize Business Activity
   */
  public static serializeBusinessActivity(act: BusinessActivity): any {
    return {
      id: act.id,
      activityCode: act.activityCode,
      name: act.name,
      primaryCategory: act.primaryCategory,
      businessObjective: act.businessObjective,
      governingDepartment: act.governingDepartment,
      secondaryCategories: act.secondaryCategories,
      typicalArtifacts: act.typicalArtifacts,
      createdAt: act.createdAt,
      updatedAt: act.updatedAt,
    };
  }

  /**
   * Serialize Unified Control
   */
  public static serializeUnifiedControl(ctrl: UnifiedControl): any {
    return {
      id: ctrl.id,
      ccoCode: ctrl.ccoCode,
      controlId: ctrl.controlId,
      activityId: ctrl.activityId,
      title: ctrl.title,
      objective: ctrl.objective,
      category: ctrl.category,
      domain: ctrl.domain,
      frequency: ctrl.frequency,
      baselineGuidance: ctrl.baselineGuidance,
      suggestedEvidenceType: ctrl.suggestedEvidenceType,
      implementationMethod: ctrl.implementationMethod,
      status: ctrl.status,
      isRetired: ctrl.isRetired,
      supersededByControlId: ctrl.supersededByControlId,
      contentVersion: ctrl.contentVersion,
      createdAt: ctrl.createdAt,
      updatedAt: ctrl.updatedAt,
    };
  }

  /**
   * Serialize Mapping
   */
  public static serializeMapping(m: Mapping): any {
    return {
      id: m.id,
      tenantId: m.tenantId || null,
      sourceRequirementId: m.sourceRequirementId,
      targetKind: m.targetKind,
      targetCcoId: m.targetCcoId,
      targetRequirementId: m.targetRequirementId,
      relationship: m.relationship,
      coverageBand: m.coverageBand,
      residualGap: m.residualGap,
      validationStatus: m.validationStatus,
      rationale: m.rationale,
      proposedBy: m.proposedBy,
      validatedBy: m.validatedBy,
      validatedAt: m.validatedAt,
    };
  }

  /**
   * Serialize Applicability Decision
   */
  public static serializeApplicability(d: ApplicabilityDecision): any {
    return {
      requirementId: d.requirementId,
      status: d.status,
      justification: d.justification,
      conditions: d.conditions,
      proposedBy: d.proposedBy,
      approvedBy: d.approvedBy,
      approvedAt: d.approvedAt,
      reviewDate: d.reviewDate,
    };
  }

  /**
   * Serialize Tenant Control Override
   */
  public static serializeTenantControl(o: TenantControlOverride): any {
    return {
      id: o.id,
      tenantId: o.tenantId,
      masterControlId: o.masterControlId,
      pinnedVersion: o.pinnedVersion,
      divergenceFlag: o.divergenceFlag,
      divergenceDetails: o.divergenceDetails,
      localTitle: o.localTitle,
      localDescription: o.localDescription,
      localFrequency: o.localFrequency,
      implementationStatus: o.implementationStatus,
      controlOwnerId: o.controlOwnerId,
      department: o.department,
      adoptionStatus: o.adoptionStatus,
      lastReviewedAt: o.lastReviewedAt,
      createdAt: o.createdAt,
      updatedAt: o.updatedAt,
    };
  }
}
