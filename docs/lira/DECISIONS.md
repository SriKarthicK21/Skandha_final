# LIRA — Decisions, ADR Index and Authorisations

| Field | Value |
|---|---|
| Purpose | Single place for open decisions, proposed ADRs, inherited platform constraints and anything awaiting your authorisation |
| Rule | A decision is only "recorded" when the authority's answer is written here with a date. A proposal in a design document is not a decision. |
| Last updated | 2026-11-18 (LIRA-1A) |

## 1. Open decisions (business, legal, technical)

| ID | Decision | Status | Owner | Blocks | Detail |
|---|---|---|---|---|---|
| LIRA-D01 | Global legal catalogue ownership | **Provisional, awaiting approval** (Option C: Nobody / Labelled unreviewed) | KarthicK | Platform catalogue branding | `LIRA_1_CURRENT_STATE_REASSESSMENT.md` §6 |
| LIRA-D02 | Legal roles and qualification model | **Provisional, awaiting approval** (Option A: 5 roles, verified qualifications) | KarthicK | LIRA-1B RBAC | same, §6 |
| LIRA-D03 | Privilege model and break-glass | **Provisional, awaiting approval** (Option A: Zero break-glass, metadata only) | KarthicK | LIRA-1D Matter ACLs | same, §6 |
| LIRA-D04 | Matter classification mapping | **Provisional, awaiting approval** (Option A: Two axes, Privileged -> Restricted) | KarthicK | LIRA-1D DLP | same, §6 |
| LIRA-D05 | Jurisdiction scope & hierarchy | **Provisional, awaiting approval** (Option A: ISO 3166-1 10 countries + EU DAG) | KarthicK | LIRA-1B Jurisdictions | same, §6 |
| LIRA-D06 | Source trust taxonomy | **Provisional, awaiting approval** (Option A: 5 tiers, never URL-inferred) | KarthicK | LIRA-1B Sources | same, §6 |
| LIRA-D07 | Obligation scope split | **Provisional, awaiting approval** (Option A: Global obligation / Tenant applicability) | KarthicK | LIRA-1F Catalog | same, §6 |
| LIRA-D08 | Default approval policies | **Provisional, awaiting approval** (Option A: Four-Eyes author exclusion) | KarthicK | LIRA-1B Policies | same, §6 |
| LIRA-D09 | Retention & legal hold defaults | **Provisional, awaiting approval** (Option A: Configurable retention + hold freeze) | KarthicK | LIRA-1D Retention | same, §6 |
| LIRA-D10 | Authoritative-language policy | **Provisional, awaiting approval** (Option A: Language tagging + translation watermark) | KarthicK | LIRA-1C Documents | same, §6 |
| LIRA-D11 | Real legal content seeding | **Provisional, awaiting approval** (Option A: Zero real legal content; synthetic only) | KarthicK | LIRA-1B Seeds | same, §6 |
| LIRA-D12 | Copilot containment & migration | **Provisional, awaiting approval** (Option A: UI demo disclaimers + gateway migration) | KarthicK | LIRA-1I AI Copilot | same, §6 |
| LIRA-D13 | Refusal sentence & disclaimer | **Provisional, awaiting approval** (Option A: Exact literal refusal + counsel disclaimer) | KarthicK | LIRA-1I Refusal | same, §6 |
| LIRA-D14 | Notification & escalation | **Provisional, awaiting approval** (Option A: Reuse OutboxBrokerService) | KarthicK | LIRA-1B Notifications | same, §6 |
| LIRA-D15 | Obligation storage architecture | **Provisional, awaiting approval** (Option A: cm_requirements + lira extension) | KarthicK | LIRA-1F Schema | same, §6 |

## 2. Inherited platform decisions that constrain LIRA

These are already recorded elsewhere; they are repeated here only because LIRA cannot proceed without them.

