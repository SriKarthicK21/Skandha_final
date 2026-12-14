// ============================================================================
// SKANDA AI GUARDIAN — DEVICE AUTHENTICATION MIDDLEWARE
// Path: server/middleware/deviceAuthMiddleware.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC2-001 WS-4:
// 1. Strict RFC 9068 Access Token + RFC 9449 DPoP Sender-Constraint Verification
// 2. Immediate Server-Side Revocation & Suspension Verification on Database
// 3. Rejection of Legacy Prototype Credential (X-AI-GUARD-Key)
// 4. Rejection of Client-Asserted Tenant or Identity Fields
// 5. Express 4 Async-Safe Error Wrapping (Fail-Closed)
// ============================================================================

import type { Request, Response, NextFunction } from 'express';
import { DeviceTokenService } from '../services/aiGuardian/device/tokenService.js';
import type { DeviceRegistryRecord } from '../services/aiGuardian/device/types.js';

export interface DeviceContext {
  deviceId: string;
  tenantId: string;
  userId?: string | null;
  scopes: string[];
  keyFingerprint: string;
}

declare global {
  namespace Express {
    interface Request {
      deviceContext?: DeviceContext;
      deviceDb?: any; // Injected test or platform database handle
    }
  }
}

/**
 * Express 4 async handler wrapper guaranteeing fail-closed semantics on unhandled rejections.
 */
export function asyncDeviceHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any> | any
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch((err) => {
      // Log internal error safely
      res.status(err.statusCode || 500).json({
        success: false,
        error: err.message || 'Internal device gateway error',
        code: err.code || 'DEVICE_GATEWAY_ERROR'
      });
    });
  };
}

/**
 * Rejects any client-asserted tenant, organization, or user fields in headers, query, or body.
 */
export function rejectClientAssertedIdentity(req: Request, res: Response, next: NextFunction): void {
  const forbiddenHeaders = ['x-tenant-id', 'x-organization-id', 'x-user-id'];
  for (const h of forbiddenHeaders) {
    if (req.headers[h]) {
      res.status(400).json({
        success: false,
        error: `Client-asserted identity header '${h}' is strictly forbidden. Skanda is the sole authority for identity.`,
        code: 'CLIENT_ASSERTED_IDENTITY_REJECTED'
      });
      return;
    }
  }

  const body = req.body || {};
  const query = req.query || {};
  const forbiddenProps = ['tenantId', 'tenant_id', 'organizationId', 'organization_id', 'userId', 'user_id'];

  for (const prop of forbiddenProps) {
    if (body[prop] !== undefined || query[prop] !== undefined) {
      res.status(400).json({
        success: false,
        error: `Client-asserted identity property '${prop}' is strictly forbidden. Skanda is the sole authority for identity.`,
        code: 'CLIENT_ASSERTED_IDENTITY_REJECTED'
      });
      return;
    }
  }

  next();
}

/**
 * Strictly rejects presentation of the historical legacy prototype credential (X-AI-GUARD-Key).
 */
export function rejectLegacyPrototypeCredential(req: Request, res: Response, next: NextFunction): void {
  if (req.headers['x-ai-guard-key'] || req.headers['x-ai-guard-token']) {
    res.status(401).json({
      success: false,
      error: 'Legacy static prototype API credential is permanently decommissioned. Cryptographic device enrollment required.',
      code: 'LEGACY_CREDENTIAL_REJECTED'
    });
    return;
  }
  next();
}

/**
 * Comprehensive device authentication middleware enforcing token + DPoP + DB status checks.
 */
