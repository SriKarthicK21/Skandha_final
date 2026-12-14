# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 4 ARCHITECTURE SPECIFICATION
## Advanced Client-Side Data Loss Prevention, Isolated Attachment Security, and Deterministic Enforcement

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 1, WS-1, WS-2, WS-3, WS-4, WS-5, WS-6, WS-7, WS-8)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`

---

## 1. Executive Summary & Architectural Principles

Increment 4 extends the Skanda AI Guardian browser extension from a baseline policy and telemetry gateway into an advanced, client-side, zero-trust Data Loss Prevention (DLP) and Attachment Security engine. 

The architecture strictly adheres to three architectural non-negotiables:
1. **Local Content Boundary (Class A Data):** Prompts, pasted snippets, file contents, matched text spans, and raw file names remain exclusively within extension memory. The backend server **never** receives, inspects, or stores Class A data.
2. **Single Source of Detection Truth (Isomorphic TypeScript):** A single pure TypeScript detection engine serves as the canonical implementation. It has zero DOM or Node.js runtime dependencies and is bundled directly into the browser extension. The backend consumes this library exclusively for policy authoring validation, schema generation, and CI parity testing.
3. **Deterministic Verification over Machine Learning:** All detection is mathematically and structurally deterministic: regular expressions with bounded repetition, algorithmic check-digit validation (Luhn, IBAN Mod-97, Verhoeff, Damm, ISO 7064), contextual proximity weighting, negative context suppression, and transparent integer confidence scoring. No opaque ML models, Bayesian classifiers, or external AI API calls exist within the DLP pipeline.

```
+----------------------------------------------------------------------------------------------------+
|                                    BROWSER EXTENSION BOUNDARY                                     |
|                                                                                                    |
|  +------------------------+      +-------------------------+      +-----------------------------+  |
|  |     Content Script     | ---> |    Background Worker    | ---> |      Offscreen Worker       |  |
|  |                        |      |                         |      |                             |  |
|  | - DOM Event Interceptor|      | - Policy Lifecycle &    |      | - Isolated Attachment Parser|  |
|  | - Synchronous Fast-Path|      |   Signature Verifier    |      |   (PDF, DOCX, XLSX, CSV)    |  |
|  | - Redaction Write-Back |      | - Device Identity (DPoP)|      | - Decompression Bomb Defense|  |
|  | - Re-Inspection Guard  |      | - Telemetry Outbox      |      | - Complex Tenant RegEx Worker|  |
|  +------------------------+      +-------------------------+      +-----------------------------+  |
|              |                                |                                                    |
|              | (Synchronous                   | (Encrypted JWS                                     |
|              |  Evaluation <10ms)             |  Telemetry - Class B Only)                         |
|              v                                v                                                    |
+-----------------------------------------------+----------------------------------------------------+
                                                |
                                                | HTTPS + DPoP (Zero Class A Data)
                                                v
