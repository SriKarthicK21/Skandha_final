# SKANDA AI GUARDIAN — Production Go-Live Gate Report

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D20` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Deliverable | `#20 — AIG_PRODUCTION_GO_LIVE_GATE_REPORT.md` (§9.5) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |
| Assessed Go-Live Verdict | **FAIL (Mandatory P0 Blocker Override Active)** |

## Label Legend
- **FACT** (`EVD-nnn`) | **ASSUMPTION** (`ASM-nn`) | **RECOMMENDATION** | **UNVERIFIED CLAIM**

---

## 1. Executive Gate Decision & Governance Notice
- **Assessed Overall Go-Live Decision:** **`FAIL`** (`EVD-001`–`EVD-019`).
- **Independence Boundary (§9.5):** Every assessment below represents **`AI_EXECUTOR_SELF_REVIEW` (`ASSESSED RESULT ONLY`)**. **Independent security, legal, and operational validation (`G17`) is a separate post-remediation human activity**; an automated audit cannot declare itself independent or approve production launch.
- **Mandatory Blocker Override (§9.3, §9.5):** Because **`11` open P0 findings across `5` escalation clusters (`ESC-P0-01`–`ESC-P0-05`)** exist in baseline/working-tree code, Go-Live Approval is forced to **`FAIL`** regardless of isolated unit test pass counts (`26/34` T2 checks).

---

## 2. Production Readiness Maturity Model & Domain Scorecard (§9.2–§9.3)

| Level | Name | Required Criteria & Evidence Standard |
|---|---|---|
| `0` | `Not Implemented` | Capability absent or purely documentation/mock UI. |
| `1` | `Foundational` | Core code primitives/types/modules written (may be `WT_ONLY`), with major wiring gaps or P0 defects. |
| `2` | `Functional` | Single-node / mocked / local execution passes unit tests, lacking enterprise integration or PG RLS. |
| `3` | `Integrated` | End-to-end flow (`UI -> API -> Service -> PG RLS -> Enforcement -> Audit`) integrated and verified. |
| `4` | `Security Validated` | Zero open P0/P1 findings; executed negative security, isolation, browser E2E & load suites pass. |
| `5` | `Production Verified` | Independent external assurance + live operational telemetry/DR drills verified (`Cannot be awarded by read-only audit`). |

| Domain | Deliverable | Weight | Open P0s | Raw Level | P0 Override Cap | Final Level | Primary Evidence / Blocker |
|---|---|---|---|---|---|---|---|
| `D1` Browser Extension Security | `#5` | `2` | `1` (`AIG-FND-010`) | `1` | `<= 2` | **`1`** | Egress disabled; hardcoded rules; zero DNR/MDM (`EVD-015`) |
| `D2` Telemetry Ingestion | `#6` | `3` | `1` (`AIG-FND-007`) | `1` | `<= 2` | **`1`** | Bearer vs DPoP broken; human JWT collision; synchronous SQLite (`EVD-016`) |
| `D3` Zero Trust & HMAC/DPoP | `#7` | `3` | `4` (`AIG-FND-003..006`) | `1` | `<= 2` | **`1`** | `akv-wrap:hex` plaintext DEK; RAM keys; DB-absent bypass; optional `ath` (`EVD-017`) |
| `D4` DLP & Classification | `#8` | `3` | `1` (`AIG-FND-011`) | `1` | `<= 2` | **`1`** | `28.57%` FPR; incomplete redactor; `0%` code/SSN/PHI/ja recall (`EVD-012`) |
| `D5` Privacy-First Architecture | `#9` | `3` | `1` (`AIG-FND-008`) | `1` | `<= 2` | **`1`** | `deviceRoutes` exposes `user_id` without RBAC/privacy lock (`EVD-018`) |
| `D6` Policy & Enforcement | `#10` | `2` | `1` (`AIG-FND-010`) | `1` | `<= 2` | **`1`** | Content script ignores signed `ExtensionPolicyStore`; no admin HTTP API (`EVD-019`) |
| `D7` Security Incident Lifecycle | `#11` | `1` | `0` | `0` | N/A | **`0`** | Zero incident correlation or `CapaLifecycleEngine` linkage (`EVD-011`) |
| `D8` AI Security & Intelligence | `#12` | `1` | `0` | `1` | N/A | **`1`** | `GeminiProviderAdapter` fails closed (`Mode P`), zero AIG AI triage wired (`EVD-013`) |
| `D9` Enterprise Integrations | `#13` | `1` | `0` | `0` | N/A | **`0`** | Zero Entra ID / Sentinel / Intune / Jira / Slack AIG connectors (`EVD-011`) |
| `D10` Database & Multi-Tenant | `#14` | `3` | `4` (`AIG-FND-001,002,008,009`) | `1` | `<= 2` | **`1`** | `WT_ONLY`; unapplied SQLite schemas `018..021`; `sqlite_master` guards; RBAC `46/47` (`EVD-009, 013`) |
| `D11` Production Operations | `#15` | `1` | `0` | `0` | N/A | **`0`** | Runtime throughput `NOT MEASURED`; zero SLOs, DLQ, TTL purge, or runbooks (`EVD-011`) |
| `D12` Testing & Assurance | `#16` | `2` | `1` (`AIG-FND-009`) | `2` | `<= 2` | **`2`** | `26/34` T2 checks pass, 4 HTTP suites blocked on loopback, no browser E2E (`EVD-013, 014`) |
| **AGGREGATE** | — | **`25`** | **`11` unique P0s** | — | **Go-Live = `FAIL`** | **Weighted Mean: `0.96 / 5.00` · Minimum Domain: `0`** | **Cannot pass Stage 3 (`Integrated`) or Stage 4 (`Security Validated`)** |

