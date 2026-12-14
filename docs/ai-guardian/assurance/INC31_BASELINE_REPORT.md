# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 3.1 BASELINE & SUPPLY CHAIN REPORT
## Baseline Test Inventory, Build Artifact Inspection, Bypass Inventory, and Dependency Analysis

- **Directive Reference:** `SKANDA-AIG-EXT-INC3.1-001` (WS-1)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 3.1 Security Assurance & Hardening
- **Execution Timestamp:** `2026-11-20T05:31:00.000Z`
- **Independence Level:** `SAME_SESSION_AGENT` (Adversarial re-verification by implementer's lineage)

---

## 1. Baseline Test Execution Results

Prior to authoring any remediation or new test suites, the unmodified Increment 3 engineering baseline was executed:

| Test Suite | Execution Command | Exit Code | Total Tests | Passed | Failed | Skipped | Status |
|:---|:---|:---|:---|:---|:---|:---|:---|
| **AI Guardian Characterization** | `npx tsx --test tests/ai-guardian/characterization-inc2-shared.test.ts` | 0 | 11 | 11 | 0 | 0 | **PASS** |
| **Device Enrollment Suite** | `npx tsx --test tests/ai-guardian/device-enrollment-integration.test.ts` | 0 | 23 | 23 | 0 | 0 | **PASS** |
| **Telemetry & Policy Backend Suite** | `npx tsx --test tests/ai-guardian/telemetry-policy-integration.test.ts` | 0 | 15 | 15 | 0 | 0 | **PASS** |
| **Extension Unit Test Suite** | `cd extension; npx tsx --test tests/*.test.ts` | 0 | 45 | 45 | 0 | 0 | **PASS** |
| **Extension TypeScript Check** | `cd extension; npx tsc --noEmit` | 0 | 17 files | 0 errors | 0 | 0 | **PASS** |
| **Extension Production Build** | `cd extension; npx wxt build` | 0 | Bundle | 50.03 KB | 0 | 0 | **PASS** |
| **Migration 021 Rehearsal** | `node scratch/rehearse_021.cjs` | 0 | 5 tables | 5 created | 0 | 0 | **PASS** |
| **Path Guard Integrity Check** | `node scratch/inc31_path_guard.cjs` | 0 | Integrity | Pristine | 0 | 0 | **PASS** |

**Total Automated Baseline Tests:** **94 tests, 94 passed, 0 failed, 0 skipped.**

---

## 2. Build Artifact Inspection (Extension Bundle)

The Chromium Manifest V3 extension was compiled in production mode via `wxt build`:
- **Output Directory:** `extension/.output/chrome-mv3`
- **Total Bundle Size:** **50.03 KB** (uncompressed)
  - `manifest.json`: 1.06 KB
  - `background.js`: 14.51 KB
  - `content-scripts/content.js`: 27.98 KB
  - `chunks/options-*.js`: 6.21 KB
  - `options.html`: 276 B
- **Host Permissions Analysis (`manifest.json`):**
  Matches strictly scoped baseline AI domains:
  - `*://chatgpt.com/*`
  - `*://*.chatgpt.com/*`
  - `*://claude.ai/*`
  - `*://*.claude.ai/*`
  - `*://gemini.google.com/*`
  - `*://copilot.microsoft.com/*`
  - `*://perplexity.ai/*`
  - `*://*.perplexity.ai/*`
  - Zero universal `<all_urls>` or `*://*/*` wildcards.
  - Zero `localhost` or development origins.
- **Embedded Key Inspection:**
  - Pinned Trust Root in `manifestManager.ts` contains a placeholder key fixture (`kid: 'root-trust-key-v1'`).
  - Finding **INC31-F-002**: A formal key ceremony is required before production deployment to inject the true offline corporate root key and ensure development keys are rejected.

---

## 3. Bypass and Backdoor Inventory

A recursive scan across `server/`, `server/services/aiGuardian/`, and `server/routes/` evaluated environment switches and potential bypasses:
1. **`SKANDA_DEV_AUTH_BYPASS` in `server/middleware/authMiddleware.ts`:**
   - Exists in legacy human web application authentication middleware.
   - Enforces `process.env.NODE_ENV !== 'production'` and requires header `x-skanda-dev-test: true`.
   - **Isolation Confirmed:** AI Guardian endpoints (`/telemetry`, `/policy`, `/device`) use `deviceAuthMiddleware.ts` and do NOT import or execute `authMiddleware.ts`.
   - `deviceAuthMiddleware.ts` strictly rejects client-asserted `x-tenant-id` and `x-user-id` headers with HTTP 400.
2. **`ActivationLockGuard` Choke Points:**
   - `LIVE_TELEMETRY_INGESTION` and `POLICY_DISTRIBUTION_AND_SYNC` default strictly to `LOCKED`.
   - State cannot be bypassed via headers or query parameters.
   - Ambiguous environment classification defaults to `PRODUCTION` and fails closed.

---

## 4. Supply Chain & Dependency Analysis

- **Increment 3 Cryptography:** Implemented entirely using native runtime capabilities:
  - Backend: Node.js standard `node:crypto` (OpenSSL 3.0+ FIPS-compatible NIST P-256 ECDSA).
  - Database: Native Node.js `node:sqlite` (`DatabaseSync`).
  - Extension: Standard W3C WebCrypto API (`crypto.subtle`).
- **Zero Third-Party JWS/JWT Libraries:** Zero external npm packages (e.g. `jsonwebtoken`, `jose`, `jws`) were added for policy signing or parsing. This eliminates supply chain tampering risks and algorithm confusion vulnerabilities in third-party parsers.
