# SKANDA ADAPTIVE TENANT ONBOARDING — Entity Reuse Matrix

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| Document ID | `SKD-ONB-REUSE-001` |
| Governing Directive | `docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md` (Section 2 & Section 6) |
| Author | Principal Enterprise SaaS Architect, Senior GRC Domain Architect |
| Status | **AUTHORITATIVE REUSE BASELINE — ZERO CAPABILITY DUPLICATION** |

---

## 1. Principles of Entity Reuse & Data Sovereignty

To strictly enforce Master Principle 2 ("One Owner Per Capability"), this matrix maps all 18 enterprise entities involved in tenant onboarding to their canonical owners across the SKANDA platform, UCME-1E, and Navigator.

* **Rule 1 (Zero Duplication):** Tenant Onboarding shall never create duplicate tables for capabilities owned by UCME-1E (e.g., question bank, framework requirements) or core platform services (e.g., users, controls, audit ledger).
* **Rule 2 (Tenant Isolation Invariant):** All tables store a non-nullable `tenant_id` column. Queries must include `WHERE tenant_id = ?` derived exclusively from verified JWT context.
* **Rule 3 (Additive Evolution):** Tables introduced by this programme (`onb_*`) are purely additive and do not alter existing platform tables or legacy columns.

---

## 2. Comprehensive 18-Entity Reuse & Schema Mapping Register

| Entity # | Entity Concept | Owning Subsystem | Canonical Table Name | ONB Interaction Pattern | Rationale & Reuse Invariant |
|---|---|---|---|---|---|
| **1** | **Organization Profile** | Tenant Onboarding | `onb_org_profiles` (links to `tenants`) | **OWNS & PERSISTS** | Captures self-reported company details (legal name, registration, sector, HQ, contact). Synchronizes to core `tenants` and `tenant_company` upon formal activation. |
| **2** | **Onboarding Session** | Tenant Onboarding | `onb_sessions` | **OWNS & PERSISTS** | Tracks session lifecycle (`DRAFT` $\rightarrow$ `ACTIVE`), current stage (1..10), progress percentage, and `row_version` optimistic locking. Survives restarts. |
| **3** | **Questionnaire Responses** | Tenant Onboarding | `onb_responses` | **OWNS & PERSISTS** | Stores tenant answers keyed by `question_id`. Upon completion, snapshots are exported to UCME-1E for statutory gap analysis. |
| **4** | **Governed Question Bank** | UCME-1E | `cm_question_bank` | **READ-ONLY CONSUMER** | Defined in `UCME_1E_QUESTIONNAIRE_ENGINE.md`. ONB renders questions directly from this governed bank; never creates a competing question store. |
| **5** | **Frameworks & Versions** | UCME-1E / Platform | `cm_frameworks`, `cm_framework_versions` | **READ-ONLY CONSUMER** | Master statutory framework catalog (ISO 27001:2022, SOC 2, DPDP, etc.). ONB queries active framework versions for user selection. |
| **6** | **Requirements & Controls** | Platform / UCME-1E | `controls`, `cm_requirements` | **TARGET FOR ACTIVATION** | Canonical compliance controls. ONB provisioning seeds default control baselines into `controls` based on approved framework selections. |
| **7** | **Statutory Applicability** | UCME-1E | `cm_applicability_decisions` | **TARGET EMISSION** | Applicability proposals generated during onboarding are recorded as `PENDING_REVIEW` in UCME-1E; never approved automatically by AI or rules. |
| **8** | **Business Activities & Processes** | Platform GRC | `business_processes`, `cm_business_activities` | **TARGET EMISSION** | Business processes declared in Stage 6 (e.g., PROC-001) are provisioned directly into canonical `business_processes`. |
| **9** | **Applications & Cloud Systems** | Platform GRC | `applications`, `assets` | **TARGET EMISSION** | Software systems declared in Stage 4 (e.g., AWS, GitHub, Salesforce) are inserted into platform `applications` with `is_discovered = true`. |
| **10** | **Data Assets & PII Categories** | Platform GRC | `data_assets` | **TARGET EMISSION** | Data classifications declared in Stage 5 (e.g., customer PII, financial data) are committed to canonical `data_assets`. |
| **11** | **Vendors & Third Parties** | Platform TPRM | `vendors` | **TARGET EMISSION** | Critical suppliers declared in Stage 4 are created in `vendors` with initial status `ONBOARDING`. |
| **12** | **Sites & Physical Facilities** | Platform GRC | `sites` | **TARGET EMISSION** | Corporate HQ and data center sites declared in Stage 1/4 are registered in canonical `sites`. |
| **13** | **Workforce & User Accounts** | Core Identity | `users`, `user_roles` | **INTEGRATES VIA AUTH** | Initial admin user is linked via `AuthSessionService`. Team invitations generate tokens that eventually provision records in `users`. |
| **14** | **Compliance Scope Statement** | Tenant Onboarding | `onb_scope_statements` | **OWNS & EMITS** | Stores draft boundary statements. Upon formal human sign-off (`CLIENT_APPROVED`), locks immutable text and emits to canonical audit ledger. |
| **15** | **Provisioning Jobs Ledger** | Tenant Onboarding | `onb_provisioning_jobs` | **OWNS & PERSISTS** | Dedicated ledger guaranteeing idempotency. Records client `idempotency_key`, execution state (`QUEUED` $\rightarrow$ `SUCCEEDED`), and error traces. |
| **16** | **Module Activation Registry** | Tenant Onboarding | `tenant_module_activations` | **OWNS & PERSISTS** | Maps which licensed GRC modules are activated for sidebar display vs. relegated to "More modules", strictly decoupled from billing entitlements. |
| **17** | **Document Intake & Quarantine** | Tenant Onboarding (ONB-3B) | `onb_intake_documents` | **OWNS (QUARANTINE ONLY)** | Tracks files uploaded during onboarding. Isolated in quarantine volume; never moved to platform `evidence` table until verified clean. |
| **18** | **Audit Trail & Event Ledger** | Platform Core | `durable_audit_log`, `cm_audit_log` | **WRITES TO CANONICAL** | All onboarding events (stage completion, answer autosave, scope approval, provisioning) write directly to the platform SHA-256 chained audit ledger. |

---

## 3. Data Flow and Boundary Enforcement

```
[Customer Onboarding Wizard (ONB-3)]
         │
         ├── 1. Read Governed Questions ──────► [cm_question_bank (UCME-1E)]
         │
         ├── 2. Save Draft Progress ──────────► [onb_sessions, onb_responses (ONB-2)]
         │
         ├── 3. Upload Policy / Cert (ONB-3B) ─► [onb_intake_documents & Quarantine Volume]
         │
         ├── 4. Approve Scope Statement ──────► [onb_scope_statements (ONB-3)]
         │
         ▼
[Provisioning Engine (ONB-2) with Idempotency-Key]
         │
         ├── 5. Verify Billing Entitlement ───► [BillingEntitlementsService]
         │
         ├── 6. Transactional UnitOfWork ─────► [tenants, business_processes, applications, controls]
         │
         └── 7. Commit Cryptographic Audit ───► [durable_audit_log (Platform Core)]
```

### Boundary Verification Summary
* **No Redundant Question Bank:** ONB creates 0 question tables; all diagnostic content is sourced from `cm_question_bank`.
* **No Redundant Evidence Vault:** Uploads stay quarantined in `onb_intake_documents`; unverified uploads never enter `evidence`.
* **No Redundant User Registry:** Invitations feed canonical `users` table via `userManagementRoutes.ts`.
