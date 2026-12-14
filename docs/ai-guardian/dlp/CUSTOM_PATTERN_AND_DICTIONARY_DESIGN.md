# SKANDA ENTERPRISE AI GUARDIAN – CUSTOM PATTERN AND DICTIONARY DESIGN
## Declarative Matchers, ReDoS Prevention, Tenant Asset Security, and Worker Execution

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 1, WS-3 clause 6, 3)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`

---

## 1. Threat Model & Endpoint Confidentiality Boundary

### 1.1 Non-Confidentiality of Endpoint Policies
Signed policy packages are distributed to and cached within client endpoints (browser extension storage and memory). 
- **Threat Reality:** Any employee with Developer Tools access, local administrator privileges, or endpoint malware can inspect extension memory and extract policy rules, dictionaries, and patterns.
- **Architectural Rule:** **Tenants MUST NEVER place confidential secrets, production credentials, or sensitive employee PII into custom pattern dictionaries.**
- **Hygiene vs Secrecy:** Storing terms as SHA-256 hashes at rest provides hygiene against casual disk inspection, but does **not** provide cryptographic secrecy against offline dictionary or brute-force attacks against low-entropy terms (e.g., project codenames). Tenant documentation must prominently issue this warning.

---

## 2. Declarative Matcher Architecture (Preferred Mechanism)

To eliminate the catastrophic risks of Regular Expression Denial of Service (ReDoS) and execution complexity, Skanda AI Guardian establishes **Declarative Matchers** as the preferred mechanism for tenant-defined data detection:

```
+----------------------------------------------------------------------------------------------------+
|                                    DECLARATIVE MATCHERS ENGINE                                     |
+----------------------------------------------------------------------------------------------------+
|                                                                                                    |
|  1. Literal & Token Dictionaries (Aho-Corasick Multi-Pattern Search)                               |
|     - Time Complexity: O(N + M) where N = text length, M = match count                             |
|     - Space Complexity: Compact Trie / Finite State Automaton                                       |
|     - Zero Backtracking, Zero Main-Thread Freezes                                                  |
|                                                                                                    |
|  2. Bounded Structural Matchers (Token Templates)                                                  |
|     - Digit / Letter Templates: e.g., "AAA-9999-XX"                                                 |
|     - Built-in Check-Digit Primitives: LUHN, MOD97, VERHOEFF, MOD11                                 |
|                                                                                                    |
|  3. Proximity Keyword Rules                                                                        |
|     - Anchor Terms within bounded character window (<= 50 chars)                                   |
|                                                                                                    |
+----------------------------------------------------------------------------------------------------+
```

### 2.1 Aho-Corasick Multi-Pattern Dictionary Engine
Custom tenant keyword lists (e.g., internal project codenames, confidential product names, restricted client names) are compiled into a deterministic Aho-Corasick automaton:
- **Performance Guarantee:** Evaluates 5,000 keyword terms across a 100 KB document in $< 2$ milliseconds.
- **Case & Normalization Integration:** Evaluated over normalized text (Unicode NFKC, confusable folded).
- **Exact vs Substring Matching:** Configurable per dictionary: `WORD_BOUNDARY` (`\bterm\b`) or `SUBSTRING`.

---

## 3. Safe Regular Expression Subset & Static AST Validation

If a tenant specifically requires regular expression matching beyond declarative templates, the pattern must pass through a strict static Abstract Syntax Tree (AST) validator both during **backend policy authoring** and upon **extension receipt**:

### 3.1 Prohibited Regex Constructs (AST Denylist)
The regex parser rejects any pattern containing:
1. **Nested Quantifiers:** e.g., `(a+)+`, `(a*)*`, `(a|b+)+`, `([a-z]+)*`. (Guaranteed exponential ReDoS).
2. **Overlapping Alternations with Repetition:** e.g., `(a|a)+`, `(\d+|\d)`.
3. **Unbounded Lookarounds:** Positive/negative lookaheads or lookbehinds containing unbounded quantifiers (`(?<=a+)`).
4. **Backreferences:** `\1`, `\2` (Forces non-deterministic polynomial parsing).
5. **Arbitrary Unbounded Repetition:** Quantifiers without upper bounds (bare `+` or `*` are restricted to safe disjoint character classes; general repetitions must specify upper bound $\le 50$, e.g., `{1,50}`).

### 3.2 Static AST Validator Pipeline
```typescript
export interface RegexValidationResult {
  isSafe: boolean;
  astNodes: number;
  maxQuantifierDepth: number;
  errors: string[];
}

export function validateTenantRegex(pattern: string): RegexValidationResult {
  // 1. Length constraint
  if (pattern.length > 256) {
    return { isSafe: false, astNodes: 0, maxQuantifierDepth: 0, errors: ['Pattern exceeds 256 characters'] };
  }
  // 2. Parse AST via regex parser (e.g., regexpp)
  // 3. Walk AST and assert quantifier depth <= 1
  // 4. Assert no backreferences and no overlapping alternation branches
}
```

---

## 4. Worker Execution Guard & Time Budgets

To protect against edge cases that bypass static AST analysis, custom regex patterns execute in an isolated context with strict execution bounds:

```mermaid
sequenceDiagram
    participant Engine as DLP Engine
    participant Guard as Worker Regex Guard
    participant Worker as Dedicated Regex Worker

    Engine->>Guard: evaluateRegex(pattern, text, timeoutMs=20)
    Guard->>Worker: postMessage({pattern, text})
    Guard->>Guard: Start 20ms AbortController Timer
    
    alt Worker Completes Within 20ms
        Worker-->>Guard: return matches
        Guard-->>Engine: Return Findings
    else Execution Exceeds 20ms
        Guard->>Worker: worker.terminate()
        Guard-->>Engine: Return MATCH_TIMEOUT (Diagnostic Logged)
        Engine->>Engine: Mark Result as INSPECTION_TRUNCATED
    end
```

### 4.1 Failsafe Enforcement on Timeout
If a tenant pattern triggers a `MATCH_TIMEOUT`:
- The event is logged in diagnostic telemetry as `DIAG_TENANT_REGEX_TIMEOUT`.
- The interaction is **never** silently allowed. The policy's default `on_truncation` action (configurable: `WARN` or `BLOCK`) governs the interaction.

---

## 5. Tenant Asset Constraints & Quotas

To prevent resource exhaustion and browser bloat, strict asset limits are enforced at policy compile time:

| Asset Metric | Maximum Enforced Limit | Rejection Behavior |
|:---|:---|:---|
| **Max Dictionaries per Tenant** | 10 dictionaries | Compiler rejects policy draft |
| **Max Terms per Dictionary** | 5,000 terms | Authoring UI / API returns 400 |
| **Max Total Dictionary Size** | 256 KB (uncompressed JSON) | Compiler rejects with `ERR_ASSET_TOO_LARGE` |
| **Max Custom Regex Patterns** | 50 patterns | Compiler rejects policy draft |
| **Max Regex Pattern Length** | 256 characters | Validator rejects with `ERR_PATTERN_TOO_LONG` |
| **Max Repetition Bound** | `{1, 50}` | Validator rejects unbounded repetition |
| **Immutability & Hashing** | SHA-256 Digest per asset | Extensions verify hash on activation |
