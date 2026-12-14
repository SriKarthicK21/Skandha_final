# ISO/IEC 26585:2026 — Controlled Catalogue Change Approval Register

| Metadata Field | Value |
|---|---|
| **Programme ID** | `SKANDA-LANDING-SSG-003` |
| **Directive Version** | `v2.0` |
| **Timestamp (IST)** | `2026-12-02T13:23:00+05:30` (`2026-12-02T07:53:00Z` UTC) |
| **Baseline Git HEAD SHA** | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (branch: `ai-guardian/gate-3b`; `landingContent.ts` WT SHA-256: `9dfb9729a9593da48d0fed93c0ad6e2b135f908fd598b20e771f0c262299bc2d`) |
| **Mode** | `MODE A — DOCUMENTATION ONLY` |
| **Current Register Status (Section 10)** | **`APPROVAL_PENDING`** *(Stop Gate Active: Mode B prohibited before S5)* |
| **Register Revision** | `rev 0.1 (DRAFT — All approvals PENDING)` |

> **Evidence Labels Used in This Document:**
> - **`[FACT]`** — Directly observed from the directive, repository files, or prior governance deliverables.
> - **`[ASSUMPTION]`** — Proposed draft wording awaiting formal human verification (`AR-01`) or approval (`APP-MKT-01`, `APP-LND-01`).
> - **`[RECOMMENDATION]`** — Proposed approval item or technical representation for sign-off; carries zero executive authority until completed by an authorised human.

---

## 1. Approval Register

Per Directive Sections 6 and 12, **no approval, signature, approver name, or approval date is fabricated**. All items are **`PENDING`**, requiring an explicit stop after Stage S4.

| ID | Approval Item | Approver Role | Approver Name | Decision | Date | Scope (Exact Subject, Display Text & Revision) | Evidence Reference (Email / Ticket / Signed Record) |
|---|---|---|---|---|---|---|---|
| **`AR-01`** | Acceptance of human-captured official ISO/IEC 26585 source record (carrying over `SKANDA-LANDING-SSG-002` `AR-01` definition unchanged) | **Authorised Human Reviewer / Governance Owner** *(unassigned — never invented by agent)* | *PENDING — Human to populate* | **`PENDING`** | *PENDING* | Authoritative capture of `https://www.iso.org/standard/93532.html` (HTML and/or screenshot with UTC/IST timestamp, capturer name, and SHA-256) confirming: Reference `ISO/IEC 26585:2026`, Title `Information technology — Cybersecurity — Secure software development framework`, Edition `1`, Publication Date `2026-11`, Status `Published`, Stage Code `60.60`. Supersedes blocked `SSG-002` / `SSG-003` agent challenge capture (`108c6b56...f9f`). (`ISO_26585_SOURCE_RECONCILIATION.md` rev 0.1) | *None supplied — human capture HTML/screenshot + SHA-256 required* |
| **`APP-MKT-01`** | Public landing page copy, official ISO standard title usage, and separation of publication status vs Skanda support status | **Marketing / Legal** *(unassigned)* | *PENDING — Human to populate* | **`PENDING`** | *PENDING* | Exact card text in `SKANDA_LANDING_SSG_003_CANDIDATE.patch` (`SHA-256: 73e49468a511013ddeb63118b061e2ab50aa2f8a27866305ce8a09e5fadd509f`, Contingent Draft):<br>- Reference/Code: `ISO-26585`<br>- Title (`h3`): `ISO/IEC 26585:2026 — Information technology — Cybersecurity — Secure software development framework` *(Option 1 exact official title; or approve shortened display title with full title retained)*<br>- Category: `Secure Software Development Governance`<br>- Publication status wording (*strictly conditional on `AR-01` confirming `SOURCE_VERIFIED`*): `ISO publication status: Published — November 2026.`<br>- Standard description: `International framework of practices for governing and assuring secure software development across the software development lifecycle.`<br>- Skanda support status badge (`statusLabel`): `Under Development` *(or confirm alignment with existing `In development` casing on `NIST-800-53` and `CIS-CONTROLS`)*<br>- Compliance boundary: Zero ISO logos, zero "certified/compliant/accredited/endorsed" claims. (`ISO_26585_APPROVAL_REGISTER.md` rev 0.1) | *None — written Marketing/Legal sign-off required* |
| **`APP-LND-01`** | Catalogue entry addition, card ordering after `CSA-STAR`, representation option (Option 1 vs Option 2), and dependent-locations scope | **Landing Owner** *(unassigned)* | *PENDING — Human to populate* | **`PENDING`** | *PENDING* | - Add 15th item (`code: 'ISO-26585'`) to `LANDING_CONTENT.frameworks.items` immediately after `CSA-STAR` (`src/components/landing/landingContent.ts`).<br>- Approve **Option 1 (No schema change — preferred)** using `status: 'IN_DEVELOPMENT'` and `badgeColor: 'amber'`, putting `"ISO publication status: Published — November 2026."` in `description`; **OR** approve **Option 2** (optional `standardStatus` / `publicationStatus` field on `FrameworkItem` + dedicated UI line in `src/components/landing/LandingPage.tsx`, which requires generating a new patch + fresh SHA-256).<br>- Confirm scope exclusion for `SKANDA_LANDING_SSG_002.patch` (deferring 5-file spotlight/drawer refactor in `SSG-002` in favour of minor catalogue change).<br>- Confirm dependent-locations decision: leave `index.html` SEO/OG unchanged and update JSX comment (`14` -> `15`) only if approved (`SKANDA_LANDING_SSG_003_PATCH_REVIEW.md` rev 0.1). | *None — written Landing Owner sign-off required (plus completed Section 3 Authorisation Block)* |

