// ============================================================================
// SKANDA ENTERPRISE GRC: PERMISSION GATE COMPONENT
// Path: src/components/common/PermissionGate.tsx
//
// Declarative permission-based rendering.
//
// Usage:
//   <PermissionGate permission="evidence.upload">
//     <EvidenceUploadButton />
//   </PermissionGate>
//
//   <PermissionGate anyOf={["ciso.risk.review", "grc.risk.update"]}>
//     <RiskReviewPanel />
//   </PermissionGate>
//
// When the user lacks the required permission, the gate renders nothing.
// Never renders a disabled/locked version — always hides completely.
// ============================================================================

import React, { ReactNode } from 'react';
import { useGRC } from '../../context/GRCContext';
import { getEffectivePermissions, hasPermission, PermissionKey } from '../../utils/rbacFrontend';

interface PermissionGateProps {
  /** Required single permission */
  permission?: PermissionKey;
  /** Allow if user has ANY of these permissions */
  anyOf?: PermissionKey[];
  /** Allow if user has ALL of these permissions */
  allOf?: PermissionKey[];
  /** Deny if user has this role (even if permissions match) */
  denyRole?: string | string[];
  /** Fallback to render when permission is denied */
  fallback?: ReactNode;
  children: ReactNode;
}

export const PermissionGate: React.FC<PermissionGateProps> = ({
  permission,
  anyOf,
  allOf,
  denyRole,
  fallback = null,
  children,
}) => {
  const { currentRole, sessionContext, isPreviewRoleActive, previewRole } = useGRC();
  const effectiveRole = isPreviewRoleActive && previewRole ? previewRole : currentRole;
  const permissions = getEffectivePermissions(
    effectiveRole as string,
    (sessionContext as any)?.permissions
  );

  // Role-level deny
  const rolesToDeny = denyRole ? (Array.isArray(denyRole) ? denyRole : [denyRole]) : [];
  if (rolesToDeny.some(r => r.toUpperCase() === (effectiveRole as string).toUpperCase())) {
    return <>{fallback}</>;
  }

  // Super admin bypass
  const isSuper = ['SUPER_ADMIN', 'SUPER_ADMINISTRATOR'].includes((effectiveRole as string).toUpperCase());
  if (isSuper) return <>{children}</>;

  // Permission check
  if (permission) {
    if (!hasPermission(permissions as string[], permission)) return <>{fallback}</>;
  }
  if (anyOf && anyOf.length > 0) {
    if (!anyOf.some(p => hasPermission(permissions as string[], p))) return <>{fallback}</>;
  }
  if (allOf && allOf.length > 0) {
    if (!allOf.every(p => hasPermission(permissions as string[], p))) return <>{fallback}</>;
  }

  return <>{children}</>;
};

export default PermissionGate;
