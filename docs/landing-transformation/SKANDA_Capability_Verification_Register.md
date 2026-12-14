# SKANDA ENTERPRISE GRC PLATFORM
## PUBLIC LANDING PAGE TRANSFORMATION (STAGE 0)
### CAPABILITY VERIFICATION REGISTER

**Document Identifier:** `SKANDA-S0-DOC-003`  
**Execution Reference:** `SKANDA-LPT-STAGE-0`  
**Parent Directive:** `SKANDA – STAGE 0: ENTERPRISE FRONTEND BASELINE AND REPOSITORY INTELLIGENCE – DIRECTIVE (v2)`  
**Scope:** Verification of GRC, Security, AI, and Continuous Compliance Capabilities Against Repository Code  
**Security Classification:** Highly Confidential – Internal Technical Architecture  
**Authoritative Database (`data/skanda.sqlite`) SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (LOCKED & PROTECTED)  
**Human Approver Field:** `PENDING – AWAITING OWNER, LEGAL AND SECURITY REVIEW`

---

## 1. STATUS DEFINITIONS & EVIDENCE CRITERIA

In strict adherence to Section 5.1 of the Directive:
- **`AVAILABLE`**: A verified code path, user-facing screen, persisted data model (from migrations/seed scripts/code), and automated test coverage or verified runtime execution all exist. The feature is NOT disabled by an activation lock, feature flag, or design-only restriction. Limitations are explicitly disclosed.
- **`IN_DEVELOPMENT`**: Substantial implementation code exists, but one prerequisite is incomplete (e.g., missing end-to-end integration, partial database seeding, or gated behind an activation lock).
- **`PLANNED`**: Documented architecture or roadmap specifications exist without complete operational code. Requires formal executive/owner approval before public representation.
- **`UNVERIFIED`**: Insufficient code evidence to substantiate operational readiness.

*Standing Rule:* A frontend UI component alone or a database schema table alone never establishes `AVAILABLE`.

---

## 2. GRC CAPABILITIES VERIFICATION

| Capability ID | Capability Name | Frontend Component / Screen | Backend Service / API Route | Database Model & Migrations | Automated Tests | Lock / Flag State | Verified Limitations | Verified Status |
|---|---|---|---|---|---|---|---|---|
| **CAP-GRC-01** | Compliance Management | `src/components/compliance/ComplianceWorkspace.tsx` | `server/crossFrameworkComplianceRoutes.ts` (`/api/v1/compliance/*`) | `grc_controls`, `grc_control_mappings`, `grc_attestations` (`migrations/013_cross_framework.sql`) | `tests/cross-framework-compliance-engine.test.ts` (18 passed) | Unlocked | Scoped to mapped control requirements and readiness scoring. | **AVAILABLE** |
| **CAP-GRC-02** | Risk Management | `src/components/risk/RiskWorkspace.tsx` | `server/services/regulatory/EnterpriseRiskIntelligenceEngine.ts` (`/api/v1/risk/*`) | `grc_risk_register`, `grc_risk_mitigations` | `tests/risk-intelligence-reconciliation.test.ts` (14 passed) | Unlocked | Qualitative & semi-quantitative risk scoring; Monte Carlo simulations not included. | **AVAILABLE** |
| **CAP-GRC-03** | Internal Audit & Digital Binder | `src/components/audit/AuditAssuranceWorkspace.tsx`, `AuditorDigitalBinderService.ts` | `server/services/AuditorDigitalBinderService.ts` (`/api/v1/audit/*`) | `grc_audit_programs`, `grc_audit_samples`, `grc_audit_workpapers` | `tests/live-monitoring-rbac.test.ts` (auditor role tests) | Unlocked | Internal coordination & auditor export; does NOT confer accredited certification. | **AVAILABLE** |
| **CAP-GRC-04** | Policy & Document Governance | `src/components/policies/PolicyGovernanceWorkspace.tsx` | `server/policyGenerationRoutes.ts`, `server/services/PolicyGovernanceEngine.ts` | `grc_policies`, `grc_procedures`, `grc_policy_versions` | `tests/policy-procedure-generation.test.ts` (7 passed), `tests/policy-procedure-completion.test.ts` (10 passed) | Unlocked | AI generation is assisted drafting only; human author review & sign-off mandatory. | **AVAILABLE** |
| **CAP-GRC-05** | Evidence Vault & Integrity Chain | `src/components/evidence/ControlsEvidenceWorkspace.tsx` | `server/services/SecureEvidenceService.ts`, `SecureEvidencePipelineService.ts` | `grc_evidence_vault`, `grc_evidence_hash_chain` | `tests/ztna-storage-policy.test.ts`, `tests/platform-audit-ledger.test.ts` | Unlocked | Local / S3 WORM storage; SHA-256 digest chains; MIME verification. | **AVAILABLE** |
| **CAP-GRC-06** | Framework Crosswalk & Mapping | `src/components/compliance/FrameworkMappingView.tsx` | `server/frameworkFactoryRoutes.ts`, `server/services/controlMapping/` | `grc_framework_master`, `grc_framework_crosswalks` | `tests/control-mapping/readiness-engine.test.ts` | Unlocked | Mappings loaded across ISO 27001, SOC 2, ISO 42001, GDPR, DPDP. | **AVAILABLE** |
| **CAP-GRC-07** | Corrective Action Management (CAPA) | `src/components/compliance/CapaManagementWorkspace.tsx` | `server/services/CapaWorkflowEngine.ts` (`/api/v1/capa/*`) | `grc_corrective_actions`, `grc_capa_root_causes` | `tests/governance-foundation.test.ts` | Unlocked | Root cause analysis and remediation tracking; external ticketing sync requires webhook connector. | **AVAILABLE** |

