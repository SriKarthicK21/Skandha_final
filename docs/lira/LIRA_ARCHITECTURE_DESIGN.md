# LIRA — Architecture Design

| Field | Value |
|---|---|
| Document | LIRA-0 deliverable 2 of 10 |
| Version / date | 1.1 · 2026-11-17 |
| Status | **Proposed.** No code, schema or migration is created by this document. |
| Depends on | `LIRA_CURRENT_STATE_ASSESSMENT.md` (what exists), `ENTITY_REUSE_MATRIX.md` (what is created), `DECISION_REQUEST_PACK.md` (what awaits your decision) |
| Architectural style | Modular monolith inside the existing Express/React application. Clean Architecture boundaries; DDD aggregates; API-first; no new microservice without an ADR |

## 1. Design drivers and constraints

| # | Driver | Architectural consequence |
|---|---|---|
| D1 | Legal truth must be traceable to an official source | Regulatory content is **global reference data with provenance**, never tenant data; every citation resolves to a stored version + provision |
| D2 | Laws change and commence in stages | Point-in-time versioning with `valid_from`/`valid_to`; provision-level commencement; as-of queries; historical determinations pin the version they used |
| D3 | Confidentiality exceeds ordinary GRC data | Matter as the unit of access; classification; break-glass; privileged material blocked from external models by default |
| D4 | AI assists, humans decide | AI output is a proposal with provenance; approval transitions are human-only and server-enforced; no write-capable tools for the model |
| D5 | Reuse, never fork | Obligations live in the existing requirement library; mapping goes through the governed engine; risk in ERM; evidence in the vault; audit in the ledger |
| D6 | Tenant isolation is absolute | Global/tenant separation at schema, role, query, index and cache layers; RLS as defence-in-depth where available |
| D7 | The platform foundation is incomplete | LIRA is built behind explicit prerequisite gates and an environment regime marker (`SYNTHETIC_ONLY`) |

## 2. System context

```mermaid
flowchart LR
  subgraph Users
    BU[Business user]
    CO[Compliance / risk professional]
    LA[Legal advisor]
    MG[Management approver]
    EC[External counsel, time-boxed]
    CA[SKANDA content administrator]
    QR[Qualified library reviewer]
  end

  subgraph LIRA["LIRA capability (inside the SKANDA application)"]
    LIB[Regulatory library & provenance]
    OBL[Obligation registry]
    APP[Applicability engine]
    REV[Legal review & approval]
    COP[Legal Copilot]
    DOC[Document intelligence]
    CHG[Regulatory change mgmt]
    RSK[Legal risk integration]
    MAP[Governed mapping]
    DASH[Legal compliance dashboard]
  end

  subgraph Platform["Existing platform services"]
    ID[Identity & RBAC]
    WF[Workflow / approvals]
    AUD[Audit ledger]
    EVD[Evidence vault]
    ERM[Enterprise risk engine]
    ONB[Onboarding & questionnaire]
    NOT[Notification outbox]
    ENT[Entitlements]
    AI[AI provider adapter]
  end

  subgraph Global["Global reference data (read-only to tenants)"]
    SRC[(Source registry + terms)]
    REG[(Regulations, versions, provisions, commencement)]
    RUL[(Applicability rule sets)]
    GLB[(Requirement library cm_requirements)]
  end

  subgraph Tenant["Tenant data (isolated)"]
    TAPP[(Applicability determinations)]
    TMAT[(Matters, documents, versions, findings)]
    TRSK[(Risks + legal profile)]
    TRVW[(Legal reviews & approvals)]
    TCOP[(Conversations & retrieval logs)]
    TCHG[(Impact assessments)]
  end

  CA --> LIB
  QR --> LIB
  BU --> DASH
  BU --> COP
  CO --> APP
  CO --> RSK
  LA --> REV
  MG --> REV
  EC --> REV
  LIB --> SRC
  LIB --> REG
  APP --> RUL
  OBL --> GLB
  APP --> TAPP
  DOC --> TMAT
  COP --> TCOP
  COP --> REG
  CHG --> REG
  CHG --> TCHG
  RSK --> TRSK
  MAP --> GLB
  MAP --> ERM
  REV --> TRVW
  REV --> AUD
  DASH --> TAPP
  DASH --> TRSK
  DASH --> TRVW
  Platform --> LIRA
  Tenant --> LIRA
```

