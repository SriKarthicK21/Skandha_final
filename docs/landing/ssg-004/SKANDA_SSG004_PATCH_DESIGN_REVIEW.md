# SKANDA-LANDING-SSG-004 — Gate 4 Patch Design & Security Review

| Control Field | Value |
|---|---|
| **Execution ID** | `SKANDA-LANDING-SSG-004` (`directive v2.0`, Mode: `READ-ONLY / DOCUMENTATION ONLY`) |
| **Version** | `1.0` |
| **Date & Time (IST)** | `2026-12-02T14:36:30+05:30` |
| **Status** | **`PATCHES_PREPARED_UNAPPLIED`** *(Zero source mutations; all 4 patches pass read-only `--check`)* |
| **Evidence References** | `patches/PATCH-A1.patch`, `patches/PATCH-A2.patch`, `patches/PATCH-B1.patch`, `patches/PATCH-BA1.patch`, `work/option-a2/landingContent.ts`, `work/option-b/landingContent.ts`, `evidence/g0_baseline_summary.json` |
| **Reviewer Status** | `PENDING` *(APP-MKT-01 wording conformance & APP-LND-01 checksum approval pending)* |
| **Outstanding Dependencies** | Selection of Option A1 / A2 / B1 and approvals `AR-01`, `APP-MKT-01`, `APP-LND-01` |
| **What This Adds Over SSG-003** | Adds `PATCH-A2` (strict §4.3 field split `code: 'ISO/IEC 26585:2026'` & clean official title without concatenation), conservative `PATCH-B1`, and incremental `PATCH-BA1` upgrade diff (`B1 -> A2`), with verified working copies under `work/`. |

> **Label Legend:** **`[FACT]`** Verified patch bytes, SHA-256 digests & `git apply --check` exits | **`[RECOMMENDATION]`** Patch selection & wording conformance note.

---

## 1. Candidate Patch Inventory & Checks (`§6.2 – §6.3`) (`[FACT]`)

Target preimage hash for `PATCH-A1`, `PATCH-A2`, and `PATCH-B1`: `src/components/landing/landingContent.ts` SHA-256 = `9dfb9729a9593da48d0fed93c0ad6e2b135f908fd598b20e771f0c262299bc2d`.

| Patch ID | File Path | Size / Lines | Verified SHA-256 | Target Scope | `git apply --check --verbose` | Preservation & Security Scan | Approval Dependency |
|---|---|---|---|---|---|---|---|
| **`PATCH-A1`** | [`patches/PATCH-A1.patch`](patches/PATCH-A1.patch) *(exact copy of SSG-003 candidate)* | `952` B / `20` lines | `73e49468a511013ddeb63118b061e2ab50aa2f8a27866305ce8a09e5fadd509f` | `landingContent.ts` only | **PASS (`exit 0`, WT)** | Existing 14 IDs/order, imports, types, tokens preserved. `0` URLs/scripts/`fetch`/HTML tags. Note: combines Reference + Title in `title` and uses `code: 'ISO-26585'`. | `G0_PASS` (`true`) + `SOURCE_VERIFIED` (`PE-1/2/3`) + `AR-01` + `APP-MKT-01` (exact string) + `APP-LND-01` |
| **`PATCH-A2`** | [`patches/PATCH-A2.patch`](patches/PATCH-A2.patch) | `945` B / `20` lines | `cc158f2ffe425ed5983281ee58513e7ce8a9177650de58c1654fd6df78257646` | `landingContent.ts` only | **PASS (`exit 0`, WT)** | Existing 14 IDs/order, imports, types preserved. `0` URLs/scripts/`fetch`/HTML tags. Separates `code: 'ISO/IEC 26585:2026'` and verbatim `title` (em dashes `U+2014`, no trailing period). | `SOURCE_VERIFIED` (`PE-1/2/3`) + `AR-01` + `APP-MKT-01` + `APP-LND-01` |
| **`PATCH-B1`** | [`patches/PATCH-B1.patch`](patches/PATCH-B1.patch) | `727` B / `20` lines | `c29a047ac48b5f8b0db16e72e2871f182321a66b7b0c5015a03b6fdbf1a4b7a9` | `landingContent.ts` only | **PASS (`exit 0`, WT)** | Existing 14 IDs/order preserved. `0` URLs/scripts/dates/editions/cert claims. Undated `ISO/IEC 26585` subject only (`Secure software development framework`). | Accepted existence basis (`AR-01` / §4.1) + `APP-MKT-01` + `APP-LND-01` |
| **`PATCH-BA1`** | [`patches/PATCH-BA1.patch`](patches/PATCH-BA1.patch) | `1,024` B / `19` lines | `2fc92cfe43f0ace50a9ae12fa8665a50af9d8a1bc75129af679740de8e773077` | `landingContent.ts` only *(applies atop `B1`)* | **PASS (`exit 0`, over `work/option-b`)** | Updates only the 15th card's `code`, `title`, `category`, `description` from `B1` to `A2`. Zero scripts/URLs/HTML. | Prior `B1` applied + `SOURCE_VERIFIED` (`PE-1/2/3`) + fresh `AR-01`/`APP-MKT-01`/`APP-LND-01` |