| Platform item | Effect on LIRA | Source |
|---|---|---|
| **D9 / O-3 — KMS provider deferred** | No managed keys; no per-document keys; privileged document custody cannot be claimed | `docs/ai-guardian/00-decision-log.md` D9, O-3 |
| **O-6 — notification provider unchosen** | LIRA can store notification intents, not deliver them | same, O-6 |
| **A-6 DQ-1…DQ-10 — governed mapping decisions** | LIRA mapping writes blocked until the governed gateway exists | `docs/control-mapping/a6/00-preflight-and-write-path-register.md` §5 |
| **Platform D1 — PostgreSQL + RLS for AI Guardian** | Establishes the pattern LIRA follows; does not itself cover LIRA tables | `docs/ai-guardian/adr/ADR-001-system-of-record-and-rls.md` |
| **A-6 DQ-5 — governed approvals require PostgreSQL; SQLite returns 503** | LIRA must mirror this: no un-enforced legal approval in SQLite mode | A-6 §5 |

## 3. Proposed ADRs (LIRA)

| ADR | Subject | Status | Decided in |
|---|---|---|---|
| ADR-L01 | Regulation-as-framework, obligation-as-requirement, LIRA extension tables | **Proposed** | LIRA-1 (after LIRA-D3) |
| ADR-L02 | Three-realm storage, write-role split and RLS for LIRA tables | **Proposed** | LIRA-1/LIRA-2 (after PG-1/PG-3) |
| ADR-L03 | Point-in-time versioning and as-of query semantics | **Proposed** | LIRA-1 |
| ADR-L04 | Provision commencement derivation, verification and effective-date computation | **Proposed** | LIRA-1 |
| ADR-L05 | High-impact determination definition and review thresholds | **Proposed** | LIRA-2 |
| ADR-L06 | Retrieval store and embedding model | **Proposed** | LIRA-3 (after LIRA-D10) |
| ADR-L07 | Copilot guardrail enforcement and confidence-band formula | **Proposed** | LIRA-3 |
| ADR-L08 | Document retention, per-document keys, crypto-erase and legal hold | **Proposed** | LIRA-4 (after LIRA-D4/D5, PG-4) |
| ADR-L09 | Notification channels, escalation and minimal content | **Proposed** | LIRA-5 |
| ADR-L10 | Entitlement enforcement and atomic quota accounting | **Proposed** | LIRA-7 |
| ADR-L11 | Event-driven vs synchronous boundaries (CQRS only where justified) | **Proposed** | LIRA-5 |
| ADR-L12 | Qualified electronic signature scope | **Proposed** | Only if LIRA-D7 changes |

## 4. Items awaiting authorisation (none granted in LIRA-0)

| Item | Why authorisation is needed | Status |
|---|---|---|
| Write product code / schema / migration | LIRA-0 is doc-only | **Not requested**; LIRA-1 needs C-1/C-2/C-5 |
| Register or contact any legal source | Source-terms and allowlist governance | **Not requested** |
| Send any tenant content to an external AI service | Privacy/legal decision | **Not requested**, and blocked by LIRA-D5 default |
| Store any real tenant legal document | Prerequisite gate PG-1/PG-4 | **Not requested** |
| Add a dependency (KMS, vector store, e-signature, legal-content provider) | New external dependency rule | **Not requested** |
| Publish any customer-facing legal wording | Counsel review | **Not requested** |
| Deploy to production | Production gate | **Not requested** |

## 5. Decision log format

When a decision is made, append:

```
### LIRA-Dx — <title>
Decision: <answer>
Date / authority: <date> — <name>
Rationale: <owner's words or summary>
Consequences accepted: <what this makes impossible or deferred>
Implemented at: <phase / ADR>
```

---

## 6. Provisional Decisions Awaiting Approval (Stage LIRA-1A)

The following architectural determinations were applied as safe defaults in accordance with Section 0, Section 2.3, and Section 4 of the LIRA-1 specification. They remain provisional until explicitly authorized by the Executive Sponsor.

### LIRA-D01: Global Legal Catalogue Ownership & Verification
- **Status:** **Provisional, awaiting approval**
- **Applied Default (Option C):** Platform legal catalogue content is curated administratively without formal legal review. All global legal content is labeled `"NOT LEGALLY REVIEWED — ADMINISTRATIVE DRAFT"` everywhere it appears until reviewed by qualified legal counsel.