**Boundary rule.** The global knowledge base and tenant legal data meet only inside a server-side retrieval/validation service that applies a tenant filter *before* the model sees anything. There is no client path from tenant data to global data and no model path from one tenant to another.

## 3. Layering

```
Presentation (React, existing design system)
  └─ thin containers; no legal calculation; no status derivation
API (Express routers, /api/v1 + existing dual mount)
  └─ authn · authz · entitlement · validation · idempotency · audit · correlation
Application services (use cases)
  ├─ RegulatoryLibraryService      (global writes: content admin only)
  ├─ ApplicabilityService          (rule evaluation, determination lifecycle)
  ├─ LegalReviewService            (state machine, SoD, credentials)
  ├─ CopilotService                (pipeline orchestration + guardrails)
  ├─ DocumentIntelligenceService   (job orchestration + findings)
  ├─ ChangeManagementService       (quarantine → impact → proposal)
  ├─ LegalRiskService              (propose → human accept → ERM)
  └─ LegalDashboardService         (metric computation from records)
Domain
  ├─ regulatory: Instrument, Version, Provision, Commencement, AuthorityClass
  ├─ obligation: Obligation, ApplicabilityCondition, EvidenceRequirement
  ├─ applicability: RuleSet, Determination, MissingInput
  ├─ review: Review, Transition, Credential, Opinion
  ├─ risk: LegalRiskProfile
  ├─ document: Document, Version, Finding
  └─ copilot: Citation, QuoteMatch, ConfidenceBand
Infrastructure
  ├─ repositories (tenant-scoped; global read-only role)
  ├─ retrieval index (verified KB; tenant-partitioned)
  ├─ AI adapter (provider-agnostic)
  ├─ object storage (documents, exports)
  ├─ job runner (async analysis)
  └─ audit / outbox
```

**Dependency rule.** Domain has no I/O. Application services depend on repository interfaces. Presentation never imports domain calculation; it reads computed results. The existing pattern of server code importing `src/` is not extended by LIRA.

## 4. Data architecture

### 4.1 Two physical realms, one database

| Realm | Tables | Write role | Read access | RLS |
|---|---|---|---|---|
| **Global reference** | `cm_frameworks`, `cm_framework_versions`, `cm_requirements`, `cm_content_provenance`, `lira_regulatory_authorities`, `lira_regulatory_sources`, `lira_source_terms`, `lira_regulation_profile`, `lira_obligation_profile`, `lira_provision_commencement`, `lira_regulatory_changes`, `lira_applicability_rule_sets`, `lira_applicability_rules` | Platform content role (`skanda_platform_content`) | Every authenticated session, read-only | No tenant predicate; **no tenant data may exist here** |
| **Tenant** | `cm_requirement_mappings`, `cm_mapping_reviews`, `cm_applicability_decisions`, `lira_legal_assessments`, `lira_legal_matters`, `lira_matter_members`, `lira_legal_documents`, `lira_legal_document_versions`, `lira_legal_document_findings`, `lira_legal_reviews`, `lira_reviewer_credentials`, `lira_legal_opinions`, `lira_legal_risk_profile`, `lira_regulatory_impact_assessments`, `lira_copilot_conversations`, `lira_copilot_messages`, `lira_copilot_retrieval_logs`, `lira_notification_intents` | `skanda_app` (runtime, non-owner) | Only rows where `tenant_id = current_setting('app.current_tenant_id')` | `ENABLE` + `FORCE` |

Schema is created through additive migrations (next free number after the A-6 additions; proposed `015_lira_foundations.sql` for LIRA-1 with a matching rollback). No existing table, column, constraint or policy is altered without a separate, approved migration.

### 4.2 The five orthogonal status dimensions (never one column)

