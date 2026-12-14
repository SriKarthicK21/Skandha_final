# SKANDA Enterprise GRC Platform – Global I18n Current-State Assessment
**Document ID:** `DOC-ARCH-I18N-001`  
**Classification:** Enterprise Internationalization & Architecture Review  
**Date:** November 17, 2026  
**Auditor:** Chief Software Architect, CTO, Principal Frontend Engineer, Internationalization Architect  
**Scope:** Repository-wide audit of frontend architecture, localization modules, translation dictionaries, and user interfaces.

---

## 1. Executive Summary

An exhaustive technical audit of the internationalization (i18n) and localization capabilities across the Skanda Enterprise GRC platform was conducted. The application currently possesses a foundational i18n setup using `i18next` and `react-i18next` in `src/i18n/`, supporting 9 regional locales across India, Singapore, and the Philippines. 

However, critical architectural, structural, and user-experience limitations prevent it from functioning as a true global enterprise-grade localization platform:
1. **Incomplete Global Locale Catalogue:** The system only supports 9 locales across 3 countries (`IN`, `SG`, `PH`). Critical global enterprise markets—including the **United States (`en-US`)**, **United Kingdom (`en-GB`)**, **Germany (`de-DE`)**, **Japan (`ja-JP`)**, and **Nigeria (`en-NG`, `ha-NG`, `yo-NG`, `ig-NG`)**—are completely absent.
2. **Language Selector UX Anti-Patterns:** The current `LanguageSelector.tsx` renders a flat list without country groupings, displays a hardcoded Tamil subtitle (`Select Language • சர்வதேச மொழி`) regardless of the user's language, contains a misleading technical footer message (`● No Page Reload`), and lacks clean grouping by sovereign jurisdiction.
3. **Severe Authentication Gaps:** The authentication entry point (`LoginPage.tsx`) has zero i18n integration. All login forms, MFA prompts, SSO buttons, and security messages are hardcoded in English, and no language selector is accessible to unauthenticated users on `/signin`.
4. **Hardcoded Navigation & Layouts:** The core sidebar (`Sidebar.tsx`) renders static English strings directly from `navConfig.ts` without utilizing translation hooks.
5. **Absence of Browser Locale Detection:** `languageDetector.ts` implements user and tenant preference resolution, but omits standard browser locale detection (`navigator.language`) before falling back to the platform default.
6. **AI Copilot Locale Blindness:** The Skanda AI Copilot (`AICopilotWidget.tsx`) does not communicate the user's active locale to the backend or format localized regulatory explanations.

---

## 2. Existing Frontend & I18n Architecture

### 2.1 Technology Stack & Core Libraries
- **Core Framework:** React 19 (`react: ^19.0.1`, `react-dom: ^19.0.1`) with TypeScript 5.8
- **Bundler:** Vite 6.2.3 with Tailwind CSS 4.1.14
- **Localization Libraries:**
  - `i18next: ^26.7.1`
  - `react-i18next: ^17.1.11`
  - `i18n-iso-countries: ^7.14.0`
- **Routing:** Hash/Path state-driven module rendering managed via `GRCContext.tsx` and `src/App.tsx`.

### 2.2 Existing File Inventory
| File Path | Description / Role | Current State |
|---|---|---|
| `src/i18n/index.ts` | Central i18n initialization & `switchLanguage` export | Configures `i18n.use(initReactI18next)`. Reacts without reload. |
| `src/i18n/config.ts` | Namespaces, default locale (`en-IN`), supported locales list | Hardcoded to 9 locales. Missing `auth` namespace. |
| `src/i18n/localeRegistry.ts` | Metadata for supported locales and country configurations | Only covers IN, SG, PH. |
| `src/i18n/formatters.ts` | Native `Intl` currency, date, time, number formatters | Well implemented. Currency and language are properly decoupled. |
| `src/i18n/languageDetector.ts` | Active locale resolution (User > Tenant > Default) | Missing browser locale detection (`navigator.language`). |
| `src/i18n/directionManager.ts` | LTR / RTL direction management and HTML attribute sync | Ready for bidirectional languages. |
| `src/i18n/fallbackManager.ts` | Tracks missing translation keys and routes to fallback (`en-IN`) | Functional. |
| `src/i18n/bundledResources.ts` | Statically bundles JSON translations for fast startup | Statically imports 9 locales across 18 namespaces. |
| `src/i18n/glossaryRegistry.ts` | Strict mapping of regulatory terms and immutable ISO IDs | Protects ISO/IEC standard identifiers from translation distortion. |
| `src/i18n/dynamicTranslationService.ts` | Governs dynamic translation of customer GRC records | Stores translation records separately from original artifacts. |
| `src/components/language/LanguageSelector.tsx` | Header dropdown language switcher | Flat list, hardcoded Tamil header, "No Page Reload" footer. |

---

## 3. Detailed Gap Analysis & Identified Defects