### LIRA-D02: Legal Roles and Qualification Model
- **Status:** **Provisional, awaiting approval**
- **Applied Default (Option A):** Add five functional roles (`LEGAL_COUNSEL`, `COMPLIANCE_OFFICER`, `PRIVACY_OFFICER`, `INFOSEC_OWNER`, `AUTHORIZED_MANAGEMENT_APPROVER`). Verified qualifications (`Qualification`) gate legal review permissions. Tenant credentials are explicitly labeled `"ATTESTED BY TENANT — NOT VERIFIED BY SKANDA"`.

### LIRA-D03: Privilege Model and Break-Glass Architecture
- **Status:** **Provisional, awaiting approval**
- **Applied Default (Option A):** Strictly Zero Break-Glass. Platform super-administrators and tenant admins have zero content access to privileged matters. Privileged document binary storage is BLOCKED pending KMS/HSM (PG-4); LIRA-1 stores matter metadata and reference locators only.

### LIRA-D04: Matter Confidentiality & Privilege Classification Mapping
- **Status:** **Provisional, awaiting approval**
- **Applied Default (Option A):** Two orthogonal axes: Confidentiality (`INTERNAL`, `CONFIDENTIAL`, `RESTRICTED`) and Privilege (`NOT_ASSESSED`, `NOT_PRIVILEGED`, `PRIVILEGED`). Effective classification is $\max(\text{confidentiality}, \text{privilege})$. Privileged or unassessed-privilege matters map to `RESTRICTED`, enforcing hardcoded exclusion from all AI retrieval, tenant search, and telemetry.

### LIRA-D05: Jurisdiction Scope and Supranational Hierarchy
- **Status:** **Provisional, awaiting approval**
- **Applied Default (Option A):** Seed standard ISO 3166-1 country codes for candidate countries (IN, SG, GB, EU, US, PH, NG, DE, JP, CA). Model supranational bodies (EU) with time-bound membership edges (`valid_from`, `valid_to`). Transposition links required.

### LIRA-D06: Source Trust Taxonomy and Verification Authority
- **Status:** **Provisional, awaiting approval**
- **Applied Default (Option A):** 5-tier taxonomy: `AUTHORITATIVE`, `OFFICIAL_SECONDARY`, `LICENSED_SECONDARY`, `INTERNAL_REFERENCE`, `UNVERIFIED`. Trust levels are NEVER inferred from URLs. Only a user with verified `LEGAL_COUNSEL` qualification can verify a source as `AUTHORITATIVE`.

### LIRA-D07: Obligation Scope Split and Vocabulary Reuse
- **Status:** **Provisional, awaiting approval**
- **Applied Default (Option A):** Global catalogue obligations (`tenant_id IS NULL`) vs tenant applicability (`cm_applicability_decisions`). 100% reuse of the UCME 6-relationship vocabulary (`EQUIVALENT`, `DIRECT_ALIGNMENT`, `PARTIAL_ALIGNMENT`, `RELATED`, `DEPENDENT`, `NOT_EQUIVALENT`). Mappings state relationships, never legal sufficiency.

### LIRA-D08: Default Approval Policies & Four-Eyes Segregation
- **Status:** **Provisional, awaiting approval**
- **Applied Default (Option A):** Enforce Four-Eyes independence across all legal workflows (`approverId !== authorId`, `approverId NOT IN authorSet`). Approver must hold verified legal qualification for the jurisdiction. In-flight items pin their policy version.

### LIRA-D09: Retention and Legal Hold Defaults
- **Status:** **Provisional, awaiting approval**
- **Applied Default (Option A):** Configurable retention policies per jurisdiction and matter category. An active `LEGAL_HOLD` completely freezes and suspends all automated purge/deletion jobs. Purge deletes content while preserving immutable audit hashes.

