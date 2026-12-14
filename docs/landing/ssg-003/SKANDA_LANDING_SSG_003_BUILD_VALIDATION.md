# SKANDA-LANDING-SSG-003 — Build & Catalogue Validation Report

| Metadata Field | Value |
|---|---|
| **Programme ID** | `SKANDA-LANDING-SSG-003` |
| **Directive Version** | `v2.0` |
| **Timestamp (IST)** | `2026-12-02T13:25:00+05:30` (`2026-12-02T07:55:00Z` UTC) |
| **Baseline Git HEAD SHA** | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (branch: `ai-guardian/gate-3b`) |
| **Execution Mode** | **`MODE A — DOCUMENTATION ONLY`** *(Stopped cleanly after Stage S4)* |
| **Stage S8 Execution Status** | **Not executed — Mode B prohibited until S2 (`SOURCE_VERIFIED`), S3 (`APPROVED`), and Section 3 Authorisation Block are complete** |
| **Section 10 Statuses Reached** | `APPROVAL_PENDING` *(`BUILD_VERIFIED` NOT reached)* |

> **Evidence Labels Used in This Document:**
> - **`[FACT]`** — Directly observed from `package.json`, `docs/landing/ssg-003/evidence/s1_dist_manifest.json`, and repository files.
> - **`[ASSUMPTION]`** — Expected Mode B checks documented for readiness; zero post-patch builds or tests ran in Mode A.
> - **`[RECOMMENDATION]`** — Validation sequence recommended once Mode B is authorised.

---

## 1. Existing Build & Test Scripts Available (S1 Baseline — `[FACT]`)

Verified in `package.json` (`docs/landing/ssg-003/evidence/s4_patch_apply_check.txt`):

| Script Purpose | Exact `package.json` Key & Command | Mode A Run? | Notes |
|---|---|---|---|
| **TypeScript Check** | `"lint": "node --max-old-space-size=4096 ./node_modules/typescript/bin/tsc --noEmit"` | Not run in Mode A | Blocking in Stage S8; note `"lint"` invokes `tsc --noEmit` (no separate ESLint script is configured in `package.json`). |
| **UI Unit Tests (`Vitest`)** | `"test:ui": "vitest run"` | Not run in Mode A | `vitest` present in `node_modules`; covers `tests/ui/LandingAndLayout.test.tsx`. |
| **Full Suite** | `"test": "tsx tests/brandguard-regression.test.ts && ... && npm run test:ui && npm run test:ai-guardian"` | Not run in Mode A | Existing full regression suite. |
| **Production Build** | `"build": "node -e \"require('fs').rmSync('node_modules/.vite',{recursive:true,force:true})\" && node --max-old-space-size=8192 ./node_modules/vite/bin/vite.js build && node --max-old-space-size=8192 ./node_modules/esbuild/bin/esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs"` | Not run in Mode A | Regenerates `dist/` and `dist/server.cjs`. |
| **Preview / Serve** | `"preview": "vite preview"` / `"start": "node dist/server.cjs"` | Not run in Mode A | Existing serve/preview scripts. |

---

## 2. Production `dist/` Baseline Manifest (`[FACT]`)

- **Manifest File:** [`docs/landing/ssg-003/evidence/s1_dist_manifest.json`](evidence/s1_dist_manifest.json)
- **File Count:** `220` files
- **Latest Modification Time:** `2026-11-30T08:03:24.821Z`
- **Bundle Delta (Mode B S8):** *Not executed — stopped after S4 in Mode A* (Advisory threshold `<= 1%` JS/CSS growth to be measured after Mode B build against S6 bundle backup).

---

## 3. Planned Mode B Validation Checklist (`S8` — `[RECOMMENDATION]`)

Once Mode B (`S5`–`S7`) runs with a completed Section 3 Authorisation Block:
1. Run `npm run lint` (`tsc --noEmit`), `npm run test:ui` (and targeted catalogue verification script in `docs/landing/ssg-003/`), and `npm run build` — verify exit codes `0`.
2. Verify catalogue integrity:
   - Total count = `15` (`14` baseline + `1`).
   - First `14` `code` IDs unchanged in exact baseline order (`ISO-27001` through `CSA-STAR`), followed by `ISO-26585` (`15th`).
   - Zero duplicate codes/titles; zero prohibited ISO logo or certification/conformity wording.
3. Verify served output on `http://localhost:3000/` against rebuilt `dist/` filenames/hashes and confirm `ISO/IEC 26585:2026` appears in served JS bundle (handling static `dist/` cache/restart strictly per Section 3 permission).

---

## Mode B Gate Execution Log — `2026-12-02T14:21:00+05:30` (S8–S9 Not Executed — `STOPPED_AT_S5`)

- **`[FACT]`** Execution halted at Gate **S5** (`STOPPED_AT_S5`). Control build (`C0`), patched build (`P1`), `E0`/`E1` TypeScript error comparisons, catalogue script verification, `dist/` backup, and diff security scans did **NOT** run (`Mode A` retained). Candidate patch checksum remains `73e49468a511013ddeb63118b061e2ab50aa2f8a27866305ce8a09e5fadd509f`.