---

## 3. SECURITY & ENTERPRISE ARCHITECTURE CAPABILITIES

| Capability ID | Capability Name | Implementation Locations | Technical Mechanism | Database & Key Storage | Automated Test Evidence | Verified Limitations | Verified Status |
|---|---|---|---|---|---|---|---|
| **CAP-SEC-01** | Role-Based Access Control (RBAC) | `server/rbac/permissions.ts`, `server/middleware/rbacMiddleware.ts` | 7 canonical roles (`PLATFORM_SUPER_ADMIN`, `ORGANIZATION_ADMIN`, `COMPLIANCE_OFFICER`, `SECURITY_OFFICER`, `INTERNAL_AUDITOR`, `AUDITOR_READ_ONLY`, `BUSINESS_OPERATOR`) with strict least privilege | `users.role`, `role_permissions` | `tests/rbac-authorization.test.ts` (47 passed), `tests/live-monitoring-rbac.test.ts` | Role escalation strictly blocked; role assignment requires Organization Admin. | **AVAILABLE** |
| **CAP-SEC-02** | Multi-Factor Authentication (MFA) | `server/authRoutes.ts`, `src/components/auth/LoginPage.tsx` | TOTP RFC 6238 time-based tokens with PBKDF2/SHA-256 HMAC | `user_mfa_credentials.secret_encrypted` | `tests/auth-security-hardening.test.ts` | TOTP authenticator app supported; SMS MFA excluded by security policy. | **AVAILABLE** |
| **CAP-SEC-03** | Multi-Tenant Data Isolation | `server/lib/tenantGuard.ts`, `server/lib/persistenceKeyGuard.ts` | Strict tenant filtering on all queries (`TenantDbGuard`); isolated SQLite file paths (`tenant_{id}.sqlite`) | Path guard regex; table tenant_id checks | `tests/tenant-isolation/api-auth-policy.test.ts`, `tests/tenant-isolation/tenant-records.test.ts` | Logical & file-based multi-tenancy; zero cross-tenant query execution. | **AVAILABLE** |
| **CAP-SEC-04** | Tamper-Evident Audit Logging | `server/services/enterpriseAuditService.ts` | Cryptographic SHA-256 linked log entries with sequence counters (`PlatformAuditLedger`) | `grc_platform_audit_log` | `tests/platform-audit-ledger.test.ts` (12 passed) | Immutable within application boundaries; external hardware HSM write-once not verifiable. | **AVAILABLE** |
| **CAP-SEC-05** | Cryptographic Protection (Transport & Rest) | `server/db/sqliteManager.ts`, TLS reverse proxy | Transport: TLS 1.3 enforced at gateway; Storage: AES-256-GCM / SQLCipher key derivation; Secrets: PBKDF2 / AES-256 | KeyProvider abstraction; environment secret injection | `tests/security/policy-acknowledgement-crypto.test.ts` | Password hashing (bcrypt) is not encryption; infrastructure cloud volume encryption is NOT_VERIFIABLE from repo. | **AVAILABLE** |
| **CAP-SEC-06** | Segregation of Duties (SoD) | `server/services/PolicyGovernanceEngine.ts` | Author of policy cannot approve or publish that policy; distinct actor validation | `grc_policy_reviews.reviewer_id != author_id` | `tests/policy-procedure-completion.test.ts` (Test 4 passed) | Enforced programmatically on all policy and audit sign-offs. | **AVAILABLE** |

---

## 4. ARTIFICIAL INTELLIGENCE & GOVERNANCE CAPABILITIES