| Dimension | Scope | Values | Stored in |
|---|---|---|---|
| Content verification | Global | `EXTRACTED` → `SOURCE_VERIFIED` → `LEGALLY_REVIEWED`; terminal `SUPERSEDED` | `lira_regulation_profile.verification_layer`, `lira_obligation_profile.review_state` |
| Applicability determination | Tenant, per obligation/provision | `PENDING_ASSESSMENT` / `APPLICABLE` / `CONDITIONALLY_APPLICABLE` / `NOT_APPLICABLE` / `REQUIRES_LEGAL_REVIEW` + approval state | `cm_applicability_decisions` (extended) + `lira_applicability_rationale` |
| Implementation | Tenant | `NOT_STARTED` / `IN_PROGRESS` / `IMPLEMENTED` / `UNDER_REMEDIATION` | `cm_implementation_links` (extended for legal) |
| Evidence | Tenant, per link | `NOT_ASSESSED` / `INSUFFICIENT` / `PARTIALLY_SUFFICIENT` / `SUFFICIENT` | `evidence_links` + obligation link record |
| Review cadence | Tenant/global | `CURRENT` / `DUE` / `OVERDUE` | computed from `next_review_at`; never stored as truth |

A reader that needs "the status" gets a **projection** with all four plus cadence, each labelled, never a merged enum.

### 4.3 Point-in-time and commencement model

```mermaid
erDiagram
  LIRA_REGULATORY_AUTHORITIES ||--o{ LIRA_REGULATORY_SOURCES : publishes
  LIRA_REGULATORY_SOURCES ||--o{ LIRA_SOURCE_TERMS : governed_by
  CM_FRAMEWORKS ||--o{ CM_FRAMEWORK_VERSIONS : has
  CM_FRAMEWORK_VERSIONS ||--o{ CM_REQUIREMENTS : contains
  CM_FRAMEWORK_VERSIONS ||--|| LIRA_REGULATION_PROFILE : described_by
  CM_REQUIREMENTS ||--o| LIRA_OBLIGATION_PROFILE : described_by
  CM_REQUIREMENTS ||--o{ LIRA_PROVISION_COMMENCEMENT : commences
  LIRA_REGULATORY_SOURCES ||--o{ LIRA_PROVISION_COMMENCEMENT : notified_by
  CM_FRAMEWORK_VERSIONS ||--o{ LIRA_REGULATORY_CHANGES : detected_as
```

| Need | Design |
|---|---|
| "What did the law say on 2026-03-31?" | `cm_framework_versions` carries `valid_from` / `valid_to`; repository read `as_of(date)` selects the version in force; no silent re-evaluation of stored determinations |
| "Is provision 8(6) in force?" | `lira_provision_commencement` per requirement/provision: `notification_ref`, `notification_date`, `commencement_date`, `transitional_period_end`, `status` (`NOT_COMMENCED` / `COMMENCED` / `PARTIALLY_COMMENCED` / `DEFERRED` / `SUPERSEDED`), `verified_by`, `verified_at`, `verification_source_id` |
| "What is the operational deadline?" | Computed from commencement + obligation's deadline rule, using the version in force; never a code constant |
| "Which text was this answer based on?" | Every determination, review, answer and finding stores `framework_version_id` + `requirement_id` + `source_id` |

Commencement rows default to `Needs verification`: an imported provision has no operational date until a human verifies it against the notification text. Until then the UI shows "Commencement not verified" and computes nothing.

### 4.4 Source registry, terms and provenance

`lira_regulatory_sources`: `authority_id`, `name`, `official_url` (unique), `domain` (checked against a server-side allowlist of official domains), `instrument_types`, `retrieval_methods` (`API` / `FEED` / `MANUAL_DOWNLOAD` / `PERMITTED_FETCH`), `terms_id`, `monitoring_enabled`, `health` fields. **The AI never generates a URL**; URLs come from this table only.

`lira_source_terms`: storage permission, reproduction permission, automated retrieval permission, attribution requirement, rate/robots constraints, review date, reviewer, evidence link to the terms text. A source without a reviewed terms record is `TERMS_UNRECORDED` and cannot be monitored automatically (manual, human-initiated import only, with the terms question resolved before storage).

`cm_content_provenance` (existing) + `lira_regulation_profile`: retrieved-at, source version string, SHA-256 fingerprint, retrieval actor, verification layer, last verified date, language, authoritative-language flag.

### 4.5 Quarantine and change lifecycle

```
Detected (unreviewed)  ──human confirm──▶ Classified  ──legal validation──▶ Approved for library
        │                                        │
        │                                        └──▶ Impact assessment (tenant) ──▶ Change proposal
        └── false positive ──▶ Closed (no change)
```

