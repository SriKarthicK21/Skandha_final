# PHASE 0.2 — REGULATED DATA INTEGRATION & ENTRY-POINT AUDIT REPORT (§9 / `CR-P01-SECP-01`)

- **Stance Enforced:** `NOT_ACCEPTED_WITH_SCREENING`
- **Screener Library Status (`UNIT-02`):** `RegulatedDataScreener.ts` = **`APPLIED_IN_INTEGRATION_WORKTREE`** (standalone tested module + TypeScript clean)
- **Pipeline / Upload-Route Outcome Enforcement (`UNIT-05`):** **`PATCH_ONLY` / `BLOCKED_ON_HUMAN_APPROVAL` (Class C)** — Invocation leaves Quarantine Review Owner, quarantine workflow, & observe-only permission blank; therefore `SecureEvidencePipelineService.ts` and existing upload outcomes were **NOT** modified in Phase 0.2.

---

## 1. Upload, Processing, Extraction, RAG & Export Entry-Point Inventory (`P02-PR-08`)

### Existing Routes & Services Inspected
| Surface | Route / Symbol | Passes `SecureEvidencePipelineService`? | Phase 0.2 Risk & Bypass Finding |
|---|---|---|---|
| Canonical Secure Evidence | `server/canonicalGrcRoutes.ts:176` (`POST /evidence/upload-secure`) | **YES** (`SecureEvidencePipelineService`) | Size/ext/magic/EICAR AV/WORM ledger present, but lacks PHI/PAN/SAD screening (`CR-P01-SECP-01` -> Class C). |
| GRC Core Evidence Upload | `server/grcCoreRoutes.ts:92` (`POST /evidence/upload`) | **NO** (`SmartEvidenceEngine`) | Bypass path; outcome-blocking screening held as Class C (`UNIT-05`), only framework licence guard wired (`UNIT-04`). |
| API v1 Evidence | `server/apiV1Routes.ts:1347` (`POST /evidence`) | **NO** | Bypass path lacking `SecureEvidencePipelineService` & PHI/PAN screening. |
| Implementation Evidence & Mock OCR | `server/implementationRoutes.ts:246,290` (`POST /evidence/upload`, `/:id/analyze`) | **NO** (`ImplementationOrchestrationService.ts:531-545`) | Bypass path (`ocrText` simulation/extraction). |
| Cross-Framework Evidence | `server/crossFrameworkComplianceRoutes.ts:85` (`POST /evidence`) | **NO** | Bypass path lacking regulated-data screening. |
| Control Mapping Bulk Import | `server/controlMappingRoutes.ts:709` (`POST /imports/:id/upload`) | **NO** | Bulk framework/mapping CSV/JSON import path (`tenantId` scoped). |
| Document Extraction Service | `server/services/DocumentExtractionService.ts` (`processDocument`) | Partial (`import` check only) | Sniffs PDF/image magic bytes & prompt injection (`sanitizeExtractedText`), no PAN/PHI screener or real OCR library. |
| MAS RAG Advisor & AI Evidence | `server.ts:6825` (`POST /api/mas/rag-advisor`), `server.ts:2549` (`POST /api/ai/audit-evidence`) | **NO** | Direct AI/RAG endpoints requiring `RegulatedDataScreener.assertEligibleForAiOrRag` interlock (`CR`). |
| Exports & Downloads | `server/trustCenterRoutes.ts:464` (`/documents/:documentId/download`), `server/ztnaRoutes.ts:345` (`/compliance/export-pack`), `server/apiV1Routes.ts:351,1680` (`/migration/export-sql`, `/compliance/iso27001/export`) | Read/Export | Read/export endpoints inventoried; subject to tenant auth & post-screening metadata checks. |

### Absent Subsystems Confirmed (`server/` full scan)
- **Multipart Parsers (`multer`, `busboy`, `formidable`):** **ABSENT**
- **Real OCR / PDF Text Libraries (`tesseract`, `pdf-parse`, `pdfjs`):** **ABSENT**
- **Email-Import Connectors (`imap`, `mailparser`, email ingestion workers):** **ABSENT**

---

## 2. Detection Capabilities, Quarantine Policy & Negative-Screen Limits (`RegulatedDataScreener.ts`)

- **Classes Screened:** Luhn-validated PAN (`PAN_LUHN_VALIDATED`), Sensitive Authentication Data (`CVV/CVC/CID/TRACK/PIN BLOCK`), contextual PHI (`PHI_CONTEXTUAL_INDICATOR`), confidential markings (`CONFIDENTIAL_MARKING`), and uninspectable non-text formats (`UNINSPECTABLE_FORMAT` -> `QUARANTINE`, `ragEligible: false`, `aiPromptEligible: false`).
- **Limits Explicitly Documented:** Regex/heuristic text inspection cannot inspect encrypted payloads, scanned images, or proprietary PDF binary streams (`inspectable: false` routes strictly to `QUARANTINE`), and every result emits `negativeScreenDisclaimer` proving a clean pass never certifies absence of PHI/PAN/PII.
- **Deferred Architecture Requests (Out of Phase 0.2):** Real ClamAV malware scanning, envelope KMS encryption at rest, automated redaction, retention/deletion schedules, and stored-evidence backfill screening await human owner approvals (`CF-DEC-08/09/10`).
