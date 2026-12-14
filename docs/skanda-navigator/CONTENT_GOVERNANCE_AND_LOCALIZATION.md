# SKANDA NAVIGATOR: CONTENT GOVERNANCE & LOCALIZATION
## Governed Content Lifecycle, Copyright Paraphrase Policy & 17 BCP 47 Locales — Phase NAV-0

---

### 1. Content Governance Philosophy & Lifecycle

Navigator guidance and tour definitions represent authoritative GRC instructions. They must adhere to the same rigorous governance standards applied to statutory control catalogues:
- **Global Data Isolation:** All master guidance and tour definitions reside in global space (`tenant_id IS NULL`). Tenant organizations cannot modify, overwrite, or delete global guidance.
- **Immutable Content Versions:** Once a guidance definition or tour version reaches status `PUBLISHED`, it is **cryptographically frozen**. Edits spawn `ContentVersion N+1`. Historical versions remain immutable for regulatory audit defense.
- **Cryptographic Hash Chaining:** Every content version is fingerprinted using RFC-style canonical JSON serialization and SHA-256 hashing.

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Authored by GRC Specialist
    DRAFT --> IN_REVIEW : Submitted for Review
    IN_REVIEW --> DRAFT : Rejected / Rework Requested
    IN_REVIEW --> APPROVED : Independent Reviewer Approves (Four-Eyes)
    APPROVED --> PUBLISHED : Atomic Publication Transaction
    PUBLISHED --> SUPERSEDED : ContentVersion N+1 Published
    PUBLISHED --> RETIRED : Standard Retired
    SUPERSEDED --> [*]
    RETIRED --> [*]
```

---

### 2. Copyright & Intellectual Property Licensing Guardrails

In strict compliance with Decision `UCME-D05` and Section 1 (Product Principle 6):
1. **Clause Identifiers & Standard Titles Only (`IDENTIFIERS_ONLY`):**
   - Storing standard clause numbers (e.g. `ISO/IEC 27001:2022 Clause 6.1.2`, `SOC 2 CC6.1`) and standard section titles is permitted.
2. **Skanda-Authored Paraphrases Only (`PARAPHRASE_ONLY`):**
   - The body of guidance explanations ("What this is", "Why it matters", "How to complete") must be original Skanda-authored paraphrases.
   - **Zero verbatim copyrighted standard text** may be ingested or displayed without an explicit registered license in `cm_content_provenance`.
3. **Synthetic Frameworks for Automated Testing:**
   - Development and CI suites test guidance engines using fictional synthetic frameworks (e.g. `SYNTHLAND_FRAMEWORK_V1`), preventing copyright contamination in test repositories.

---

### 3. Internationalization (i18n) & BCP 47 Locales

Navigator leverages Skanda's existing internationalization infrastructure (`src/i18n/config.ts`) supporting **17 canonical BCP 47 locales**:

| Locale Tag | Language & Region | Country | Script | Default Currency | Translation Completeness Baseline |
| :---: | :--- | :---: | :---: | :---: | :---: |
| **`en-US`** | English (United States) | US | Latin | USD | **100% (Baseline Reference Locale)** |
| **`en-GB`** | English (United Kingdom) | GB | Latin | GBP | 100% (Matching core dictionary) |
| **`en-IN`** | English (India) | IN | Latin | INR | 100% (Matching core dictionary) |
| **`en-SG`** | English (Singapore) | SG | Latin | SGD | 100% (Matching core dictionary) |
| **`en-PH`** | English (Philippines) | PH | Latin | PHP | 100% (Matching core dictionary) |
| **`en-NG`** | English (Nigeria) | NG | Latin | NGN | 100% (Matching core dictionary) |
| **`de-DE`** | German (Germany) | DE | Latin | EUR | 100% (Matching core dictionary) |
| **`ja-JP`** | Japanese (Japan) | JP | Japanese | JPY | 100% (Matching core dictionary) |
| **`hi-IN`** | Hindi (India) | IN | Devanagari| INR | 100% (Matching core dictionary) |
| **`ta-IN`** | Tamil (India) | IN | Tamil | INR | 100% (Matching core dictionary) |
| **`ta-SG`** | Tamil (Singapore) | SG | Tamil | SGD | 100% (Matching core dictionary) |
| **`ms-SG`** | Malay (Singapore) | SG | Latin | SGD | 100% (Matching core dictionary) |
| **`zh-SG`** | Chinese Simplified (Singapore)| SG | Simplified Han| SGD | 100% (Matching core dictionary) |
| **`fil-PH`**| Filipino (Philippines) | PH | Latin | PHP | 100% (Matching core dictionary) |
| **`ha-NG`** | Hausa (Nigeria) | NG | Latin | NGN | 100% (Matching core dictionary) |
| **`ig-NG`** | Igbo (Nigeria) | NG | Latin | NGN | 100% (Matching core dictionary) |
| **`yo-NG`** | Yoruba (Nigeria) | NG | Latin | NGN | 100% (Matching core dictionary) |

#### 3.1 Localization Governance Rules
1. **Dedicated Navigator Namespace:** Navigator strings will be externalized to `src/locales/{locale}/navigator.json`. Zero hardcoded UI strings.
2. **Fallback Chain:** If a specific key is missing in a regional locale (e.g. `ta-SG`), i18next falls back to `ta-IN`, then to baseline `en-US`.
3. **Human Review for Guidance Translations:** While general UI strings may be translated and reviewed by certified linguists, **regulatory guidance text translations must be reviewed by a qualified GRC professional** before publication. Unreviewed machine translations will not be published.
4. **Pseudo-Locale Testing:** Layouts are validated against pseudo-locales (`en-XA` with $30\%$ text expansion and accented characters) to ensure zero clipping, overlap, or horizontal scroll.
