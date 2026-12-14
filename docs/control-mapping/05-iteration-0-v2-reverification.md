# Control Mapping Engine — Iteration 0 (v2 mandate): Independent Re-verification and Audit Extension

| Field | Value |
|---|---|
| Date | 2026-11-16 |
| Branch | `ai-guardian/gate-3b` (uncommitted working tree) |
| Supersedes | Nothing. Extends `00-iteration-0-baseline.md`, `01-existing-control-mapping-audit.md`, `04-checkpoint-report.md` |
| Registers | `SKANDA_Control_Mapping_Iteration0_Registers.xlsx` (Executive Summary, Findings Register, Verification Matrix, Library Integrity, Readiness Score, Decisions & Assumptions) |
| Method | Source inspection; live probes of `apiV1Router` and `crossFrameworkRouter` mounted in a throwaway Express app over a **synthetic two-tenant data file in a scratch directory**. Repository data (`data/*.json`, `skanda.sqlite`) was neither read nor written. |
| Runtime | Linux VM, Node v22.23.4, `tsx` 4.21.0 and `better-sqlite3` 11.10.0 installed in scratch (repo `node_modules` are win32-only). |

## 1. Why this document exists

The v2 mandate requires every claim to be re-proven from source. Earlier work today (docs 00–04) was produced by a prior session and was uncommitted. This pass re-ran its evidence and extended the audit to scope the v2 mandate adds: ISO library integrity (27001, 27701 both editions, 42001), organisation readiness scoring, and object-level authorisation on the API that feeds it.

## 2. Re-verification of prior claims

| Claim | Result |
|---|---|
| New readiness engine 32/32 | **Confirmed.** `tsx tests/control-mapping/readiness-engine.test.ts` → 32 passed, 0 failed, exit 0 |
| CM-P0-01 seeded VERIFIED crosswalk | **Confirmed.** New tenant token → `GET /cross-framework/mappings` count 15, statuses `["VERIFIED"]` |
| CM-P0-02 wrong denominator | **Confirmed, stronger evidence.** Empty tenant → ISO 27001 `overallReadinessPercent` **80**; after 20 self-asserted FULL mappings to nonexistent `A.9.0…A.9.19` → **96** |
| CM-P0-03 ungoverned write | **Confirmed, stronger evidence.** A **Viewer** posted `requirementId: "A.9.99"`, `verificationStatus: "VERIFIED"` → 200, `history: []` |
| CM-P0-04 RLS variable | **Confirmed.** Line reference corrected to `009_…sql:172-184` (was 150-170) |
| Legacy suite passes | **Confirmed, and it is a defect.** `cross-framework-compliance-engine.test.ts` 13/13 by asserting seeded ISO 80%, SOC 2 70%, MAS 50% (CM-P1-18) |

## 3. New findings (detail in the Findings Register)

| ID | Sev | Finding | Status label |
|---|---|---|---|
| CM-P0-05 | P0 | `GET /api/v1/tenants` and `/tenants/:id` return other tenants' full records to any authenticated user | Partially implemented (authn only), verified by probe |
| CM-P0-06 | P0 | `PUT /api/v1/tenants/:id` lets a Viewer overwrite another tenant; `...req.body` mass assignment | Verified by probe |
| CM-P1-10 | P1 | Org posture score: one "Implemented" control with zero evidence and no assessment scores **65**; evidence scored globally not per control; null → 0 | Verified by probe |
| CM-P1-11 | P1 | Two diverging copies of `CompliancePostureCalculator` | Verified (diff) |
| CM-P1-12 | P1 | ISO 42001 crosswalk carries `humanVerified: true` with named reviewers; 12 more in MAS data | Verified (load) |
| CM-P1-13 | P1 | ISO 27701:2019 Annex B holds 19 entries incl. `B.8.3.2`; understood to be 18 | **Suspected — Needs verification** |
| CM-P1-14 | P1 | `MAP-AI-05` cites 42001 `A.5.1`, absent from SKANDA's own 38-control list; target "Sec 3.0" names no framework | Verified (load) |
| CM-P1-15 | P1 | ISO 27001 Annex A descriptions appear to reproduce published wording | **Suspected** — licensing review |
| CM-P1-16 | P1 | ISO 27701:2025 not modelled (0 references) | Not implemented |
| CM-P1-17 | P1 | Two divergent 42001 datasets | Verified |
| CM-P2-03…05 | P2 | Raw `err.message` in responses; free-string control links; tests cannot run on Linux/CI | Verified / Suspected |

## 4. Library integrity (records in repo vs illustrative expected counts)

ISO 27001:2022 93 (37/8/14/34, 11 new): match. ISO 42001:2023 38 controls in 9 groups, 7 clause records: match. ISO 27701:2019 Annex A 31: match; Annex B 19 vs 18: **mismatch, blocks activation**. ISO 27701:2025: absent. All expected values **Need verification** against licensed publications.

## 5. Score

Raw 23/100 (prior 28). Drivers: two confirmed cross-tenant P0s (security 6→2) and library integrity defects (traceability 5→4). Caps: open P0 → 60; unapproved VERIFIED path → 50. **Capped score 23. Not production-ready.**

## 6. Decisions needing approval

| ID | Ask | Recommendation |
|---|---|---|
| A-0 (new) | Hotfix CM-P0-05/06: tenant list platform-admin only; `/tenants/:id` own tenant + admin role; field allow-list; security event on denial | Approve now; routine, reversible; rollback `git revert` |
| A-4 (new) | Neutralise fabricated `humanVerified` attestations in 42001/MAS datasets | Approve |
| A-5 | Commit only control-mapping files on a dedicated branch | Approve; run the commit on Windows (VM git cannot clear lock files without delete permission) |
| A-1…A-3, Q-1, Q-2 | Unchanged from `04-checkpoint-report.md` | — |

## 7. Next iteration

1. A-0 hotfix + cross-tenant regression tests for `/api/v1/tenants*` (0.5 d).
2. A-2 quarantine of legacy cross-framework figures; A-4 attestation clean-up (0.5 d).
3. Wave 1 library slice: framework/version/requirement tables (after A-1, Q-1), import with count-integrity gate, 27701 both editions as separate versions.
