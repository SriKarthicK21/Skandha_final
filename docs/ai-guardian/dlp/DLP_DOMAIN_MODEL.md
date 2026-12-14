# SKANDA ENTERPRISE AI GUARDIAN – DLP DOMAIN MODEL SPECIFICATION
## Types, Classification Taxonomy, Deterministic Confidence Model, and Sensitivity Scoring

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 1, WS-2, 3)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`

---

## 1. Domain Types & Core Schema Definitions

The DLP domain model provides a pure, strongly-typed foundation implemented in isomorphic TypeScript.

```typescript
/**
 * Strict 5-concept vocabulary:
 * 1. Classification: Sensitivity tier of content based on detector rules.
 * 2. Policy Decision: The intended governance action determined by policy evaluation.
 * 3. Potential Exposure: An unblocked egress event where sensitive data reached an AI platform.
 * 4. Confirmed Incident: An administrative determination following human investigation.
 * 5. Regulatory Breach: A formal legal finding of statutory violation.
 * 
 * DLP engine outputs ONLY concepts 1, 2, and 3. Concepts 4 and 5 are strictly excluded.
 */

export type ClassificationTier = 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED';

export type PolicyAction = 'ALLOW' | 'WARN' | 'BLOCK' | 'REDACT' | 'UNAVAILABLE';

export type EnforcementOutcome = 
  | 'ENFORCED_BLOCK'
  | 'ENFORCED_REDACT'
  | 'OVERRIDDEN_BY_USER'
  | 'ALLOWED_BY_POLICY'
  | 'NOT_ENFORCEABLE_ON_PATH'
  | 'EVALUATION_FAILED_CLOSED';

export type ConfidenceBand = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface TextSpan {
  start: number; // 0-based character index in raw text
  end: number;   // 0-based exclusive character index
}

export interface Finding {
  id: string;                    // Deterministic finding ID (UUID v5 or hash of rule+span)
  detectorId: string;            // Canonical detector identifier (e.g., 'fin_payment_card')
  detectorVersion: string;       // Semantic version of detector (e.g., '1.0.0')
  category: string;              // High-level category (e.g., 'financial', 'pii', 'secret')
  tier: ClassificationTier;      // Content classification tier
  confidence: number;            // Deterministic integer confidence (0 to 100)
  confidenceBand: ConfidenceBand;// Categorical confidence band
  span: TextSpan;                // Location in raw input (retained ONLY in local memory)
  checksumValidated: boolean;    // True if algorithmic check-digit succeeded
  contextMatched: boolean;       // True if nearby positive context keyword was detected
  negativeContextFound: boolean; // True if negative context keyword lowered score
  reasonCode: string;            // Machine-readable explanation token
}

