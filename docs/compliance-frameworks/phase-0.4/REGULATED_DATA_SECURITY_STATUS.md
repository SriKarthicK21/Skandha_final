# SKANDA ENTERPRISE GRC — REGULATED DATA SECURITY STATUS

**Document ID:** `SKD-CF-P04-010`  
**Security Finding:** `CF-F-02` / `CF-DEC-08`  
**Status:** **`STAND_ALONE_SCREENER_ACTIVE / UPLOAD_ROUTES_BLOCKED_ON_CF-DEC-08`** (`UNIT-05`: `CLASS C — APPROVAL_REQUIRED`, unapplied)

---

## 1. Governing Stance & Policy Constraints

- **Fail-Closed & Quarantine Mandate:** Regulated PHI/ePHI (HIPAA), PAN/cardholder data (PCI DSS), SSN/PII, credentials/private keys, and uninspected binary files must NEVER be silently accepted into Evidence Vault or forwarded to LLM/RAG providers.
- **Prohibited Modes:** Observe-only upload screening is prohibited; modifying live upload endpoint responses (`UNIT-05`) remains blocked until Human Decision `CF-DEC-08` assigns Quarantine Owner, isolated storage bucket, retention SLA, and release workflow.

---

## 2. Comprehensive Ingestion, Extraction, Export & Temp-Storage Path Audit (`Section 7.1`)

| Surface / Route / Service | Path & Line Reference | Current Behavior | Screener / Guard Status | Disposition |
| :--- | :--- | :--- | :---: | :--- |
| **`POST /api/grc/evidence/upload`** | `server/grcCoreRoutes.ts:92` (`107` integ) | Delegates directly to `SmartEvidenceEngine.processSmartUpload()` | **UNSCREENED BYPASS** | Class C (`UNIT-05` pending `CF-DEC-08`) |
| **`POST /api/v1/evidence`** | `server/apiV1Routes.ts:1347` (`1177` integ) | Persists JSON metadata/evidence record into `db` + audit event | **UNSCREENED BYPASS** | Class C (`UNIT-05` pending `CF-DEC-08`) |
| **`POST /api/implementation/evidence/upload`** | `server/implementationRoutes.ts:246` (`223` integ) | Accepts upload + `ocrText` without PII/PAN screening | **UNSCREENED BYPASS** | Class C (`UNIT-05` pending `CF-DEC-08`) |
| **`POST /api/implementation/evidence/:id/analyze`** | `server/implementationRoutes.ts:290` (`267` integ) | Analyzes evidence text downstream of unscreened upload | **UNSCREENED BYPASS** | Class C (`UNIT-05` pending `CF-DEC-08`) |
| **`POST /api/cross-framework/evidence`** | `server/crossFrameworkComplianceRoutes.ts:85` (`76` integ) | Records cross-framework evidence upload payload | **UNSCREENED BYPASS** | Class C (`UNIT-05` pending `CF-DEC-08`) |
| **Control Mapping Bulk Import & Export** | `server/controlMappingRoutes.ts` (`WT ONLY`, `HEAD: false`) | Bulk CSV/JSON/XLSX import (`cm_*`), uses `sanitizeRecordForExport()` on audit report (`:964-972`) | **Formula-sanitized export; upload lacks `RegulatedDataScreener`** | Other-owner untracked (`Change Request`) |
| **`POST /api/ai/audit-evidence`** | `server.ts:2549` (`2422` integ) | Passes `documentText.slice(0, 4000)` to Gemini (`authenticateAiTenant` present, local heuristic fallback when `GEMINI_API_KEY` unset) | **NO `RegulatedDataScreener` BEFORE AI** | Other-owner shared `server.ts` (`CR` / `CF-DEC-08`) |
| **`POST /api/mas/rag-advisor`** | `server.ts:6825` (`WT`) | Advisory endpoint (`req.body.query`, `currentState`) | **NO `authenticateAiTenant` / NO screener** | Other-owner shared `server.ts` (`CR`) |
| **`SecureEvidencePipelineService.ts`** | `server/services/SecureEvidencePipelineService.ts:70-254` | Checks extension blacklist, magic bytes, EICAR test string (`Simulated ClamAV`), assigns WORM hash | **No PAN/ePHI screen; AV is EICAR heuristic only** | Other-owner (`CF-DEC-08` / `CF-DEC-09` CR) |
| **`DocumentExtractionService.ts`** | `server/services/DocumentExtractionService.ts:160-352` | Runs regex OCR extraction (`soc2`, `bridgeLetter`, `isoCertificate`, `contractDpa`) & prompt-injection sanitize after AV | **No `RegulatedDataScreener` before `extractedData.rawTextExcerpt`** | Pending `CF-DEC-08` / `CF-DEC-09` CR |
| **Trust Center Document Download** | `server/trustCenterRoutes.ts:464-525` | Static Trust Center catalog (`PUBLIC` vs `RESTRICTED_NDA` / Bearer token gated); zero tenant raw uploads exposed | **NDA / AUTH GATED** | Clean (static catalog only) |
| **ISO 27001 & Migration SQL Exports** | `server/apiV1Routes.ts:351` & `:1680` (`314`/`1510` integ) | Exports SQL DDL dump / ISO 27001 breakdown | **Metadata / schema exports** | Scoped; review export ACLs under RBAC |
| **ZTNA Evidence Pack Export** | `server/ztnaRoutes.ts:346` (`307` integ) | `INTEGRATION_ADMIN` gated compliance pack generator | **RBAC GATED** | Clean for metadata pack |
| **Email Inbound Evidence Ingestion** | Repository `server/` scan | Zero IMAP/POP3/SMTP attachment ingestion listeners exist | **NOT IMPLEMENTED (`ABSENT`)** | N/A |

---

## 3. Active Standalone Module Evidence (`UNIT-02`)

`server/services/regulatory/RegulatedDataScreener.ts` (`APPLIED_IN_INTEGRATION_WORKTREE`) is verified under `phase-0-2-foundation.test.ts:137-152`:
- Card PAN strings (`4532 0151 1283 0366`) -> **`BLOCK`**, `ragEligible: false`.
- Binary PDF headers (`%PDF-1.7`) -> **`QUARANTINE`**, `assertEligibleForAiOrRag()` throws `REGULATED_DATA_AI_EXTRACTION_BLOCKED`.
- `UNIT-05` remains **`APPROVAL_REQUIRED` / NOT APPLIED** until `CF-DEC-08` & `CF-DEC-09` close.
