# PHASE 0.1 — REGULATED DATA SECURITY REPORT (`CF-F-09`)

- **Programme:** Enterprise Regulatory Compliance Framework Engine — Phase 0.1
- **Finding:** `CF-F-09`
- **Stance Enforced:** **`NOT_ACCEPTED_WITH_SCREENING`** (PCI CHD/PAN, SAD, HIPAA PHI/ePHI, Confidential markings)
- **Implementation:** [RegulatedDataScreener.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-1-worktree/server/services/regulatory/RegulatedDataScreener.ts) wired into `/api/v1/frameworks/evidence/screen` and `/api/grc/evidence/upload`

---

## 1. Existing Pipeline Gap Confirmed

`server/services/SecureEvidencePipelineService.ts` (other-owner file; **UNMODIFIED** in Phase 0.1) validates file size (`<= 50 MB`), blocked extensions, MIME magic bytes, EICAR/`/bin/sh` AV signatures, SHA-256 hashing, and WORM ledger recording, but contains zero PHI, Luhn-validated PAN/CHD, or Sensitive Authentication Data (SAD) screening, and does not isolate uninspectable files from downstream RAG or external AI prompt paths.

---

## 2. Fail-Closed Screening Policy Implemented (`RegulatedDataScreener`)

1. **Uninspectable Binary / Image / Compressed Payloads:**
   - Only inspectable UTF-8 text formats (`text/plain`, `text/csv`, `text/markdown`, `application/json`) undergo regex/Luhn stream inspection.
   - Any other MIME type (e.g., `application/pdf`, images, archives) returns `inspectable: false`, `decision: 'QUARANTINE'` (or `'BLOCK'` if `uninspectablePolicy: 'BLOCK'`), `categoriesDetected: ['UNINSPECTABLE_FORMAT']`, `ragEligible: false`, and `aiPromptEligible: false`.
2. **PAN Detection (`PAN_LUHN_VALIDATED`):**
   - Matches 13–19 digit sequences (including spaces/dashes) **and verifies Luhn checksum**, preventing false negatives on formatted PANs while avoiding false positives on random 16-digit correlation IDs (`decision: 'BLOCK'`).
3. **Sensitive Authentication Data (`SENSITIVE_AUTHENTICATION_DATA`):**
   - Flags `CVV`/`CVV2`, `CVC`/`CVC2`, `CID`, `TRACK 1/2 DATA`, `PIN BLOCK`, and `EMV CHIP DATA` (`decision: 'BLOCK'`).
4. **Contextual PHI Detection (`PHI_CONTEXTUAL_INDICATOR`):**
   - Requires co-occurrence of clinical/HIPAA terms (`patient`, `diagnosis`, `ICD-10`, `medical record`, `MRN`, `ePHI`, `HIPAA`, `clinical`, `prescription`) paired with identifier structures (`MRN...`, `DOB...`, `NNN-NN-NNNN`), triggering `decision: 'BLOCK'`.
5. **Confidentiality Markings (`CONFIDENTIAL_MARKING`):**
   - Flags `STRICTLY CONFIDENTIAL`, `RESTRICTED PHI`, `CARDHOLDER DATA`, `PROTECTED HEALTH INFORMATION` (`decision: 'QUARANTINE'`).
6. **Zero-Leak Logging & Negative-Screen Disclaimer:**
   - `sanitizedSummary` omits raw matched secret/PAN/PHI values.
   - Every response emits `negativeScreenDisclaimer`: `"A negative screen does not certify that an artifact is free of PHI, PAN, or confidential regulated data."`
7. **AI & RAG Exclusion Guard (`assertEligibleForAiOrRag` & `TruthfulProviderReadiness.assertLiveExecutionPermitted`):**
   - Any artifact without `decision === 'ALLOW' && ragEligible && aiPromptEligible` is blocked (`REGULATED_DATA_AI_EXTRACTION_BLOCKED`, HTTP `403`).

---

## 3. Change Request Issued to Shared Evidence Pipeline Owner

- **`CR-P01-SECP-01` -> `server/services/SecureEvidencePipelineService.ts`:** Integrate `RegulatedDataScreener.screenArtifact` directly inside `ingestEvidence` prior to storage commitment so legacy upload paths share identical PAN/SAD/PHI blocking, binary quarantine, and AI/RAG exclusion metadata without duplicating screening logic.
