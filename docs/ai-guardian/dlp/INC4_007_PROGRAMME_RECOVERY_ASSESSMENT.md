# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 4 PROGRAMME RECOVERY ASSESSMENT (INC4-007)
## Technical Baseline Inventory, Design Citation, Governance Register Status, and Release Gap Analysis

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-007` (Section 2)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Assessment Timestamp:** `2026-11-23T04:47:00.000Z`
- **Assessor Personas:** Principal Enterprise Security Architect & Lead Technical Assurance Specialist *(Working personas only; non-authorizing per Section 0.1)*
- **Execution Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Operating Mode Declared:** **`MODE D (Design Only / Recovery Assessment)`** `[GOVERNANCE_AUDIT]`
- **Authoritative Database Status:** `data/skanda.sqlite` (5,566,464 bytes, SHA-256: `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` — **Bit-Identical & Untouched, 0 Bytes Drift**) `[CODE_VERIFIED]`

---

## 1. Executive Summary & New-Evidence Test Finding

In accordance with Directive `SKANDA-AIG-EXT-INC4-007` Sections 1.4 and 2, this document provides the formal recovery assessment evaluating the exact technical state of the Skanda AI Guardian codebase, its sealed design baseline, active governance registers, and remaining release dependencies.

### 1.1 New-Evidence Test Audit Result
- **Invocation Block Audit:** The Invocation block in Directive `SKANDA-AIG-EXT-INC4-007` was received with blank brackets `[ ]` and bracketed template instructions across all human decision fields:
  - Branch confirmation: `[ai-guardian/gate-3b | other, with reason]` $\rightarrow$ Defaulted to branch `ai-guardian/gate-3b`.
  - Human input for this run: `[none, run the new-evidence test and expect NO_NEW_AUTHORIZATION_EVIDENCE_RECEIVED | ...]` $\rightarrow$ Explicit instruction to execute new-evidence test.
  - Change request dispositions: `[ ]` $\rightarrow$ Blank (all 12 proposed change requests remain `PROPOSED`).
  - Approval owner for scope amendments: `[ ]` $\rightarrow$ Blank (`role not established in the records`).
- **Audit Determination:** **`NO_NEW_AUTHORIZATION_EVIDENCE_RECEIVED`** `[RECORD_VERIFIED]`.
- **Classification:** **`BLOCKED_BY_HUMAN_AUTHORIZATION`** `[GOVERNANCE_AUDIT]`.
- **Operating Mode Maintained:** **`MODE D (Design Only)`**. Zero application source files, zero test files, zero package dependencies, and zero database schemas were mutated.

---

## 2. Answers to the Ten Mandated Questions (Section 2)

### Question 1: What is implemented? (Read-Only Inventory by File Path and Test)
`[CODE_VERIFIED]`

1. **Extension Architecture & Manifest V3 Scaffolding:**
   - **File Paths:** [extension/wxt.config.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/extension/wxt.config.ts), [extension/entrypoints/background.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/extension/entrypoints/background.ts), [extension/entrypoints/content.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/extension/entrypoints/content.ts), [extension/entrypoints/options/index.html](file:///c:/Users/karthikeyan.j/Downloads/Skandha/extension/entrypoints/options/index.html).
   - **Framework:** WXT v0.20.27 with Vite 8.3.8 running under Chrome Manifest V3.
   - **Permissions Active:** `storage`, `alarms`, `webRequest`, `unlimitedStorage`. Host permissions: `https://*/*`, `http://*/*`.
   - **Status:** **IMPLEMENTED & VERIFIED** (Increment 1–3 baseline).