- **String Conformance Status:** Pending `APP-MKT-01` verbatim wording sign-off (`[FACT]`). Note both `PATCH-A1` and `PATCH-A2` use `U+2014` em dash in `"Published — November 2026"`; if Marketing/Legal select `U+2013` en dash, regenerate before Gate 5 signing.

---

## 2. Complete Unified Diffs (Prepared Only — Never Applied) (`[FACT]`)

### 2.1 `PATCH-A1` (`73e49468a511013ddeb63118b061e2ab50aa2f8a27866305ce8a09e5fadd509f`)
```diff
diff --git a/src/components/landing/landingContent.ts b/src/components/landing/landingContent.ts

--- a/src/components/landing/landingContent.ts
+++ b/src/components/landing/landingContent.ts
@@ -374,6 +374,15 @@ export const LANDING_CONTENT = {
         status: 'ROADMAP',
         statusLabel: 'Roadmap – not yet available',
         badgeColor: 'slate'
+      },
+      {
+        code: 'ISO-26585',
+        title: 'ISO/IEC 26585:2026 — Information technology — Cybersecurity — Secure software development framework',
+        category: 'Secure Software Development Governance',
+        description: 'ISO publication status: Published — November 2026. International framework of practices for governing and assuring secure software development across the software development lifecycle.',
+        status: 'IN_DEVELOPMENT',
+        statusLabel: 'Under Development',
+        badgeColor: 'amber'
       }
     ] as FrameworkItem[]
   },
```

### 2.2 `PATCH-A2` (`cc158f2ffe425ed5983281ee58513e7ce8a9177650de58c1654fd6df78257646`) — **`[RECOMMENDATION]` Preferred Option A Wording (§4.3)**
```diff
diff --git a/src/components/landing/landingContent.ts b/src/components/landing/landingContent.ts

--- a/src/components/landing/landingContent.ts
+++ b/src/components/landing/landingContent.ts
@@ -374,6 +374,15 @@ export const LANDING_CONTENT = {
         status: 'ROADMAP',
         statusLabel: 'Roadmap – not yet available',
         badgeColor: 'slate'
+      },
+      {
+        code: 'ISO/IEC 26585:2026',
+        title: 'Information technology — Cybersecurity — Secure software development framework',
+        category: 'Secure Software Development Governance',
+        description: 'Publication status: Published — November 2026. International cybersecurity framework for governing and assuring secure software development practices across the software development lifecycle.',
+        status: 'IN_DEVELOPMENT',
+        statusLabel: 'Under Development',
+        badgeColor: 'amber'
       }
     ] as FrameworkItem[]
   },
```

### 2.3 `PATCH-B1` (`c29a047ac48b5f8b0db16e72e2871f182321a66b7b0c5015a03b6fdbf1a4b7a9`) — **`[RECOMMENDATION]` Immediate Conservative Path**
```diff
diff --git a/src/components/landing/landingContent.ts b/src/components/landing/landingContent.ts

--- a/src/components/landing/landingContent.ts
+++ b/src/components/landing/landingContent.ts
@@ -374,6 +374,15 @@ export const LANDING_CONTENT = {
         status: 'ROADMAP',
         statusLabel: 'Roadmap – not yet available',
         badgeColor: 'slate'
+      },
+      {
+        code: 'ISO/IEC 26585',
+        title: 'Secure software development framework',
+        category: 'Secure Software Development',
+        description: 'Secure software development framework',
+        status: 'IN_DEVELOPMENT',
+        statusLabel: 'Under Development',
+        badgeColor: 'amber'
       }
     ] as FrameworkItem[]
   },
```

### 2.4 `PATCH-BA1` (`2fc92cfe43f0ace50a9ae12fa8665a50af9d8a1bc75129af679740de8e773077`) — **Upgrade `B1 -> A2`**
```diff
diff --git a/src/components/landing/landingContent.ts b/src/components/landing/landingContent.ts

--- a/src/components/landing/landingContent.ts
+++ b/src/components/landing/landingContent.ts
@@ -376,10 +376,10 @@ export const LANDING_CONTENT = {
         badgeColor: 'slate'
       },
       {
-        code: 'ISO/IEC 26585',
-        title: 'Secure software development framework',
-        category: 'Secure Software Development',
-        description: 'Secure software development framework',
+        code: 'ISO/IEC 26585:2026',
+        title: 'Information technology — Cybersecurity — Secure software development framework',
+        category: 'Secure Software Development Governance',
+        description: 'Publication status: Published — November 2026. International cybersecurity framework for governing and assuring secure software development practices across the software development lifecycle.',
         status: 'IN_DEVELOPMENT',
         statusLabel: 'Under Development',
         badgeColor: 'amber'
```
