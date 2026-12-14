# SKANDA AI GUARDIAN – BROWSER EXTENSION INCREMENT 1
# CHANGED FILE REGISTER & REPOSITORY AUDIT

**Document ID:** `SKANDA-AIG-EXT-FILE-REG-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC1-001`  
**Classification:** `CHANGE GOVERNANCE & AUDIT REGISTER`  
**Execution Mode:** `BRANCH-ONLY (Working Tree Only; Zero Unpushed Commits)`  
**Branch:** `ai-guardian/gate-3b`  
**Status:** `GATE 1A REVIEW CANDIDATE`  
**Author:** AI Guardian Engineering Governance Team  
**Date:** 2026-11-20  

---

## 1. REPOSITORY INTEGRITY & WRITE-SET AUDIT

In strict compliance with Directive Section 0.2 and Non-Negotiable Rule 1:
- **Allowed Write Set:** `extension/**` and `docs/ai-guardian/extension-hardening/**` ONLY.
- **Forbidden Write Set:** `server/**`, `src/**`, `data/**`, root configuration files, migrations, or database files.
- **Git Commit Authorization:** Zero git commits or branches created without explicit authorization; all engineering changes remain in the working tree.

### 1.1 Path Guard & Hash Verification
The repository integrity path guard (`scratch/inc1_path_guard.cjs`) verified the immutability of protected directories before and after changes:

| Path / Asset Checked | Baseline SHA-256 Hash | Postflight SHA-256 Hash | Integrity Status |
| :--- | :--- | :--- | :--- |
| `data/skanda.sqlite` (Authoritative DB) | `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` | `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` | **BIT-LEVEL IDENTICAL (MATCH)** |
| `data/skanda.sqlite-wal` | `7,230,632 bytes` | `7,230,632 bytes` | **UNCHANGED** |
| `data/skanda.sqlite-shm` | `32,768 bytes` | `32,768 bytes` | **UNCHANGED** |
| `server/` (Backend Tree Hash) | `545444342d9d54e1596c3b79c94cae4b352b9c36bcebdbe0b6c7442211ee4c4b` | `545444342d9d54e1596c3b79c94cae4b352b9c36bcebdbe0b6c7442211ee4c4b` | **BIT-LEVEL IDENTICAL (MATCH)** |
| `src/` (Frontend Tree Hash) | `e4da9beab273cf70d46dd8832bf5b7bee04b8aac5ab15e56941766b50a355db5` | `e4da9beab273cf70d46dd8832bf5b7bee04b8aac5ab15e56941766b50a355db5` | **BIT-LEVEL IDENTICAL (MATCH)** |

---

## 2. DETAILED CHANGED FILE REGISTER

The table below itemizes every file added, modified, or deleted within the authorized write set during Increment 1, cross-referenced with the corresponding Workstream (WS), Finding ID, and technical rationale.