---

## 3. Go-Live Readiness Gates (`G0`–`G17` Assessed Results)

| Gate | Criterion Summary | Assessed Result | Conditions & Blocking Findings / Owner for Independent Sign-off |
|---|---|---|---|
| `G0` | Audit baseline & write-scope integrity | **`PASS`** | Assessed strictly inside `docs/ai-guardian/production-readiness/**` (`CHK-A..CHK-D`). Owner: Audit Executor. |
| `G1` | Clean VCS commit baseline & CI build/test gates | **`FAIL`** | `AIG-FND-001`: Entire runtime (`extension/**`, `server/services/aiGuardian/**`) uncommitted (`WT_ONLY`); no CI pipeline. Owner: Eng Lead. |
| `G2` | PostgreSQL schema migrations & `FORCE ROW LEVEL SECURITY` | **`FAIL`** | `AIG-FND-002`: `018`–`021` unapplied in `docs/`, SQLite-only, `sqlite_master` guards, `global.activeDatabase` unassigned. Owner: DB Architect. |
| `G3` | End-to-end multi-tenant isolation matrix (`API × DB × Cache × SSE`) | **`FAIL`** | `AIG-FND-002`, `AIG-FND-008`, plus `4` sandbox-blocked HTTP isolation suites (`NOT_TESTED` under live sockets). Owner: Security Architect. |
| `G4` | Device cryptographic enrolment & server-side binding | **`PASS_WITH_CONDITIONS`** | Protocol verified on `:memory:` SQLite, but `activeDatabase` unset in `server.ts` & browser key is software-only WebCrypto. Owner: Security Architect. |
| `G5` | DPoP sender-constrained auth, mandatory `ath` & atomic replay store | **`FAIL`** | `AIG-FND-005` (fail-open DB fallback bypasses revocation), `AIG-FND-006` (optional `ath`, unscoped tokens). Owner: Security Architect. |
| `G6` | Zero-trust payload integrity & extension-to-server transport | **`FAIL`** | `AIG-FND-006`, `AIG-FND-007`: Extension sends `Bearer` to `localhost:3000`, blocked by `authenticateTenant`, zero payload HMAC (`CLM-03`). Owner: AppSec Lead. |
| `G7` | Production KMS/Vault key custody & non-plaintext DEK wrapping | **`FAIL`** | `AIG-FND-003` (`akv-wrap:hex` plaintext DEK), `AIG-FND-004` (`LocalKeyProvider` RAM-only & throws in prod). Owner: DevSecOps Lead. |
| `G8` | RBAC & Segregation of Duties enforcement across all admin routes | **`FAIL`** | `AIG-FND-008` (`deviceRoutes` lacks RBAC), `AIG-FND-009` (`rbac-authorization.test.ts` fails 1/47). Owner: IAM Lead. |
| `G9` | Deterministic DLP detection accuracy & complete redaction | **`FAIL`** | `AIG-FND-011` (`28.57%` FPR; redactor skips cards/bank/unspaced Aadhaar), `AIG-FND-014` (`0%` code/SSN/PHI/ja; binary docs blocked). Owner: DLP Architect. |
| `G10` | Privacy-first enforcement, pseudonymisation & break-glass workflow | **`FAIL`** | `AIG-FND-008` (`GET /device` returns raw `user_id` without privacy lock), `AIG-GAP-011` (no cohort>=5 or break-glass). Owner: Privacy Officer / DPO. |
| `G11` | Policy authoring control plane & synced JWS extension evaluation | **`FAIL`** | `AIG-FND-010` (`content.ts` executes hardcoded rules), `AIG-FND-017` (no admin HTTP lifecycle endpoints). Owner: Policy Lead. |
| `G12` | Browser extension hardening, live E2E & enterprise MDM deployment | **`BLOCKED`** | `AIG-FND-012` (no DNR/MDM profiles), `AIG-FND-013` (dual outboxes), zero Chrome Playwright tests. Owner: Endpoint Engineer. |
| `G13` | Incident correlation, deduplication & `CapaLifecycleEngine` wiring | **`FAIL`** | `AIG-FND-018`: Zero correlation or notification triggers after telemetry insertion. Owner: SecOps Lead. |
| `G14` | Governed AI triage (`ProviderRouter`) & SIEM/Entra/ITSM integrations | **`NOT_TESTED`** | Unimplemented capabilities (`AIG-FND-023`, `AIG-GAP-017`, `AIG-GAP-018`). Owner: Enterprise Architect. |
| `G15` | Production scalability, rate limits, DLQ, retention TTL & DR runbooks | **`FAIL`** | `AIG-FND-016`, `AIG-FND-024`: Synchronous SQLite, no rate limit, no DLQ, no TTL cleanup, runtime load `NOT MEASURED`. Owner: SRE Lead. |
| `G16` | Admin Console UI, WCAG 2.2 AA & honest landing claim governance | **`FAIL`** | `AIG-FND-015` (mock NRIC UI), `AIG-FND-020` (no WCAG audit), `CLM-01..06` marketing overstatements. Owner: Product Owner. |
| `G17` | Independent security pentest, privacy/legal sign-off & executive approval | **`FAIL`** | Mandatory override: Open P0/P1 blockers prevent release candidate promotion; requires post-remediation independent review + HA record. Owner: CISO & Legal. |

