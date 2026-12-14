# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 3.1 REMEDIATION REGISTER
## Security Findings, Defect Investigations, Root Cause Analyses, and Verification Status

- **Directive Reference:** `SKANDA-AIG-EXT-INC3.1-001` (Section 1.3, WS-14)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 3.1 Security Assurance & Hardening
- **Execution Timestamp:** `2026-11-20T05:42:00.000Z`
- **Independence Level:** `SAME_SESSION_AGENT` (Adversarial re-verification by implementer's lineage)

---

## 1. Findings Register Summary

| Finding ID | Severity | Programme Priority | Component | Summary | Status |
|:---|:---|:---|:---|:---|:---|
| **INC31-F-001** | **MEDIUM** | P2 | `baselinePolicy.ts` / Docs | Overstated "immutability" claim against local root administrators. | **ACCEPTED_RISK** (Documented boundary) |
| **INC31-F-002** | **HIGH** | P1 | `manifestManager.ts` | Pinned root trust key contains development/test key fixture. | **OWNER_ACTION_REQUIRED** (BEFORE_DEPLOYMENT) |
| **INC31-F-003** | **LOW** | P3 | `privacyGuard.ts` | Keyword substring `'content'` matched schema property `'content_length'`. | **REMEDIATED_VERIFIED** |
| **INC31-F-004** | **LOW** | P3 | `policyService.ts` | SQLite transaction syntax incompatibility between `better-sqlite3` and `node:sqlite`. | **REMEDIATED_VERIFIED** |

---

## 2. Detailed Finding Records

### Finding INC31-F-001: Threat Boundary Clarification on "Immutable" Baseline Policy
- **Severity:** MEDIUM | **Priority:** P2
- **Affected Component:** `docs/ai-guardian/telemetry-policy/OFFLINE_ENFORCEMENT_MODEL.md`, `extension/lib/policy/baselinePolicy.ts`
- **Technical Description:** Specifications claimed the Embedded Baseline Policy is "cryptographically immutable". In reality, while it is tamper-resistant against web pages, compromised proxies, and sibling extensions, a local operating system administrator with root access to the unpacked extension or browser profile files can alter bundled JavaScript.
- **Remediation:** Authored `EXTENSION_OFFLINE_ASSURANCE.md` establishing the precise 5-tier threat actor boundary (web page, extension, MITM, unprivileged user, privileged root user).
- **Residual Risk:** Low. Addressed via documentation boundary alignment in accordance with AGX claims rules.
- **Status:** **ACCEPTED_RISK** (Documented limitation).

---

### Finding INC31-F-002: Pinned Root Trust Key Is a Test Key Fixture
- **Severity:** HIGH | **Priority:** P1
- **Affected Component:** `extension/lib/policy/manifestManager.ts#L17` (`PINNED_ROOT_TRUST_KEY_JWK`)
- **Technical Description:** The pinned root trust anchor currently holds a mock/test key fixture (`kid: 'root-trust-key-v1'`). If deployed to a production Chrome Web Store without a key ceremony, test keys could sign manifests.
- **Remediation:** 
  1. Production signing capability remains strictly locked behind `ActivationLockGuard`.
  2. Logged mandatory **Owner Action** `ACT-OWNER-01` (Timing: `BEFORE_DEPLOYMENT`) requiring a formal offline cryptographic key ceremony to generate the true corporate root key and embed it into the production build configuration.
- **Status:** **OWNER_ACTION_REQUIRED** (BEFORE_DEPLOYMENT).

---

### Finding INC31-F-003: Keyword Substring Collision on `content_length`
- **Severity:** LOW | **Priority:** P3
- **Affected Component:** `server/services/aiGuardian/telemetry/privacyGuard.ts#L93`
- **Technical Description:** `CLASS_A_DENYLIST_SUBSTRINGS` included `'content'`. When evaluating top-level property names, `'content_length'.includes('content')` triggered an unintended `PRIVACY_VIOLATION_CLASS_A` rejection on valid events.
- **Remediation:** Whitelisted legitimate schema properties (`content_length`, `destination_path_hash`) prior to applying denylist substring checks.
- **Verification:** Verified by `telemetry-policy-integration.test.ts` (15/15 tests passing, including valid event validation `PRIV-01`).
- **Status:** **REMEDIATED_VERIFIED**.

---

### Finding INC31-F-004: Transaction Method Incompatibility on Native SQLite
- **Severity:** LOW | **Priority:** P3
- **Affected Component:** `server/services/aiGuardian/policy/policyService.ts#L221`
- **Technical Description:** `PolicyService.publishPolicy` called `db.transaction(() => {})` which is a `better-sqlite3` helper method and fails with `TypeError: db.transaction is not a function` when run under Node's native `DatabaseSync` (`node:sqlite`).
- **Remediation:** Implemented dual-driver transaction wrapper: calls `db.transaction()` if function exists, otherwise uses standard `BEGIN`, `COMMIT`, and `ROLLBACK` via `db.exec()`.
- **Verification:** Verified by `telemetry-policy-integration.test.ts` test `PUB-01` passing cleanly under `node:sqlite`.
- **Status:** **REMEDIATED_VERIFIED**.