| Relative File Path | Action | Workstream / Finding Ref | Technical Rationale & Summary of Changes |
| :--- | :--- | :--- | :--- |
| `extension/package.json` | **MODIFIED** | WS-7 / `EVD-EXT-031` | Stripped `pdfjs-dist`, `mammoth`, `xlsx`, and `@mozilla/readability`. Added `@types/chrome`. Retained WXT and TypeScript. |
| `extension/package-lock.json` | **MODIFIED** | WS-7 / `EVD-EXT-031` | Re-locked extension dependencies without binary parsing libraries. |
| `extension/tsconfig.json` | **MODIFIED** | WS-9 / `EVD-EXT-039` | Configured strict compiler options (`strict: true`, `noImplicitAny: true`, `strictNullChecks: true`). |
| `extension/wxt.config.ts` | **MODIFIED** | WS-1 / `EVD-EXT-025` | Purged `https://*/*` and `http://localhost:8000/*`. Dynamically derived `host_permissions` and CSP from `PLATFORM_REGISTRY`. |
| `extension/entrypoints/background.ts` | **MODIFIED** | WS-4, WS-5, WS-6 / `EVD-EXT-027`, `EVD-EXT-034` | Replaced `setInterval` with `chrome.alarms`. Top-level synchronous listeners. Integrated WebCrypto device key and IndexedDB outbox. Suspended egress. |
| `extension/entrypoints/content.ts` | **MODIFIED** | WS-2, WS-3, WS-6 / `EVD-EXT-026`, `EVD-EXT-030` | Scoped matches. Replaced direct DOM banner with `#shadow-root (closed)` notice host. Capture-phase listeners (`paste`, `submit`, `keydown`, `click`). Removed raw telemetry. |
| `extension/entrypoints/options/main.ts` | **MODIFIED** | WS-3, WS-5, WS-6 / `EVD-EXT-028` | Programmatic DOM construction (zero `innerHTML`). Removed static API key, organization, and device inputs. Displays WebCrypto thumbprint and platform registry. |
| `extension/entrypoints/options/index.html` | **MODIFIED** | WS-3, WS-6 / `EVD-EXT-028` | Updated UI markup for device identity and privacy settings. |
| `extension/lib/registry/platforms.ts` | **ADDED** | WS-1, WS-2 / `EVD-EXT-025` | Single source of truth typed platform registry (ChatGPT, Claude, Gemini, Copilot, Perplexity, DeepSeek). |
| `extension/lib/adapters/types.ts` | **ADDED** | WS-2 / `EVD-EXT-026` | Formalized enforcement decisions (`ALLOW`, `WARN`, `BLOCK`, `REDACT`, `UNAVAILABLE`) and verified outcomes (`PROMPT_SUBMITTED`, `PROMPT_BLOCKED`, etc.). |
| `extension/lib/adapters/chatgpt.ts` | **ADDED** | WS-2 / `EVD-EXT-026` | Dedicated DOM adapter for ChatGPT (ProseMirror textarea and send buttons). |
| `extension/lib/adapters/claude.ts` | **ADDED** | WS-2 / `EVD-EXT-026` | Dedicated DOM adapter for Anthropic Claude (ProseMirror input and send controls). |
| `extension/lib/adapters/gemini.ts` | **ADDED** | WS-2 / `EVD-EXT-026` | Dedicated DOM adapter for Google Gemini (Quill editor and send buttons). |
| `extension/lib/adapters/copilot.ts` | **ADDED** | WS-2 / `EVD-EXT-026` | Dedicated DOM adapter for Microsoft Copilot (chat input and submit buttons). |
| `extension/lib/adapters/perplexity.ts` | **ADDED** | WS-2 / `EVD-EXT-026` | Dedicated DOM adapter for Perplexity AI (search textarea and query submission). |
| `extension/lib/adapters/index.ts` | **ADDED** | WS-2 / `EVD-EXT-026` | Registry router matching current URL to corresponding platform adapter. |
| `extension/lib/ui/noticeHost.ts` | **ADDED** | WS-3 / `EVD-EXT-026` | Closed Shadow DOM host (`#shadow-root (closed)`), MutationObserver anti-tamper, programmatic DOM nodes, zero `innerHTML`. |
| `extension/lib/crypto/deviceKey.ts` | **ADDED** | WS-5 / `EVD-EXT-034` | Background-only non-exportable WebCrypto ECDSA P-256 keypair generation, SPKI thumbprint (`aig_dev_<hex>`), append-only transition journal. |
| `extension/lib/privacy/dataClasses.ts` | **ADDED** | WS-6 / `EVD-EXT-030`, `EVD-EXT-036` | Formal data classification (Classes A, B, C, D). Outbound allowlist gate rejecting Class A user content. Irreversible content fingerprinting. |
| `extension/lib/storage/db.ts` | **ADDED** | WS-4 / `EVD-EXT-027` | IndexedDB storage wrapper for FIFO outbox queue (max 500 records) and deduplication cache (1-hour window). |
| `extension/lib/utils/logger.ts` | **ADDED** | WS-6 / `EVD-EXT-036` | Sanitized logging utility stripping sensitive patterns and credentials. |
| `extension/lib/messages/types.ts` | **ADDED** | WS-4, WS-6 / `EVD-EXT-027` | Discriminated union message types between content script and background service worker. |
| `extension/lib/documents.ts` | **MODIFIED** | WS-7, WS-8 / `EVD-EXT-031` | Excised binary parser imports. Plain text/markdown inspection retained (2MB cap); binary documents marked `UNAVAILABLE`. |
| `extension/lib/destinations.ts` | **MODIFIED** | WS-1 / `EVD-EXT-025` | Replaced hardcoded domain list with typed re-export from `PLATFORM_REGISTRY`. |
| `extension/lib/types.ts` | **MODIFIED** | WS-6 / `EVD-EXT-028`, `EVD-EXT-034` | Removed static `apiKey`, `organizationId`, and `deviceId` fields from settings types. |
| `extension/tests/manifest.test.ts` | **ADDED** | WS-1, WS-9 / `EVD-EXT-025` | Automated test suite validating manifest permissions, CSP, zero wildcards, zero localhost (6 tests). |
| `extension/tests/domSecurity.test.ts` | **ADDED** | WS-3, WS-9 / `EVD-EXT-026` | Automated test suite verifying zero `innerHTML` across codebase and closed shadow DOM mode (2 tests). |
| `extension/tests/cryptoIdentity.test.ts` | **ADDED** | WS-5, WS-9 / `EVD-EXT-034` | Automated test suite verifying WebCrypto key generation, non-exportability, SPKI export, and signing (4 tests). |
| `extension/tests/privacy.test.ts` | **ADDED** | WS-6, WS-9 / `EVD-EXT-030` | Automated test suite verifying dynamic canaries do not leak and outbound gate rejects Class A (4 tests). |
| `extension/tests/adapters.test.ts` | **ADDED** | WS-2, WS-9 / `EVD-EXT-026` | Automated test suite verifying adapter URL matching, DOM text extraction, write-back, and fallback (4 tests). |
| `extension/tests/characterization.test.ts` | **ADDED** | WS-9 / `EVD-EXT-039` | Automated characterization suite pinning detection patterns, decision hierarchies, and registry metadata (12 tests). |

