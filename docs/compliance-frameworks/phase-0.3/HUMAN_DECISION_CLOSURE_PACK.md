# PHASE 0.3 — HUMAN DECISION CLOSURE PACK (§2)

- **Executive Summary:** Zero human approvals have been granted (`INVOCATION` empty). **Seven parallel decision tracks (`A`–`F`)** govern closure of Skanda's remaining security, data-protection, schema, licensing, product-alignment, and release gates. Unblocked hardening (`UNIT-01..04`) is validated in `scratch/cf-phase-0-2-integration/`, while high-risk code mutations remain fail-closed (`PATCH_ONLY`).

---

## 1. Decision Dependency Matrix (By Approval Class & Domain)

| ID | Category (`A`–`F`) | Business Owner | Technical Owner | Security / Regulatory / Operational Impact | Dependent Units | Current Status | Required Closure Evidence | Consequence of Non-Approval |
|---|---|---|---|---|---|---|---|---|
| `AIG-DEC-007` *(Cross-ref `SC01`/`HR01`)* | **A. Security**<br>**E. Platform Eng** | CISO / VP Eng | Platform Eng Owner | **CRITICAL:** Eliminates `GRC_ANALYST` (25 perms) fallback leak on unknown/prototype/`AUDITOR` inputs; affects malformed/unmapped user sessions (`HTTP 403`). | `UNIT-06`, all prod releases | `PENDING_HUMAN_DECISION` | Signed `HA-1..HA-8` (or formal delegation) + owner pre-flight DB unmapped-role count | CRITICAL security finding stays OPEN; merge & production release permanently blocked |
| `CF-DEC-01` | **A. Security**<br>**E. Platform Eng** | Product / Sec Owner | Platform Eng Owner | Resolves legacy aliases (`AUDITOR`, `EMPLOYEE`, `VENDOR`) without executor guessing. | `UNIT-06` | `PENDING_HUMAN_DECISION` | Ratified explicit alias map | Implicit legacy accounts receive `403` once fail-closed ships |
| `CF-DEC-02` | **F. Product**<br>**C. Legal** | Product Owner | GRC Backend Lead | Governs existing tenant activations of HIPAA/NIST/PCI/CIS (flagged cleanly by `UNIT-04` until decided). | `UNIT-07` | `PENDING_HUMAN_DECISION` | Owner read-only `cm_applicability_decisions` count + UX disposition | Existing tenant rows stay flagged; strict retroactive block cannot ship |
| `CF-DEC-03` | **F. Product** | Product Owner | Frontend Lead | Governs `IN_DEVELOPMENT` UI preview disclosure policy (`Landing` vs `Marketplace`). | Consumer UI (`UNIT-03` follow-up) | `PENDING_HUMAN_DECISION` | Signed preview & disclosure policy | Inconsistent `IN_DEVELOPMENT` vs `Available` UI copy persists |
| `CF-DEC-04` | **C. Legal**<br>**B. Business** | General Counsel / CEO | GRC Architect | Blocks commercial import, tenant display, & AI retrieval for `PCI_DSS_V4_0_1` & `CIS_CONTROLS_V8`. | `UNIT-08` (Sprints 2 & 4) | `PENDING_HUMAN_DECISION` | Executed commercial licences OR authorized customer-supplied workflow policy | PCI DSS & CIS remain `BLOCKED_ON_LICENSED_SOURCE` (`403`) |
| `CF-DEC-05` | **C. Legal** | General Counsel | Regulatory SME | Confirms public-domain basis for HIPAA/NIST & legal disposition of existing `src/data/iso*` texts. | `UNIT-08` (Sprints 1 & 3), `CR-P01-ISO-LEGAL-01` | `PENDING_HUMAN_DECISION` | Written Legal determination | HIPAA & NIST cannot leave `LEGAL_REVIEW_REQUIRED` |
| `CF-DEC-06` | **C. Legal** | General Counsel / Release Lead | DevSecOps | Disposition of historical proprietary text in Git commit history. | Release Governance | `PENDING_HUMAN_DECISION` | Risk acceptance or authorized history cleanup window | Historical commits retain prior ISO/PCI text |
| `CF-DEC-07` | **D. DB Owner**<br>**E. Platform Eng** | CTO / Eng Lead | Migration Owner | Resolves `017` (PPG vs Onboarding) & `018` (AI Guardian vs Onboarding) collisions; approves `017..025+` table & `schema_migrations` checksum upgrade. | `UNIT-09`, CI, Sprints 1–4 DDL | `PENDING_HUMAN_DECISION` | Signed allocation registry + owner-run `schema_migrations` output | New migrations blocked from safe sequential merge |
| `CF-DEC-08` | **A. Security**<br>**F. Product** | CISO / Compliance Lead | Evidence Platform Lead | Designates Quarantine Review Owner & triage SLA before changing upload outcomes (`UNIT-05`). | `UNIT-05` (`CR-P01-SECP-01`) | `PENDING_HUMAN_DECISION` | Named Quarantine Review Role + workflow SOP | Regulated-data upload blocking/quarantine stays unintegrated across routes |
| `CF-DEC-09` | **A. Security**<br>**E. Platform Eng** | CISO / FinOps | AppSec Lead | Approves ClamAV, OCR (`tesseract`/`pdf`), KMS encryption & OSCAL dependencies. | Future Sprints, PDF screening | `PENDING_HUMAN_DECISION` | Dependency security/licence approval | PDFs remain `UNINSPECTABLE` quarantine; no real AV/OCR beyond regex/EICAR |
| `CF-DEC-10` | **C. Legal**<br>**A. Security** | DPO / Legal / CISO | Security Architect | Maintains `NOT_ACCEPTED_WITH_SCREENING` vs future BAA/PCI DSS CDE storage stance. | `UNIT-05`, Storage policy | `PENDING_HUMAN_DECISION` | BAA / PCI AoC readiness & architectural sign-off | PHI/CHD/SAD remains strictly disallowed from ingestion |
| `CF-DEC-11` | **B. Business**<br>**E. Platform Eng** | VP Eng / FinOps | AI Platform Lead | Authorizes credential var, budget & model for live AI probe beyond `NOT_CONFIGURED`. | `AI Gateway` live probes | `PENDING_HUMAN_DECISION` | Live verification warrant (model, budget, synthetic scope) | AI readiness stays `NOT_CONFIGURED` / `DISABLED` |
| `CF-DEC-12` | **F. Product**<br>**E. Platform Eng** | Respective Programme Owners | Cross-team Eng Leads | Authorizes consumer PRs (`Landing`, `EntitlementPort`, `Onboarding`, `TelemetryConnectors`, `SecureEvidencePipeline`, `AI Gateway`, `CI`). | Cross-programme alignment | `PENDING_HUMAN_DECISION` | Per-owner PR/Change-Request approval | API enforces backend rules, but non-owned UI/pipelines stay decoupled |
| `CF-DEC-13` | **F. Product**<br>**A. Security** | Risk / Doc / ZTNA Owners | Feature Leads | Cleans unsupported `'PRODUCTION_VERIFIED'` strings (`EnterpriseRiskIntelligenceEngine`, `EnterpriseDocumentationEngine`). | Trust & Claims integrity | `PENDING_HUMAN_DECISION` | Owner cleanup commits | Residual unsupported labels remain in sibling modules |
| `CF-DEC-14` | **E. Platform Eng**<br>**B. Business** | Eng Manager | Release Lead | Assigns named human reviewer & merger; approves shell/CI Node `v22.23.5` `PATH` stabilization & merge conflict plan (`frameworkFactoryRoutes.ts`, `frameworkMasterCatalogData.ts`, `frameworkFactoryTypes.ts`). | Merging `UNIT-01..04` | `PENDING_HUMAN_DECISION` | Named human reviewer + merge warrant | `UNIT-01..04` remain `APPLIED_IN_INTEGRATION_WORKTREE` |

---

## 2. Decision-to-Blocker Grouping Summary

- **Blocks RBAC Integration:** `AIG-DEC-007`, `CF-DEC-01`
- **Blocks Evidence Pipeline Integration (`UNIT-05`):** `CF-DEC-08`, `CF-DEC-10`, `CF-DEC-12` (`CR-P01-SECP-01`)
- **Blocks Database Migration Allocation & CI:** `CF-DEC-07`
- **Blocks Framework Content Ingestion & Distribution (`UNIT-08`):** `CF-DEC-04`, `CF-DEC-05`
- **Blocks AI Provider Live Activation:** `CF-DEC-11`, `CF-DEC-12` (`Policy Generation` co-owner)
- **Blocks Authoritative Merge & Production Release:** **ALL** above + `CF-DEC-02`, `CF-DEC-03`, `CF-DEC-06`, `CF-DEC-09`, `CF-DEC-13`, `CF-DEC-14`
