# SKANDA AI GUARDIAN – BROWSER EXTENSION INCREMENT 1
# PLATFORM COMPATIBILITY & UPLOAD CAPABILITY MATRIX

**Document ID:** `SKANDA-AIG-EXT-PLATFORM-COMPAT-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC1-001`  
**Classification:** `TECHNICAL COMPATIBILITY SPECIFICATION`  
**Scope:** `ChatGPT, Claude, Gemini, Copilot, Perplexity, DeepSeek`  
**Verification Level:** `BROWSER_FIXTURE (Synthetic DOM Tests); LIVE_PLATFORM is NOT_VERIFIED`  
**Status:** `GATE 1A REVIEW CANDIDATE`  
**Author:** AI Guardian Browser Architecture & Platform Engineering Team  
**Date:** 2026-11-20  

---

## 1. EXECUTIVE SUMMARY & VERIFICATION BOUNDARY

This document details the platform compatibility coverage, DOM adapter implementations, and file upload interception capabilities of the hardened Skanda AI Guardian browser extension (Increment 1).

### 1.1 Critical Verification Rule (Gate B Constraint)
In strict compliance with Directive Section 1 and Gate B requirements:
> *"Live platform verification is NOT_VERIFIED until the human protocol is completed, so Gate B is at most 'verified on fixtures' and says so."*

All adapter selectors, text extraction algorithms, write-back procedures, and notification injections documented herein have been verified against **synthetic DOM fixtures** mimicking each target application's real DOM structure (`extension/tests/adapters.test.ts`). **Live platform testing against production GenAI web applications requires human authorization and interactive session protocols**, and is formally designated as `NOT_VERIFIED` at the Increment 1 stage.

---

## 2. MONITORED PLATFORM ADAPTER MATRIX

The extension utilizes a modular adapter architecture (`extension/lib/adapters/`) implementing the standardized `PlatformAdapter` interface:
```typescript
export interface PlatformAdapter {
  readonly platformId: string;
  readonly displayName: string;
  matches(url: URL): boolean;
  findInputElement(doc: Document): HTMLElement | null;
  extractText(element: HTMLElement): string;
  writeBackText(element: HTMLElement, text: string): boolean;
  findSubmitButton(doc: Document): HTMLElement | null;
}
```

### 2.1 Detailed Adapter Specification

| Platform ID | Target Service | Monitored Host Patterns | DOM Input Element Locator | Text Extraction Method | Submit Button Locator | Fixture Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `chatgpt` | **OpenAI ChatGPT** | `https://chatgpt.com/*`<br/>`https://chat.openai.com/*` | `#prompt-textarea`,<br/>`div[contenteditable="true"]` | ProseMirror text content extraction via recursive text node traversal. | `button[data-testid="send-button"]`,<br/>`button[aria-label="Send prompt"]` | **VERIFIED ON FIXTURES** (Live: `NOT_VERIFIED`) |
| `claude` | **Anthropic Claude** | `https://claude.ai/*` | `div.ProseMirror[contenteditable="true"]`,<br/>`fieldset div[contenteditable="true"]` | ProseMirror paragraph extraction, joining paragraphs with newline delimiters. | `button[aria-label="Send Message"]`,<br/>`button:has(svg)` in controls | **VERIFIED ON FIXTURES** (Live: `NOT_VERIFIED`) |
| `gemini` | **Google Gemini** | `https://gemini.google.com/*` | `rich-textarea div.ql-editor`,<br/>`div.ql-editor[contenteditable="true"]` | Quill editor delta traversal, extracting text nodes and converting break tags. | `button.send-button`,<br/>`button[aria-label*="Send"]` | **VERIFIED ON FIXTURES** (Live: `NOT_VERIFIED`) |
| `copilot` | **Microsoft Copilot** | `https://copilot.microsoft.com/*` | `textarea[aria-label*="Ask Copilot"]`,<br/>`#userInput`,<br/>`div[contenteditable="true"]` | Standard `textarea.value` or contenteditable textContent with whitespace normalization. | `button[aria-label="Submit"]`,<br/>`button[title="Submit"]` | **VERIFIED ON FIXTURES** (Live: `NOT_VERIFIED`) |
| `perplexity` | **Perplexity AI** | `https://www.perplexity.ai/*` | `textarea[placeholder*="Ask"]`,<br/>`textarea[placeholder*="Search"]` | Standard `textarea.value` extraction. | `button[aria-label="Submit"]`,<br/>`button:has(svg.fa-arrow-right)` | **VERIFIED ON FIXTURES** (Live: `NOT_VERIFIED`) |
| `deepseek` | **DeepSeek Chat** | `https://chat.deepseek.com/*`<br/>*(Optional Permissions)* | `textarea#chat-input`,<br/>`div[contenteditable="true"]` | Textarea value with fallback to contenteditable textContent. | `button.send-btn`,<br/>`div[role="button"][aria-label*="Send"]` | **VERIFIED ON FIXTURES** (Live: `NOT_VERIFIED`) |

