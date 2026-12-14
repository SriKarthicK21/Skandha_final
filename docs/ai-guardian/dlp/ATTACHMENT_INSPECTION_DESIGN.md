# SKANDA ENTERPRISE AI GUARDIAN – ATTACHMENT INSPECTION DESIGN
## Isolated Offscreen Document Architecture, Supported Formats, Resource Budgets, and Hostile File Containment

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 1, WS-8, 3)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`

---

## 1. Architectural Isolation Model (Chrome Offscreen Documents)

Parsing untrusted user attachments (PDFs, spreadsheets, word documents) presents severe security and stability risks:
- **Parser Exploits:** Malicious files may exploit buffer overflows or parser logic in third-party libraries.
- **Decompression Bombs:** Zip bombs can consume gigabytes of RAM within milliseconds.
- **Main-Thread Freezing:** Synchronously parsing a 10 MB document freezes the user interface.

To isolate this activity, Skanda executes all attachment inspection inside an isolated **Chrome Offscreen Document context** (`chrome.offscreen.createDocument`):

```
+----------------------------------------------------------------------------------------------------+
|                                    ATTACHMENT ISOLATION BOUNDARY                                   |
+----------------------------------------------------------------------------------------------------+
|                                                                                                    |
|  [Content Script] (Isolated World in Page DOM)                                                     |
|         |                                                                                          |
|         | Intercepts File Chooser / Drag & Drop                                                    |
|         | Synchronously prevents upload / queues file blob                                         |
|         v                                                                                          |
|  [Background Service Worker]                                                                       |
|         |                                                                                          |
|         | Spawns & Communicates via chrome.runtime.sendMessage()                                   |
|         v                                                                                          |
|  [Offscreen Document Context] (Sandboxed Isolated DOM)                                            |
|         |                                                                                          |
|         +---> Memory Limit: 64 MB Heap                                                             |
|         +---> Timeout Timer: 30 Seconds Hard Limit                                                 |
|         +---> Streaming Decompression Bomb Guard (Max 10:1 Ratio)                                  |
|         +---> Format Parsers (Non-executing, pure text extractors)                                 |
|                 ├─ PDF Parser (Strips JavaScript, extracts stream text)                            |
|                 ├─ DOCX Parser (word/document.xml SAX parser, XXE disabled)                       |
|                 ├─ XLSX Parser (xl/sharedStrings.xml stream parser)                                |
|                 └─ Plain / CSV / JSON Stream Parser                                                |
|         |                                                                                          |
|         +---> DLP Engine Detection Pass                                                            |
|         |                                                                                          |
|         v                                                                                          |
|  [Return Findings Summary to Background Worker]                                                    |
|  (Findings, Counts, Categories, Confidence - ZERO file content escapes)                            |
|                                                                                                    |
+----------------------------------------------------------------------------------------------------+
```

---

## 2. Supported Formats & Extraction Strategies

The attachment engine supports structured, text-bearing documents:

| Format Category | Extensions / MIME Types | Extraction Strategy | Security Hardening |
|:---|:---|:---|:---|
| **Plain & Structured Text** | `.txt`, `.csv`, `.json`, `.md`, `.yaml`, `.xml` | Streaming UTF-8 line reader | XML external entities (`XXE`) disabled; Max size: 10 MB |
| **PDF Documents** | `.pdf` (`application/pdf`) | Minimalist token-based stream extractor | All `/JS` and `/JavaScript` action dictionaries discarded; font rendering disabled |
| **Word Processing (OOXML)** | `.docx` (`application/vnd.openxmlformats-officedocument.wordprocessingml.document`) | ZIP container extraction $\rightarrow$ parse `word/document.xml` | Zip bomb guard; entity expansion disabled (`noent: false`) |
| **Spreadsheets (OOXML)** | `.xlsx` (`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`) | ZIP container extraction $\rightarrow$ stream `xl/sharedStrings.xml` | Formula evaluation disabled; cell macro execution disabled |
| **Legacy Binary Office** | `.doc`, `.xls`, `.ppt` (CFB format) | **UNSUPPORTED BY DESIGN** | Treated under `uninspectable_action` policy |
| **Images & Media** | `.png`, `.jpg`, `.mp4` | **UNSUPPORTED BY TEXT DLP** | Evaluated by file-type policy rules |

---

## 3. Hostile File Containment & Resource Limits

To defend against malicious payloads and resource starvation, the offscreen parser enforces strict hardware and stream budgets:

```typescript
export const ATTACHMENT_LIMITS = {
  MAX_FILE_SIZE_BYTES: 10 * 1024 * 1024,       // 10 MB maximum upload size
  MAX_EXTRACTED_TEXT_BYTES: 5 * 1024 * 1024,   // 5 MB maximum text extraction
  MAX_TOTAL_UNCOMPRESSED_BYTES: 25 * 1024 * 1024, // 25 MB aggregate uncompressed stream
  MAX_DECOMPRESSION_RATIO: 10,                 // Max 10:1 uncompressed-to-compressed ratio
  MAX_ARCHIVE_NESTING_DEPTH: 2,                // Max 2 nested container layers
  MAX_PARSER_EXECUTION_TIME_MS: 30000,         // 30 seconds hard timeout
  MAX_OFFSCREEN_MEMORY_MB: 64                  // 64 MB heap limit
};
```

### 3.1 Decompression Bomb Defense Algorithm
During ZIP/OOXML archive traversal, the streaming unpacker calculates the ratio of emitted bytes to consumed bytes:
```typescript
let totalCompressed = 0;
let totalUncompressed = 0;

function onChunkExtracted(compressedChunkSize: number, uncompressedChunkSize: number): void {
  totalCompressed += compressedChunkSize;
  totalUncompressed += uncompressedChunkSize;

  if (totalUncompressed > ATTACHMENT_LIMITS.MAX_TOTAL_UNCOMPRESSED_BYTES) {
    throw new Error('ERR_CONTAINMENT_SIZE_EXCEEDED');
  }

  if (totalCompressed > 0) {
    const ratio = totalUncompressed / totalCompressed;
    if (ratio > ATTACHMENT_LIMITS.MAX_DECOMPRESSION_RATIO && totalUncompressed > 1024 * 1024) {
      throw new Error('ERR_DECOMPRESSION_BOMB_DETECTED');
    }
  }
}
```

### 3.2 Termination on Limit Breach
If an attachment violates any limit:
1. The parser throws an immediate containment error.
2. The Offscreen Document is terminated and re-spawned clean.
3. The attachment inspection reports `UNAVAILABLE` with reason code (e.g., `LIMIT_DECOMPRESSION_BOMB`).
4. The policy's `uninspectable_action` governs whether the file is permitted or blocked.

---

## 4. Policy for Uninspectable & Encrypted Attachments

Files that cannot be inspected (password-protected archives, encrypted PDFs, corrupted streams, or unsupported proprietary formats) must never pass through silently:
- **Tenant Policy Control:** The policy defines `attachment_controls.uninspectable_action`:
  - `BLOCK` (Default Enterprise Stance): Aborts upload with user notification: *"Attachment cannot be inspected for security compliance (Encrypted or Unsupported Format). Upload blocked."*
  - `WARN`: Allows upload only after mandatory user override and confirmation that the file contains no corporate restricted data.
- **Audit Logging:** Every uninspectable attachment produces a telemetry event containing the MIME type, file size band, and diagnostic reason code, with zero file content or name.
