# SKANDA-LANDING-SSG-004 — Gate 3 Approval Register

| Control Field | Value |
|---|---|
| **Execution ID** | `SKANDA-LANDING-SSG-004` (`directive v2.0`, Mode: `READ-ONLY / DOCUMENTATION ONLY`) |
| **Version** | `1.0` |
| **Date & Time (IST)** | `2026-12-02T14:35:00+05:30` |
| **Status** | **`APPROVAL_PENDING`** *(All approvals `PENDING`; zero approvals inferred or fabricated)* |
| **Evidence References** | `docs/landing/ssg-003/ISO_26585_APPROVAL_REGISTER.md` (carried over unchanged), `SKANDA_SSG004_PRESENTATION_OPTIONS.md`, `SKANDA_SSG004_PATCH_DESIGN_REVIEW.md` |
| **Reviewer Status** | `PENDING` |
| **Outstanding Dependencies** | Human decisions on `AR-01`, `APP-MKT-01`, and `APP-LND-01` |
| **What This Adds Over SSG-003** | Expands the register to cover all `§5` mandatory fields (including selected option `A / B / BA-upgrade`, approved patch SHA-256, existence-basis acceptance for Option B, and expiry/conditions), while preserving `ssg-003` history intact. |

> **Label Legend:** **`[FACT]`** Historical register state carried by reference | **`[RECOMMENDATION]`** Exact verbatim candidates ready for human selection.

---

## 1. Historical Carry-Over Reference (`[FACT]`)

Per [`docs/landing/ssg-003/ISO_26585_APPROVAL_REGISTER.md`](../ssg-003/ISO_26585_APPROVAL_REGISTER.md): prior `AR-01`, `APP-MKT-01`, and `APP-LND-01` entries remain **`PENDING`** (never re-dated or altered).

---

## 2. SSG-004 Approval Register (All Decisions Strictly `PENDING`)

| Approval ID | Approver Name | Role | Decision | Selected Option | Exact Approved Wording (Verbatim Candidate to Confirm) | Date | Supporting Evidence Reference | Approved Patch SHA-256 | Implementation Scope | Expiry / Conditions |
|---|---|---|---|---|---|---|---|---|---|---|
| **`AR-01`** | *PENDING — Human to populate* | Governance / Source Reviewer | **`PENDING`** | `A` (`PE-1/2/3`) **or** `B` (Existence basis) | *None yet.* Confirms either `SOURCE_VERIFIED` from human `PE-1/2/3` (`Option A`), or confirms accepted existence basis (`DIN/BSI/IEC` / `site:iso.org`) for undated `ISO/IEC 26585` (`Option B`). | *PENDING* | *None supplied (`evidence/human/` empty)* | N/A | Source metadata basis for `landingContent.ts` card | Conditional: if DIS (`40.xx`) observed, Option A disallowed; Option B requires Marketing/Legal acceptance of existence basis |
| **`APP-MKT-01`** | *PENDING — Human to populate* | Marketing & Legal | **`PENDING`** | *PENDING* (`A1` / `A2` / `B1` / `BA1`) | **Candidate `B1`:** `code: "ISO/IEC 26585"`, `title: "Secure software development framework"`, `category: "Secure Software Development"`, `description: "Secure software development framework"`, `statusLabel: "Under Development"`.<br>**OR Candidate `A2`:** `code: "ISO/IEC 26585:2026"`, `title: "Information technology — Cybersecurity — Secure software development framework"`, `category: "Secure Software Development Governance"`, `description: "Publication status: Published — November 2026. International cybersecurity framework for governing and assuring secure software development practices across the software development lifecycle."`, `statusLabel: "Under Development"`.<br>**OR Candidate `A1`:** SSG-003 exact strings (`73e49468…509f`). *(Confirm dash `U+2014` vs `U+2013` and `'Under Development'` casing explicitly.)* | *PENDING* | *None — written Marketing/Legal sign-off required* | Refer to selected patch ID in `APP-LND-01` | Public landing card text only; zero ISO logos, zero conformity/cert claims | Option A void unless `AR-01 = SOURCE_VERIFIED` via `PE-1/2/3`; expires if preimage changes |
| **`APP-LND-01`** | *PENDING — Human to populate* | Landing Owner | **`PENDING`** | *PENDING* (`A1` / `A2` / `B1` / `BA1`) | Same selected field contract above; card placed **15th immediately after `CSA-STAR`** (`status: "IN_DEVELOPMENT"`, `badgeColor: "amber"`, zero `FrameworkItem` schema change). | *PENDING* | *None — written Landing Owner sign-off required* | - `PATCH-A1`: `73e49468a511013ddeb63118b061e2ab50aa2f8a27866305ce8a09e5fadd509f`<br>- `PATCH-A2`: `cc158f2ffe425ed5983281ee58513e7ce8a9177650de58c1654fd6df78257646`<br>- `PATCH-B1`: `c29a047ac48b5f8b0db16e72e2871f182321a66b7b0c5015a03b6fdbf1a4b7a9`<br>- `PATCH-BA1`: `2fc92cfe43f0ace50a9ae12fa8665a50af9d8a1bc75129af679740de8e773077` | `src/components/landing/landingContent.ts` **ONLY** | Void if `HEAD`, `landingContent.ts` preimage (`9dfb9729…bc2d`), or selected patch hash changes; zero commit/push |
