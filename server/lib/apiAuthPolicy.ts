// ============================================================================
// SKANDA — API authentication gate policy
// ----------------------------------------------------------------------------
// One question: is the global API authentication gate enforced?
//
// SECURE BY DEFAULT. The gate used to be off whenever NODE_ENV was anything
// but the exact string "production". Every environment that forgot to set it —
// local, a staging box, a container built without NODE_ENV — served every
// tenant-scoped endpoint to anonymous callers. Observed on 2026-11-16:
// `GET /api/v1/grc/evidence` returned another tenant's evidence with no token.
//
// The rule is now inverted:
//   * production always enforces; an opt-out is refused, not honoured.
//   * any other environment enforces unless an operator sets the explicit
//     opt-out SKANDA_ENFORCE_AUTH=0 for local work.
//
// This function is pure so the decision can be asserted by tests instead of
// being inferred from a log line.
// ============================================================================

export interface ApiAuthPolicy {
  /** True when authenticateTenant runs for every non-public API path. */
  enforce: boolean;
  /** Why this decision was taken — logged verbatim at boot. */
  reason: string;
  /** Set when the operator asked for something that was not granted. */
  warning?: string;
}

export function resolveApiAuthPolicy(
  env: Record<string, string | undefined> = process.env
): ApiAuthPolicy {
  const isProduction = env.NODE_ENV === 'production';
  const configured = env.SKANDA_ENFORCE_AUTH;

  if (isProduction) {
    if (configured === '0') {
      return {
        enforce: true,
        reason: 'NODE_ENV=production always enforces the API authentication gate',
        warning:
          'SKANDA_ENFORCE_AUTH=0 was ignored: disabling authentication is not permitted in production.',
      };
    }
    return {
      enforce: true,
      reason: 'NODE_ENV=production always enforces the API authentication gate',
    };
  }

  if (configured === '1') {
    return { enforce: true, reason: 'SKANDA_ENFORCE_AUTH=1 (explicit)' };
  }

  if (configured === '0') {
    return {
      enforce: false,
      reason:
        'SKANDA_ENFORCE_AUTH=0 (explicit local opt-out). Unauthenticated API access is OFF by default and must be requested deliberately.',
      warning:
        'The API authentication gate is DISABLED for this process. Never use this configuration outside a local developer machine.',
    };
  }

  return {
    enforce: true,
    reason:
      'secure-by-default: no SKANDA_ENFORCE_AUTH opt-out was set, so the API authentication gate is enforced',
  };
}