---

## 2. Stop-Gate Preconditions Before Mode B (`S5`)

- **`[FACT]`** All three approvals (`AR-01`, `APP-MKT-01`, `APP-LND-01`) are currently **`PENDING`**.
- **`[FACT]`** Per Directive Section 6 ("Any PENDING item means stop before S5") and Section 3 (`AUTHORISATION BLOCK`), execution **MUST STOP** after Stage S4 documentation.
- **`[RECOMMENDATION]` Conditional Copy Warning:** If `AR-01` contradicts `Published` / `2026-11` / stage `60.60` (e.g., if `https://www.iso.org/standard/93532.html` shows stage `40.xx`), `APP-MKT-01` MUST NOT approve the candidate wording `"Published — November 2026"`, and a revised candidate patch with a new SHA-256 must be reviewed before completing Section 3.

---

## Mode B Verification Note — `2026-12-02T14:21:00+05:30` (S6 Not Executed; Stopped at S5)

- **`[FACT]` Approval Content Preserved Unchanged:** Per Directive §5 and §12, the approval table above was not modified (`AR-01`, `APP-MKT-01`, and `APP-LND-01` remain `PENDING`).
- **`[FACT]` Gate Status:** Because Stage **S5** failed (**`STOPPED_AT_S5`**), formal Stage **S6** was not reached; on inspection, all three required approvals remain `PENDING` and no Mode B `S7A` authorisation record was completed.
- **`[RECOMMENDATION]` Wording & Unicode Pre-Check for Approvers:** Notice that Mode B Directive §5 references `"Published – November 2026"` using an en dash (`U+2013`), whereas candidate patch `SKANDA_LANDING_SSG_003_CANDIDATE.patch` (`SHA-256: 73e49468a511013ddeb63118b061e2ab50aa2f8a27866305ce8a09e5fadd509f`) uses an em dash (`U+2014`: `"Published — November 2026"`). When completing `APP-MKT-01` and `APP-LND-01`, confirm explicitly whether `U+2014` is approved as drafted or whether a regenerated patch using `U+2013` (and updated SHA-256) is required.
