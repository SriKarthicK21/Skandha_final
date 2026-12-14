// ============================================================================
// SKANDA AI GUARDIAN — DEVICE REGISTRY & ENROLLMENT TYPES
// Path: server/services/aiGuardian/device/types.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC2-001 WS-2 & WS-4:
// Domain models, state machines, and cryptographic interfaces.
// ============================================================================

export type EnrollmentRequestStatus =
  | 'ISSUED'
  | 'CLAIMED'
  | 'BEGUN'
  | 'COMPLETED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'LOCKED';

export type DeviceRegistryStatus =
  | 'PENDING'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'REVOKED'
  | 'SUPERSEDED'
  | 'EXPIRED_PENDING';

export type AttestationLevel = 'NONE' | 'SOFTWARE_KEY' | 'HARDWARE_TPM';

export type AssociationMode = 'ADMIN_BOUND' | 'USER_CLAIMED';

export type RiskStatus = 'NOT_ASSESSED' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface EnrollmentRequestRecord {
  id: string;
  tenant_id: string;
  secret_hash: string;
  status: EnrollmentRequestStatus;
  association_mode: AssociationMode;
  pre_bound_user_id?: string | null;
  claimed_user_id?: string | null;
  created_by: string;
  attempt_count: number;
  max_attempts: number;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

export interface EnrollmentChallengeRecord {
  id: string;
  enrollment_id: string;
  device_id: string;
  challenge_nonce: string;
  consumed: number; // 0 | 1
  expires_at: string;
  created_at: string;
}

export interface DeviceRegistryRecord {
  id: string;
  tenant_id: string;
  user_id?: string | null;
  asset_id?: string | null;
  ztna_device_id?: string | null;
  status: DeviceRegistryStatus;
  public_key_spki: string;
  key_fingerprint: string;
  attestation_level: AttestationLevel;
  extension_install_id?: string | null;
  browser_family: string;
  extension_version: string;
  policy_sync_status: string;
  acknowledged_policy_version?: string | null;
  last_heartbeat?: string | null;
  enrolled_at?: string | null;
  revoked_at?: string | null;
  revoked_by?: string | null;
  revocation_reason?: string | null;
  risk_status: RiskStatus;
  predecessor_device_id?: string | null;
  revision: number;
  created_at: string;
  updated_at: string;
}

export interface DPoPProofHeader {
  typ: 'dpop+jwt';
  alg: 'ES256';
  jwk: {
    kty: 'EC';
    crv: 'P-256';
    x: string;
    y: string;
  };
}

export interface DPoPProofPayload {
  jti: string;
  htm: string;
  htu: string;
  iat: number;
  ath?: string;
}

export interface DeviceAccessTokenClaims {
  iss: string;
  sub: string;
  aud: string;
  exp: number;
  nbf: number;
  iat: number;
  jti: string;
  client_id: string;
  scope: string;
  tenant_id: string;
  cnf: {
    jkt: string;
  };
}

export interface InitiateEnrollmentOptions {
  associationMode?: AssociationMode;
  preBoundUserId?: string;
  expiresInMinutes?: number;
  maxAttempts?: number;
}

export interface ClientMetadata {
  browserFamily?: string;
  extensionVersion?: string;
  installId?: string;
}