+----------------------------------------------------------------------------------------------------+
|                                      BACKEND SERVER BOUNDARY                                       |
|                                                                                                    |
|  +------------------------+      +-------------------------+      +-----------------------------+  |
|  |  Telemetry Ingestion   |      |  Policy Authoring &     |      |   Activation Lock & Audit   |  |
|  |                        |      |  Compilation Service    |      |                             |  |
|  | - Privacy Guard Verify |      | - Schema v2 Compiler    |      | - Capability Verification   |  |
|  | - Deduplication        |      | - Deterministic JWS Sign|      | - Immutable Audit Ledger    |  |
|  | - Audit Event Log      |      | - Parity Test Matrix    |      | - Zero-Knowledge Compliance |  |
|  +------------------------+      +-------------------------+      +-----------------------------+  |
+----------------------------------------------------------------------------------------------------+
```

---

## 2. Component Boundaries & Execution Model

### 2.1 Content Script (`extension/entrypoints/content.ts`)
The Content Script operates inside the host web page context (isolated world):
- **Interception Points:** Intercepts `keydown` (Enter key), form `submit`, button `click`, `paste`, and drag-and-drop / file-input `change` events on supported AI platforms (`chatgpt`, `claude`, `gemini`, `copilot`, `generic`).
- **Synchronous Fast-Path:** Evaluates text payloads under 4 KB against core compiled patterns within a strict 10 ms execution budget. If a violation occurs, invokes `event.preventDefault()` and `event.stopImmediatePropagation()` synchronously.
- **Redaction Engine:** Rewrites the DOM input value with structured replacement tokens (e.g., `[REDACTED_PAYMENT_CARD]`) and executes a mandatory **re-inspection pass** before allowing submission.
- **Explainability Banner:** Injects an enterprise-styled, non-obtrusive, accessible banner informing the user of the policy action, category, and reference ID, without echoing sensitive matched text.

### 2.2 Background Service Worker (`extension/entrypoints/background.ts`)
The Background Worker acts as the administrative and security coordinator:
- **Policy Lifecycle & Caching:** Maintains the currently active signed policy package, validates JWS signatures against trusted public keys, and rejects stale sequence numbers.
- **Device Authentication & DPoP:** Manages non-exportable WebCrypto `ECDSA P-256` keypairs, mints DPoP proof headers for all egress requests, and manages device session tokens.
- **Telemetry Egress Choke Point:** Implements the canonical `egressFilter()` function. Enforces that only enumerated event metadata (Class B) escapes to the backend, strictly rejecting any Class A properties.
- **Worker Message Dispatcher:** Proxies heavy attachment inspection and tenant pattern evaluation to the Offscreen Document.

### 2.3 Offscreen Document Context (`extension/entrypoints/offscreen/`)
Chrome Manifest V3 restricts Service Workers from DOM access and long-running operations. To achieve safe, isolated parsing of attachments and complex patterns without freezing the main thread or compromising security:
- **Offscreen Lifecycle:** Dynamically created via `chrome.offscreen.createDocument()` with reason `MATCHING_AND_PARSING`.
- **Attachment Sandbox:** Uses streaming, memory-bounded parsers for structured file formats:
  - PDF: Minimalist token-based text stream extraction without JavaScript execution.
  - Office Open XML (DOCX, XLSX): Zip container validation, XML entity expansion disabling (`SAXParser` with `noent: false`), slide/sheet text extraction.
  - Plain Text / Structured (CSV, JSON, Markdown, YAML): Line-by-line streaming extraction.
- **Adversarial Containment:** Hard limits: 10 MB maximum file size, 30-second execution timeout, 64 MB heap limit, 10x decompression expansion limit, and automatic termination on limit breach.
- **Tenant Asset Isolation:** Runs custom regex matchers under `AbortController` timeouts (maximum 20 ms per evaluation) to eliminate ReDoS vulnerabilities.

---

## 3. Single Source of Detection Truth (`packages/dlp-engine`)

To eliminate discrepancies between endpoint enforcement and server authoring validation, the detection logic is authored as an isomorphic package:

```
packages/dlp-engine/
├── src/
│   ├── index.ts                     # Public API exports
│   ├── types.ts                     # Domain model, Finding, Severity, Confidence
│   ├── registry.ts                  # Generated Detector Registry & Metadata
│   ├── engine.ts                    # Engine orchestrator, pipeline coordinator
│   ├── normalization/
│   │   ├── normalizer.ts            # Unicode NFKC, zero-width, whitespace collapse
│   │   ├── confusableFolder.ts      # Homoglyph and digit confusable normalization
│   │   └── offsetMapper.ts          # Bidirectional mapping between raw & normalized text
│   ├── detectors/
│   │   ├── base.ts                  # Abstract detector base class & validation contracts
│   │   ├── financial/
│   │   │   ├── paymentCard.ts       # Luhn check, network BIN identification
│   │   │   ├── iban.ts              # ISO 13616 Mod-97 checksum, country length tables
│   │   │   └── bankAccount.ts       # Proximity keywords, transit numbers
│   │   ├── credentials/
│   │   │   ├── privateKey.ts        # PEM headers, OpenSSH blocks
│   │   │   ├── cloudTokens.ts       # AWS, GCP, GitHub, Slack, OpenAI key structures
│   │   │   └── connectionStrings.ts # JDBC, MongoDB, PostgreSQL connection URIs
│   │   ├── pii/
│   │   │   ├── email.ts             # RFC 5322 bounded structure with TLD validation
│   │   │   ├── phone.ts             # E.164 and localized country numbering plans
│   │   │   └── countryPacks/        # IN, SG, US, UK, DE, PH, NG, JP packs
│   │   ├── ip_code/
│   │   │   ├── confidentiality.ts   # Corporate markings, embargo notices
│   │   │   └── sourceCodeMarkers.ts # License headers, internal git repo URIs
│   │   └── tenant/
│   │       ├── dictionaryMatcher.ts # Aho-Corasick linear-time multi-pattern search
│   │       └── boundedRegex.ts      # Safe AST-validated regex evaluator
│   └── scoring/
│       ├── confidenceCalculator.ts  # Integer arithmetic confidence calculator
│       └── sensitivityScorer.ts     # Per-input sensitivity formula
└── tests/                           # Parity and unit test suites
```

### 3.1 Server vs Client Role Separation
- **Extension Runtime:** Imports compiled `dlp-engine.bundle.js` directly. Executes normalization, detection, confidence scoring, policy rule evaluation, and redaction in memory.
- **Backend Policy Service (`server/services/aiGuardian/policy/`):** Imports `dlp-engine` types and registry. Validates that policy authoring rules reference legitimate detector IDs, valid thresholds, safe regex ASTs, and compliant country packs.
- **Server Detection Orchestrator Rejection:** The original brief suggested a server-side `dlpEngine` to scan prompts. This is **strictly rejected** by Non-Negotiable 1 & 2. The server possesses **zero** detection orchestrators for customer data.

---

## 4. Interception Timing Contract & Execution Flow

Enforcement must balance user responsiveness with fail-safe security:

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant DOM as Web Page DOM
    participant CS as Content Script
    participant BG as Background Worker
    participant OS as Offscreen Worker

    User->>DOM: Clicks "Submit" / Presses Enter
    DOM->>CS: Dispatches Submit / Keydown Event
    
    alt Payload < 4 KB & Pure Text (Synchronous Fast Path)
        CS->>CS: Normalize text & evaluate core detectors (Budget: <= 10 ms)
        alt Policy Action == BLOCK
            CS->>DOM: event.preventDefault() & event.stopImmediatePropagation()
            CS->>DOM: Display Enterprise Block Banner
            CS->>BG: Enqueue Class B Audit Telemetry (Non-blocking)
        else Policy Action == REDACT
            CS->>DOM: event.preventDefault()
            CS->>CS: Rewrite DOM input with [REDACTED_*] placeholders
            CS->>CS: Re-inspect DOM to verify 100% clean
            CS->>DOM: Trigger verified form submission
            CS->>BG: Enqueue Class B Redact Telemetry
        else Policy Action == ALLOW
            CS->>DOM: Allow natural event propagation
            CS->>BG: Enqueue Class B Allow Telemetry
        end
    else Payload >= 4 KB OR Attachments Present (Asynchronous Path)
        CS->>DOM: event.preventDefault() & stopImmediatePropagation() synchronously!
        CS->>DOM: Display "Inspecting Payload..." Spinner Banner
        CS->>BG: Send INSPECT_ATTACHMENT_OR_LARGE_TEXT message
        BG->>OS: Route to Offscreen Document
        OS->>OS: Parse document, extract text, evaluate detectors
        OS-->>BG: Return Detection Summary (Counts, Categories, Confidence)
        BG-->>CS: Return Policy Decision (ALLOW / WARN / BLOCK / REDACT)
        
        alt Decision == ALLOW
            CS->>DOM: Trigger Verified Resumption (Adapter-specific re-trigger)
        else Decision == BLOCK
            CS->>DOM: Update Banner to "Submission Blocked: Policy Violation"
        else Decision == REDACT
            CS->>DOM: Update input with redacted content & Re-inspect
            CS->>DOM: Trigger Verified Resumption
        end
    end
```