### LIRA-D10: Authoritative-Language and Translation Policy
- **Status:** **Provisional, awaiting approval**
- **Applied Default (Option A):** Every document version explicitly records its language and `is_authoritative_language`. Machine translations are watermarked as `UNOFFICIAL MACHINE TRANSLATION` and cannot ground an authoritative obligation.

### LIRA-D11: Real Legal Content Seeding Policy
- **Status:** **Provisional, awaiting approval**
- **Applied Default (Option A):** Zero real legal content is seeded in LIRA-1. LIRA-1 builds and tests with synthetic fixtures only (fictional jurisdiction "Synthland"). Content enters later through the governed import engine with an identified, qualified reviewer.

### LIRA-D12: Containment and Migration Plan for Existing Legal Copilot
- **Status:** **Provisional, awaiting approval**
- **Applied Default (Option A):** Gate `AIRegulatoryCopilotService` behind a demo disclaimer banner and disable direct model egress in `geminiAiChatRoutes.ts`. In Stage LIRA-1I, retire the keyword engine and migrate legal query resolution to the governed AI Gateway.

### LIRA-D13: Standardized Refusal Sentence & Disclaimer Wording
- **Status:** **Provisional, awaiting approval**
- **Applied Default (Option A):**
  - Refusal sentence: `"I cannot establish an answer to that from the approved legal sources available to your organisation."`
  - Disclaimer wording: `"Skanda Legal Intelligence and Regulatory Assurance (LIRA) provides regulatory information management and workflow assistance only. Skanda is not a law firm, does not provide legal advice, and does not determine legal compliance. All interpretations, applicability determinations, and control mappings require independent review and approval by qualified legal professionals."` (Marked *Pending Legal Approval*).

### LIRA-D14: Notification and Escalation Mechanism
- **Status:** **Provisional, awaiting approval**
- **Applied Default (Option A):** Reuse Skanda's existing `OutboxBrokerService` for durable notification intents. Delivery providers plug into the outbox when platform decision O-6 is resolved.

### LIRA-D15: Obligation Storage Architecture
- **Status:** **Provisional, awaiting approval**
- **Applied Default (Option A):** Store normalized obligations in `cm_requirements` with `requirement_kind = 'LEGAL_OBLIGATION'`. Legal metadata is stored in `lira_obligation_extensions` keyed to `cm_requirements.id`. Eliminates architectural fragmentation.



---

## 7. Stage LIRA-1B-0 Preflight Decision Status Review (2026-11-18)

In Stage LIRA-1B-0, all fifteen decisions (LIRA-D01 through LIRA-D15) were independently audited under Work Package WP-02. In strict adherence to the Section 5.1 Evidence Rule:

- **Approvals Recorded to Date:** **NONE**. Zero approvals have been granted or inferred.
- **Current Status:** All 15 decisions remain in the **`UNDER_REVIEW`** status (proposals awaiting explicit authorization by the named authorities).
- **Canonical Register:** The single canonical machine-readable register is established at `docs/lira/registers/LIRA_1B_0_EXECUTIVE_APPROVAL_MATRIX.csv`.
- **Sequencing Tiers:**
  - **Tier 1 (Required for LIRA-1B Execution):** `LIRA-D02` (Roles/RBAC), `LIRA-D05` (Jurisdictions), `LIRA-D06` (Sources), `LIRA-D08` (Approval Policies), `LIRA-D11` (Synthetic Seeding).
  - **Tier 2 (Prerequisites for LIRA-1C & 1D):** `LIRA-D01` (Catalog Liability), `LIRA-D03` (Privilege), `LIRA-D04` (Classification), `LIRA-D09` (Retention & Hold), `LIRA-D10` (Languages), `LIRA-D14` (Notifications).
  - **Tier 3 (Catalog, Copilot Migration, Storage):** `LIRA-D07` (Scope Split), `LIRA-D12` (Copilot Migration), `LIRA-D13` (Refusal Sentence), `LIRA-D15` (Obligation Storage).
- **Detailed Decision Profiles:** See `docs/lira/LIRA_1B_0_EXECUTIVE_APPROVAL_MATRIX.md`.
