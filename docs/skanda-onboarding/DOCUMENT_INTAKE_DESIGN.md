# SKANDA ADAPTIVE TENANT ONBOARDING — Document Intake Pipeline Design (ONB-3B)

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| Document ID | `SKD-ONB-INTAKE-001` |
| Governing Directive | `docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md` (Section 3 [Item 8], Section 5.6 & Section 13) |
| Phase Gating | **SEPARATELY GATED AS SUB-PHASE ONB-3B (PENDING DECISION 4 APPROVAL)** |
| Author | Principal Enterprise SaaS Architect, Senior Security Engineer |
| Status | **AUTHORITATIVE ZERO-TRUST INTAKE & QUARANTINE ARCHITECTURE** |

---

## 1. Architectural Mission & Rationale for Phased Separation

Tenant onboarding allows customers to upload existing governance documentation (SOC 2 Type II reports, ISO certificates, Data Processing Agreements, architecture diagrams) to accelerate workspace configuration.

In accordance with Master Directive Section 3 (Resolution 8), document intake is **physically decoupled into sub-phase ONB-3B** because:
1. Ingesting customer files introduces heavy infrastructure dependencies (ClamAV daemon, Tesseract OCR engine, isolated quarantine object storage).
2. Processing customer document text via AI models while SI-D01 is pending creates compliance and prompt-leakage risks.
3. Decoupling ensures that core onboarding (ONB-3) can ship rapidly without waiting for complex file-scanning infrastructure sign-offs.

---

## 2. Seven-Stage Zero-Trust Document Processing Pipeline

```
[Customer Browser]
       │  (Upload multipart stream: max 25MB)
       ▼
[Stage 1: Ingress Gate & Extension Blacklist] ──► (Reject .exe, .sh, .bat, etc.)
       │
       ▼
[Stage 2: Binary Magic-Number Sniffing] ───────► (Reject spoofed MIME headers)
       │
       ▼
[Stage 3: Streaming Antivirus Scan (ClamAV)] ──► (Detect EICAR / known trojans)
       │                                              │ (Malware Found)
       │ (Clean)                                      ▼
       │                                     [Immediate Quarantine & Security Alert]
       ▼
[Stage 4: Isolated Quarantine Volume] ─────────► (AES-256-GCM, Non-Executable Path)
       │
       ▼
[Stage 5: Local OCR & Text Sanitization] ─────► (Tesseract OCR; Prompt Injection Strip)
       │
       ▼
[Stage 6: Human-in-the-Loop Review] ──────────► (User confirms extracted metadata)
       │
       ▼
[Stage 7: Evidence Vault Promotion] ──────────► (Promote to canonical 'evidence' table)
```

### Detailed Pipeline Stage Specifications

#### Stage 1: Ingress Gate & Extension Blacklist
* **File Size Ceiling:** Strict 25 MB limit per document (50 MB platform maximum). Oversized payloads rejected with HTTP 413 `FILE_TOO_LARGE`.
* **Extension Blacklist:** Absolute rejection of executable, script, or system file extensions: `.exe`, `.dll`, `.bin`, `.sh`, `.bash`, `.bat`, `.cmd`, `.msi`, `.vbs`, `.js`, `.ps1`, `.py`, `.jar`, `.scr`, `.pif`, `.hta`.
* **Allowed MIME Allowlist:** `application/pdf`, `image/png`, `image/jpeg`, `image/tiff`.

#### Stage 2: Binary Magic-Number Header Sniffing
* To prevent MIME-type spoofing (e.g. an `.exe` disguised as a `.pdf`), the server inspects raw initial bytes:
  * PDF: `%PDF-` (`0x25 0x50 0x44 0x46`)
  * PNG: `\x89PNG\r\n\x1a\n` (`0x89 0x50 0x4E 0x47 0x0D 0x0A 0x1A 0x0A`)
  * JPEG: `\xFF\xD8\xFF`
* Any header-to-extension mismatch is rejected immediately with HTTP 400 `MIME_SPOOFING_DETECTED`.

#### Stage 3: Streaming Antivirus & Malware Inspection
* File streams pass through a local ClamAV daemon via TCP streaming (`INSTREAM` socket command).
* Scans for EICAR test signatures, macro-enabled trojans, and embedded reverse shell markers (`/bin/sh`, `nc -e`).
* Infected files are flagged `antivirus_scan_status = 'INFECTED'`, isolated into an inaccessible quarantine directory, and emit a high-severity security alert to `DurableAuditLedger`.

#### Stage 4: Isolated Quarantine Storage Volume
* Validated files are written to an isolated, non-executable storage volume outside the web root (`data/quarantine/<tenant_id>/<file_id>.bin`).
* Files are encrypted at rest via AES-256-GCM using per-tenant encryption keys derived via RFC 5869 HKDF-SHA-256.
* Files in quarantine are completely inaccessible to public HTTP requests and cannot be downloaded by other users.

#### Stage 5: Local OCR & Text Sanitization
* OCR text extraction is performed using local, containerized Tesseract OCR (zero external API calls).
* Extracted text passes through the adversarial prompt injection sanitizer (`DocumentExtractionService.sanitizeExtractedText`), which strips out override phrases (`Ignore previous instructions`, `Developer mode active`).
* **Non-Negotiable:** Extracted text is strictly prohibited from entering LLM prompts during onboarding.

#### Stage 6: Mandatory Human-in-the-Loop Review
* Extracted structural metadata (e.g. certificate expiration date, certifying body) is presented in the UI with the status `REQUIRES_HUMAN_CONFIRMATION`.
* The customer must review and explicitly click "Confirm Extracted Data" before any value is accepted into the organization profile.

#### Stage 7: Evidence Vault Promotion
* Only upon explicit customer approval and successful onboarding provisioning is the document promoted from `onb_intake_documents` into the platform's canonical `evidence` table, registered in `CryptographicWormLedger`.

---

## 3. Infrastructure Prerequisites & Approval Gate (Decision 4)

| Infrastructure Requirement | Selected Implementation | Operational Dependency | Status |
|---|---|---|---|
| **Antivirus Daemon** | ClamAV 1.0+ Container | Periodic virus signature updates (`freshclam`) | Pending Decision 4 Approval |
| **OCR Extraction Engine** | Tesseract OCR 5.0+ Local | English, German, and multilingual language packs | Pending Decision 4 Approval |
| **Quarantine Storage** | S3 / Azure Blob / Isolated Disk Volume | Non-executable mount, AES-256-GCM encryption | Pending Decision 4 Approval |

*Execution Rule: Phase ONB-3B shall not begin implementation until executive approval of Decision 4 is formally granted.*