- A detected version is written to `lira_regulatory_changes` with `state = DETECTED_UNREVIEWED` and a content fingerprint; it **cannot** be read by the Copilot retrieval service or by any approved-record path.
- AI classification is a `proposed_change_type` field; a human confirms `change_type`.
- Impact analysis produces `lira_regulatory_impact_assessments` rows and **proposals**; it never mutates an approved control, determination or mapping. Affected mappings are flagged `STALE` through the governed workflow only (blocked by PG-6).

### 4.6 Review and approval domain

```mermaid
stateDiagram-v2
  [*] --> AIAnalysisCompleted
  AIAnalysisCompleted --> AwaitingLegalReview : submit
  AwaitingLegalReview --> LegalReviewInProgress : claim (qualified reviewer)
  LegalReviewInProgress --> ClarificationRequired : question raised
  ClarificationRequired --> LegalReviewInProgress : answered
  LegalReviewInProgress --> ChangesRequested : decision
  ChangesRequested --> AwaitingLegalReview : resubmit (new version)
  LegalReviewInProgress --> LegalReviewCompleted : decision + rationale
  LegalReviewCompleted --> ManagementApprovalPending : escalate
  ManagementApprovalPending --> ManagementApproved : approve (≠ reviewer)
  ManagementApprovalPending --> ChangesRequested : reject
  ManagementApproved --> Published : publish (immutable)
  Published --> Superseded : new version published
  Superseded --> [*]
```

`AIAnalysisCompleted` is a **system** state, not a human review. Transition table is data (allowed from/to pairs per actor type), enforced server-side:

| From | To | Allowed actor | Conditions |
|---|---|---|---|
| — | `AIAnalysisCompleted` | system | AI output recorded; never a human state |
| `AIAnalysisCompleted` | `AwaitingLegalReview` | author/submitter | record + fingerprint present |
| `AwaitingLegalReview` | `LegalReviewInProgress` | credentialed reviewer | matter access; credential valid where tenant requires it; reviewer ≠ author |
| `LegalReviewInProgress` | `ClarificationRequired` / `ChangesRequested` / `LegalReviewCompleted` | same reviewer | rationale mandatory for the last two |
| `LegalReviewCompleted` | `ManagementApprovalPending` | reviewer or workflow | reviewer ≠ management approver |
| `ManagementApprovalPending` | `ManagementApproved` / `ChangesRequested` | management approver | approver ≠ reviewer; idempotency key + row version required |
| `ManagementApproved` | `Published` | authorised publisher | writes immutable version + fingerprint; then reads are pinned |
| `Published` | `Superseded` | system on new publish | never a manual edit |

Every transition writes an audit record; the endpoint is idempotent (same idempotency key + same target state returns the same result) and rejects a stale `row_version`.

**Approval record** (`lira_legal_reviews` + `lira_legal_opinions`): review id, reviewer id, credential id + verification state, jurisdiction, matter, decision, rationale, supporting references, reviewed record version + fingerprint, timestamp, next review date. Described in the product as an **attributable approval record**; step-up authentication is recorded only once PG-2 provides it.

### 4.7 Documents, matters and privilege

- `lira_legal_matters` is the access container; `lira_matter_members` grants per-person, per-role access; tenant admins have **no implicit access**.
- `lira_legal_documents` → immutable `lira_legal_document_versions` (fingerprint, storage key, page count, extraction status, OCR confidence summary, classification).
- Classification: `INTERNAL_CONFIDENTIAL`, `RESTRICTED`, `LEGAL_CONFIDENTIAL` (default for matter content), `ATTORNEY_CLIENT_PRIVILEGED` (tenant-designated). The UI states that privilege is a legal status software cannot confer.
- Per-document key reference for crypto-erase; legal hold blocks deletion. Both require PG-4.
- Documents are **never** rewritten, approved, executed or published by LIRA. Findings are observations for human review.

## 5. Applicability engine

### 5.1 Rule model

```json
{
  "ruleSetVersion": "IN-DPDP-APPLICABILITY-2026.1",
  "reviewState": "DRAFT_UNREVIEWED",
  "rules": [{
    "ruleId": "R-DPDP-SDF-01",
    "targetRequirementId": "DPDP-REQ-SDF",
    "all": [
      { "fact": "org.incorporatedIn", "op": "in", "value": ["IN"] },
      { "fact": "org.designation.significantDataFiduciary", "op": "eq", "value": true }
    ],
    "onUnknown": "PENDING",
    "legalBasis": { "citation": "provision-ref", "versionId": "…" },
    "highImpact": true
  }]
}
```

