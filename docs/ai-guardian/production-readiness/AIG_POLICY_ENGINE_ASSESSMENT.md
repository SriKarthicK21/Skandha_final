# SKANDA AI GUARDIAN — D6: Policy and Enforcement Engine Assessment

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D10` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Domain | `D6 — Policy and Enforcement Engine` (Deliverable #10) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

## Label Legend
- **FACT** (`EVD-nnn`) | **ASSUMPTION** (`ASM-nn`) | **RECOMMENDATION** | **UNVERIFIED CLAIM**

---

## 1. Scope
Assesses policy authoring lifecycle, Segregation of Duties (SoD), cryptographic bundle compilation & distribution, endpoint caching, deterministic rule evaluation, conflict precedence, exceptions, simulation, and fail-open/fail-closed behavior across `server/services/aiGuardian/policy/*`, `server/routes/policyRoutes.ts`, `extension/lib/policy/*`, and `extension/entrypoints/content.ts`.

---

## 2. Current State (`FACT`, `WT_ONLY` — Absent at `HEAD`)
1. **7-State Lifecycle & SoD (`server/services/aiGuardian/policy/policyService.ts` & `021:67`):** Database CHECK constraint defines `DRAFT`, `IN_REVIEW`, `APPROVED`, `ACTIVE`, `SUPERSEDED`, `REVOKED`, `ARCHIVED`. `PolicyService.approveDraft()` (`lines 114-119`) enforces SoD (`created_by !== approverUserId`), computes canonical SHA-256 `approvalHash`, and `publishPolicy()` atomically marks prior `ACTIVE` rows `SUPERSEDED` and signs deterministic canonical JSON via RFC 7515 `ES256` JWS (`signingService.ts`). *Wait:* Does **not** reuse Skanda's `src/services/canonical/WorkflowService.ts` or `PolicyGovernanceEngine.ts`, and `policyService.ts` lacks methods for `REVOKE` or `ARCHIVE` transitions!
2. **Missing Admin Control Plane (`server/routes/policyRoutes.ts`):** Exposes **only** 4 device-facing routes (`GET /current` with ETag `304`, `GET /status`, `GET /manifest`, `POST /acknowledge`). Zero HTTP routes exist for admin draft creation, review submission, SoD approval, publishing, rollback, simulation (dry-run), or revocation!
3. **Scoping & Rule Capabilities (`policy/types.ts`, `compiler.ts`):** Current rule structure supports `tenant_id` level only (`destination_patterns`, `pattern_categories`, `max_content_length`, `entropy_threshold`, integer `priority`). **Zero** support for department, Entra ID user-group, exception overrides with expiry, effective-date windows (`valid_from` ignored at evaluation), or dry-run policy simulation.
4. **Extension Policy Store & Sync Disconnect (`extension/lib/policy/*` vs `content.ts`):**
   - `ExtensionSignatureVerifier`, `ExtensionManifestManager`, `ExtensionPolicyStore` (IndexedDB staged -> atomic activation), and `ExtensionPolicyLifecycle` (anti-rollback `sequence_number`, `checkClockIntegrity()`) are unit-tested (`policyLifecycle.test.ts` PASS).
   - **CRITICAL P0 (`AIG-FND-010`):** `extension/entrypoints/background.ts` never invokes `ExtensionPolicyLifecycle.synchronize()`, `ExtensionPolicyClient` fails `DPOP_SCHEME_REQUIRED` + `localhost` block, and **`extension/entrypoints/content.ts:50-94` (`evaluateLocalPolicy`) NEVER reads `ExtensionPolicyStore`** — running hardcoded JS branches instead!

---

## 3. Deterministic Evaluation & Failure-Mode Specification (§7 D6 Matrix)

| Failure Mode / Edge Case | Current Code Behaviour (`WT_ONLY`) | Required Target Enterprise Behaviour (`RECOMMENDATION`) |
|---|---|---|
| Conflict Resolution (multiple matching rules) | `PolicyCompiler.normalizeRules()` sorts ascending integer `priority` then `rule_id`; **extension does not evaluate rules at all!** | **Most specific scope** (`User Exception` > `User Group` > `Dept` > `Tenant` > `Baseline`) -> within same scope, **most restrictive action** (`BLOCK > REQUIRE_APPROVAL > REDACT > WARN > AUDIT > ALLOW`). |
| Default Action when no rule matches | `baselinePolicy.ts:19` sets `default_action: 'ALLOW'` (and `audit-genai` at prio 100); `content.ts` defaults `'allow'`. | Configurable per tenant: `ALLOW` on permitted GenAI tools (`WITH AUDIT`), `BLOCK` or `WARN` on unapproved tools per Zero-Trust policy. |
| Server Unreachable on Poll | Background doesn't sync (`INC-1` egress disabled). `ExtensionPolicyLifecycle.evaluatePolicyValidity` (`lines 61-81`) allows `FRESH_ACTIVE`, `GRACE_PERIOD (+7d)`, `EXPIRED_STALE`. | Continue enforcing valid cached JWS policy + offline baseline floor; surface `DEGRADED` status after `GRACE_PERIOD` (`+7d`) and fail closed for high-risk `BLOCK`/`CREDENTIAL` baselines (never weaken blocking controls when offline!). |
| Policy Not Yet Synced (first boot before enroll) | Content script uses hardcoded `evaluateLocalPolicy` (`content.ts:50`). | Enforce cryptographically embedded `EMBEDDED_BASELINE_POLICY` (`credentials/keys -> BLOCK`, `regulated PII -> WARN/APPROVAL`) until tenant JWS bundle verifies. |
| Classifier Error / Binary Uninspectable File | `content.ts:65-71` turns `uninspectableCount > 0` into `BLOCK` (`fail-closed` on unparseable files!). | Retain fail-closed `BLOCK` / require-review for uninspectable binary uploads when strict mode configured; emit diagnostic error code without dropping submission audit. |
| AI Advisory Disagreement with Rule | No AI engine wired in extension or server policy. | **Invariant:** AI/ML classifiers may flag advisory suspicion upward, **never override, suppress, or downgrade** a deterministic policy `BLOCK` or exception boundary. |

---

## 4. Findings (`AIG-FND-*`) & Gaps (`AIG-GAP-*`)
- **`AIG-FND-010` (Critical / P0, `ESC-P0-05`):** Extension enforcement ignores `ExtensionPolicyStore` synced policies completely (`content.ts:50-94`). -> Gap **`AIG-GAP-013`**.
- **`AIG-FND-017` (High / P1):** Policy authoring, SoD approval, simulation, and revocation admin APIs/UI missing (`policyRoutes.ts` serves device endpoints only; `WorkflowService` unused). -> Gap **`AIG-GAP-014`**.

---

## 5. Target Design (`RECOMMENDATION`), Tests & Domain Maturity
- **Target Design:** Integrate AIG Policy Lifecycle with Skanda's `WorkflowService` and `PolicyGovernanceEngine` (reusing maker-checker SoD); expose `/api/v1/ai-guardian/admin/policies/*` behind RBAC; extend policy DSL to support group/department scopes, time-boxed exceptions with approver IDs, and dry-run simulation against anonymised `aig_telemetry_events`; replace hardcoded `evaluateLocalPolicy()` in `content.ts` with deterministic evaluator reading `ExtensionPolicyStore` via background message sync.
- **Required Tests:** Conflict-resolution precedence test matrix (`scope × restrictiveness`), expired/revoked JWS bundle rejection & fallback-to-baseline test, clock-rollback detection test (`lifecycle.ts:37`), and end-to-end Admin Publish -> Extension DPoP Poll -> Browser Enforcement test.
- **Domain Maturity:** Raw Assessed Level **1 (Foundational)** (compiler & ES256 JWS primitives work in unit tests, but extension enforcement is completely disconnected from policy store and no admin HTTP control plane exists). P0 override (`AIG-FND-010`): Capped <= 2 -> **Final Maturity: Level 1**.
- **Open Questions:** `OQ-01` (authorisation for control-plane UI integration).
