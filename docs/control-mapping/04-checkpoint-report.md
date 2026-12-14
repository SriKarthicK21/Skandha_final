# Control Mapping Engine — Checkpoint Report (Iterations 0–2)

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-16 |
| Iterations covered | 0 (reconnaissance), 1 (audit), 2 (design + first implementation slice) |
| Branch | `ai-guardian/gate-3b` |
| Commits | none (working tree contains unrelated pre-existing changes; see §6) |

## 1. Goal and outcome

Establish the truth about the existing control-mapping capability, specify a replacement engine against the mandate, and begin building it. The audit found that the current cross-framework feature reports percentages no human validated, over a denominator it sets itself, from data it invents; the new readiness engine now implements the mandated arithmetic and governance rules, verified by 32 assertions including a hand-computed oracle and 200 seeded property cases.

## 2. Changes made

| Module | Change | Issue IDs | Files |
|---|---|---|---|
| New calculation engine | Pure readiness engine: R1–R8 (denominator after validated N/A, direct-link credit, relationship semantics, per-requirement cap, no transitive inference, evidence validity, N/A governance, assessor independence), deterministic deductions and a human-readable formula | CM-P0-02 (basis), CM-P1-01 | `server/services/controlMapping/readinessEngine.ts`, `server/services/controlMapping/types.ts` |
| Mapping governance guard | `validateMappingForActivation`: four-eyes, rationale, Related-without-coverage, Partial-without-gap, band validity | CM-P0-03 | same |
| Tests | Oracle fixture (hand-computed 30.0%), relationship semantics, evidence gates, applicability/independence, shared-implementation per-framework readiness, cycle detection, activation governance, seeded property tests | — | `tests/control-mapping/readiness-engine.test.ts`; `package.json` `test:control-mapping` + chain |
| Legacy engine truthfulness (partial) | Dashboard summary no longer claims `"Persisted Sovereign Data Store (SQLite / PostgreSQL)"` / `"isLiveTenantData": true`; seed provenance no longer claims "SKANDA Certified Mapping Registry v2.4"; the four fabricated reviewer names (Elena Rostova, Marcus Brody, Sarah Chen, Priya Sharma) replaced with "No reviewer — unvalidated demo seed" | CM-P0-01 (partial) | `src/services/compliance/CrossFrameworkComplianceEngine.ts:666-668`, seed provenance + reviewer fields |
| Documentation | Baseline, audit + verification matrix, design/calculation spec/ADRs/data dictionary, provenance & licence register, this report | — | `docs/control-mapping/00…04` |

Not changed: no schema, no migration, no dependency, no route contract, no UI component, no deletion.

## 3. Tests run (real output)

All commands run on Node **v22.23.5**.

| Command | Result |
|---|---|
| `tsx tests/control-mapping/readiness-engine.test.ts` | **32/32 pass, exit 0** — oracle 30.0% (1.5 ÷ 5), Related = 0, Partial without gap = 0, Dependent = blocked, expired evidence = 0, ungoverned N/A in denominator, self-assessment not credited, shared implementation 100% vs 50%, cycle detected, self-approval refused, bounds/monotonicity/no-double-count over 200 seeded fixtures |
| `npm test` | **exit 0** (all suites, including the new one) |
| `tsc --noEmit` | **146 errors — unchanged from baseline**; none in the new files |
| `npm run build` | **exit 0** |
| Live probes with a `tenant_skanda` token | `GET /api/v1/cross-framework/dashboard` now returns `"dataSource":"In-memory engine partition — demonstration seed included; not persisted tenant data"`; `GET …/mappings` shows `"provenance":"Unvalidated demonstration seed — no publisher crosswalk on record"` |

**Coverage:** still unmeasured — the repository has no coverage tooling (recorded as P2-03 in `docs/skanda-transformation`). No coverage claim is made.

## 4. Newly discovered issues

| ID | Severity | Issue |
|---|---|---|
| CM-P0-01 | P0 | Fabricated crosswalk served as live tenant data (labels now fixed; seeded `VERIFIED` status and the arithmetic still remain) |
| CM-P0-02 | P0 | Readiness denominator is the mapping set; applicability hardcoded `APPLICABLE` |
| CM-P0-03 | P0 | Any caller can POST a `VERIFIED` mapping with no second reviewer |
| CM-P0-04 | P0 | RLS policies (009) read `app.current_tenant`, which the platform never sets |
| CM-P1-01…09 | P1 | Four competing models, CHECK-constrained frameworks, static "EXACT_EQUIVALENT" pairs, fabricated control counts, hardcoded reporting period, demo-tenant defaults, inline framework text without licence, no requirement FK, unsealed history |
| CM-P2-01/02 | P2 | Unbounded list endpoints; no applicability decision record |
| CM-P3-01 | P3 | Duplicate crosswalk screens |
| L-1…L-5 | — | Licensing items needing the business owner (no licence record exists for any framework) |

## 5. Status table

