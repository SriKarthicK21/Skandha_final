// ============================================================================
// SKANDA ZTNA — STEP-UP MFA GATE (ZTNA-011)
// Path: server/services/ztna/ZtnaStepUpService.ts
//
// High-impact ZTNA actions (policy publish, JIT approvals, session termination,
// emergency disconnect, identity lifecycle, feature-flag and connector credential
// changes) require proof of a RECENT strong authentication, taken from verified
// token claims (OIDC `amr` + `auth_time`, RFC 8176 values).
//
// SKANDA's own login does not issue `amr`/`auth_time` today; those claims must
// come from the pilot IdP (blocked on PILOT_IDP). Until then the gate fails
// closed. A non-production bypass (SKANDA_ZTNA_STEP_UP_MODE=disabled) exists for
// local development only; it is ignored when NODE_ENV=production and every
// bypass is audited.
// ============================================================================

import { Request, Response, NextFunction } from 'express';
import { verifyJwtToken } from '../../middleware/authMiddleware.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';

const STRONG_AMR = new Set(['mfa', 'otp', 'hwk', 'swk', 'fido', 'face', 'fpt', 'iris', 'retina', 'sc']);

export function stepUpMaxAgeSeconds(): number {
  const v = Number(process.env.SKANDA_ZTNA_STEP_UP_MAX_AGE_SECONDS || 300);
  return Number.isFinite(v) && v > 0 && v <= 3600 ? v : 300;
}

export function stepUpMode(): 'enforce' | 'disabled' {
  if (process.env.NODE_ENV === 'production') return 'enforce';
  return process.env.SKANDA_ZTNA_STEP_UP_MODE === 'disabled' ? 'disabled' : 'enforce';
}

export function evaluateStepUp(req: Request): { satisfied: boolean; reason: string } {
  const header = req.headers['authorization'];
  if (!header || !header.startsWith('Bearer ')) return { satisfied: false, reason: 'No bearer token' };
  const v = verifyJwtToken(header.substring(7).trim());
  if (!v.valid || !v.claims) return { satisfied: false, reason: 'Token invalid' };
  const claims = v.claims;
  if (req.tenantContext?.userId && claims.sub !== req.tenantContext.userId) return { satisfied: false, reason: 'Token subject mismatch' };
  const amr: unknown = claims.amr;
  if (!Array.isArray(amr) || !amr.some(m => typeof m === 'string' && STRONG_AMR.has(m))) {
    return { satisfied: false, reason: 'Token carries no strong authentication method (amr)' };
  }
  const authTime = Number(claims.auth_time);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(authTime) || authTime > now + 5 || now - authTime > stepUpMaxAgeSeconds()) {
    return { satisfied: false, reason: `Strong authentication is older than ${stepUpMaxAgeSeconds()}s` };
  }
  return { satisfied: true, reason: 'Recent strong authentication present' };
}

export function requireStepUp(action: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (stepUpMode() === 'disabled') {
      enterpriseAuditService.recordAuditLog({
        tenantId: req.tenantContext?.tenantId || 'UNKNOWN',
        action: 'ZTNA_STEP_UP_BYPASSED_NON_PRODUCTION',
        entity: 'ZTNA_STEP_UP',
        entityId: action,
        actor: req.tenantContext?.email || 'UNKNOWN',
        actorRole: req.tenantContext?.role || 'UNKNOWN',
        result: 'SUCCESS',
        reason: 'SKANDA_ZTNA_STEP_UP_MODE=disabled (non-production only)',
      });
      return next();
    }
    const r = evaluateStepUp(req);
    if (!r.satisfied) {
      return res.status(403).json({
        success: false,
        error: `Step-up authentication required for ${action}: ${r.reason}`,
        code: 'STEP_UP_REQUIRED',
        maxAgeSeconds: stepUpMaxAgeSeconds(),
      });
    }
    next();
  };
}