export interface DetectionResult {
  inputLength: number;
  inspectedLength: number;
  truncated: boolean;            // True if resource limit truncated inspection
  findings: Finding[];           // De-duplicated list of local findings
  classification: ClassificationTier; // Highest classification among findings
  sensitivityScore: number;      // Bounded integer score (0 to 1000) for this input
  executionTimeMs: number;
}
```

---

## 2. Classification Taxonomy & The 5-Concept Separation

### 2.1 The 5-Concept Vocabulary
To prevent legal, operational, and regulatory conflation, the domain model strictly enforces the separation of five core concepts:

```
+--------------------------------------------------------------------------------------------------+
|                                  THE FIVE-CONCEPT VOCABULARY                                      |
+------------------------------------+-------------------------------------------------------------+
| 1. Classification                  | Objective sensitivity label of detected patterns (PUBLIC,   |
|                                    | INTERNAL, CONFIDENTIAL, RESTRICTED).                        |
+------------------------------------+-------------------------------------------------------------+
| 2. Policy Decision                 | Automated rule determination (ALLOW, WARN, BLOCK, REDACT).  |
+------------------------------------+-------------------------------------------------------------+
| 3. Potential Exposure              | Telemetry record indicating sensitive data was permitted to |
|                                    | reach an external AI platform (e.g., via user override).    |
+------------------------------------+-------------------------------------------------------------+
| 4. Confirmed Incident              | OUT OF SCOPE. Formal administrative finding reached only     |
|                                    | after human security operations investigation.              |
+------------------------------------+-------------------------------------------------------------+
| 5. Regulatory Breach               | OUT OF SCOPE. Formal legal finding of statutory failure     |
|                                    | under GDPR, CCPA, HIPAA, MAS, or DPDP.                      |
+------------------------------------+-------------------------------------------------------------+
```

**Non-Negotiable Rule:** No screen, notification, log, or telemetry event produced by the extension will ever use the terms *"breach"*, *"violation of law"*, or *"compliance failure"*. Absence of detection is **NOT** classified as `PUBLIC`; it is classified as `UNCLASSIFIED_CLEAN`.

### 2.2 Classification Hierarchy
When multiple findings occur in a single payload, the overall input classification resolves to the highest tier:
$$\text{PUBLIC} < \text{INTERNAL} < \text{CONFIDENTIAL} < \text{RESTRICTED}$$

- **PUBLIC:** Information approved for unrestricted dissemination.
- **INTERNAL:** Standard business communications not intended for external parties.
- **CONFIDENTIAL:** Sensitive business data (source code, M&A discussions, unreleased product plans).
- **RESTRICTED:** Highly protected regulatory or sensitive data (credentials, payment cards, national IDs, health records).

---

## 3. Deterministic Confidence Model

The confidence engine calculates a deterministic integer score ($0 \le C \le 100$) using pure integer arithmetic.

### 3.1 Scoring Components
For each detected match, confidence $C$ is computed as:
$$C = \min\Big(C_{\text{cap}}, \ \max\big(0, \ C_{\text{base}} + \Delta_{\text{checksum}} + \Delta_{\text{context}} - \Delta_{\text{neg\_context}} - \Delta_{\text{format}}\big)\Big)$$

| Scoring Element | Symbol | Value Range | Description |
|:---|:---|:---|:---|
| **Base Confidence** | $C_{\text{base}}$ | $40 \dots 70$ | Inherent specificity of the regex pattern |
| **Checksum Bonus** | $\Delta_{\text{checksum}}$ | $+25 \dots +35$ | Algorithmic validation (Luhn, Mod-97, Verhoeff) |
| **Context Bonus** | $\Delta_{\text{context}}$ | $+15 \dots +20$ | Positive proximity keywords within $\pm 50$ characters |
| **Negative Context Deduction** | $\Delta_{\text{neg\_context}}$ | $-30 \dots -50$ | Keywords like "sample", "example", "test", "specimen" |
| **Repeated Digit Deduction** | $\Delta_{\text{format}}$ | $-40$ | Trivial sequences (e.g., `1111 1111 1111 1111`, `1234 5678`) |
| **Hard Cap for Unvalidated Numbers** | $C_{\text{cap}}$ | $65$ | Any numeric match without checksum cannot exceed 65 (MEDIUM) |

### 3.2 Confidence Bands
- **CRITICAL ($90 \le C \le 100$):** Validated check-digit + positive context (e.g., valid Luhn card with "CVV" or "expiry" nearby). Eligible for automated `BLOCK` or `REDACT`.
- **HIGH ($75 \le C \le 89$):** Validated check-digit without context, or high-entropy credential pattern (e.g., AWS Secret Access Key).
- **MEDIUM ($50 \le C \le 74$):** Structured pattern without checksum validation, supported by context terms.
- **LOW ($0 \le C \le 49$):** Bare pattern match without context, or match affected by negative context. **Never triggers BLOCK or REDACT** under default enterprise policy.

### 3.3 Overlapping Span Resolution (Deterministic Disambiguation)
When multiple detectors match overlapping character spans:
1. **Longest Span Priority:** The detector matching the broader structural entity wins (e.g., Full IBAN wins over partial Bank Routing Number).
2. **Checksum Superiority:** A checksum-validated finding always supersedes a pattern-only finding.
3. **Specificity Rule:** If spans are identical and both unvalidated, the detector with higher base confidence wins.
4. **No Double-Counting:** Overlapping spans never generate multiple findings; exactly one finding is emitted per physical span.

---

## 4. Per-Input Sensitivity Scoring Formula

To allow policies to evaluate aggregate sensitivity without profiling users, each inspected input is assigned a per-input sensitivity score $S \in [0, 1000]$:

$$S = \min\left(1000, \ \sum_{i=1}^{N} \Big( W(\text{tier}_i) \times \frac{C_i}{100} \Big)\right)$$

Where tier weights $W(\text{tier})$ are defined as:
- $W(\text{RESTRICTED}) = 250$
- $W(\text{CONFIDENTIAL}) = 100$
- $W(\text{INTERNAL}) = 25$
- $W(\text{PUBLIC}) = 0$

### 4.1 Strict Behavioral Constraints
- **Ephemeral Evaluation:** The sensitivity score $S$ is computed dynamically in memory, passed to the policy evaluator, and immediately discarded upon completion of the interaction.
- **Zero Profiling:** The sensitivity score is **never** attached to a user identity, stored in a database, aggregated across sessions, or used to build an employee "risk profile".
- **Reproducibility:** Because scoring relies strictly on deterministic integer arithmetic and versioned detector modules, re-running the engine on the identical input always produces the exact same score.
