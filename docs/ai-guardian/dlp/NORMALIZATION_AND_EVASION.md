# SKANDA ENTERPRISE AI GUARDIAN – NORMALIZATION AND EVASION SPECIFICATION
## Multi-Stage Normalization Pipeline, Bidirectional Offset Mapping, and Evasion Defenses

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 1, WS-4, 3)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`

---

## 1. Normalization Pipeline Architecture

Adversaries and accidental leakers frequently employ formatting variations, Unicode tricks, zero-width characters, and encoding wrappers to obscure sensitive data. 

The Skanda DLP normalizer executes a deterministic, multi-stage pre-processing pipeline before pattern matching:

```
+----------------------------------------------------------------------------------------------------+
|                                    NORMALIZATION PIPELINE STAGES                                   |
+----------------------------------------------------------------------------------------------------+
|                                                                                                    |
|  [Raw Text Input]                                                                                  |
|         |                                                                                          |
|         v                                                                                          |
|  Stage 1: Unicode NFKC Normalization                                                               |
|  - Decomposes compatibility characters and recomposes canonically (e.g., ligature splitting)        |
|         |                                                                                          |
|         v                                                                                          |
|  Stage 2: Zero-Width & Invisible Control Character Stripping                                       |
|  - Strips U+200B (ZWSP), U+200C (ZWNJ), U+200D (ZWJ), U+FEFF (BOM), U+00AD (soft hyphen)           |
|         |                                                                                          |
|         v                                                                                          |
|  Stage 3: Confusable & Homoglyph Folding                                                           |
|  - Maps Cyrillic/Greek lookalikes to Latin equivalents (e.g., Cyrillic 'а' -> Latin 'a')           |
|  - Folds full-width and decorative digits to ASCII 0-9                                             |
|         |                                                                                          |
|         v                                                                                          |
|  Stage 4: Whitespace & Separator Collapsing (Identifier Sub-Stream)                               |
|  - Collapses multiple spaces, dashes, dots, and hyphens into canonical delimiters                  |
|         |                                                                                          |
|         v                                                                                          |
|  Stage 5: Bounded Encoding Decoding (Base64 & URL Encoding)                                        |
|  - Inspects standalone Base64 or URL-encoded blocks (Depth: 1, Max Size: 4 KB)                     |
|         |                                                                                          |
|         v                                                                                          |
|  [Normalized Stream + Bidirectional Offset Map]                                                    |
|                                                                                                    |
+----------------------------------------------------------------------------------------------------+
```

---

## 2. Bidirectional Offset Mapping (`OffsetMapper`)

When a pattern match occurs in normalized text, the Content Script must replace or highlight the **exact character span in the raw DOM input**. If offsets become desynchronized, redaction will corrupt innocent text or leave sensitive bytes intact.

### 2.1 Coordinate Delta Mapping
The `OffsetMapper` maintains an interval map recording index adjustments introduced by each pipeline stage:

```typescript
export interface OffsetDelta {
  normalizedOffset: number; // Index in normalized string
  rawOffset: number;        // Corresponding index in original raw string
  delta: number;            // rawOffset - normalizedOffset
}

export class OffsetMapper {
  private deltas: OffsetDelta[] = [];

  public recordMapping(rawStart: number, rawEnd: number, normStart: number, normEnd: number): void {
    // Stores cumulative coordinate translation
  }

  public mapToRaw(normSpan: { start: number; end: number }): { start: number; end: number } {
    // Binary search lookup finding the exact raw character boundaries
    const rawStart = this.resolveIndex(normSpan.start);
    const rawEnd = this.resolveIndex(normSpan.end);
    return { start: rawStart, end: rawEnd };
  }

  private resolveIndex(normIndex: number): number {
    // Resolves raw index accounting for insertions, deletions, and expansions
  }
}
```

### 2.2 Offset Transformations Handled
- **Deletions (e.g., Zero-Width Stripping):** 
  - Raw: `s\u200Be\u200Bc\u200Br\u200Be\u200Bt` (11 chars) $\rightarrow$ Norm: `secret` (6 chars).
  - Normalizer maps normalized span `[0, 6]` back to raw span `[0, 11]`.
- **Expansions (e.g., Ligatures):**
  - Raw: `\uFB01le` (3 chars: 'fi', 'l', 'e') $\rightarrow$ Norm: `file` (4 chars).
  - Normalizer maps normalized span `[0, 4]` back to raw span `[0, 3]`.
- **Substitutions (e.g., Full-Width Digits):**
  - Raw: `\uFF11\uFF12\uFF13\uFF14` (4 chars) $\rightarrow$ Norm: `1234` (4 chars).
  - 1-to-1 mapping preserved.

---

## 3. Homoglyph and Confusable Folding Table

To prevent evasion via mixed-script homoglyphs, high-frequency confusable characters are folded to standard ASCII equivalents:

| Script / Origin | Confusable Character | Unicode Code Point | Canonical ASCII Target |
|:---|:---|:---|:---|
| Cyrillic Small Letter A | `а` | `U+0430` | `a` |
| Cyrillic Small Letter E | `е` | `U+0435` | `e` |
| Cyrillic Small Letter O | `о` | `U+043E` | `o` |
| Cyrillic Small Letter P | `р` | `U+0440` | `p` |
| Cyrillic Small Letter C | `с` | `U+0441` | `c` |
| Cyrillic Small Letter Y | `у` | `U+0443` | `y` |
| Cyrillic Small Letter X | `х` | `U+0445` | `x` |
| Fullwidth Digit Zero | `０` | `U+FF10` | `0` |
| Fullwidth Digit One..Nine| `１..９` | `U+FF11..U+FF19` | `1..9` |
| Mathematical Bold Digits | `𝟎..𝟗` | `U+1D7CE..U+1D7D7` | `0..9` |

---

## 4. Bounded Encoding & Decoding

To inspect payloads wrapped in common transport encodings without risking infinite recursion or memory exhaustion:
1. **Base64 Decoding Guard:**
   - Evaluated only when a contiguous block matching `^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$` of length $\ge 32$ and $\le 4,096$ characters is identified.
   - Max recursion depth: $1$. (Decoded payload is inspected, but will not be decoded a second time).
2. **URL Decoding Guard:**
   - Decodes standard percent-encoded sequences (`%20`, `%3D`, etc.).
   - Max length: 4 KB.

---

## 5. Supported vs Unsupported Evasion Boundaries

In accordance with Section 1.8, the engine's architectural coverage limits are stated plainly without false claims of completeness:

```
+----------------------------------------------------------------------------------------------------+
|                                      EVASION DEFENSE BOUNDARY                                      |
+------------------------------------+---------------------------------------------------------------+
| SUPPORTED & DEFENDED (Accidental)  | INHERENTLY UNSUPPORTED (Determined Adversary)                 |
+------------------------------------+---------------------------------------------------------------+
| - Zero-width space insertion       | - Optical Steganography (Images, screenshots of sensitive text)|
| - Mixed-script Cyrillic homoglyphs | - Semantic Paraphrasing & LLM Prompt Re-phrasing              |
| - Full-width digit substitutions   | - Encrypted / Password-Protected Archives                     |
| - Standard punctuation variations  | - Out-of-band exfiltration (personal phone, side channel)     |
| - Single-layer Base64 encoding     | - Deep nested multi-layer custom encodings                    |
| - Soft hyphens & line break splits | - Evasion across multiple tabs or unmanaged browsers          |
+------------------------------------+---------------------------------------------------------------+
```
