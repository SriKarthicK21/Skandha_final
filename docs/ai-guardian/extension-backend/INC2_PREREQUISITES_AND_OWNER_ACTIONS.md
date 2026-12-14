# SKANDA ENTERPRISE AI GUARDIAN – BROWSER EXTENSION INCREMENT 2
# PREREQUISITES & OWNER ACTIONS REGISTER

**Document ID:** `SKANDA-AIG-EXT-PREREQ-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC2-001`  
**Classification:** `OPERATIONAL READINESS & PREREQUISITE MATRIX`  
**Status:** `VERIFIED ENGINEERING BASELINE`  
**Target Branch:** `ai-guardian/gate-3b`  
**Author:** AI Guardian Program Management & DevSecOps Working Group  
**Date:** 2026-11-20  

---

## 1. PURPOSE & OVERVIEW

In accordance with Directive `SKANDA-AIG-EXT-INC2-001` Section 0.4, this register documents the prerequisites, technical debt items, infrastructure dependencies, and owner actions required to transition Increment 2 capabilities from the isolated engineering branch (`ai-guardian/gate-3b`) to staging and production environments.

All items are categorized by owner, technical dependency, operational impact, and current status.

---

## 2. SECTION 0.4 PREREQUISITE STATUS MATRIX

| Section | Prerequisite / Action Item | Responsible Owner | Target Environment | Status | Verification Reference |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **0.4.1** | **Legacy Prototype Credential Audit & Decommissioning** | Security Engineering | All Environments | **COMPLETED (VERIFIED)** | Comprehensive audit of `server.ts` and `server/**/*.ts` found zero instances of static API key implementation. Middleware `rejectLegacyPrototypeCredential` deployed to permanently reject `X-AI-GUARD-Key` with HTTP 401. |
| **0.4.2** | **Production Key Provider (KMS / HSM) Provisioning** | Cloud Infrastructure / DevSecOps | Staging & Production | **ACTION REQUIRED BY OWNER** | `tokenService.ts` implements local ES256 keypair for development/testing, with strict fail-closed guard (`PRODUCTION_KEY_PROVISIONING_LOCKED`). Production deployment requires configuring AWS KMS (Asymmetric Key Spec `ECC_NIST_P256`) or Azure Key Vault (`EC-P256`). |
| **0.4.3** | **Authoritative Database Schema Migration** | Database Administrator (DBA) | Production DB (`data/skanda.sqlite`) | **ACTION REQUIRED BY OWNER** | Proposed migration `020_ai_guardian_device_enrollment_registry.sql` authored, tested, and rehearsed cleanly on disposable DB. Authoritative DB `data/skanda.sqlite` kept strictly untouched. Production migration requires DBA sign-off and authorized maintenance window. |
| **0.4.4** | **Backend API Origin DNS & Gateway Routing** | Network Engineering / Infrastructure | Production Gateway | **ACTION REQUIRED BY OWNER** | Extension manifest and client configured for `https://api.skanda.io/v1/ai-guardian/device`. Network owner must provision TLS 1.3 reverse proxy, configure CORS headers for extension origin, and route requests to Skanda device router. |
| **0.4.5** | **Activation Lock Unlock Evidence Pack** | Executive Sponsor / Chief Information Security Officer (CISO) | Platform Governance | **ACTION REQUIRED BY OWNER** | All device endpoints default strictly to `LOCKED` behind `EXTERNAL_INTEGRATIONS`. Production unlock requires dual-custody approval (Requester + Approver) with verified evidence pack per `ActivationLockGuard`. |

---

## 3. DETAILED ACTION PLANS BY OWNER

### 3.1 Cloud Infrastructure Owner Action Plan (KMS Provisioning)
1. **AWS KMS or Azure Key Vault Configuration:**
   * Provision an Asymmetric KMS Signing Key:
     * Key Type: Asymmetric.
     * Key Spec: `ECC_NIST_P256` (ECDSA P-256).
     * Key Usage: `SIGN_VERIFY`.
   * Configure IAM Role with least-privilege `kms:Sign` and `kms:GetPublicKey` permissions for the Skanda application runner.
2. **Environment Variable Injection:**
   * Configure environment variables in production container runtime:
     ```bash
     AIG_KEY_PROVIDER=AWS_KMS # or AZURE_KEY_VAULT
     AIG_KMS_KEY_ARN=arn:aws:kms:region:account:key/uuid
     AIG_SIGNING_ALGORITHM=ECDSA_SHA_256
     ```
3. **Verification:**
   * Confirm application startup initializes KMS client and passes health check without invoking `LocalKeyProvider`.

### 3.2 Database Administrator Action Plan (Schema Migration 020)
1. **Migration Package Verification:**
   * Source DDL: `docs/ai-guardian/proposed-migrations/020_ai_guardian_device_enrollment_registry.sql`.
   * Rollback DDL: `docs/ai-guardian/proposed-migrations/rollback/020_ai_guardian_device_enrollment_registry_rollback.sql`.
   * Rehearsal Evidence: Clean apply, rollback, and re-apply verified in `disposable_migration_rehearsal.sqlite`.
2. **Execution Steps:**
   * Create full authoritative database backup (`data/skanda.sqlite.bak`).
   * Apply migration 020 during scheduled maintenance window.
   * Verify table existence:
     ```sql
     SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'aig_%';
     ```
   * Confirm `SchemaPresenceGuard` transitions from HTTP 503 to active.

### 3.3 Network & Gateway Owner Action Plan (Routing & CORS)
1. **Domain & TLS Setup:**
   * Ensure `api.skanda.io` terminates TLS 1.3 with modern cipher suites (PFS, ECDHE-ECDSA).
2. **Reverse Proxy Configuration (Nginx / Cloudflare):**
   * Allow HTTP headers: `Authorization`, `DPoP`, `Content-Type`.
   * Expose headers: `DPoP-Nonce`.
   * Forward client IP to `X-Forwarded-For` for security audit logging.
3. **Rate Limiting:**
   * Configure rate limiting on `/api/v1/ai-guardian/device/enroll/begin`: maximum 10 requests per minute per IP to defend against brute-force attacks.

### 3.4 Platform Governance & CISO Action Plan (Activation Lock Dual-Custody)
1. **Evidence Collection:**
   * Security test suite results (23/23 tests passing).
   * Extension regression results (36/36 tests passing).
   * Cryptographic security review (`INC2_SECURITY_REVIEW.md`).
   * Privacy impact assessment (`INC2_PRIVACY_ASSESSMENT.md`).
2. **Dual-Custody Unlock Procedure:**
   * **Step 1 (Requester):** Security Administrator submits unlock request:
     ```typescript
     ActivationLockGuard.requestUnlock(adminScope, 'EXTERNAL_INTEGRATIONS', evidenceRefs);
     ```
   * **Step 2 (Approver):** CISO / Compliance Officer reviews evidence and approves:
     ```typescript
     ActivationLockGuard.approveUnlock(cisoScope, 'EXTERNAL_INTEGRATIONS', 'Approved for production activation');
     ```
   * **Segregation of Duties Enforcement:** Requester and Approver MUST be distinct actors. Same-actor approval is rejected by the system.

---

## 4. SIGN-OFF & HANDOVER READINESS

Increment 2 engineering is complete, self-contained, and protected by fail-closed architecture. All items requiring owner intervention are fully documented with reproducible execution paths.