---

## 3. INTERCEPTION SURFACE MECHANICS

Prompt interception occurs in the browser content script through four capture-phase listeners attached to `window`:

```mermaid
graph TD
    EVENT[User Interaction Event] --> DISPATCH{Event Type}

    DISPATCH -->|keydown (Enter without Shift)| KEY[Keydown Handler]
    DISPATCH -->|click (Submit Button)| CLICK[Click Handler]
    DISPATCH -->|paste (Clipboard Paste)| PASTE[Paste Handler]
    DISPATCH -->|submit (Form Submit)| SUBMIT[Submit Handler]

    KEY --> ADAPT[Locate Active Adapter]
    CLICK --> ADAPT
    PASTE --> ADAPT
    SUBMIT --> ADAPT

    ADAPT --> READ[extractText() from Input]
    READ --> SCAN[Synchronous DLP Rule Evaluation]
    
    SCAN --> DECIDE{Enforcement Decision}
    DECIDE -->|ALLOW| ALLOW_ACT[Event Continues Unhindered]
    DECIDE -->|BLOCK| BLOCK_ACT[event.preventDefault() + event.stopImmediatePropagation()<br/>Display Closed Shadow DOM Notice]
    DECIDE -->|WARN| WARN_ACT[event.preventDefault()<br/>Display Confirmation Dialog]
    DECIDE -->|REDACT| REDACT_ACT[writeBackText() with Redacted String<br/>Allow Submission]
    DECIDE -->|UNAVAILABLE| DEG_ACT[Record Diagnostic Event<br/>Fail-Open with Warning]

    style ALLOW_ACT fill:#e6f4ea,stroke:#137333,stroke-width:2px;
    style BLOCK_ACT fill:#fce8e6,stroke:#c5221f,stroke-width:2px;
    style WARN_ACT fill:#fef7e0,stroke:#b06000,stroke-width:2px;
    style REDACT_ACT fill:#e8f0fe,stroke:#1a73e8,stroke-width:2px;
```

### 3.1 Text Write-Back & Redaction Feasibility
* **Textarea Inputs:** Fully feasible. The adapter replaces `element.value` and dispatches synthetic `InputEvent` (`input`) and `Event` (`change`) with `bubbles: true` to trigger framework state sync in React, Vue, or Angular.
* **ContentEditable / ProseMirror / Quill Editors:** Partially feasible on fixtures. Setting `textContent` directly can desynchronize internal ProseMirror/Quill transaction state. Recommended enterprise approach is clipboard paste interception or full submission blocking rather than silent in-DOM mutation.

---

## 4. FILE UPLOAD INTERCEPTION & CAPABILITY MATRIX

Interception of uploaded files presents unique browser security sandbox constraints under Manifest V3. The following matrix details the current capability baseline following the Workstream 7 decoupling of heavy parsers.

