# SKANDA ENTERPRISE AI GUARDIAN – REDACTION SPECIFICATION
## Typed Placeholders, DOM Write-Back Synchronization, and Mandatory Re-Inspection Verification

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 1, WS-7, 3)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`

---

## 1. Redaction Principles & Typed Placeholder Taxonomy

Redaction provides a non-disruptive remediation capability: rather than outright blocking an employee's workflow, sensitive entities are automatically masked in-place prior to submission.

### 1.1 Typed Placeholder Tokens
To provide clarity to both the human user and the downstream Large Language Model without disclosing sensitive data, redaction uses structured, uppercase, typed tokens:

| Category / Entity | Redaction Token Placeholder | Example Original | Example Post-Redaction |
|:---|:---|:---|:---|
| **Payment Card Numbers** | `[REDACTED_PAYMENT_CARD]` | `4111 1111 1111 1111` | `[REDACTED_PAYMENT_CARD]` |
| **IBAN Numbers** | `[REDACTED_IBAN]` | `DE89 3704 0044 0532 0130 00` | `[REDACTED_IBAN]` |
| **National IDs (Aadhaar/SSN)** | `[REDACTED_GOV_ID]` | `2345 6789 0123` | `[REDACTED_GOV_ID]` |
| **Private Keys & API Keys** | `[REDACTED_CREDENTIAL]` | `sk-ant-api03-abcdef123...` | `[REDACTED_CREDENTIAL]` |
| **Database Connection URIs**| `[REDACTED_CONN_STRING]` | `postgres://user:pass@db:5432` | `[REDACTED_CONN_STRING]` |
| **Email Addresses** | `[REDACTED_EMAIL]` | `john.doe@company.com` | `[REDACTED_EMAIL]` |
| **Phone Numbers** | `[REDACTED_PHONE]` | `+1 (555) 019-2834` | `[REDACTED_PHONE]` |
| **Custom Tenant Keywords** | `[REDACTED_RESTRICTED_TERM]` | `Project Apollo` | `[REDACTED_RESTRICTED_TERM]` |

---

## 2. Right-to-Left Offset Replacement Algorithm

When an input contains multiple sensitive spans, modifying earlier spans alters the character indices of all subsequent spans. 

To eliminate index invalidation, the redaction engine sorts findings in **descending order of starting offset (right-to-left)**:

```typescript
export function applyRedaction(rawText: string, findings: Finding[]): string {
  // 1. Filter findings that require redaction
  const redactable = findings.filter(f => f.tier === 'RESTRICTED' || f.tier === 'CONFIDENTIAL');
  
  // 2. Sort descending by start offset
  const sorted = [...redactable].sort((a, b) => b.span.start - a.span.start);
  
  let result = rawText;
  for (const finding of sorted) {
    const placeholder = getPlaceholderForCategory(finding.category);
    result = result.slice(0, finding.span.start) + placeholder + result.slice(finding.span.end);
  }
  
  return result;
}
```

---

## 3. DOM Write-Back & Framework State Synchronization

Modern web applications built with React, Vue, or Angular maintain an internal Virtual DOM state that does not automatically synchronize with direct mutations to `element.value`.

### 3.1 Standard Form Inputs (`HTMLTextAreaElement`, `HTMLInputElement`)
To ensure the web application's state manager registers the redaction:
```typescript
export function writeBackToInputElement(input: HTMLInputElement | HTMLTextAreaElement, newValue: string): void {
  // 1. Update native value via descriptor to bypass framework property shadowing
  const proto = Object.getPrototypeOf(input);
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (setter) {
    setter.call(input, newValue);
  } else {
    input.value = newValue;
  }

  // 2. Dispatch native synthetic events to trigger framework onChange handlers
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}
```

### 3.2 Rich Text & ContentEditable Elements (`div[contenteditable="true"]`)
For modern rich-text editors (e.g., ProseMirror, Lexical, Draft.js):
- Modifies inner text nodes via the `document.execCommand('insertText')` or `InputEvent('beforeinput', { inputType: 'insertReplacementText' })` APIs.
- Avoids destroying internal editor selection bounds or DOM node structures.

---

## 4. Mandatory Re-Inspection Verification Protocol

To prevent subtle race conditions, framework state rollbacks, or offset misalignment from leaking data, Skanda mandates a **Fail-Closed Re-Inspection Pass**:

```
+----------------------------------------------------------------------------------------------------+
|                                    RE-INSPECTION VERIFICATION FLOW                                  |
+----------------------------------------------------------------------------------------------------+
|                                                                                                    |
|  1. Perform Right-to-Left Redaction on Text String                                                 |
|  2. Execute DOM Write-Back & Dispatch Events                                                       |
|  3. Read BACK the value directly from the DOM input                                                |
|  4. Execute Complete Re-Scan of the DOM Value using DLP Engine                                      |
|                                                                                                    |
|  Decision Fork:                                                                                    |
|  +---> Findings Count == 0 (Clean):                                                                |
|  |     Proceed with Verified Resumption / Form Submission                                          |
|  |                                                                                                 |
|  +---> Any Sensitive Finding Persists:                                                             |
|        IMMEDIATE HARD BLOCK.                                                                       |
|        - Cancel submission permanently                                                             |
|        - Raise security alarm: `ERR_REDACTION_VERIFICATION_FAILED`                                 |
|        - Display error: "Automated redaction could not be verified clean. Submission blocked."     |
|                                                                                                    |
+----------------------------------------------------------------------------------------------------+
```

**Non-Negotiable Rule:** Content is **never** permitted to be submitted following a redaction attempt unless the re-inspection pass demonstrates that zero sensitive findings remain in the active DOM element.