---

## 4. Product Status Transition Criteria & Recommendation (§9.6)

| Product Lifecycle Status | Objective Entry / Exit Thresholds | AIG Status Match? |
|---|---|---|
| `ROADMAP` | Architecture/ADRs documented; zero runnable prototype. (`HEAD eaa2b34d` is near here: `0%` verified, `3.6%` partial via platform libs). | Passed (for `WT` code) |
| **`IN_DEVELOPMENT`** *(RECOMMENDED)* | Active uncommitted prototypes & unit suites exist (`WT`: `0%` verified, `23.9%` partial), **open P0/P1 blockers (`11` P0s)**, end-to-end integration incomplete (`Minimum Domain = 0`). | **MATCHES REALITY** |
| `FEATURE_COMPLETE` | Zero open P0s; all P1 capabilities wired E2E (`HEAD` committed); Verified+Partial `>= 85%`; Minimum Domain `>= 2`. | FAILS (`0%` verified; `11` P0s) |
| `SECURITY_VALIDATION` | `G1..G12` PASS; PG RLS & KMS verified; `0` P0s & `<= 2` P2s; Minimum Domain `>= 3`; ready for pentest/independent assurance. | FAILS (`G1..G11` FAIL) |
| `RELEASE_CANDIDATE` | `G0..G16` PASS; independent security validation (`G17`) & DPIA legal sign-off in progress; Minimum Domain `>= 4`. | FAILS |
| `PRODUCTION_READY` | `G0..G17` ALL PASS; signed Human Authority (`HA`) & external pentest/DPIA/load verification complete; Domain levels `>= 4` (`5` on core controls). | FAILS |

- **RECOMMENDATION (Product Status):** Maintain official displayed status as **`IN_DEVELOPMENT`** (consistent with existing landing card **`ROADMAP / IN DEVELOPMENT`** — per Directive §2.1 & §9.6, **displayed status is NOT altered**). Do **not** market or sell as General Availability (`PRODUCTION_READY`) or limited enterprise trial until at minimum all `5` P0 escalations (`ESC-P0-01`–`ESC-P0-05`) and critical `P1` operational gates (`G1`–`G13`, `G15`–`G16`) pass independent verification.
