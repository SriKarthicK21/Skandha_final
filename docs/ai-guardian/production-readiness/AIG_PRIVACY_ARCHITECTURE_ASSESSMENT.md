# SKANDA AI GUARDIAN — D5: Privacy-First Architecture Assessment

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D09` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Domain | `D5 — Privacy-First Architecture` (Deliverable #9) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

## Label Legend
- **FACT** (`EVD-nnn`) | **ASSUMPTION** (`ASM-nn`) | **RECOMMENDATION** | **UNVERIFIED CLAIM**

---

## 1. Scope & Privacy Baseline
Assesses server-side enforcement of Claim `CLM-02` (*"individual surveillance and employee monitoring strictly locked"*), individual-level attribution paths, break-glass workflow requirements, data retention, and DPIA/regulatory inputs (making zero legal compliance claims per §7 D5).

---

## 2. Server-Side Exposure Enumeration (`CLM-02` Verification)

| Exposure Path | Code Path (`HEAD` / `WT`) | Current Behaviour (`FACT`) | Privacy Control Verdict |
|---|---|---|---|
| 1. Device Registry API (`GET /device`, `GET /device/:id`) | `server/routes/deviceRoutes.ts:251-289` (`WT_ONLY`) | Returns `id`, `user_id`, `status`, `last_heartbeat`, `browser_family` per device for **any** logged-in tenant user (`no RBAC` & **no `EMPLOYEE_MONITORING` ActivationLock check**!). | **EXPOSED — P0 (`AIG-FND-008`)** |
| 2. Telemetry Batch Ingestion Payload | `server/services/aiGuardian/telemetry/privacyGuard.ts` (`WT_ONLY`) | Enforces 13-key allowlist & 26 Class A keywords, bare FQDN `destination_domain`, SHA-256 `destination_path_hash`. *Gap:* metadata string values (`<=256` chars) not scanned for PII/prompts. | **PARTIALLY GATED** |
| 3. Core Persistence Key Blobs (`auth_store`, `grc_database`) | `server/lib/persistenceKeyGuard.ts` (`WT_ONLY`) | Refuses keys starting with `aig_`, `ai_guardian`, `ai-guardian` inside core blob persistence (`7/7` unit assertions pass in `persistence-tenant-isolation.test.ts`). | **GATED** |
| 4. Telemetry Containment (`START_SYNTHETIC_TELEMETRY`) | `server/services/aiGuardian/telemetryContainment.ts` (`WT_ONLY`) | Fails closed on production/staging (`shouldStartSyntheticTelemetry`), preventing fake employee logs in prod (`ws1-telemetry-containment.test.ts` PASS). | **GATED** |
| 5. Shadow AI UI (`FEATGenAIRiskSentinel.tsx`) | `src/components/mas/realtime/FEATGenAIRiskSentinel.tsx:140-193` (`HEAD+WT`) | Displays hardcoded mock sample `PRM-9821..9818` containing mock `userDepartment`, `userRole`, `NRIC`, and `promptSnippet`. Not DB-backed. | **UI_ONLY MOCK (`AIG-FND-015`)** |
| 6. Activation Lock Engine (`activationLock.ts`) | `server/services/aiGuardian/activationLock.ts` (`WT_ONLY`) | `EMPLOYEE_MONITORING` defaults `LOCKED` in RAM/SQLite with SoD requester != approver check (`ws7-activation-lock.test.ts` PASS). **Zero DB wired in `server.ts`** (`setDatabaseConnection()` uncalled). | **PARTIAL / RAM ONLY IN `server.ts`** |
| 7. Logs & AI Error Scrubbing | `payloadPrivacy.ts` (`WT_ONLY`), `tests/ai-guardian/no-ai-content-in-logs.test.ts` (`HEAD+WT`) | `sanitizeForInstrumentation` allowlists log fields (`0` violations across `70` AI log calls in T2 check). | **GATED (on checked AI paths)** |
| 8. Exports, Reports, Admin Search, Cohort Dashboards | Platform routes (`server/*`) | Dedicated AIG telemetry export/query routes do **not** exist yet; cohort size thresholding (`>= 5`) and pseudonymous actor tokens are **not** built. | **ABSENT (`AIG-GAP-011`)** |
| 9. Data Retention / Automatic Purge | `server/services/aiGuardian/*` | Zero retention TTL / automated purge cron jobs for `aig_telemetry_events` (`021`) or `aig_device_dpop_replays` (`020`). | **ABSENT (`AIG-GAP-012`)** |

---

## 3. Target Privacy-First Design (`RECOMMENDATION`)
1. **Default Pseudonymous Identity:** Enrollment separates administrative `device_id -> employee_ref_encrypted` (held under vault-wrapped tenant envelope in isolated privacy table `aig_privacy_identity_vault`) from analytics/telemetry tables (`aig_telemetry_events` stores only `actor_pseudonym_hmac = HMAC(tenant_epoch_salt, user_id)` or `device_id`, never `email`/`user_id`).
2. **Minimum Cohort Aggregation Floor (`K >= 5`):** Dashboards and APIs refuse group-by breakdowns (`department`, `location`, `role`) whenever distinct users in a bucket `< 5`, preventing singling out.
3. **Dual-Custody Break-Glass Re-Identification Workflow (`AIG-GAP-011`):** Resolving `device_id -> employee` requires:
   - Purpose code + security/legal ticket reference,
   - `EMPLOYEE_MONITORING` gate unlocked + dual approval (`Requester = SecOps`, `Approver = Privacy Officer / DPO` with SoD check),
   - Time-bounded grant (`max 4h`), immutable `DurableAuditLedger` entry, and optional automated employee transparency notification.
4. **ABAC Policy Enforcement & Privileged Access Logging:** Wrap `deviceRoutes.ts` behind RBAC permissions + Privacy Policy Middleware (`PolicyGovernance` + `ActivationLockGuard`).

---

## 4. Jurisdictional & Regulatory Landscape (DPIA Inputs Only — No Compliance Claims)
Provided solely for the Privacy Officer and Legal Counsel to verify before regional deployment:
- **EU / UK GDPR:** Lawful basis under Art. 6(1)(f) legitimate interest or Art. 6(1)(c) security obligation vs strict necessity/proportionality; Art. 25 Data Protection by Design & Default (pseudonymisation, metadata-only default); Art. 35 mandatory DPIA prior to workplace AI monitoring rollout; Art. 88 national employment-context rules (e.g., German *Betriebsrat* Works Council / French *CSE* co-determination consultation **before** technical deployment).
- **India DPDP Act 2023 & Rules:** Notice & purpose-limitation safeguards if personal employee data is processed (Note: India MeitY Rules commencement status and Sec. 7(i) employment exemptions require current statutory counsel confirmation).
- **US State Monitoring Notice Laws:** E.g., California CPRA employee notice at collection, New York Civil Rights Law §52-c, Connecticut Conn. Gen. Stat. §31-48d, and Delaware §19-705 requiring prior written electronic monitoring notice & acknowledgment.
- **Transparency Template Prerequisites:** Employee Acceptable Use Notice & Browser Extension Privacy Notice linking to Skanda's metadata-only scope.

---

## 5. Findings (`AIG-FND-*`) & Gaps (`AIG-GAP-*`)
- **`AIG-FND-008` (Critical / P0, `ESC-P0-04`):** `deviceRoutes.ts` returns per-device `user_id` attribution without RBAC or `EMPLOYEE_MONITORING` ActivationLock gate. -> Gaps **`AIG-GAP-010`**, **`AIG-GAP-011`**.
- **`AIG-FND-015` (Medium / P1):** `FEATGenAIRiskSentinel.tsx` exposes hardcoded sample raw prompt snippets & NRIC numbers (`PRM-9821`). -> Gap **`AIG-GAP-012`**.

---

## 6. Target Design, Tests & Domain Maturity
- **Required Tests:** Route-level ABAC/privacy tests verifying `GET /device` strips `user_id` for `GRC_ADMINISTRATOR` unless break-glass ticket is active; SQL verification that `aig_telemetry_events` never stores email/username/Class A; K-anonymity unit tests (`groupCount < 5` suppressed); TTL expiry deletion test.
- **Domain Maturity:** Raw Assessed Level **1 (Foundational)** (`PrivacyGuard` & `ActivationLock` primitives pass isolated checks, but `deviceRoutes` exposes `user_id` without RBAC/privacy lock and pseudonymisation/break-glass/retention do not exist). P0 override (`AIG-FND-008`): Capped <= 2 -> **Final Maturity: Level 1**.
- **Open Questions:** `OQ-03` (default snippet capture prohibition), `OQ-05` (legal launch jurisdictions & retention schedules).
