# SKANDA ENTERPRISE AI GUARDIAN – ENFORCEMENT TIMING AND RESUMPTION SPECIFICATION
## The Synchronous Fast Path, Asynchronous Inspection, Verified Resumption, and Trusted Overrides

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 1, WS-6, 3)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`

---

## 1. The Interception Timing Problem

Enforcing Data Loss Prevention in modern web browsers encounters a fundamental architectural constraint of the W3C DOM Event Model:
1. **Synchronous Cancellation Requirement:** To prevent sensitive data from reaching the web application backend, the browser event listener must invoke `event.preventDefault()` and `event.stopImmediatePropagation()` **synchronously** during the initial dispatch of the user gesture (`keydown`, `submit`, `click`, `drop`).
2. **Asynchronous Inspection Reality:** Extracting text from multi-megabyte PDFs, traversing deep ZIP archives, or evaluating complex custom regex dictionaries requires asynchronous worker execution (tens to hundreds of milliseconds).
3. **The Risk:** If an extension waits for an asynchronous Promise to resolve before calling `preventDefault()`, the native event has already propagated, the HTTP POST has fired, and data disclosure has already occurred.

---

## 2. The Two-Path Interception Contract

To resolve the timing contradiction while maintaining zero user latency on routine prompts, Skanda implements a deterministic **Two-Path Interception Contract**:

```
+----------------------------------------------------------------------------------------------------+
|                                  TWO-PATH INTERCEPTION ARCHITECTURE                                |
+----------------------------------------------------------------------------------------------------+
|                                                                                                    |
|  User Interaction Event (Enter key / Submit Button / Paste / Drop)                                 |
|         |                                                                                          |
|         +---> Check Payload Size & Type                                                            |
|                 |                                                                                  |
|                 +--- Text < 4 KB & No Attachments ------------------> [SYNCHRONOUS FAST PATH]      |
|                 |                                                     - Execute bounded regex      |
|                 |                                                     - Time budget: <= 10 ms      |
|                 |                                                     - Synchronous preventDefault |
|                 |                                                                                  |
|                 +--- Text >= 4 KB OR Attachments Present -----------> [ASYNCHRONOUS PATH]          |
|                                                                       - Cancel event synchronously |
|                                                                       - Show pending banner        |
|                                                                       - Offscreen Worker inspect   |
|                                                                       - Verified Resumption / Fallback|
|                                                                                                    |
+----------------------------------------------------------------------------------------------------+
```

### 2.1 Path A: Synchronous Fast Path
- **Applicability:** Plain text input under $4,096$ characters without file attachments.
- **Execution Model:** Fully synchronous execution inside the native event listener.
- **Time Budget:** Guaranteed $\le 10$ milliseconds.
- **Enforcement Mechanics:**
  - If policy evaluates to `BLOCK`: Invokes `event.preventDefault()` immediately, updates DOM explainability banner, enqueues Class B telemetry.
  - If policy evaluates to `ALLOW`: Returns immediately without calling `preventDefault()`; browser naturally processes submission.
  - If execution hits the 10 ms deadline without completing: Immediately cancels the event and promotes the interaction to Path B.

### 2.2 Path B: Asynchronous Path with Verified Resumption
- **Applicability:** Inputs $\ge 4,096$ characters or any interaction containing attachments.
- **Step 1 (Immediate Synchronous Abort):** The content script immediately calls:
  ```typescript
  event.preventDefault();
  event.stopImmediatePropagation();
  ```
  This guarantees that sensitive data cannot escape the endpoint while inspection proceeds.
- **Step 2 (Offscreen Evaluation):** Content script displays an enterprise spinner banner (*"Skanda AI Guardian: Inspecting payload..."*) and forwards the payload to the background/offscreen worker.
- **Step 3 (Resolution):**
  - If `BLOCK`: The banner transitions to the blocked state with remediation instructions.
  - If `REDACT`: The content script rewrites the input value with redactions, executes a mandatory re-inspection pass, and initiates Resumption.
  - If `ALLOW`: Content script executes the **Verified Resumption Protocol**.

---

## 3. The Verified Resumption Protocol

Because the browser's original submission event was cancelled in Step 1, the extension must safely re-trigger submission once the content is approved. 

### 3.1 Resumption Capability Matrix by Platform Adapter

Different AI web platforms handle programmatic re-submission differently:

| Platform Adapter | Primary Submission Trigger | Programmatic Re-Trigger Method | Verified Resumption Status | Fallback Strategy |
|:---|:---|:---|:---|:---|
| **ChatGPT (`chatgpt`)** | Submit Button `data-testid="send-button"` | `button.click()` with internal bypass token | **SUPPORTED** | User Prompt Banner |
| **Claude (`claude`)** | Send Button `aria-label="Send Message"` | `button.click()` with internal bypass token | **SUPPORTED** | User Prompt Banner |
| **Gemini (`gemini`)** | Send Button `button.send-button` | `button.click()` with internal bypass token | **SUPPORTED** | User Prompt Banner |
| **Copilot (`copilot`)** | Submit Button `button[type="submit"]` | Form submit dispatch | **SUPPORTED** | User Prompt Banner |
| **Generic (`generic`)** | Dynamic Form / ContentEditable | Untrusted synthetic events rejected by modern frameworks | **UNSUPPORTED** | **MANDATORY USER PROMPT** |

### 3.2 The Resumption Verification Guard
To prevent infinite event loops when re-triggering a click:
```typescript
let isResuming = false;

function onUserSubmitEvent(event: Event) {
  if (isResuming) {
    // Verified resumption in progress: allow event to proceed
    isResuming = false;
    return;
  }
  
  // Normal interception logic...
}

export function executeVerifiedResumption(submitButton: HTMLElement): boolean {
  try {
    isResuming = true;
    submitButton.click();
    return true;
  } catch (err) {
    isResuming = false;
    return false;
  }
}
```

### 3.3 The Human Fallback Rule
If programmatic resumption cannot be verified with 100% certainty (or on generic uncharacterized platforms):
- The extension **never** fakes an event or assumes submission occurred.
- The UI presents an accessible prompt:
  > **Payload Verified Safe**  
  > *Your prompt and attachments have been cleared by Skanda AI Guardian. Please click **Submit** to send.*

---

## 4. Trusted User Overrides & Anti-Spoofing Controls

When a policy rule produces a `WARN` decision, the user may be permitted to proceed after acknowledging the sensitivity warning.

### 4.1 Strict `isTrusted` Gesture Verification
Malicious scripts running on the web page must not be permitted to synthesize clicks to bypass policy blocks:
```typescript
function handleOverrideClick(event: MouseEvent) {
  // W3C Specification: event.isTrusted is true ONLY if generated by real user hardware
  if (!event.isTrusted) {
    console.error('[SECURITY_VIOLATION] Synthetic override attempt rejected.');
    return;
  }
  
  // Proceed with override recording and resumption...
}
```

### 4.2 Override Justification Workflow
1. The user clicks **"Proceed Anyway (Override)"** on the enterprise warning banner.
2. If the policy mandates justification, a modal opens requesting a business rationale code (`CLIENT_ENGAGEMENT`, `TEST_DATA`, `APPROVED_EXCEPTION`).
3. Upon submission of justification:
   - A `POTENTIAL_EXPOSURE` telemetry event is recorded (Class B only).
   - Resumption is triggered.
