// ============================================================================
// SKANDA UCME: AUTHORIZATION POLICY REGISTRY
// Path: server/services/controlMapping/policies/PolicyRegistry.ts
//
// Role-Based and Attribute-Based Access Control (RBAC/ABAC) Policies.
// Enforces Four-Eyes segregation of duties and tenant isolation rules.
// ============================================================================

import type { RequestContext, UserRole } from '../context/RequestContext.js';

export class AuthorizationError extends Error {
  public readonly code: string;
  public readonly statusCode: number;

  constructor(message: string, code: string = 'FORBIDDEN', statusCode: number = 403) {
    super(message);
    this.name = 'AuthorizationError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export class PolicyRegistry {
  /**
   * Platform-level master libraries (Frameworks, Business Activities, Unified Controls)
   */
  public static canReadMasterLibraries(_ctx: RequestContext): boolean {
    return true; // Any authenticated actor can read master catalogs
  }

  public static assertCanManageMasterLibraries(ctx: RequestContext): void {
    if (!ctx.isPlatformAdmin && ctx.role !== 'PLATFORM_ADMIN') {
      throw new AuthorizationError(
        'PLATFORM_ADMIN_REQUIRED: Modifying global master frameworks, business activities, or common control objectives requires platform administrator privileges.',
        'PLATFORM_ADMIN_REQUIRED',
        403
      );
    }
  }

  /**
   * Unified Control Mapping Propose / Author
   */
  public static assertCanProposeMapping(ctx: RequestContext): void {
    const allowedRoles: UserRole[] = ['PLATFORM_ADMIN', 'CISO', 'COMPLIANCE_MANAGER', 'GRC_MANAGER'];
    if (!allowedRoles.includes(ctx.role)) {
      throw new AuthorizationError(
        `ROLE_NOT_AUTHORIZED: Role '${ctx.role}' is not authorized to propose control mappings. Required: CISO, Compliance Manager, or GRC Manager.`,
        'MAPPING_PROPOSE_FORBIDDEN',
        403
      );
    }
  }

  /**
   * Unified Control Mapping Validation / Approval (Four-Eyes Enforcement)
   */
  public static assertCanValidateMapping(ctx: RequestContext, proposedBy: string): void {
    const allowedRoles: UserRole[] = ['PLATFORM_ADMIN', 'CISO', 'COMPLIANCE_MANAGER'];
    if (!allowedRoles.includes(ctx.role)) {
      throw new AuthorizationError(
        `ROLE_NOT_AUTHORIZED: Role '${ctx.role}' is not authorized to approve control mappings. Required: CISO or Compliance Manager.`,
        'MAPPING_VALIDATE_FORBIDDEN',
        403
      );
    }

    if (ctx.userId === proposedBy || ctx.email === proposedBy) {
      throw new AuthorizationError(
        'FOUR_EYES_VIOLATION: The actor who proposed the control mapping cannot validate or approve it. An independent reviewer is required.',
        'FOUR_EYES_VIOLATION',
        403
      );
    }
  }

  /**
   * Applicability Determinations (Propose)
   */
  public static assertCanProposeApplicability(ctx: RequestContext): void {
    const allowedRoles: UserRole[] = ['PLATFORM_ADMIN', 'CISO', 'COMPLIANCE_MANAGER', 'GRC_MANAGER', 'CONTROL_OWNER'];
    if (!allowedRoles.includes(ctx.role)) {
      throw new AuthorizationError(
        `ROLE_NOT_AUTHORIZED: Role '${ctx.role}' is not authorized to propose applicability determinations.`,
        'APPLICABILITY_PROPOSE_FORBIDDEN',
        403
      );
    }
  }

  /**
   * Applicability Determinations (Approve Not-Applicable - Four-Eyes Enforcement)
   */
  public static assertCanApproveApplicability(ctx: RequestContext, proposedBy: string): void {
    const allowedRoles: UserRole[] = ['PLATFORM_ADMIN', 'CISO', 'COMPLIANCE_MANAGER'];
    if (!allowedRoles.includes(ctx.role)) {
      throw new AuthorizationError(
        `ROLE_NOT_AUTHORIZED: Role '${ctx.role}' is not authorized to approve Not-Applicable determinations. Required: CISO or Compliance Manager.`,
        'APPLICABILITY_APPROVE_FORBIDDEN',
        403
      );
    }

    if (ctx.userId === proposedBy || ctx.email === proposedBy) {
      throw new AuthorizationError(
        'FOUR_EYES_VIOLATION: The actor who proposed the Not-Applicable determination cannot approve it. An independent reviewer is required.',
        'FOUR_EYES_VIOLATION',
        403
      );
    }
  }

  /**
   * Tenant Control Adoption & Customisation
   */
  public static assertCanAdoptControls(ctx: RequestContext): void {
    const allowedRoles: UserRole[] = ['PLATFORM_ADMIN', 'CISO', 'COMPLIANCE_MANAGER', 'GRC_MANAGER'];
    if (!allowedRoles.includes(ctx.role)) {
      throw new AuthorizationError(
        `ROLE_NOT_AUTHORIZED: Role '${ctx.role}' is not authorized to adopt controls for the tenant.`,
        'CONTROL_ADOPT_FORBIDDEN',
        403
      );
    }
  }

  public static assertCanCustomizeControl(ctx: RequestContext, controlOwnerId?: string): void {
    const allowedRoles: UserRole[] = ['PLATFORM_ADMIN', 'CISO', 'COMPLIANCE_MANAGER', 'GRC_MANAGER'];
    if (allowedRoles.includes(ctx.role)) return;

    // Control owner can customize their own assigned control
    if (ctx.role === 'CONTROL_OWNER' && controlOwnerId && (controlOwnerId === ctx.userId || controlOwnerId === ctx.email)) {
      return;
    }

    throw new AuthorizationError(
      `ROLE_NOT_AUTHORIZED: Role '${ctx.role}' is not authorized to modify tenant control implementation or customizations.`,
      'CONTROL_CUSTOMIZE_FORBIDDEN',
      403
    );
  }

  // ==========================================================================
  // GOVERNED CONTROL LIBRARY IMPORT ENGINE POLICIES (UCME-1D-1)
  // ==========================================================================

  public static assertCanCreateImport(ctx: RequestContext, scope: 'GLOBAL' | 'TENANT'): void {
    if (scope === 'GLOBAL') {
      if (!ctx.isPlatformAdmin && ctx.role !== 'PLATFORM_ADMIN') {
        throw new AuthorizationError(
          'PLATFORM_ADMIN_REQUIRED: Authoring or uploading global master catalogue imports requires platform administrator privileges.',
          'GLOBAL_IMPORT_FORBIDDEN',
          403
        );
      }
    } else {
      const allowedRoles: UserRole[] = ['PLATFORM_ADMIN', 'CISO', 'COMPLIANCE_MANAGER', 'GRC_MANAGER'];
      if (!allowedRoles.includes(ctx.role)) {
        throw new AuthorizationError(
          `ROLE_NOT_AUTHORIZED: Role '${ctx.role}' cannot create tenant-scoped import packages.`,
          'TENANT_IMPORT_FORBIDDEN',
          403
        );
      }
    }
  }

  public static assertCanSubmitImport(ctx: RequestContext, scope: 'GLOBAL' | 'TENANT'): void {
    this.assertCanCreateImport(ctx, scope);
  }

  public static assertCanResolveConflicts(ctx: RequestContext, scope: 'GLOBAL' | 'TENANT'): void {
    this.assertCanCreateImport(ctx, scope);
  }

  public static assertCanApproveImport(
    ctx: RequestContext,
    scope: 'GLOBAL' | 'TENANT',
    authorSet: { creatorId?: string; uploaderId?: string; editorIds?: string[]; submitterId?: string; resolverIds?: string[] }
  ): void {
    if (scope === 'GLOBAL') {
      if (!ctx.isPlatformAdmin && ctx.role !== 'PLATFORM_ADMIN') {
        throw new AuthorizationError(
          'PLATFORM_ADMIN_REQUIRED: Approving global master imports requires platform administrator privileges.',
          'GLOBAL_APPROVE_FORBIDDEN',
          403
        );
      }
    } else {
      const allowedRoles: UserRole[] = ['PLATFORM_ADMIN', 'CISO', 'COMPLIANCE_MANAGER'];
      if (!allowedRoles.includes(ctx.role)) {
        throw new AuthorizationError(
          `ROLE_NOT_AUTHORIZED: Role '${ctx.role}' cannot approve tenant imports. Required: CISO or Compliance Manager.`,
          'TENANT_APPROVE_FORBIDDEN',
          403
        );
      }
    }

    // Four-Eyes Segregation: Approver must NOT be in the author set
    const disallowedActors = new Set<string>();
    if (authorSet.creatorId) disallowedActors.add(authorSet.creatorId);
    if (authorSet.uploaderId) disallowedActors.add(authorSet.uploaderId);
    if (authorSet.submitterId) disallowedActors.add(authorSet.submitterId);
    if (authorSet.editorIds) authorSet.editorIds.forEach((id) => disallowedActors.add(id));
    if (authorSet.resolverIds) authorSet.resolverIds.forEach((id) => disallowedActors.add(id));

    if (disallowedActors.has(ctx.userId) || (ctx.email && disallowedActors.has(ctx.email))) {
      throw new AuthorizationError(
        'FOUR_EYES_VIOLATION: Segregation of duties violation. The approver cannot be the creator, uploader, submitter, or conflict resolver for this import package.',
        'FOUR_EYES_IMPORT_VIOLATION',
        403
      );
    }
  }

  public static assertCanPublishImport(ctx: RequestContext, scope: 'GLOBAL' | 'TENANT'): void {
    if (scope === 'GLOBAL') {
      if (!ctx.isPlatformAdmin && ctx.role !== 'PLATFORM_ADMIN') {
        throw new AuthorizationError(
          'PLATFORM_ADMIN_REQUIRED: Committing global master imports to the production catalogue requires platform administrator privileges.',
          'GLOBAL_PUBLISH_FORBIDDEN',
          403
        );
      }
    } else {
      const allowedRoles: UserRole[] = ['PLATFORM_ADMIN', 'CISO', 'COMPLIANCE_MANAGER'];
      if (!allowedRoles.includes(ctx.role)) {
        throw new AuthorizationError(
          `ROLE_NOT_AUTHORIZED: Role '${ctx.role}' cannot publish tenant import packages.`,
          'TENANT_PUBLISH_FORBIDDEN',
          403
        );
      }
    }
  }

  public static assertCanReadImportHistory(ctx: RequestContext): void {
    // All authenticated roles (including AUDITOR and READ_ONLY) may view import history and audit trails
    if (!ctx.userId) {
      throw new AuthorizationError('AUTHENTICATION_REQUIRED', 'UNAUTHORIZED', 401);
    }
  }

  public static assertCanCompensateImport(ctx: RequestContext, scope: 'GLOBAL' | 'TENANT'): void {
    this.assertCanPublishImport(ctx, scope);
  }
}
