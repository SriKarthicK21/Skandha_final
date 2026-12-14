# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 3.1 OWNER ACTIONS REGISTER
## Formal Human Approvals, Key Ceremonies, Deployment Prerequisites, and Timing Classes

- **Directive Reference:** `SKANDA-AIG-EXT-INC3.1-001` (WS-14, Section 5)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 3.1 Security Assurance & Hardening
- **Execution Timestamp:** `2026-11-20T05:44:00.000Z`
- **Independence Level:** `SAME_SESSION_AGENT` (Adversarial re-verification by implementer's lineage)

---

## 1. Owner Actions Summary & Timing Classification

In accordance with Section 0.1, automated assistant reports and provisional defaults are **never approvals**.
All production key generation, database migration on persistent instances, capability unlocking, and enterprise deployment require explicit human authorization under the designated timing classes:

| Action ID | Operational Action Required | Timing Class | Responsible Role | Status |
|:---|:---|:---|:---|:---|
| **ACT-OWNER-01** | Offline Cryptographic Root Key Ceremony & Production Pinned Key Injection | `BEFORE_DEPLOYMENT` | Corporate Trust Officer / SecOps Lead | **NOT PERFORMED (Requires Auth)** |
| **ACT-OWNER-02** | Database Migrations 020 & 021 Application to Persistent Environments | `BEFORE_ACTIVATION` | Lead Database Architect | **NOT PERFORMED (Requires Auth)** |
| **ACT-OWNER-03** | Cloud PostgreSQL RLS & Schema Production Hardening | `BEFORE_DEPLOYMENT` | Cloud Infrastructure Architect | **NOT PERFORMED (Requires Auth)** |
| **ACT-OWNER-04** | Dual-Custody Activation Lock Authorization (`LIVE_TELEMETRY_INGESTION`, `POLICY_DISTRIBUTION_AND_SYNC`) | `BEFORE_ACTIVATION` | CISO / Enterprise Platform Lead | **NOT PERFORMED (Requires Auth)** |
| **ACT-OWNER-05** | Chrome Web Store / Google Workspace MDM Extension Publishing | `BEFORE_DEPLOYMENT` | Endpoint Management Administrator | **NOT PERFORMED (Requires Auth)** |
| **ACT-OWNER-06** | Legal & Data Protection Officer (DPO) Privacy Sign-Off on Class B/C Telemetry | `BEFORE_ACTIVATION` | Corporate DPO / Legal Counsel | **NOT PERFORMED (Requires Auth)** |

---

## 2. Detailed Action Specifications

### ACT-OWNER-01: Offline Cryptographic Root Key Ceremony
- **Timing:** `BEFORE_DEPLOYMENT`
- **Scope:** The development key fixture (`root-trust-key-v1`) currently pinned in `manifestManager.ts` must be replaced with the corporate offline root public key.
- **Protocol:**
  1. Generate ECDSA NIST P-256 root keypair inside an offline air-gapped Hardware Security Module (HSM) or FIPS 140-3 Level 3 enclave.
  2. Export the public key in standard JWK format.
  3. Replace `PINNED_ROOT_TRUST_KEY_JWK` in the production extension build config.
  4. Securely store root private key under dual-custody quorum access. Zero private key material may ever reach source repositories or CI/CD pipelines.

### ACT-OWNER-02: Persistent Database Migration Execution
- **Timing:** `BEFORE_ACTIVATION`
- **Scope:** Apply proposed migrations `020_ai_guardian_device_enrollment_registry.sql` and `021_ai_guardian_telemetry_policy_sync.sql` to staging/production databases.
- **Protocol:**
  1. Capture verified full database snapshot and test rollback script.
  2. Execute migration statements within an explicit transaction.
  3. Verify presence of all 10 tables and indexes across device, telemetry, and policy domains.

### ACT-OWNER-03: Cloud PostgreSQL RLS Policies
- **Timing:** `BEFORE_DEPLOYMENT`
- **Scope:** In local development, database operations run on SQLite. When deploying to cloud PostgreSQL:
  1. Author and verify `CREATE POLICY ... ON aig_telemetry_events FOR ALL USING (tenant_id = current_setting('app.current_tenant_id'))`.
  2. Author and verify RLS policies on `aig_policy_packages` and `aig_device_registry`.

### ACT-OWNER-04: Dual-Custody Activation Lock Authorization
- **Timing:** `BEFORE_ACTIVATION`
- **Scope:** Unlock capabilities `LIVE_TELEMETRY_INGESTION` and `POLICY_DISTRIBUTION_AND_SYNC`.
- **Protocol:**
  1. Requester submits unlock request with prerequisite gate evidence (Gate 1B sign-off).
  2. Distinct Approver reviews ledger and authorizes unlock via dual-custody transaction.
  3. Neither the tenant admin nor the policy author may self-authorize capability unlock.
