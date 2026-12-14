# SKANDA ADAPTIVE TENANT ONBOARDING — Domain Model Specification (v2)

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| Phase | `ONB-2` Implementation (Domain Model, State Machines, Idempotent Saga) |
| Document ID | `SKD-ONB-DOMAIN-001` |
| Governing Directive | `docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md` & `ONB_2_PHASE_DIRECTIVE.md` (Section 3.1) |
| Author | Principal Enterprise SaaS Architect, Senior GRC Domain Architect |
| Status | **AUTHORITATIVE DOMAIN ARCHITECTURE & IMPLEMENTATION REGISTER** |

---

## 1. Domain Architecture & Bounded Contexts

The tenant onboarding system is architected into three distinct Bounded Contexts adhering to Domain-Driven Design (DDD):

```
┌────────────────────────────────────────────────────────────────────────┐
│                        SKANDA GRC CORE SYSTEM                          │
├────────────────────────┬───────────────────────┬───────────────────────┤
│ TenantOnboardingContext│ ProvisioningContext   │ TenantEntitlementCtx  │
│                        │                       │                       │
│  [OnboardingSession]   │  [ProvisioningJob]    │ [ModuleActivation]    │
│    (Aggregate Root)    │    (Aggregate Root)   │                       │
│         │              │          │            │          │            │
│         ├── OrgProfile │          └── JobStep  │          └── SaaSTier │
│         ├── ProfileVer │                       │                       │
│         ├── Response   │                       │                       │
│         └── IntakeDoc  │                       │                       │
└─────────┬──────────────┴──────────┬────────────┴──────────┬────────────┘
          │ (Audit Transaction)     │ (Audit Transaction)   │
          ▼                         ▼                       ▼
┌────────────────────────────────────────────────────────────────────────┐
│                       Durable Platform Audit Ledger                    │
│           (platform_audit_ledger: hash-chained SHA-256)                │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Implemented Domain Entities & Value Objects

### 2.1 Aggregate Root: `OnboardingSession`
* **File:** `server/services/onboarding/types.ts`
* **Identifier:** `id: string` (e.g. `onb-sess-...`)
* **State Machine:** `OnboardingSessionStatus` (`NOT_STARTED`, `IN_PROGRESS`, `ASSESSMENT_PENDING`, `REVIEW_REQUIRED`, `APPROVAL_PENDING`, `APPROVED`, `EXPIRED`, `ABANDONED`).
* **Optimistic Concurrency:** `rowVersion: number` strictly incremented on mutation. Stale version throws `OptimisticLockError`.
* **Tenant Isolation:** Enforces `tenantId` match across all queries and commands.

### 2.2 Entity: `OrganizationProfile`
* **File:** `server/services/onboarding/types.ts`
* **Attributes:** `id`, `sessionId`, `tenantId`, `legalName`, `tradingName`, `registrationNumber`, `industrySector`, `countryCode` (ISO 3166-1 alpha-2), `regionCode`, `addressLine1`, `city`, `postalCode`, `websiteUrl`, `employeeCountTier`, `exactEmployeeCount`, `primaryContactName`, `primaryContactEmail`, `primaryContactPhone`, `cisoName`, `cisoEmail`, `dpoName`, `dpoEmail`.
* **Invariants:** Industries and countries stored as governed codes (`DEC-08`), never hardcoded free text.

### 2.3 Entity: `ProfileVersion` (Immutable Snapshots)
* **File:** `server/services/onboarding/types.ts`
* **Attributes:** `id`, `sessionId`, `tenantId`, `versionNumber`, `profileSnapshotJson`, `diffFromPreviousJson`, `approvalBasis`, `approvedByEmail`, `approvedAt`.
* **Invariants:**
  * **Strict Immutability:** Once written to `onb_profile_versions`, records are permanent and append-only.
  * **Approval Basis Label (`DEC-06`):** Explicitly stores `"single-person approval, no independent review"` or `"independent review"`.
  * **Change Diff:** Persists delta of changed fields from previous version.

### 2.4 Entity: `QuestionnaireResponse`
* **File:** `server/services/onboarding/types.ts`
* **Attributes:** `id`, `sessionId`, `tenantId`, `stageNumber`, `questionId`, `answerType`, `responseValueJson`, `isUnknown: boolean`, `isNotApplicable: boolean`, `provenanceSource: 'USER_INPUT' | 'ADAPTED_UCME'`, `actorEmail`, `actorRole`, `rowVersion`.
* **Invariants:** Supports explicit `UNKNOWN` and `NOT_APPLICABLE` without boolean coercion (`DEC-02`).

### 2.5 Aggregate Root: `ProvisioningJob`
* **File:** `server/services/onboarding/types.ts`
* **Identifier:** `id: string` (e.g. `job-...`)
* **Key:** `idempotencyKey: string` (client UUID or natural key `onb-prov-{tenantId}-{frameworkCode}-{sessionId}`).
* **State Machine:** `ProvisioningJobStatus` (`PENDING`, `PROVISIONING`, `COMPLETED`, `FAILED`, `COMPENSATING`).
* **Saga Orchestrator:** `ProvisioningSaga.ts` executing 5 sequential, resumable steps with pre-step persisted state.

### 2.6 Entity: `ModuleActivation`
* **File:** `server/services/onboarding/types.ts`
* **Attributes:** `id`, `tenantId`, `moduleId`, `isActivated: boolean`, `navPlacement: 'SIDEBAR' | 'EXPLORE_MORE'`.
* **Invariants:** UI navigation placement decoupled from server-side entitlement checks (`DEC-11`).

---

## 3. Entitlement Port Architecture

* **File:** `server/services/onboarding/EntitlementPort.ts`
* **Role:** Read-only server-side verification port enforcing framework and module eligibility.
* **Tier Rules:**
  * `STARTER` (`FREE`): Baseline framework (`ISO27001`), core risk & controls modules.
  * `GROWTH` (`PRO`): Standard frameworks (`ISO27001`, `SOC2`, `GDPR`, `HIPAA`, `NIST_CSF`), policies & vendor risk modules.
  * `ENTERPRISE`: All frameworks (`ISO42001`, `MAS`, `PCI_DSS`), advanced crosswalks, AI assist, and executive analytics.
* **Zero Database Side-Effects:** Decoupled from premature database loading; pure query interface.

---

## 4. Concurrency, Atomicity & Audit Guarantees

1. **Optimistic Locking:** Stale version updates in `SqliteOnboardingRepository` fail immediately, throwing `OptimisticLockError`.
2. **Atomic In-Transaction Audit:** Every state mutation inserts into `platform_audit_ledger` inside the exact same SQLite transaction. If an error occurs, SQLite rolls back both the entity change and the audit row.
3. **Fail-Closed Security:** Cross-tenant reads return `null` (not-found semantics); cross-tenant mutations throw descriptive tenant isolation errors.