- Declarative, versioned, immutable once approved; encoded interpretation requires legal review before `ACTIVE`.
- Fact vocabulary is typed and versioned; a rule referencing an unknown fact fails closed to `REQUIRES_LEGAL_REVIEW`, never to `NOT_APPLICABLE`.
- Evaluation is tri-state per condition (`TRUE`/`FALSE`/`UNKNOWN`); result mapping:

| Condition result | Determination |
|---|---|
| Any `FALSE` on a required condition | `NOT_APPLICABLE` (**only** with all facts known) |
| Any `UNKNOWN` and no `FALSE` | `PENDING_ASSESSMENT` + `missingInputs[]` |
| All `TRUE`, conditions unmet that are conditional (e.g. optional activity) | `CONDITIONALLY_APPLICABLE` + `unmetConditions[]` |
| Rule flagged high-impact and ambiguity present | `REQUIRES_LEGAL_REVIEW` |
| No rule matches a provision that has conditions | `PENDING_ASSESSMENT` (never `NOT_APPLICABLE`) |

- Every determination stores: rule-set version, facts snapshot (with source: questionnaire answer id), regulation/obligation version, reasoning trace, assessment timestamp, reviewer, approval state, next review date, and a `preliminary` flag until approved.
- Re-evaluation on profile change or law change creates a **new version**; prior determinations remain attached to the version they used.

### 5.2 High-impact definition (proposed for ADR-L05)

High-impact = `NOT_APPLICABLE` on a core regime; any entity-class designation (e.g. significant data fiduciary, critical infrastructure); cross-border transfer conclusions; children's-data conclusions; AI-system classification under an AI statute. High-impact determinations cannot be published without legal review.

## 6. Legal Copilot

### 6.1 Pipeline (each step is a server component with a test)

```
request → authn/tenant → entitlement/quota → classification
        → query classification → jurisdiction resolution (clarify if missing/ambiguous)
        → retrieval (verified KB, as-of aware, tenant filter first)
        → source authority check → context assembly (delimited as untrusted data)
        → model call (no tools) → citation resolution → quote exact-match
        → guardrail validation (prohibited claims, outdated/unreviewed flags)
        → confidence band computation → response assembly + disclaimer
        → persist conversation (encrypted) + retrieval log + audit reference
```

### 6.2 Hard guardrails (code, not prompt)

| Guardrail | Enforcement |
|---|---|
| Citation resolves | `CitationResolver.resolve(citation)` must return a stored `framework_version_id` + `requirement_id` + provision text; otherwise the citation is removed and the answer regenerated once, then refused |
| URL origin | URLs copied from `lira_regulatory_sources`; any model-produced URL is rejected and logged as a violation |
| Quote fidelity | Every quoted span is normalised (whitespace, NBSP, smart quotes) and compared exactly against stored provision text; mismatch rejects the response |
| Verification layer | Answers may use `SOURCE_VERIFIED` content; anything below Layer 3 carries `NOT_LEGALLY_REVIEWED`; `DETECTED_UNREVIEWED` content is never used and is shown as pending |
| Outdated content | If a source version is superseded, the answer flags the applicable version and date |
| Confidence | Band = f(retrieval support, verification layer, review state, rule validation). Stored as `HIGH`/`MEDIUM`/`LOW` with reasons; model self-confidence is ignored |
| Prohibited claims | Output validator rejects "compliant", "certified", "guaranteed", "no risk", legal-outcome predictions |
| No authoritative source | Exact string: `Skanda could not verify this requirement against an authoritative regulatory source. Please refer this question to a qualified legal professional.` |
| Disclaimer | Persistent footer; expanded for high-impact answers; wording requires counsel review (D-9) |
| Privileged documents | Retrieval excludes `ATTORNEY_CLIENT_PRIVILEGED` documents unless tenant opt-in + legal sign-off recorded (D-5) |
| Injection | Retrieved text and document text are wrapped in provenance-tagged data blocks; system policy forbids following embedded instructions; tool list is server-fixed and empty |