| Ingestion Channel | Document Format / Type | Inspection Mechanism | Latency Impact | Capability Status | Limitation / Architectural Constraint |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Clipboard Paste** | Plain Text / Markdown | In-memory synchronous regex & pattern evaluation on `clipboardData.getData('text')`. | $< 1 \text{ ms}$ | **FULLY CAPABLE** | Content length capped at 64 KB per paste event. |
| **Clipboard Paste** | Images (PNG, JPG, WebP) | Metadata evaluation (`type`, `size`). In-browser OCR is not implemented in Increment 1. | $< 1 \text{ ms}$ | **METADATA ONLY** | Image OCR requires heavy WASM model (Tesseract/PaddleOCR), excluded from extension. |
| **File Input (`<input type="file">`)** | Plain Text (`.txt`, `.csv`, `.md`, `.json`, `.py`, `.ts`) | Native `FileReader.readAsText()` with 2MB file size cap. | $1 - 5 \text{ ms}$ | **FULLY CAPABLE** | Text files inspected locally before upload stream begins. |
| **File Input (`<input type="file">`)** | Binary Documents (`.pdf`, `.docx`, `.xlsx`, `.pptx`) | Metadata inspection only (`fileName`, `fileSize`, `mimeType`). Deep content inspection is **UNAVAILABLE**. | $< 1 \text{ ms}$ | **UNAVAILABLE** (Degraded) | Parsers excised in WS-7 to eliminate 50MB bundle bloat. Requires server-side inspection. |
| **Drag & Drop** | All Formats | `drop` event listener on document; reads `event.dataTransfer.files`. | $1 - 5 \text{ ms}$ | **PARTIALLY CAPABLE** | Subject to same text vs. binary parsing boundary as File Input. |

### 4.1 Capability Change Notice (§6 Requirement)
In accordance with Directive Section 6, the following architectural capability change is formally recorded:
> **CAPABILITY CHANGE: Binary Document Deep Inspection Suspended.**  
> Bundled parsers (`pdfjs-dist`, `mammoth`, `xlsx`) have been completely excised from the browser extension content script. As a result, client-side deep content inspection of PDF, Word, and Excel attachments is **UNAVAILABLE** in Increment 1. Binary files are intercepted at the metadata level only (filename, size, extension). Deep inspection of binary documents is architecturally deferred to the Skanda backend inspection pipeline in Increment 2.

---

## 5. PLATFORM COMPATIBILITY RISK ASSESSMENT

| Risk Item | Platform Affected | Root Cause | Impact | Mitigation Strategy |
| :--- | :--- | :--- | :--- | :--- |
| **Dynamic DOM Mutation** | ChatGPT, Claude | Single-page application updates that alter element test IDs, class names, or DOM nesting. | Adapter fails to locate prompt input or submit button; fallback to generic input. | Adapter falls back to generic `textarea` and `div[contenteditable="true"]` selectors; emits `UNAVAILABLE` diagnostic. |
| **Framework State De-sync** | Claude (ProseMirror), Gemini (Quill) | Direct DOM replacement of `textContent` does not trigger internal editor state reducer. | AI prompt box visually displays redacted text, but submission transmits original unredacted text. | Default to `BLOCK` or `WARN` enforcement actions rather than `REDACT` on rich text editors. |
| **Host CSP Interference with Styles** | Enterprise tenants | Strict host Content Security Policy blocking inline styles or external stylesheets. | Notification banner styles fail to render or bleed into host page. | Enclosed inside `#shadow-root (closed)` using programmatic CSSStyleSheet constructable styles. |
| **Browser Event Preemption** | All platforms | Host page script registering event listener on `document` with `{ capture: true }` before extension script executes. | Host script intercepts `Enter` or `click` before extension can prevent default. | Content script configured with `runAt: 'document_start'` to attach listeners prior to application scripts. |

---

## 6. RECOMMENDATIONS FOR INCREMENT 2 & 3

1. **Server-Side Binary Inspection Service:** Establish an asynchronous `/v1/attachments/inspect` endpoint on the Skanda backend to accept binary file hashes or short-lived upload buffers for OCR and document parsing.
2. **Dynamic Selector Catalog:** Implement a cloud-synchronized selector registry allowing new DOM locators to be deployed to extensions without requiring a full Chrome Web Store extension update.
3. **Formal Live-Platform Verification Protocol:** Author a standardized manual testing procedure with designated test accounts on production ChatGPT, Claude, and Gemini environments.
