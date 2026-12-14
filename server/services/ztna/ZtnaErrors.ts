// ============================================================================
// SKANDA ZTNA — typed domain errors
// Path: server/services/ztna/ZtnaErrors.ts
//
// Services throw ZtnaError with a stable machine code; routes map the code to an
// HTTP status. Internal details (SQL, stack traces) never reach API responses.
// ============================================================================

export type ZtnaErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'INVALID_STATE'
  | 'SOD_VIOLATION'
  | 'FORBIDDEN'
  | 'STEP_UP_REQUIRED'
  | 'PERSISTENCE_UNAVAILABLE'
  | 'WEBHOOK_SECRET_NOT_CONFIGURED'
  | 'WEBHOOK_SIGNATURE_INVALID'
  | 'WEBHOOK_TIMESTAMP_INVALID'
  | 'WEBHOOK_IDEMPOTENCY_KEY_REQUIRED'
  | 'PROVIDER_NOT_IMPLEMENTED'
  | 'AUTH_ACTOR_MISSING';

const HTTP_STATUS: Record<ZtnaErrorCode, number> = {
  VALIDATION_ERROR: 400,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INVALID_STATE: 409,
  SOD_VIOLATION: 403,
  FORBIDDEN: 403,
  STEP_UP_REQUIRED: 403,
  PERSISTENCE_UNAVAILABLE: 503,
  WEBHOOK_SECRET_NOT_CONFIGURED: 503,
  WEBHOOK_SIGNATURE_INVALID: 401,
  WEBHOOK_TIMESTAMP_INVALID: 401,
  WEBHOOK_IDEMPOTENCY_KEY_REQUIRED: 400,
  PROVIDER_NOT_IMPLEMENTED: 501,
  AUTH_ACTOR_MISSING: 401,
};

export class ZtnaError extends Error {
  public readonly code: ZtnaErrorCode;
  public readonly httpStatus: number;
  constructor(code: ZtnaErrorCode, message: string, httpStatus?: number) {
    super(message);
    this.name = 'ZtnaError';
    this.code = code;
    this.httpStatus = httpStatus ?? HTTP_STATUS[code];
  }
}

export function isZtnaError(err: unknown): err is ZtnaError {
  return err instanceof ZtnaError;
}

/** Authenticated actor taken strictly from verified token claims. */
export interface ZtnaActor {
  userId: string;
  email: string;
}

export function sameActor(a: { userId?: string | null; email?: string | null } | null | undefined, b: ZtnaActor): boolean {
  if (!a) return false;
  if (a.userId && b.userId && a.userId === b.userId) return true;
  if (a.email && b.email && a.email.toLowerCase() === b.email.toLowerCase()) return true;
  return false;
}