### 6.3 Retrieval

- Two namespaces, physically separated: `global_regulatory` (verified library, read-only) and `tenant_legal_<tenant>` (tenant documents, approved only).
- Retrieval API requires `TenantContext` (non-optional) and applies the tenant and ACL predicate **inside** the query; post-filtering is prohibited as the primary control.
- Cache keys include tenant, permission hash, filter set and source versions; or no caching for tenant-context answers.
- Deletion and supersession events cascade to the index.

**Open technical choice:** vector store. Options: PostgreSQL `pgvector` (needs the database decision and PG-1), the platform's own index, or a managed search service (new vendor → ADR + D-10). Recommendation: `pgvector` in the tenant database, with the embedding model recorded per chunk. This is Decision D-10.

### 6.4 Conversation confidentiality

Conversations are tenant data: classification `LEGAL_CONFIDENTIAL` by default, private to the participant, optional matter link, retention class, encrypted full text, audit references + hashes only. No training on tenant content without explicit authorisation and a recorded contractual/privacy basis.

## 7. Document intelligence

```
upload → authz + matter check → size/type/magic validation → malware scan
      → quarantine store → text extraction (sandboxed) / OCR (confidence)
      → classification (human-confirmable) → clause extraction
      → regulatory mapping (governed, read-only until PG-6)
      → AI preliminary analysis (async job)
      → findings with page/clause/offset provenance
      → legal review → final review report
```

- Untrusted parsing: size and page caps, archive/decompression-bomb protection, macro/active-content stripping, no server-side rendering of active content, parser isolation.
- OCR confidence recorded per page/block; low-confidence text flagged and never silently treated as a clause.
- A cloud document-intelligence service is a vendor decision requiring region and data-terms approval (D-4, D-5).
- Findings never assert legal conclusions; severity is a triage label with a stated rule.

## 8. Regulatory change management

| Step | Component | Output |
|---|---|---|
| Monitor | scheduler + source adapter | retrieval attempt, source-health record |
| Fingerprint | shared integrity module | SHA-256, retrieved-at, source version |
| Compare | diff service (semantic + textual) | added/modified/removed provisions |
| Classify | AI proposal + human confirm | change type |
| Quarantine | change store | `DETECTED_UNREVIEWED` |
| Legal validate | review workflow | approved change |
| Impact | traversal over mappings/controls/policies/risks/evidence | impact record + proposal |
| Notify | notification intents | minimal message |
| Remediate | existing task/CAPA path | actions with owners and dates |

No step mutates approved records; every step is audited; a failed retrieval notifies the content owner and marks source health `DEGRADED`.

## 9. Legal risk integration

- Trigger: an applicable obligation with implementation ≠ `IMPLEMENTED`, or an evidence status of `INSUFFICIENT`.
- Proposal only: `lira_legal_risk_profile` + proposed `risks` row with deterministic match keys (`obligation_id`, scope key), semantic similarity used **only** to suggest merges; no auto-create, no auto-merge.
- Human acceptance creates the ERM risk; decline records a reason.
- Penalty/exposure figures only from legally reviewed library fields; never model output, never hardcoded.

## 10. Cross-framework mapping

- Write path: governed engine only (`POST /api/v1/legal-obligations/{id}/map-controls` calls the governed function, never a table).
- Direction: obligation → framework requirement/control, many-to-many, with relationship, rationale, legal reference + version, validation status, confidence, reviewer approval.
- Legal-interpretation mappings require legal review.
- Mapping approval ≠ sufficiency; sufficiency is per obligation, assessed with evidence.
- Until PG-6: the endpoint returns `503 GOVERNED_STORE_REQUIRED` outside the governed store and the UI shows read-only.

## 11. Dashboard and metric contract

Every metric: `value`, `formula`, `numerator`, `denominator`, `as_of`, `record_query`, `minimum_data_met`, `not_assessed_count`, drill-through link.