2. **Existing Endpoint Detection Logic:**
   - **File Path:** [extension/lib/detectors.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/extension/lib/detectors.ts) (3,679 bytes, SHA-256: `09eedd7f958e660c9574a1862690c1cca45f7063ba2515cc8af32c6ab5890edb`).
   - **Coverage:** Basic unweighted regular expressions scanning for 7 patterns: API keys, bearer tokens, generic passwords, credit cards, Indian Aadhaar, Indian PAN, and email addresses.
   - **Deficiencies:** Lacks integer confidence scoring, proximity keyword weighting, algorithmic checksum validators (Luhn, Verhoeff), Unicode normalization, confusable folding, bidirectional offset mapping, and national pack isolation.
   - **Status:** **PROTOTYPE IMPLEMENTATION ONLY** (Pending replacement by `packages/dlp-engine`).

3. **Workspace Layout & Shared Engine Package:**
   - **File Path:** Root [package.json](file:///c:/Users/karthikeyan.j/Downloads/Skandha/package.json).
   - **Target Shared Package:** `packages/dlp-engine`.
   - **Status:** **NOT IMPLEMENTED** (Creation blocked under Permission Matrix Row P-02).

4. **Backend Cryptographic Policy Lifecycle:**
   - **File Paths:** [server/routes/policyRoutes.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/routes/policyRoutes.ts), [server/services/aiGuardian/policyGovernanceService.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/policyGovernanceService.ts).
   - **Endpoints:** `POST /api/v1/ai-guardian/policies/draft`, `POST /api/v1/ai-guardian/policies/:id/approve`, `POST /api/v1/ai-guardian/policies/:id/sign`, `GET /api/v1/ai-guardian/policies/signed/active`, `POST /api/v1/ai-guardian/policies/:id/revoke`.
   - **Status:** **IMPLEMENTED & VERIFIED** (Increment 3 baseline: ECDSA P-256 policy signing, segregation of duties, version sequencing, revocation enforcement).

5. **Backend Telemetry Ingestion & Privacy Choke Point:**
   - **File Paths:** [server/routes/telemetryRoutes.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/routes/telemetryRoutes.ts), [server/middleware/telemetryValidationMiddleware.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/middleware/telemetryValidationMiddleware.ts), [server/services/aiGuardian/telemetryIngestionService.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/telemetryIngestionService.ts).
   - **Endpoints:** `POST /api/v1/ai-guardian/telemetry/events`.
   - **Status:** **IMPLEMENTED & VERIFIED** (Increment 3 baseline: strict JSON schema validation, Class A substring denylist rejection, device authentication verification).

6. **Backend Cryptographic Device Enrollment:**
   - **File Paths:** [server/routes/deviceRoutes.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/routes/deviceRoutes.ts), [server/middleware/deviceAuthMiddleware.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/middleware/deviceAuthMiddleware.ts), [server/services/aiGuardian/deviceEnrollmentService.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/deviceEnrollmentService.ts).
   - **Endpoints:** `POST /api/v1/ai-guardian/devices/challenge`, `POST /api/v1/ai-guardian/devices/enroll`.
   - **Status:** **IMPLEMENTED & VERIFIED** (Increment 2 baseline: ECDSA P-256 device key registration, challenge-response device authorization).

7. **Automated Test Suite Baseline:**
   - **Repository Total:** **101 tests passing (100% pass, 0 failures, 0 skips)** across the repository.
   - **Extension Suites (45 tests):** `extension/tests/*.test.ts` (background, crypto, deviceAuth, outbox, policyCache, policySync, storage, telemetry, wxt).
   - **Backend Suites (56 tests):** `tests/ai-guardian/*.test.ts` (telemetry-containment, webhook-security, tenant-isolation, activation-lock, payload-privacy, database-rehearsal).
   - **Status:** **VERIFIED PASSING**.

---

### Question 2: What exists only as design? (Sealed Specifications & Canonical Release Plan)
`[SPEC_VERIFIED]`

The design baseline for Increment 4 consists of **16 Tier 1 Sealed Design Records** in `docs/ai-guardian/dlp/` and the canonical release plan from `SKANDA-AIG-EXT-INC4-005`. All 16 documents have been audited and verified bit-identical:

1. [INC4_ARCHITECTURE.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/INC4_ARCHITECTURE.md) (15,826 bytes, SHA-256: `c830eec26040e34ddf496338cba476a815a5f1e1fb33c7f2fe963d726fc493bf`): Core architecture, local content boundary, extension-backend IPC contract.
2. [INC4_EXECUTION_PLAN.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/INC4_EXECUTION_PLAN.md) (19,457 bytes, SHA-256: `a9f5d34ff7eb6471ec508e64c399d863f825e79ff3d0859a33486c9d2f09919f`): 10-stage execution plan, stage gates, dependency constraints.
3. [INC4_VERIFICATION_SPEC.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/INC4_VERIFICATION_SPEC.md) (11,097 bytes, SHA-256: `3dc3a55f08aa8c9585551c30361cbb2753f33aaa70662a4ea2b7a076d3575e96`): **Authoritative sealed verification contract** (25 primary conditions + 4 additive attack scenarios).
4. [DLP_DOMAIN_MODEL.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/DLP_DOMAIN_MODEL.md) (9,636 bytes, SHA-256: `36b4d3090680eb5c3a31c6a2e457f64243610996fd1458999335a519ae87eb10`): Domain types, 5-concept vocabulary, integer arithmetic confidence formulas.
5. [DETECTOR_CATALOG.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/DETECTOR_CATALOG.md) (10,977 bytes, SHA-256: `6c476711732d8479e43690d565651c6c06df26615bfe57404e38e68e4c79872e`): Detector catalog across financial, credentials, PII, IP/code, business secrets (`UNREVIEWED`).
6. [COUNTRY_PACK_SPECIFICATION.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/COUNTRY_PACK_SPECIFICATION.md) (9,447 bytes, SHA-256: `f9576ef61efc88e990c76ae754dd4cb310ffadff53316fa71ee272995db985cb`): 8 national packs (IN, SG, US, UK, DE, PH, NG, JP) with checksum algorithms.
7. [CUSTOM_PATTERN_AND_DICTIONARY_DESIGN.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/CUSTOM_PATTERN_AND_DICTIONARY_DESIGN.md) (7,670 bytes, SHA-256: `6203cf3f993d0bb231ca3775b8ba3ae86d6ee8a95d73ea48408cbfa959a72ec2`): Aho-Corasick linear-time dictionary search, AST regex validator, 20ms timeout worker.
8. [NORMALIZATION_AND_EVASION.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/NORMALIZATION_AND_EVASION.md) (8,866 bytes, SHA-256: `e0ff052fec2ebf11815197f1f0fbc387dd523b17c805210a4dfb68997c48f219`): Unicode NFKC, confusable folding, zero-width stripping, bidirectional OffsetMapper.
9. [POLICY_SCHEMA_V2_SPECIFICATION.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/POLICY_SCHEMA_V2_SPECIFICATION.md) (8,699 bytes, SHA-256: `aa7c4587db1ec3ca5fe82d56b46187640c49fa5eb8fc686b2067756e18f27cf1`): Schema v2 JSON definition, capability locks, context evaluator.
10. [ENFORCEMENT_TIMING_AND_RESUMPTION.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/ENFORCEMENT_TIMING_AND_RESUMPTION.md) (8,688 bytes, SHA-256: `576efbe70517f8a7e0c4b2675971a80d4c9ae4bce811c77f093ae1ef917300df`): Synchronous fast-path, async deferred path, verified resumption, trusted user overrides.
11. [REDACTION_SPECIFICATION.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/REDACTION_SPECIFICATION.md) (6,678 bytes, SHA-256: `516fa8a892e624c9c223c6d67b2d29e3a62862d3128a1c97a5525bc86d63bb17`): Typed placeholders, right-to-left DOM replacement, mandatory re-inspection pass.
12. [ATTACHMENT_INSPECTION_DESIGN.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/ATTACHMENT_INSPECTION_DESIGN.md) (8,474 bytes, SHA-256: `95a706597793d987cbca7c8ebc6891eb8f167389cbe3561a7a102bb57a9e3805`): Offscreen Document isolation, PDF/DOCX/XLSX extractors, decompression bomb limits.
13. [DLP_TELEMETRY_SPECIFICATION.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/DLP_TELEMETRY_SPECIFICATION.md) (6,000 bytes, SHA-256: `92ce6876c5b0589d81d2e23971c0da985011f0163351d4911eb9e8e25d2c77d2`): Schema v2 telemetry event payload, size bins, closed platform identifiers.
14. [DLP_PRIVACY_MODEL.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/DLP_PRIVACY_MODEL.md) (6,775 bytes, SHA-256: `b67aa1a97d5a5601b3a1a47833076136be44d47d1f1c7d23fcbf158b4ecf7eb8`): Egress choke point, 3-class data crosswalk, zero profiling, runtime privacy canaries.
15. [DLP_TENANT_ASSET_SECURITY.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/DLP_TENANT_ASSET_SECURITY.md) (6,142 bytes, SHA-256: `37a77d4681665e751eb44d852a0a2df3d1cff0cb3a4bfb9f848937eb7df3886f`): Endpoint threat model, asset non-confidentiality, storage quotas and hygiene.
16. [INC4_THREAT_MODEL.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/INC4_THREAT_MODEL.md) (8,407 bytes, SHA-256: `b61b7fcf7c7c34d0b00512686ea737873836d5fc7e0cae25b59a0fca566270b2`): STRIDE analysis across DOM, IPC, and network boundaries.

---

### Questions 3, 4, 5, 6: Governance Register Audit (By Path, Hash, and Status)
`[RECORD_VERIFIED]`

| Register Question | Authoritative Governance Record Path | SHA-256 Checksum | Active Status & Metrics |
|:---|:---|:---|:---|
| **Q3: What is formally approved?** | [docs/ai-guardian/dlp/INC4_HUMAN_APPROVAL_REGISTER.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/INC4_HUMAN_APPROVAL_REGISTER.md) | `e38d14b730a3deef87f78231781f64f10142a6f72d14f939630651540fc64cce` | **0 items approved**. All human approval fields are `PENDING` / `UNRECORDED`. |
| **Q4: What remains provisional?** | [docs/ai-guardian/dlp/INC4_DECISION_APPROVAL_REGISTER.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/INC4_DECISION_APPROVAL_REGISTER.md) | `081abf957a50b1b007a4f74aff856326ad958e8f473c7d9fe3734f66efc136bc` | **15 decisions provisional** (DEC-INC4-01 through DEC-INC4-15 all reside in `PROVISIONAL`). |
| **Q5: Which permissions remain denied?** | [docs/ai-guardian/dlp/INC4_IMPLEMENTATION_PERMISSION_MATRIX.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/INC4_IMPLEMENTATION_PERMISSION_MATRIX.md) | `e8b396dd9ca1e719fcd6e748312ecb74338d70db288352e6f80cb59e882f06b1` | **19 permissions denied** (Rows P-01 through P-19 evaluate to `NO (DEFAULT)`). |
| **Q6: Which owner actions are outstanding?** | [docs/ai-guardian/dlp/INC4_OWNER_ACTIONS.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/INC4_OWNER_ACTIONS.md) | `1fe69bcfaf849ec9e3bec38b34e662ead1c967b66fa43e8372a70188ce770cd9` | **18 actions outstanding** (ACT-INC4-01 through ACT-INC4-18 all reside in status `OPEN`). |

#### Detailed Breakdown of Open Owner Actions by Timing Class:
- **Class `BEFORE_MODE_I` (Blocks Code Implementation):** 3 actions (`ACT-INC4-01` Increment 3.1 acceptance, `ACT-INC4-15` Invocation sign-off, `ACT-INC4-16` Permission matrix authorization).
- **Class `BEFORE_MERGE` (Blocks Merging to Main):** 3 actions (`ACT-INC4-04` independent code review, `ACT-INC4-05` AppSec regex approval, `ACT-INC4-06` Chrome manifest permission review).
- **Class `BEFORE_INCREMENT_5` (Blocks Next Product Milestone):** 3 actions (`ACT-INC4-02` CISO architecture acceptance, `ACT-INC4-03` architecture review board vote on decisions, `ACT-INC4-17` design baseline review).
- **Class `BEFORE_DEPLOYMENT` (Blocks Staging / Production Deployment):** 5 actions (`ACT-INC4-07` credential rotation, `ACT-INC4-08` PKI trust provisioning, `ACT-INC4-09` PostgreSQL provisioning, `ACT-INC4-10` live platform verification owner, `ACT-INC4-18` live smoke execution).
- **Class `BEFORE_ACTIVATION` (Blocks Capability Unlock):** 4 actions (`ACT-INC4-11` Works Council/Legal privacy sign-off, `ACT-INC4-12` compliance review of detector catalog, `ACT-INC4-13` production migration run, `ACT-INC4-14` executive risk committee capability unlock).

---

### Question 7: Remaining Technical Dependencies
`[ASSESSED]`

1. **Measurements Still Owed (Empirical Benchmarks):**
   - **Content-Script Minified & Gzip Bundle Size:** Budget cap is 35 KB (minified + gzip) in Chromium. Must be empirically verified once the engine bundle is compiled.
   - **Offscreen Document Parser Bundle Size:** Budget cap is 150 KB (minified + gzip). Must be measured after bundling document parsing libraries.
   - **Attachment Parsing Execution Latency:** Budget is $\le$ 1,500 ms at p95 for 10 MB synthetic documents (PDF, DOCX, XLSX). Requires measurement on declared reference hardware.
   - **Binary Transport IPC Throughput:** Bounded IPC transfer between content script, service worker, and offscreen document via `chrome.runtime.sendMessage` with chunked ArrayBuffers.
   - **Chrome Offscreen Document Reason Code:** Empirical validation that `chrome.offscreen.Reason.BLOBS` or `chrome.offscreen.Reason.DOM_PARSER` executes cleanly under Chromium without runtime rejection.
2. **Parser & Dependency Decisions:**
   - **DEC-INC4-04** (attachment format matrix & limits) and **DEC-INC4-12** (parser budget) require human disposition.
   - Addition of parser dependencies (`pdfjs-dist`, `mammoth`, `xlsx`) in `extension/package.json` requires Permission Matrix Row P-03 to evaluate to `YES`.
3. **Workspace Layout Constraints:**
   - Authoring `packages/dlp-engine` as a shared monorepo package requires Permission Matrix Row P-02 to evaluate to `YES` and formal resolution of `DEC-INC4-01`.

---

### Question 8: What Must Happen Before Implementation?
`[GOVERNANCE_AUDIT]`

Before transitioning from MODE D to MODE I, all 14 criteria of the INC4-005 consolidated release gate must be evaluated and satisfied:
1. **Criteria G-01 through G-08:** Formal human acceptance of Increment 3.1 must be recorded with a named human signatory, corporate role, authority charter, calendar date, explicit decision (`ACCEPTED`), accepted commit hash, and evidence of cleared `BEFORE_INCREMENT_4` owner actions.
2. **Criterion G-09:** Formal human sign-off on the Increment 4 Tier 1 design baseline.
3. **Criterion G-10:** Gating architectural decisions resolved (`DEC-INC4-01`, `DEC-INC4-02`, `DEC-INC4-05`, `DEC-INC4-11`, `DEC-INC4-12`, `DEC-INC4-14`, `DEC-INC4-15`).
4. **Criterion G-11:** Implementation Permission Matrix rows P-01 and P-02 authorized with `YES`.
5. *(Criteria G-12, G-13, and G-14 are already MET: design records intact, path guard active with 0 DB drift, scope strictly bounded).*

---

### Question 9: Minimum Approval Needed to Commence Controlled Engineering
`[GOVERNANCE_AUDIT]`

To unlock the minimal implementation scope (Stage 0 preflight benchmarks and Stage A shared DLP core), the following approvals are strictly required:
1. **Permission Matrix Rows P-01 and P-02 effectively `YES`:**
   - Row P-01: Modify application source (`extension/lib/**`, `server/**`).
   - Row P-02: Add `packages/dlp-engine` workspace package.
2. **Named Human Authority:** A natural person declaring their corporate governance role and citing the charter granting them milestone authorization.
3. **Explicit Increment 3.1 Acceptance:** Formal acceptance of Increment 3.1 commit `eaa2b34d...` to satisfy prerequisite Gate G-01..G-08.
4. **Acceptance of Increment 4 Mode D Design Baseline:** Human approval of the 16 Tier 1 sealed design records.

---

### Question 10: Complete Implementation Sequence (Crosswalk to INC4-006 & INC4-005)
`[SPEC_VERIFIED]`

Once authorized, implementation proceeds strictly in the following gated sequence per INC4-006 Section 3, mapped to INC4-005 phases and INC4-002 workstreams:

| Sequence Stage | INC4-006 Stage | INC4-005 Phase | INC4-002 Stage | Scope & Technical Deliverable | Primary Gating Prerequisite |
|:---|:---|:---|:---|:---|:---|
| **1** | **Stage 0** | Phase 0 | Pre-S1 | Feasibility benchmarks, bundle size verification, Chromium IPC spike | P-01, P-02, DEC-INC4-11 |
| **2** | **Stage A** | Phase 1 | Stage S1 | Shared DLP Core (`packages/dlp-engine`), vocabulary types, arithmetic confidence | P-01, P-02, DEC-INC4-01 |
| **3** | **Stage B** | Phase 1 | Stage S2 | Detection intelligence, 8 country packs, Unicode NFKC, confusable folding | DEC-INC4-03, DEC-INC4-06 |
| **4** | **Stage C** | Phase 1 | Stage S3 | Regex AST validator, ReDoS protection, terminable worker execution (20ms cap) | DEC-INC4-02 |
| **5** | **Stage P** | Phase 1.5 | Interim | Policy Schema v2 extension, contextual policy evaluation, capability lock checks | Stage A, Stage B |
| **6** | **Stages D & E** | Phase 2 | Stages S4, S5, S6| Enforcement timing, verified DOM resumption, web adapters, typed redaction | DEC-INC4-08, DEC-INC4-15 |
| **7** | **Stage F** | Phase 3 | Stage S7 | Attachment security, Chrome Offscreen Document, parser worker, format limits | P-03, P-05, P-06, DEC-INC4-04, 12 |
| **8** | **Stage G** | Phase 4 | Stage S8 | Privacy-safe telemetry, strict schema allowlisting, closed platform IDs | DEC-INC4-14 |
| **9** | **Stages H & I** | Phase 5 | Stage S9 | Verification spec execution (29 attack scenarios), mutation tests, benchmarks | P-07 (Chromium test profile) |
| **10**| **Final Gate** | Phase 6 | Closeout | Assembly of Mode V acceptance package, human sign-off recommendation | ACT-INC4-02, 03, 04, 17 |

---

## 3. Product Gap Assessment Against Section 6 Target Architecture

The following matrix evaluates each architectural component defined in Directive `SKANDA-AIG-EXT-INC4-007` Section 6 against current implementation, Increment 4 scope boundaries, and proposed change requests:

| Target Architecture Component | Current Implementation State `[CODE_VERIFIED]` | Missing for Increment 4 `[SPEC_VERIFIED]` | Beyond INC4-002 Scope (Change Request) `[RECORD_VERIFIED]` |
|:---|:---|:---|:---|
| **1. Local Extension Enforcement Context** | Content script and background worker active. Basic regex in `extension/lib/detectors.ts`. | DOM mutation observers, two-path submission lock, verified resumption, typed redaction write-back. | Non-standard platform adapters (Perplexity, Poe) $\rightarrow$ `CR-INC4-03` (Generic fallback only in Inc 4). |
| **2. Shared Detection Engine (`packages/dlp-engine`)** | Not implemented. | Monorepo package scaffold, deterministic confidence formulas, 8 country packs, Unicode NFKC normalizer. | Healthcare & extended HR/customer detectors $\rightarrow$ `CR-INC4-04` (Sealed catalog only in Inc 4). |
| **3. Offscreen Document & Parser Worker** | Not implemented. Manifest lacks `offscreen` permission. | `offscreen.html`, parser web worker, PDF/DOCX/XLSX extractors, decompression bomb caps. | Cloud-based or server-side attachment sandboxing $\rightarrow$ Strictly prohibited. Local isolation only. |
| **4. Background Service Worker** | Active (`background.ts`). Implements policy caching, outbox storage, device enrollment. | Policy Schema v2 evaluator, capability lock verification, offline rate limiting. | Administrative telemetry retention engine $\rightarrow$ `CR-INC4-06` (Schema reuse only in Inc 4). |
| **5. Backend Core Services (`/api/v1/ai-guardian/`)** | Authenticated routes for devices, policies, and telemetry active. | Schema v2 endpoint contract compatibility. | Rebuilding authentication middleware / ABAC $\rightarrow$ `CR-INC4-10` (Reuse existing guards only). |
| **6. Policy Governance & Signing** | Full draft, approve, ECDSA P-256 signing, and revocation workflow implemented. | Policy Schema v2 payload validation and compiler. | User, group, and department policy targeting $\rightarrow$ `CR-INC4-05` (Deferred under `DEC-INC4-10`). |
| **7. Telemetry Ingestion & Audit Pipeline** | Schema validation middleware and Class A substring denylist choke point implemented. | Domain hash verification and Schema v2 event logging. | Event-driven GRC / automated risk creation bus $\rightarrow$ `CR-INC4-09` (HTTP telemetry port only in Inc 4). |
| **8. Enterprise Administration & UI Dashboards** | No administrative UI components exist. | None (Frontend UI is out of scope for Increment 4). | Web overview dashboard, policy authoring UI, device console $\rightarrow$ `CR-INC4-01`, `CR-INC4-02` (Increment 5). |
| **9. Database Infrastructure & Persistence** | Local SQLite (`data/skanda.sqlite`) active. Migrations 001–017 run. Migrations 018–021 proposed. | Schema v2 event tables (rehearsed on disposable DBs only). | Production PostgreSQL RLS & table partitioning $\rightarrow$ `CR-INC4-08` (Documented as `NOT_VERIFIED`). |
| **10. DevSecOps & Deployment Architecture** | Local build scripts and test runners active. | Mode D DevSecOps readiness assessment document. | CI/CD pipeline modification, production key provisioning, extension store publishing $\rightarrow$ `CR-INC4-11`. |

---

## 4. Critical Path and Human Approval Milestones

```
+----------------------------------------------------------------------------------------------------+
| MILESTONE 1: ENGINEERING AUTHORIZATION GATE (BLOCKING TRANSITION TO MODE I)                        |
| Required Human Inputs:                                                                             |
| - Permission Matrix Rows P-01 and P-02 authorized with YES                                          |
| - Named Human Signatory & Authority Charter recorded                                               |
| - Increment 3.1 formal acceptance signed (Commit eaa2b34d...)                                      |
| - Gating Decisions resolved: DEC-INC4-01, DEC-INC4-02, DEC-INC4-05, DEC-INC4-11, DEC-INC4-12, 14, 15 |
| Unlocks: MODE I Stages 0, A, B, C, and P (Shared Engine, Detectors, Regex Security, Policy v2)      |
+----------------------------------------------------------------------------------------------------+
                                                  |
                                                  v
+----------------------------------------------------------------------------------------------------+
| MILESTONE 2: ATTACHMENT & BROWSER INTERCEPTION AUTHORIZATION GATE                                  |
| Required Human Inputs:                                                                             |
| - Permission Matrix Rows P-03, P-05, and P-06 authorized with YES (Dependencies & Manifest)        |
| - Decision DEC-INC4-04 (attachment format matrix & bounds) approved                                |
| - Owner Action ACT-INC4-06 (Chrome manifest permission review) cleared                             |
| Unlocks: MODE I Stages D, E, and F (Adapters, Typed Redaction, Offscreen Document, Parsers)        |
+----------------------------------------------------------------------------------------------------+
                                                  |
                                                  v
+----------------------------------------------------------------------------------------------------+
| MILESTONE 3: TELEMETRY & DYNAMIC TESTING AUTHORIZATION GATE                                        |
| Required Human Inputs:                                                                             |
| - Permission Matrix Row P-07 authorized with YES (Dynamic Chromium test profile)                   |
| - Decision DEC-INC4-14 (destination-domain telemetry boundary) approved                            |
| Unlocks: MODE I Stages G, H, and I (Telemetry Choke Point, 29 Attack Tests, Performance Benchmark)  |
+----------------------------------------------------------------------------------------------------+
                                                  |
                                                  v
+----------------------------------------------------------------------------------------------------+
| MILESTONE 4: ENGINEERING COMPLETION RECOMMENDATION (MODE V READ-ONLY VERIFICATION)                 |
| Executor Actions:                                                                                  |
| - Execute 101+ unit, integration, and security regression tests (100% pass)                        |
| - Verify authoritative database data/skanda.sqlite remains 100% bit-identical                      |
| - Assemble canonical acceptance package (Security test, Performance, Accuracy, Changes)            |
| - Issue recommendation: EXIT_CRITERIA_MET (Executor cannot sign acceptance)                        |
+----------------------------------------------------------------------------------------------------+
                                                  |
                                                  v
+----------------------------------------------------------------------------------------------------+
| MILESTONE 5: EXECUTIVE GOVERNANCE & PRODUCTION ACTIVATION (HUMAN GATES ONLY)                       |
| Required Human Actions:                                                                            |
| - CISO Architecture & Threat Model Acceptance (ACT-INC4-02)                                        |
| - Lead Technical Assurance Independent Code Review (ACT-INC4-04)                                   |
| - Works Council / Legal Privacy Approval for Content Inspection (ACT-INC4-11)                      |
| - Designated Compliance Reviewer sign-off on Detector Catalog (ACT-INC4-12)                        |
| - Executive Risk Committee formal capability unlock (ACT-INC4-14)                                  |
| Unlocks: Production Deployment & Eligibility for Increment 5 Authorization                         |
+----------------------------------------------------------------------------------------------------+
```

---

## 5. Path Guard & Database Immutability Attestation
`[CODE_VERIFIED]`

- **Authoritative Database:** `data/skanda.sqlite`
  - Byte Size: `5,566,464 bytes`
  - SHA-256 Digest: `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea`
  - Drift from Preflight Baseline: **`0 bytes (Bit-Identical)`**
- **Git Working Tree Status:** Zero application source files, zero test files, zero package configurations, and zero database migration files modified. All additions strictly confined to documentation in `docs/ai-guardian/dlp/` and temporary verification tooling in `scratch/`.
- **Path Guard Attestation:** Verified clean by `scratch/inc4_path_guard.cjs` (`[PATH_GUARD_OK]`).

---

## 6. Conclusion & Operating Stance

Directive `SKANDA-AIG-EXT-INC4-007` was ingested and audited under strict governance rules. Because no new human authorization evidence was provided in the Invocation block, the execution maintains:
- **Operating Mode:** **`MODE D (Design Only)`**.
- **Classification:** **`BLOCKED_BY_HUMAN_AUTHORIZATION`**.
- **Next Immediate Step:** Await explicit human completion of the Invocation block before entering MODE I.
- **Milestone Boundary:** Execution is halted at the Increment 4 gate. **Increment 5 has NOT been started and is strictly NOT AUTHORIZED.**
