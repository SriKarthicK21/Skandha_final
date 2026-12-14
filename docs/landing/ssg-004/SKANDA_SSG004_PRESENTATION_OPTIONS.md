# SKANDA-LANDING-SSG-004 — Gate 2 Dual-Path Presentation Options

| Control Field | Value |
|---|---|
| **Execution ID** | `SKANDA-LANDING-SSG-004` (`directive v2.0`, Mode: `READ-ONLY / DOCUMENTATION ONLY`) |
| **Version** | `1.0` |
| **Date & Time (IST)** | `2026-12-02T14:35:00+05:30` |
| **Status** | **`AWAITING_DECISION`** *(Technical & schema mapping complete; Marketing/Legal & Landing Owner choices pending)* |
| **Evidence References** | `src/components/landing/landingContent.ts:70-78,248-378`, `src/components/landing/LandingPage.tsx:160-206`, `src/components/landing/landingTokens.ts:34-42`, `docs/landing/ssg-003/SKANDA_LANDING_SSG_003_PATCH_REVIEW.md` (§1.2, §4, §6) |
| **Reviewer Status** | `PENDING` *(APP-MKT-01 & APP-LND-01)* |
| **Outstanding Dependencies** | `AR-01` (or Marketing/Legal existence basis for Option B), `APP-MKT-01`, `APP-LND-01` |
| **What This Adds Over SSG-003** | Introduces the **Dual-Path Presentation framework** (`Option A` vs conservative `Option B` vs `Option 0`), claim-level evidence matrix, field-by-field mapping against `FrameworkItem`, rendering edge-case proof, `B -> A` upgrade path, and an actionable `[RECOMMENDATION]`. |

> **Label Legend:** **`[FACT]`** Verified from `landingContent.ts` / `LandingPage.tsx` / `landingTokens.ts` | **`[ASSUMPTION]`** Contingent copy premise | **`[RECOMMENDATION]`** Proposed option selection & accessibility practice.

---

## 1. Claim-Level Evidence Matrix (`§4.1`)

| Card Claim | Option A (`Published`) | Option B (`Conservative`) | Minimum Required Evidence (`[FACT]`) |
|---|---|---|---|
| A standard designated `ISO/IEC 26585` exists covering secure software development | Yes | Yes | Primary evidence (`PE-1/2/3`), **or** an ISO-member national standards body record (e.g., BSI/DIN) / indexed catalogue listing accepted explicitly by Marketing/Legal for this existence claim |
| Edition / year `:2026` | Yes | **Omitted** | Mandatory Primary Evidence (`PE-1`, `PE-2`, or `PE-3`) |
| `Published — November 2026` | Yes | **Omitted** | Mandatory Primary Evidence (`PE-1`, `PE-2`, or `PE-3`) confirming stage `60.60` / Published |
| Verbatim official title (`Information technology — Cybersecurity — Secure software development framework`) | Yes | Subject wording only (`Secure software development framework`) | Primary Evidence for Option A; subject-only wording matches scope without quoting full standard title verbatim for Option B |
| Skanda support status (`Under Development`) | Yes | Yes | Product Owner / repository confirmation (`SKD-SSDF-PRG-001` / `IN_DEVELOPMENT`, zero implemented SSG module) |

---

## 2. Exact Field Mapping to `FrameworkItem` & Card Rendering Analysis (`§4.2`)

### 2.1 Codebase Contract Inspected (`[FACT]`)
- Type (`src/components/landing/landingContent.ts:70-78`):
  ```ts
  export interface FrameworkItem {
    code: string;
    title: string;
    category: string;
    description: string;
    status: 'AVAILABLE' | 'IN_DEVELOPMENT' | 'ROADMAP';
    statusLabel: string;
    badgeColor: 'emerald' | 'amber' | 'slate';
  }
  ```
- Renderer (`src/components/landing/LandingPage.tsx:175-202`):
  - Renders **all** `7` fields unconditionally (`{fw.code}`, pill badge `{fw.statusLabel}` styled via `fw.status === 'IN_DEVELOPMENT' ? LANDING_TOKENS.colors.statusInDevBg`, `<h3 ...>{fw.title}</h3>`, `{fw.category}`, `<p ...>{fw.description}</p>`).
  - **Null / Optional Safety (`[FACT]`):** None of the fields are optional (`?`); supplying all 7 non-empty strings ensures zero empty badges, zero `"undefined"` output, and identical DOM card heights.
  - **Codebase Status Terminology (`[FACT]`):** The subheadline at `landingContent.ts:250` states `"Availability statuses reflect active repository implementation"`. Existing in-progress entries (`NIST-800-53` and `CIS-CONTROLS`, lines `347-358`) use `status: 'IN_DEVELOPMENT'`, `badgeColor: 'amber'`, and sentence-case `statusLabel: 'In development'`. Directive §4.3/§4.4 specifies **`Under Development`** — this maps directly onto existing `status: 'IN_DEVELOPMENT'` and `badgeColor: 'amber'` without modifying the TypeScript union or `LandingPage.tsx`.