| KPI | Formula (illustrative, exact SQL in LIRA-6) |
|---|---|
| Applicable regulations | count of regulations with ≥1 approved `APPLICABLE`/`CONDITIONALLY_APPLICABLE` determination; pending shown separately |
| Applicable obligations | those obligations; tenant-validated = subset with tenant reviewer approval |
| Pending legal reviews | reviews in `AwaitingLegalReview`/`InProgress`/`ClarificationRequired`, by age |
| Legal risks | ERM risks with a legal profile, by severity |
| High-risk exposures | legal risks above appetite |
| Regulatory changes | changes in period by state (detected / approved / rejected) |
| Overdue actions | actions with `due_at < now` and state ≠ closed |
| Document reviews | documents by review state |
| Evidence verification | obligation links by evidence status |
| Coverage | instruments held per jurisdiction at each verification layer, as of date; sources monitored/stale/unmonitored |

No composite "legal compliance score" unless a documented, drillable formula is approved.

## 12. API design

Existing conventions: dual mount `/api` and `/api/v1`, bearer token, tenant from context, permission middleware, JSON envelope `{ success, data | error, code }`.

| Method & path | Purpose | Authz | Notes |
|---|---|---|---|
| `GET /api/v1/regulations` | list/search library | `legal.library.read` | filters: jurisdiction, authority class, layer, as-of |
| `POST /api/v1/regulations` | create (content admin) | `legal.library.manage` + platform content role | never a tenant route |
| `GET /api/v1/regulations/{id}` | detail incl. versions | read | `?as_of=` |
| `GET /api/v1/regulations/{id}/versions` | version history | read | |
| `GET /api/v1/regulations/{id}/commencement` | provision commencement | read | returns `Needs verification` where unverified |
| `GET /api/v1/legal-obligations` | list | `legal.obligation.read` | |
| `POST /api/v1/legal-obligations/{id}/validate` | tenant validation | `legal.obligation.validate` | reviewer ≠ author |
| `POST /api/v1/legal-obligations/{id}/map-controls` | governed mapping | `legal.mapping.propose` | routes through governed engine; 503 until PG-6 |
| `POST /api/v1/legal-applicability/assessments` | run assessment | `legal.applicability.assess` | idempotency key; async if large |
| `GET /api/v1/legal-applicability/assessments/{id}` | result + reasoning + missing inputs | read | |
| `POST /api/v1/legal-applicability/assessments/{id}/submit-review` | escalate | `legal.applicability.submit` | |
| `POST /api/v1/legal-copilot/query` | ask | `legal.copilot.use` + quota | async job for long answers; returns citations + flags |
| `GET /api/v1/legal-copilot/conversations` | own conversations | `legal.copilot.read` | matter-scoped filter |
| `POST /api/v1/legal-documents/upload` | upload | `legal.document.upload` | matter membership required |
| `POST /api/v1/legal-documents/{id}/analyse` | async analysis | `legal.document.analyse` | job id |
| `GET /api/v1/legal-documents/{id}/findings` | findings | `legal.document.read` | page/clause/offsets |
| `POST /api/v1/legal-documents/{id}/submit-review` | review | `legal.document.submit` | |
| `GET /api/v1/legal-reviews/pending` | queue | `legal.review.read` | |
| `POST /api/v1/legal-reviews/{id}/approve` \| `/reject` \| `/request-changes` | decisions | `legal.review.decide` | idempotency + row version + SoD |
| `GET /api/v1/legal-dashboard/summary` | KPIs | `legal.dashboard.read` | formula + as-of in payload |

Rules for every endpoint: tenant from verified context only; matter/classification check where applicable; input validation; rate limit; audit; correlation id; 404 (not 403) for another tenant's object; optimistic concurrency; async for AI/analysis; OpenAPI generated and contract-tested; no AI in a synchronous critical path.

## 13. UX architecture

- **Navigation:** one new destination (or grouped section) "Legal & Regulatory Governance" with Overview, Regulatory Intelligence, Legal Obligations, Applicability Assessment, Legal Copilot, Legal Risk Register, Document Intelligence, Regulatory Changes, Legal Reviews, Control Mapping, Evidence & Audit Trail, Settings. Role/entitlement visibility; collapsed by default for new tenants.
- **Two projections, one model:** Business view (plain-language summary first, owner, due date, required action, example evidence, legal reference link) and Legal & Compliance view (full citation, interpretation, applicability, evidence, approval history).
- **Labels:** plain-language text always labelled "summary, not the legal text" and linked to the official source; verification layer and as-of date always visible.
- **States:** designed empty ("not yet assessed"), loading, error, not-monitored, needs-verification; no placeholder numbers.
- **Accessibility:** WCAG 2.2 AA target; light/dark parity; keyboard paths for review decisions; the claim "usable by non-legal users" stays **Not verified** until a moderated test is executed (test plan in LIRA-6).
- **UI Verification Matrix:** every visible control listed with route, endpoint and E2E status; anything non-working is fixed or hidden from production builds.