### 4.1 Synchronous Fast Path Contract
- Applies to text input length $\le 4,096$ characters.
- Operates directly inside the native event listener before returning control to the browser event loop.
- Execution time capped at 10 ms.
- If execution exceeds 10 ms, the fast path automatically bails out into the Asynchronous Path by cancelling the interaction and queuing background evaluation.

### 4.2 Asynchronous Path & Verified Resumption Contract
- If an interaction must be inspected asynchronously, `event.preventDefault()` is invoked immediately to prevent premature data disclosure.
- When evaluation resolves to `ALLOW`, the extension attempts **Verified Resumption**:
  - Adapter checks if the target platform supports programmatic re-triggering (e.g., clicking the submit button without re-triggering the listener loop).
  - If verified resumption succeeds, the prompt is submitted seamlessly.
  - If verified resumption fails or is not supported by the platform adapter, the UI presents an accessible prompt: *"Content verified safe. Click 'Submit' to proceed."* Under no circumstances is an unverified synthetic event assumed to have succeeded.

---

## 5. Security & Privacy Guarantees

1. **Zero Class A Egress:** The telemetry egress choke point parses every outgoing JSON object against the strict Class B schema. If any property matching `/prompt|text|content|file_name|raw|matched_value/i` is detected, the event is immediately dropped and a critical internal security alarm is raised.
2. **ReDoS Immunity:** Every custom tenant regular expression is parsed by a client-side AST validator. Patterns containing nested quantifiers (e.g., `(a+)+`), backreferences, or overlapping alternations are rejected at policy authoring time.
3. **Decompression Bomb Containment:** Offscreen archive unpackers monitor cumulative uncompressed byte streams. If the expansion ratio exceeds 10:1 or total uncompressed size exceeds 25 MB, extraction halts instantly with `ERROR_DECOMPRESSION_BOMB_DETECTED`.
4. **Offline Resilience:** If the backend becomes unreachable, the extension continues to enforce the cached, locally verified policy package stored in IndexedDB. Policy evaluation never requires a network round-trip.
