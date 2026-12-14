# PHASE 0.3 — REGULATED DATA SECURITY ASSURANCE & THREAT MODEL (§7)

- **Stance:** **`NOT_ACCEPTED_WITH_SCREENING`** (PHI/ePHI & Cardholder Data / PAN / SAD are not accepted)
- **Integration Posture:** Standalone `RegulatedDataScreener.ts` = `APPLIED_IN_INTEGRATION_WORKTREE` (`UNIT-02`); pipeline & route outcome enforcement = **`APPROVAL_REQUIRED` (Class C `UNIT-05`, `PATCH_ONLY`)**

---

## 1. End-to-End Pipeline Control Model & Gap Analysis

Required Target Chain (`§7`):
`Authentication` -> `Tenant Authorization` -> `File Validation` -> `Malware Scanning` -> `Classification` -> `Policy Evaluation` -> `Quarantine / Block / Allow` -> `Encrypted Storage` -> `Controlled Extraction` -> `Authorized AI Processing`

| Pipeline Control Stage | Current State on `HEAD` / Unmodified WT | Phase 0.3 Security Assessment |
|---|---|---|
| Authentication & Tenant Auth | `authenticateTenant` + `requirePermission` present on `canonicalGrcRoutes.ts:176`, partial/header-based on legacy routes at `HEAD` | Bypassed on legacy routes unless `authMiddleware` WT changes merge cleanly |
| File Validation & Basic Malware Scan | `SecureEvidencePipelineService.ts` checks <=50MB, ext blocklist, magic MIME, EICAR/`/bin/sh` signatures | **Single-point check only**; no ClamAV engine, no parser exploit sandboxing |
| Classification & Screening (`PHI`/`PAN`/`SAD`) | **ABSENT** from `SecureEvidencePipelineService.ts` and legacy upload routes | `RegulatedDataScreener.ts` exists (`UNIT-02`) but upload enforcement is **unwired (Class C)** |
| Quarantine / Review Workflow | **ABSENT** (no designated owner or SLA) | Uninspectable binaries (`PDF`, images) currently skip regulated-data quarantine |
| Encrypted Storage & Retention/Deletion | Standard DB/filesystem persistence; no KMS field-envelope encryption or automated purge workflow | Deferred design / Change Request (`CF-DEC-09/10`) |
| Controlled Extraction / OCR & AI / RAG Isolation | `DocumentExtractionService.ts` sanitizes prompt-injection patterns; `server.ts:6825` (`/api/mas/rag-advisor`) & `:2549` (`/api/ai/audit-evidence`) lack pre-call `RegulatedDataScreener` block at `HEAD` | Untracked `OutboundDataProtection.ts` (Policy Gen gateway) covers outbound AI calls, NOT committed at `HEAD` |

---

## 2. Bypass Routes Inventoried Requiring `UNIT-05` + Owner Authorization

1. `server/grcCoreRoutes.ts:92` (`POST /evidence/upload`) — skips `SecureEvidencePipelineService`
2. `server/apiV1Routes.ts:1347` (`POST /evidence`) — skips `SecureEvidencePipelineService`
3. `server/implementationRoutes.ts:246` & `:290` (`POST /evidence/upload`, `POST /evidence/:id/analyze` with mock `ocrText`) — skips `SecureEvidencePipelineService`
4. `server/crossFrameworkComplianceRoutes.ts:85` (`POST /evidence`) — skips `SecureEvidencePipelineService`
5. `server/controlMappingRoutes.ts:709` (`POST /imports/:id/upload`) — bulk ingestion without `RegulatedDataScreener`
6. `server.ts:2549` (`POST /api/ai/audit-evidence`) & `server.ts:6825` (`POST /api/mas/rag-advisor`) — direct AI/RAG endpoints requiring pre-extraction regulated-data gate
7. Download/Export surfaces (`server/trustCenterRoutes.ts:464`, `server/ztnaRoutes.ts:345`, `server/apiV1Routes.ts:351,1680`) — must never serve quarantined/blocked regulated uploads

*(Explicit Limit Confirmed: `RegulatedDataScreener` uses Luhn + contextual regex screening on plain UTF-8 text only; binary PDFs/images quarantine cleanly (`inspectable: false`), and a negative screen NEVER proves absence of regulated data.)*