## 14. Security architecture (summary; threats in `THREAT_MODEL.md`)

| Control | Design |
|---|---|
| AuthN | Existing JWT; OIDC/SSO and real MFA are platform prerequisites (PG-2) |
| AuthZ | RBAC + tenant + matter + classification; permission per endpoint; deny by default |
| Matter access | Membership or audited break-glass; tenant admin not implicit |
| Global/tenant isolation | Separate write roles, schema-level separation, tenant predicate inside queries, RLS, separate retrieval namespaces |
| Encryption | TLS in transit; at rest with per-tenant keys; per-document keys for crypto-erase (PG-4) |
| Secrets | No literal fallback secrets in LIRA code paths (fix `SecureEvidenceService.ts:44` before reuse) |
| Upload | Untrusted parsing, size/page caps, bomb protection, active-content stripping, malware scan, quarantine |
| AI | No tools; strict data/instruction separation; PII minimisation; classification gate; provider terms recorded |
| Logging | No legal text, no privileged content, no prompt content in application logs; audit holds references/hashes |
| Break-glass | Time-boxed, reasoned, approved where required, fully audited, surfaced to the tenant |
| Export | Permissioned, watermarked, audited with digest; no public links |

## 15. ADR index (proposed in LIRA-0; decided in the phase that implements them)

| ADR | Subject | Decision point |
|---|---|---|
| ADR-L01 | Regulation-as-framework, obligation-as-requirement, LIRA extension tables | D-3 (confirm) |
| ADR-L02 | Three-realm storage with global/tenant write-role split and RLS | PG-1/PG-3 |
| ADR-L03 | Point-in-time versioning and as-of query semantics | LIRA-1 |
| ADR-L04 | Provision commencement derivation and verification | LIRA-1 |
| ADR-L05 | High-impact determination definition and review thresholds | LIRA-2 |
| ADR-L06 | Retrieval store and embedding model (pgvector vs alternative) | D-10 |
| ADR-L07 | Copilot guardrail enforcement and confidence-band formula | LIRA-3 |
| ADR-L08 | Document retention, per-document keys, crypto-erase and legal hold | D-4, PG-4 |
| ADR-L09 | Notification channels, escalation and minimal content | Platform O-6 |
| ADR-L10 | Entitlement enforcement and atomic quota accounting | LIRA-7 |
| ADR-L11 | Event-driven vs synchronous boundaries (CQRS only where justified) | LIRA-5 |
| ADR-L12 | Qualified electronic signature scope | D-7 |

## 16. Acceptance-criteria traceability (target, not claim)

| AC | Where the design answers it |
|---|---|
| 1 Existing modules keep working; LIRA in navigation | §13, `LIRA_EXISTING_MODULE_MAPPING.md` §2.14 |
| 2 Sources, binding class, versioning, terms | §4.3–§4.4 |
| 3 Section-level traceability, verification layer, no skipped review | §4.2, §4.6, §4.5 |
| 4 Conditional/unknown inputs; never NA from missing info | §5.1 |
| 5 Citation resolution, exact quotes, flags, refusal | §6.2 |
| 6 Authorised human review, qualification rules, SoD | §4.6 |
| 7 Risks integrate without duplicates | §9 |
| 8 Secure documents, page/clause findings, originals preserved | §4.7, §7 |
| 9 Quarantined changes, proposals, notifications, no mutation | §4.5, §8 |
| 10 Governed mappings, independent sufficiency | §10 |
| 11 Tenant/matter/shared-boundary isolation | §4.1, §6.3, §14 |
| 12 AI provenance reconstructable | §6.1, §6.4, `ENTITY_REUSE_MATRIX.md` E-26/E-27/E-28 |
| 13 Honest dashboards and coverage | §11, §4.4 |
| 14 Tests pass; production requirements documented | `LIRA_IMPLEMENTATION_ROADMAP.md`, phase reports |
