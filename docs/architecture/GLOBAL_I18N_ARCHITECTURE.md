# SKANDA Enterprise GRC: Global Localization & Internationalization (i18n) Architecture

## 1. Executive Summary & Design Vision

SKANDA is designed as a Tier-1 Sovereign Enterprise GRC SaaS platform deployed across multi-jurisdictional cloud and on-premises environments. In regulatory technology, localization is not merely translating UI text; it is an architectural contract ensuring:
1. **Statutory & Control Integrity**: Canonical regulatory frameworks (e.g., `ISO/IEC 27001:2022`, `MAS TRM 2021`, `Notice 655`, `DPDP Act 2023`, `SOC 2 Type II`, `Annex A.5.15`) remain immutable to prevent legal distortion and audit non-compliance.
2. **Financial & Data Precision**: Financial and date formatting are completely decoupled from language preference (e.g., an executive in Singapore reading in English can audit Indian subsidiaries in INR without changing their display language).
3. **Multi-Tenant Sovereign Preference Hierarchy**: Strict 4-tier fallback cascading from user override to tenant default, browser language, and platform fallback (`en-IN`).
4. **Deterministic Zero-Latency Switching**: Pre-bundled static resources with lazy asynchronous domain loading ensure zero layout shifts, flickers, or page reloads.

---

## 2. Core Architecture Topology

```
                              ┌──────────────────────────────────────┐
                              │          SKANDA Web Client           │
                              │ (React 19 + TypeScript + Tailwind)   │
                              └──────────────────┬───────────────────┘
                                                 │
                                                 ▼
                              ┌──────────────────────────────────────┐
                              │        Global Locale Provider        │
                              │ (src/context/GRCContext.tsx + i18n)  │
                              └──────────────────┬───────────────────┘
                                                 │
                                                 ▼
             ┌──────────────────────────────────────────────────────────────────┐
             │                 SKANDA Localization Subsystems                   │
             └──────┬────────────┬─────────────┬─────────────┬────────────┬─────┘
                    │            │             │             │            │
                    ▼            ▼             ▼             ▼            ▼
             ┌──────────┐ ┌──────────┐ ┌────────────┐ ┌───────────┐ ┌───────────┐
             │  Locale  │ │Language  │ │ Preserved  │ │ Regional  │ │ Dynamic   │
             │ Registry │ │ Detector │ │  Glossary  │ │Formatter  │ │Translation│
             │ (17 Loc) │ │(Hierarchy│ │  (WORM)    │ │(Decoupled)│ │ (Audit)   │
             └──────────┘ └──────────┘ └────────────┘ └───────────┘ └───────────┘
```

---

## 3. Preference Resolution Hierarchy

The language resolution engine enforces a strict precedence hierarchy:

```
Level 4: Explicit User Preference (Session / User Profile / URL Param `?lang=`)
    │
    ▼ [If null or invalid]
Level 3: Tenant / Organization Default (Configured in SaaS Platform Settings)
    │
    ▼ [If null or invalid]
Level 2: Browser Locale Detection (`navigator.languages` prefix matching)
    │
    ▼ [If null or unmatched]
Level 1: Sovereign Platform Default (`en-IN` English - India)
```

### Persistence Subsystem
- **User Override**: Stored under `skanda_user_locale` in `localStorage`.
- **Tenant Default**: Stored under `skanda_tenant_locale` in `localStorage` and replicated in the tenant configuration entity (`Tenant.defaultLanguage`).
- **Dynamic Propagation**: Changes to locale dispatch reactive events across `react-i18next` and notify subscribed components with zero page reloads.

---

## 4. Decoupling of Language, Currency, and Timezone

A critical flaw in legacy GRC software is binding currency symbols or date formats to the user interface language. In SKANDA, these three dimensions are independent:

| Dimension | Managed By | Configuration Vector |
| :--- | :--- | :--- |
| **Interface Language** | `i18n.language` | User profile setting or language switcher modal |
| **Financial Currency** | `formatCurrency(val, currencyCode, locale)` | Explicit transaction / ledger currency (`INR`, `USD`, `EUR`, `SGD`, `PHP`, `JPY`, `GBP`, `NGN`) |
| **Temporal Presentation** | `formatDateTime(ts, locale, timezone)` | Explicit audit log timestamp with tenant or user timezone offset |

---

## 5. Canonical Cybersecurity Glossary & Immutability

To prevent catastrophic mistranslations in statutory audit contexts (such as translating technical controls or regulatory notices into colloquial phrases), SKANDA implements the `GRC_GLOSSARY_REGISTRY`:

```typescript
export interface GlossaryTerm {
  key: string;
  category: 'FRAMEWORK' | 'CONTROL' | 'STATUTORY' | 'METHODOLOGY';
  isImmutableStandardId: boolean;
  en: string;
  ta: string;
  hi: string;
  zh: string;
  ms: string;
  fil: string;
  de: string;
  ja: string;
  ha: string;
  yo: string;
  ig: string;
}
```

Every standard identifier (`ISO/IEC 27001:2022`, `MAS Notice 644/655`, `A.5.15 Access Control`, `Clause 9.3 Management Review`) is flagged `isImmutableStandardId: true` and locked against machine translation.

---

## 6. Dynamic Content Translation & WORM Audit Trail

For dynamic enterprise entities (such as customized organizational policies, risk treatment comments, and CAPA corrective action notes), SKANDA provides the `DynamicContentTranslationService`:
- Generates an immutable translation entry: `DTR-<UUID>`.
- Preserves the original source text alongside the translated version.
- Tracks reviewer attestation, role, and timestamp.
- Enforces human approval prior to publishing translations into auditor clean rooms.

---

## 7. Supported Sovereign Locales & Jurisdictions

SKANDA currently supports **17 locales** across **8 sovereign jurisdictions**:

1. **India (`IN`)**: English (`en-IN`), Tamil (`ta-IN`), Hindi (`hi-IN`) — Currency: `INR (₹)`, Timezone: `Asia/Kolkata`
2. **United States (`US`)**: English (`en-US`) — Currency: `USD ($)`, Timezone: `America/New_York`
3. **United Kingdom (`GB`)**: English (`en-GB`) — Currency: `GBP (£)`, Timezone: `Europe/London`
4. **Germany (`DE`)**: Deutsch (`de-DE`) — Currency: `EUR (€)`, Timezone: `Europe/Berlin`
5. **Philippines (`PH`)**: English (`en-PH`), Filipino / Tagalog (`fil-PH`) — Currency: `PHP (₱)`, Timezone: `Asia/Manila`
6. **Singapore (`SG`)**: English (`en-SG`), Simplified Chinese (`zh-SG`), Malay (`ms-SG`), Tamil (`ta-SG`) — Currency: `SGD ($)`, Timezone: `Asia/Singapore`
7. **Japan (`JP`)**: Japanese (`ja-JP`) — Currency: `JPY (¥)`, Timezone: `Asia/Tokyo`
8. **Nigeria (`NG`)**: English (`en-NG`), Hausa (`ha-NG`), Yoruba (`yo-NG`), Igbo (`ig-NG`) — Currency: `NGN (₦)`, Timezone: `Africa/Lagos`