| Item | Status |
|---|---|
| New readiness engine + activation guard | **Implemented and verified** (32/32) |
| Persistence for the new model | **Not implemented** |
| Mapping workflow API (propose/validate/reject) | **Not implemented** |
| Legacy seed quarantine (VERIFIED → unvalidated, arithmetic) | **Partially implemented** (labels/provenance/reviewer fixed; status + denominator open) |
| Legacy engine readiness correctness | **Not implemented** — still `(supported + partial/2) / mappings.length` |
| Framework library import pipeline | **Not implemented** |
| AI mapping assistant | **Not implemented** |
| Framework content licensing | **Not implemented** — no licence record; all counts **Needs verification** |
| RLS correctness for mapping tables | **Not implemented** (schema defect, not yet applied anywhere) |

## 6. Decisions needing approval

| ID | Ask | Recommendation | Blast radius | Rollback |
|---|---|---|---|---|
| A-1 | Approve additive migration `013_control_mapping_engine.sql` creating the new tables (no changes to existing tables) | Approve, after Q-1 (is the canonical model the target?) — it is additive and reversible | New tables only; no customer data touched | Drop the new tables; legacy paths untouched |
| A-2 | Approve quarantining the legacy cross-framework figures: gate the screen behind a "demonstration data" banner until the new engine is wired | Approve. Showing unvalidated readiness to a customer is the highest product risk today | UI only, one flag | Remove the flag |
| A-3 | Licensing policy default `PARAPHRASE_ONLY`, and removal of unverified "control counts" (SOC 2 64, NIST 106 as controls, PCI 78, DPDP 42, MAS 94) | Approve; these are not defensible as published counts | Static client dataset + one widget | Revert the file |
| A-4 | Is "SKANDA Certified Mapping Registry v2.4" a real artefact? | If not, keep the current honest replacement; if yes, produce its evidence | Wording in 15 seed rows | Revert strings |
| A-5 | Commit strategy: tree still holds unrelated pre-existing changes (deleted `README.md`, `electron-builder.json`, etc.) | Approve a commit staging only this iteration's files | None | `git reset` |

## 7. Readiness score (visible calculation)

| Criterion (max) | Score | Evidence |
|---|---|---|
| Data model and traceability integrity (20) | **5** | Canonical schema has requirement→implementation→evidence→assertion (001:134-301), but mappings have no requirement FK, four competing models, no CCO hub. Deduct 15. |
| Calculation correctness (20) | **6** | New engine is correct and specified (32 assertions) but is not the serving path; the serving path uses the mapping-set denominator and hardcoded applicability. Deduct 14. |
| Mapping governance and workflow (15) | **2** | Activation guard exists in the new module; no validated-only credit in the live path, no four-eyes on `POST /mappings`. Deduct 13. |
| Security and tenant isolation (15) | **6** | Token-tenant authority on this router (cycle 1); RLS session-variable mismatch; demo-tenant defaults in engine signatures. Deduct 9. |
| Test coverage and quality (10) | **4** | 32 new assertions incl. oracle + properties; no coverage tooling, no API/integration tests for mapping, no CI. Deduct 6. |
| Evidence engine (10) | **3** | Thoughtful 8-dimension qualification, in-memory only, seeded artefacts, no file handling/virus scan/signed URLs. Deduct 7. |
| UX and accessibility (5) | **1** | Not verified in this iteration; workspace renders seeded numbers; no axe run. Deduct 4. |
| Performance (5) | **1** | No measurements; unbounded list endpoints; in-memory maps. Deduct 4. |
| **Total** | **28 / 100** | 5+6+2+6+4+3+1+1 |

**Hard gates applied.** A mapping becomes `VERIFIED` without human approval on a live write path (CM-P0-03) and seeded rows carry `VERIFIED` → the AI/governance cap of 50 applies; 28 is below it. Open P0 items (CM-P0-01…04) cap the score at 60; 28 is below that too.

**Verdict: Not production-ready.** The cross-framework figures must not be presented to a customer until CM-P0-01 and CM-P0-02 are closed.

## 8. Next iteration plan

1. **Quarantine (A-2)** — one flag and one banner so no customer sees unvalidated readiness; closes the exposure while the engine is wired. (0.5 d)
2. **Slice 2 — library + persistence** — migration 013 (A-1), requirement/CCO tables, import pipeline with dry run, checksum, count-integrity checks and rollback; provenance capture per `03-content-provenance-register.md`. (4–5 d, needs A-1)
3. **Slice 3 — mapping workflow API** — propose/validate/reject with server-side four-eyes, ETag concurrency, pagination, per-endpoint permissions. (3 d)
4. **Slice 4 — wire readiness** — replace the legacy assessment with the new engine behind a flag, then flip and retire the seed. (2–3 d)
5. **Slice 5 — UI** — GRC Professional mapping matrix and readiness drill-down on the mandated design system, with "Not measured"/empty/error states. (4 d)