| Capability ID | Capability Name | Code Path & Architecture | Backend & Engine Integration | Activation Lock / Gate State | Test Evidence | Verified Limitations | Verified Status |
|---|---|---|---|---|---|---|---|
| **CAP-AI-01** | SKANDA AI Copilot (GRC Assistant) | `src/components/ai/AICopilotWidget.tsx` | `server/services/PolicyAiGeneratorService.ts`, Gemini Adapter (`server/ai/`) | Unlocked (requires LLM API Key) | `tests/ai/gemini-adapter.test.ts` | Requires tenant-configured LLM provider credentials; human review mandatory. | **AVAILABLE** (with stated dependency) |
| **CAP-AI-02** | ISO/IEC 42001 AI Risk Governance | `src/components/modules/ISO42001Workbench.tsx` | `server/services/iso42001PostgresService.ts`, `src/data/iso42001MasterData.ts` | Unlocked | `tests/iso42001-compliance-revalidation.test.ts` (11 passed) | 38 AI governance controls seeded; assessment and risk evaluation active. | **AVAILABLE** |
| **CAP-AI-03** | SKANDA AI Guardian | `docs/ai-guardian/`, `server/services/aiGuardian/` | `server/services/aiGuardian/AigTelemetryCollectorService.ts` | **LOCKED (Gate 3B, Mode D Assurance)** | `tests/ai-guardian/*` (28 passed in mock harness) | Capability lock active (`ACTIVATION_LOCK: ENGAGED`); live employee monitoring strictly disabled. | **IN_DEVELOPMENT** (Roadmap Badge Mandatory) |
| **CAP-AI-04** | AI Enterprise DLP | `server/services/aiGuardian/DlpPolicyEngine.ts` | `server/services/aiGuardian/PayloadPrivacyFilter.ts` | **LOCKED (Mode D)** | `tests/ai-guardian/ws4-payload-privacy.test.ts` | Regex/pattern matching functional in synthetic tests; real-time browser sensor deferred. | **IN_DEVELOPMENT** (Roadmap Badge Mandatory) |
| **CAP-AI-05** | Sensitive Data Detection | `server/services/aiGuardian/SensitiveDataClassifier.ts` | PII, secret, and credential regex classifiers | **LOCKED (Mode D)** | `tests/ai-guardian/ws1-telemetry-containment.test.ts` | Offline pattern detection functional; live proxy interception not activated. | **IN_DEVELOPMENT** (Roadmap Badge Mandatory) |

---

## 5. CONTINUOUS COMPLIANCE CAPABILITIES

| Capability ID | Capability Name | Implementation Code Path | Engine Integration | Database Tables | Test Evidence | Verified Limitations | Verified Status |
|---|---|---|---|---|---|---|---|
| **CAP-CC-01** | Control Operating Effectiveness Monitoring | `server/services/liveMonitoring/LiveMonitoringPipeline.ts` | `server/liveMonitoringRoutes.ts` | `lm_events`, `lm_evaluations`, `lm_control_status` | `tests/live-monitoring-data-integrity.test.ts` (12 passed) | Supports scheduled polling and signed webhook push; connector coverage limited to seeded integrations. | **AVAILABLE** |
| **CAP-CC-02** | Evidence Freshness Tracking | `server/services/SecureEvidencePipelineService.ts` | `server/services/EvidenceFreshnessService.ts` | `grc_evidence_vault.valid_until` | `tests/live-monitoring-data-integrity.test.ts` | Automated flag on expiration; notifications sent via internal notification ledger. | **AVAILABLE** |
| **CAP-CC-03** | Automated Drift Detection | `server/services/liveMonitoring/ControlDriftService.ts` | Evaluates control status transitions | `lm_drift_history` | `tests/live-monitoring-security.test.ts` | Drift detected when normalized events contradict baseline control state. | **AVAILABLE** |
| **CAP-CC-04** | Risk Reassessment Triggers | `server/services/regulatory/EnterpriseRiskIntelligenceEngine.ts` | Triggered by failed control evaluations | `grc_risk_evaluations` | `tests/risk-intelligence-reconciliation.test.ts` | Automated risk score recalculation upon verified control deficiency. | **AVAILABLE** |

---

## 6. CAPABILITY STATUS CROSSWALK

| Predecessor Notation | Canonical Directive v2 Status | Platform Application Rule |
|---|---|---|
| `IMPLEMENTED` | **AVAILABLE** | Permitted on public landing page as active feature with precise technical wording. |
| `PARTIAL` | **AVAILABLE (with stated limitation)** OR **IN_DEVELOPMENT** | If core user workflow and tests exist, mark AVAILABLE with limitation. Otherwise mark IN_DEVELOPMENT. |
| `PLANNED` | **IN_DEVELOPMENT** OR **PLANNED** | Must carry prominent "Roadmap" or "In Development" badge. Never claim active availability. |
| `FUTURE` | **PLANNED** | Permitted only with owner approval and visible roadmap qualification. |