### 2.2 Field Values by Option

| `FrameworkItem` Field | Option A (`PATCH-A1` — SSG-003 Legacy Exact) | Option A (`PATCH-A2` — SSG-004 §4.3 Exact Split) | Option B (`PATCH-B1` — §4.4 Conservative) |
|---|---|---|---|
| `code` | `'ISO-26585'` | `'ISO/IEC 26585:2026'` | `'ISO/IEC 26585'` |
| `title` | `'ISO/IEC 26585:2026 — Information technology — Cybersecurity — Secure software development framework'` | `'Information technology — Cybersecurity — Secure software development framework'` | `'Secure software development framework'` |
| `category` | `'Secure Software Development Governance'` | `'Secure Software Development Governance'` | `'Secure Software Development'` |
| `description` | `'ISO publication status: Published — November 2026. International framework of practices for governing and assuring secure software development across the software development lifecycle.'` | `'Publication status: Published — November 2026. International cybersecurity framework for governing and assuring secure software development practices across the software development lifecycle.'` | `'Secure software development framework'` |
| `status` | `'IN_DEVELOPMENT'` | `'IN_DEVELOPMENT'` | `'IN_DEVELOPMENT'` |
| `statusLabel` | `'Under Development'` | `'Under Development'` | `'Under Development'` |
| `badgeColor` | `'amber'` | `'amber'` | `'amber'` |

---

## 3. Prohibited Wording & Option 0 / Upgrade Path (`§4.3–§4.6`)

- **Strictly Prohibited Across Every Option:** ISO logos, marks, certification badges; words *"certified"*, *"compliant"*, *"accredited"*, *"conforms to"*, *"endorsed by ISO"*; any implication that Skanda's implementation is production-ready; any trailing full stop on the verbatim ISO official title (`U+2014` em dashes preserved: `Information technology — Cybersecurity — Secure software development framework`).
- **Option 0 (No Card Added):** Applicable if neither `PE-1/2/3` (`Option A`) nor an existence basis + `APP-MKT-01` / `APP-LND-01` (`Option B`) is approved; keep 14 baseline cards ending at `CSA-STAR`.
- **Upgrade Path (`B -> A`, `PATCH-BA1`):** Once `B1` is live and human `PE-1/2/3` evidence reaches `SOURCE_VERIFIED` + `AR-01`, apply `PATCH-BA1` (`patches/PATCH-BA1.patch`, replacing solely the 3 metadata text lines inside the `ISO/IEC 26585` card entry).

---

## 4. Accessibility Notes (`[FACT]` / `[RECOMMENDATION]`)

- Card surface (`bg-[#0A1124]`) with `statusInDevBg` (`bg-amber-950/60 border-amber-700/50 text-amber-300`), heading `#F8FAFC`, category `#38BDF8`, and body `#94A3B8` stays uniform across all 15 cards (`LandingTokens` WCAG 2.2 AA contrast spec requires verified measurement `>= 4.5:1` during future browser validation).
- Neither Option A nor Option B conveys status by colour alone (`Under Development` pill text + explicit prose). Note DOM order in `LandingPage.tsx:190-195` reads pill `statusLabel` before `<h3>`; under single-file minimal Option 1 constraints (`LandingPage.tsx` untouched), the section subheadline scopes all pills to Skanda implementation status.

---

## 5. **`[RECOMMENDATION]`** Recommended Decision Path

1. **Immediate Action (`Option B` via `PATCH-B1`):** If Marketing/Legal accept `site:iso.org` + national-body (`DIN`/`VDE`/`IEC`) listings as sufficient existence basis for undated `ISO/IEC 26585` subject coverage without publication-date claims, authorise **Option B (`PATCH-B1`)** right away so visitors see an accurate *Under Development* entry without waiting on Cloudflare-gated `PE-1` capture.
2. **Follow-On Upgrade (`Option A` via `PATCH-BA1`):** Complete `SKANDA_SSG004_HUMAN_EVIDENCE_CAPTURE_KIT.md` (`PE-1/2/3`), confirm `AR-01 = SOURCE_VERIFIED`, and execute `PATCH-BA1` (`PATCH-A2` wording preferred because `code` carries `ISO/IEC 26585:2026` and `title` matches §4.3 verbatim without combining fields or adding trailing full stops; confirm `U+2014` vs `U+2013` dash choice in `APP-MKT-01`).