### 3.1 Defect 1: Language Catalogue Incompleteness
- Current catalogue: 9 locales (`en-IN`, `ta-IN`, `hi-IN`, `en-SG`, `zh-SG`, `ms-SG`, `ta-SG`, `en-PH`, `fil-PH`).
- Required catalogue (Phase 2):
  - **India:** English (`en-IN`), Tamil (`ta-IN`), Hindi (`hi-IN`)
  - **United States:** English (`en-US`)
  - **United Kingdom:** English (`en-GB`)
  - **Germany:** German (`de-DE`)
  - **Philippines:** Filipino (`fil-PH`), English (`en-PH`)
  - **Singapore:** English (`en-SG`), Simplified Chinese (`zh-SG`), Malay (`ms-SG`), Tamil (`ta-SG`)
  - **Japan:** Japanese (`ja-JP`)
  - **Nigeria:** English (`en-NG`), Hausa (`ha-NG`), Yoruba (`yo-NG`), Igbo (`ig-NG`)
- Total requirement: **17 locales across 8 countries** (`IN`, `US`, `GB`, `DE`, `PH`, `SG`, `JP`, `NG`).

### 3.2 Defect 2: Language Selector UX / UI
- Observed in user screenshot:
  - Header: `SELECT LANGUAGE • சர்வதேச மொழி` (Hardcoded Tamil script present for all users).
  - Search: Flat list of languages without country categorization or section headers.
  - Footer: `● No Page Reload` (Superfluous developer message that detracts from enterprise maturity).
- Required redesign:
  - Clean enterprise header with dynamic translation.
  - Grouping by country (INDIA, UNITED STATES, UNITED KINGDOM, GERMANY, PHILIPPINES, SINGAPORE, JAPAN, NIGERIA).
  - Native language names paired with English descriptors and BCP 47 codes.
  - Instant search filtering by language, native name, country, or code.
  - Elimination of "No Page Reload".
  - Toast confirmation upon language change.

### 3.3 Defect 3: Missing Authentication Translation (`LoginPage.tsx`)
- `LoginPage.tsx` is completely untranslated.
- The language selector is only rendered in `Header.tsx` (inside the authenticated layout), leaving unauthenticated users unable to select their preferred language prior to sign-in.
- A dedicated `auth` namespace is missing from `src/locales/`.

### 3.4 Defect 4: Navigation Bar Hardcoded Text (`Sidebar.tsx`)
- Navigation destinations (`NAV_DESTINATIONS` in `navConfig.ts`) contain hardcoded English strings (`Home`, `Compliance`, `Organisation`, `Risks & Controls`, `Evidence`, `Audits & Reviews`, etc.).
- `Sidebar.tsx` renders `d.label` directly without translating through `useTranslation`.

### 3.5 Defect 5: Browser Locale Detection
- `languageDetector.ts` checks URL parameters, localStorage user preference, and tenant preference, but ignores `navigator.language`.
- First-time visitors on German or Japanese browsers currently land on English (India) instead of their native locale.

### 3.6 Defect 6: AI Copilot Multilingual Awareness
- Queries sent to the AI Copilot (`AICopilotWidget.tsx`) do not include the user's active locale.
- Responses and citations are generated in English only.

---

## 4. Implementation Strategy & Target Architecture

```mermaid
flowchart TD
    App["Application Entry (src/main.tsx / App.tsx)"]
    
    subgraph I18N_CORE ["Centralized I18n Architecture (src/i18n)"]
        Registry["Authoritative Locale Registry (17 Locales, 8 Countries)"]
        Detector["Language Detector (User > Tenant > Browser > Default)"]
        Loader["Translation Loader & Bundled Dictionaries (19 Namespaces)"]
        Formatters["Regional Intl Formatters (Currency, Date, Number, Percent)"]
        Glossary["Immutable Regulatory Glossary (ISO/IEC Standards Protection)"]
        DynamicService["Dynamic Content Translation Service (Tenant Isolated)"]
    end
    
    subgraph CONSUMERS ["Consuming Components & Services"]
        AuthView["Authentication (LoginPage.tsx with Auth Selector)"]
        SidebarView["Global Sidebar (Sidebar.tsx with Multilingual Nav)"]
        HeaderView["Global Header (Header.tsx with Redesigned Selector)"]
        DashboardView["Executive Intelligence Studio & Command Center"]
        AICopilot["Multilingual AI Copilot Widget & Assistant"]
    end
    
    App --> Detector
    Detector --> Registry
    Registry --> Loader
    Loader --> CONSUMERS
    Formatters --> CONSUMERS
    Glossary --> CONSUMERS
    DynamicService --> CONSUMERS
```

---

## 5. Risk Assessment & Mitigation

| Identified Risk | Severity | Mitigation Strategy |
|---|---|---|
| Regulatory Standard Name Distortion | High | Enforce `GRC_GLOSSARY_REGISTRY` with `isImmutableStandardId: true` to prevent translating ISO 27001, MAS TRM, or SOC 2 into distorted colloquial terms. |
| Currency & Language Coupling | High | Decouple currency code from display locale in `formatCurrency`. Ensure tenant reporting currency (e.g. INR) is preserved even when German (`de-DE`) or Japanese (`ja-JP`) UI is chosen. |
| Page Reload / State Loss on Switch | High | Maintain all application state in `GRCContext`. `i18n.changeLanguage()` re-renders components reactively without triggering browser refresh or route reset. |
| Bundle Size Growth | Medium | Efficient JSON namespace structuring; utilize clean dictionaries for core UI terms and fallback gracefully. |