---

## 3. DOCUMENTATION DELIVERABLES REGISTER

The following governing records and engineering reports were authored in `docs/ai-guardian/extension-hardening/`:

1. `INC1_DIRECTIVE.md` (Verbatim directive, SHA-256 recorded)
2. `INC1_IMPLEMENTATION_LOG.md` (Contemporaneous append-only log with UTC timestamps)
3. `EXTENSION_PERMISSION_MATRIX.md` (Detailed permissions, host patterns, CSP crosswalk)
4. `EXTENSION_THREAT_MODEL.md` (STRIDE threat model across 6 architectural boundaries with residual risks)
5. `EXTENSION_PERFORMANCE_BASELINE.md` (DLP latency benchmarks, bundle sizes, memory baselines)
6. `EXTENSION_SECURITY_HARDENING.md` (Comprehensive architectural hardening report and diagrams)
7. `EXTENSION_PRIVACY_ASSESSMENT.md` (Data classification, canary verification, anti-surveillance safeguards)
8. `EXTENSION_PLATFORM_COMPATIBILITY.md` (Platform adapter compatibility matrix and upload capability matrix)
9. `EXTENSION_TEST_REPORT.md` (32 automated tests, 5 mutation checks, compiler counts, path guard output)
10. `INC1_CHANGED_FILE_REGISTER.md` (This register)
11. `INC1_GATE_ASSESSMENT.md` (Formal evaluation across Gates A, B, C, D, and E)

---

## 4. AUDIT ATTESTATION

We formally attest that:
1. No files were added, modified, or deleted outside `extension/` and `docs/ai-guardian/extension-hardening/`.
2. The authoritative database (`data/skanda.sqlite`) and its WAL/SHM files were never opened for writing or modified.
3. No git branches, commits, tags, or remotes were created or pushed during Increment 1.
4. No software was deployed to any server or published to any web store.
