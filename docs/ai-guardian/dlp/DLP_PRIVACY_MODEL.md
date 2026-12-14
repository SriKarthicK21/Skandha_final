# SKANDA ENTERPRISE AI GUARDIAN – DLP PRIVACY MODEL SPECIFICATION
## The Egress Function, Data Classification Crosswalk, Zero Profiling Standard, and Canary Testing

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 1, WS-9, 3)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`

---

## 1. The Canonical Egress Function (`egressFilter()`)

The cornerstone of the Skanda Privacy Architecture is the **Single Egress Choke Point**. No network transmission from the browser extension may bypass this function:

```typescript
export function egressFilter(rawPayload: Record<string, unknown>): Record<string, unknown> {
  // 1. Assert payload is an object
  if (!rawPayload || typeof rawPayload !== 'object') {
    throw new Error('[PRIVACY_BREACH] Malformed telemetry payload');
  }

  // 2. Class A Denylist Key Scanner
  const forbiddenKeyPattern = /prompt|text|content|file_name|filename|raw|matched_value|span|offset|snippet/i;
  for (const key of Object.keys(rawPayload)) {
    if (forbiddenKeyPattern.test(key)) {
      throw new Error(`[PRIVACY_BREACH] Class A property key detected: '${key}'`);
    }
  }

  // 3. Recursive String Value Deep Scan
  function assertNoClassAData(obj: unknown): void {
    if (typeof obj === 'string') {
      // Rejects strings exceeding schema field maximums or containing common leakage patterns
      if (obj.length > 256) {
        throw new Error('[PRIVACY_BREACH] String property exceeds 256 char safe limit');
      }
      if (/-----BEGIN|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9_-]{20,}/.test(obj)) {
        throw new Error('[PRIVACY_BREACH] Raw secret detected in telemetry string value');
      }
    } else if (Array.isArray(obj)) {
      obj.forEach(assertNoClassAData);
    } else if (obj && typeof obj === 'object') {
      Object.values(obj).forEach(assertNoClassAData);
    }
  }

  assertNoClassAData(rawPayload);

  // 4. Return clean, validated Class B payload
  return rawPayload;
}
```

---

## 2. Three-Class Data Classification Crosswalk

To establish unambiguous boundaries across all storage, logging, and network layers, data is segmented into three distinct classes:

```
+----------------------------------------------------------------------------------------------------+
|                                    THREE-CLASS DATA TAXONOMY                                       |
+----------------------------------------------------------------------------------------------------+
| CLASS A: PROMPT & PAYLOAD CONTENT                                                                  |
| - Raw prompt text, pasted snippets, file blobs, file names, matched text spans, character offsets. |
| - STRICT RESIDENCY: Processed exclusively in volatile extension memory.                            |
| - STRICT PROHIBITION: Never written to disk, IndexedDB, chrome.storage, console logs, or network.   |
+----------------------------------------------------------------------------------------------------+
| CLASS B: POLICY DECISION & AUDIT METADATA                                                          |
| - Enumerated event types, detector category tags, classification tiers, discrete size bins,        |
|   destination domain hashes, DPoP device IDs, policy sequence numbers.                             |
| - ENROUTE EGRESS: Stored in encrypted outbox; transmitted to backend via HTTPS + DPoP.             |
+----------------------------------------------------------------------------------------------------+
| CLASS C: ADMINISTRATIVE & SYSTEM METADATA                                                          |
| - Timestamp, event UUID, tenant ID, outbox retry counter, delivery status.                         |
| - OPEN EGRESS: Standard HTTP transport metadata.                                                   |
+----------------------------------------------------------------------------------------------------+
```

---

## 3. The 5-Concept Vocabulary & Regulatory Demarcation

```
+--------------------------------------------------------------------------------------------------+
| Concept                 | Operational Meaning                     | Extension Emits? | Backend?  |
+-------------------------+-----------------------------------------+------------------+-----------+
| 1. Classification       | Sensitivity tier of detected data       | YES (Tier tag)   | YES (Aud) |
| 2. Policy Decision      | Automated rule action (BLOCK, etc.)     | YES (Enum)       | YES (Aud) |
| 3. Potential Exposure   | Sensitive egress permitted via override | YES (Audit tag)  | YES (Rep) |
| 4. Confirmed Incident   | Administrative finding after SecOps rev | NEVER            | OUT OF SC |
| 5. Regulatory Breach    | Formal statutory legal determination    | NEVER            | OUT OF SC |
+--------------------------------------------------------------------------------------------------+
```

---

## 4. Zero Profiling & Employee Privacy Standard

In accordance with Directive Section 1.7 and the Employee Monitoring Privacy Standard:
1. **No Individual Risk Scoring:** The DLP engine calculates a sensitivity score $S$ for the **specific input text**, never a risk rating for the human employee or endpoint device.
2. **No Longitudinal Behavioral Analysis:** The extension does not track typing speed, paste frequency, or prompt submission cadences across time.
3. **Absence of Detection $\neq$ Public:** If an input contains no detected patterns, the extension outputs `UNCLASSIFIED_CLEAN`. It does not certify the content as "PUBLIC" or safe for release.
4. **Works Council Compliance:** By design, telemetry aggregates data at the tenant/department level without individual user identification unless the enterprise has unlocked the `EMPLOYEE_MONITORING` capability under formal legal authorization.

---

## 5. Privacy Canary Verification Strategy

To verify that Class A content never escapes volatile memory, the test suite executes **Privacy Canary Tests**:
1. Synthetic canary tokens with distinct random entropy are injected into the input:
   - `CANARY_PROMPT_ALPHA_7721`
   - `CANARY_PASTE_BETA_9932`
   - `CANARY_ATTACHMENT_GAMMA_4410`
2. Full policy interception, redaction, and telemetry generation are triggered.
3. An automated memory and disk scanner audits:
   - IndexedDB outbox table.
   - `chrome.storage.local` and `chrome.storage.session`.
   - Browser console output and log captures.
   - Network request bodies transmitted via fetch/XHR.
   - Active HTML DOM tree elements.
4. **Strict Assertion:** The count of canary tokens across all scanned stores must equal **EXACTLY ZERO**.