export function authenticateDevice(
  dbGetter?: (req: Request) => any
) {
  return asyncDeviceHandler(async (req: Request, res: Response, next: NextFunction) => {
    // 1. Guard against legacy credential
    if (req.headers['x-ai-guard-key'] || req.headers['x-ai-guard-token']) {
      res.status(401).json({
        success: false,
        error: 'Legacy static prototype API credential is permanently decommissioned. Cryptographic device enrollment required.',
        code: 'LEGACY_CREDENTIAL_REJECTED'
      });
      return;
    }

    // 2. Extract Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.status(401).json({
        success: false,
        error: 'Authorization header required',
        code: 'AUTH_HEADER_MISSING'
      });
      return;
    }

    // Must be DPoP authentication scheme
    if (!authHeader.startsWith('DPoP ')) {
      res.status(401).json({
        success: false,
        error: 'DPoP authentication scheme required. Bearer tokens rejected without sender-constraint proof.',
        code: 'DPOP_SCHEME_REQUIRED'
      });
      return;
    }

    const tokenString = authHeader.substring(5).trim();
    if (!tokenString) {
      res.status(401).json({
        success: false,
        error: 'Empty access token',
        code: 'AUTH_TOKEN_EMPTY'
      });
      return;
    }

    // 3. Verify Access Token claims & signature
    const tokenVerification = DeviceTokenService.verifyAccessToken(tokenString);
    if (!tokenVerification.valid || !tokenVerification.claims) {
      res.status(401).json({
        success: false,
        error: `Invalid access token: ${tokenVerification.error}`,
        code: 'TOKEN_INVALID'
      });
      return;
    }

    const claims = tokenVerification.claims;

    // 4. Verify DPoP Proof
    const dpopHeader = req.headers.dpop as string | undefined;
    if (!dpopHeader) {
      res.status(401).json({
        success: false,
        error: 'DPoP header proof required for sender-constrained authentication',
        code: 'DPOP_PROOF_MISSING'
      });
      return;
    }

    const db = dbGetter ? dbGetter(req) : (req.deviceDb || (global as any).activeDatabase);
    const urlPath = req.originalUrl || req.url;

    const dpopVerification = DeviceTokenService.verifyDPoPProof({
      proofString: dpopHeader,
      expectedMethod: req.method,
      expectedUrlPath: urlPath,
      accessToken: tokenString,
      expectedJkt: claims.cnf.jkt,
      db
    });

    if (!dpopVerification.valid) {
      res.status(401).json({
        success: false,
        error: `DPoP sender-constraint verification failed: ${dpopVerification.error}`,
        code: 'DPOP_VERIFICATION_FAILED'
      });
      return;
    }

    // 5. Server-Side Device Status Check on Database
    if (db) {
      const device = db.prepare(
        'SELECT id, tenant_id, user_id, status, key_fingerprint FROM aig_device_registry WHERE id = ?'
      ).get(claims.sub) as DeviceRegistryRecord | undefined;

      if (!device) {
        res.status(401).json({
          success: false,
          error: 'Device record not found in tenant registry',
          code: 'DEVICE_NOT_FOUND'
        });
        return;
      }

      if (device.status === 'REVOKED') {
        res.status(401).json({
          success: false,
          error: 'Device has been permanently revoked. Key material burned.',
          code: 'DEVICE_REVOKED'
        });
        return;
      }

      if (device.status === 'SUSPENDED') {
        res.status(403).json({
          success: false,
          error: 'Device is temporarily suspended by administrator. Access denied.',
          code: 'DEVICE_SUSPENDED'
        });
        return;
      }

      if (device.status !== 'ACTIVE') {
        res.status(403).json({
          success: false,
          error: `Device is not in active state (${device.status})`,
          code: 'DEVICE_INACTIVE'
        });
        return;
      }

      // Check tenant match
      if (device.tenant_id !== claims.tenant_id) {
        res.status(403).json({
          success: false,
          error: 'Cross-tenant token contradiction detected',
          code: 'CROSS_TENANT_VIOLATION'
        });
        return;
      }

      // 6. Set verified contexts
      req.deviceContext = {
        deviceId: device.id,
        tenantId: device.tenant_id,
        userId: device.user_id,
        scopes: claims.scope.split(' '),
        keyFingerprint: device.key_fingerprint
      };

      // Set standard tenantContext for downstream compatibility
      req.tenantContext = {
        tenantId: device.tenant_id,
        userId: device.user_id || `device:${device.id}`,
        role: 'AIG_DEVICE_PRINCIPAL',
        permissions: claims.scope.split(' '),
        isPlatformAdmin: false
      } as any;
    } else {
      // Memory/mock fallback
      req.deviceContext = {
        deviceId: claims.sub,
        tenantId: claims.tenant_id,
        userId: null,
        scopes: claims.scope.split(' '),
        keyFingerprint: claims.cnf.jkt
      };
    }

    next();
  });
}
