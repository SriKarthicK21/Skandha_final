# PHASE 0.2 — HUMAN DECISION REGISTER (DELTA SUPERSEDE)

- **Supersedes by Delta:** [HUMAN_DECISION_REGISTER.md (Phase 0.1)](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/compliance-frameworks/phase-0.1/HUMAN_DECISION_REGISTER.md) (`SHA-256: 3B34C56FE1816E7F18E00BEDEB8A9A863828F275815106A93174A3B65CDCBCF5`)
- **Invocation Inputs Provided:** None (all canonical `HA-1..HA-8` fields unset)
- **Active Pending Count:** `14` decisions (`AIG-DEC-007` + `CF-DEC-01..CF-DEC-13` + runtime/review/quarantine confirmations grouped below cleanly)

---

## Delta Entries Beyond Unchanged Phase 0.1 Baseline

| Decision ID | Delta Added in Phase 0.2 | Current Status |
|---|---|---|
| `AIG-DEC-007` & `CF-DEC-01` | Re-derived patch onto raw `HEAD` (`unit-06-rbac-head-rederived-CLASS-C.patch`); corrected leaked permission count to **`25`** (`HEAD` also maps `'AUDITOR'` via fallback unless `AUDITOR` is approved by owner). Remains Class C. | `PENDING_HUMAN_DECISION` |
| `CF-DEC-02` | `UNIT-04` implements §7.5 safety: new activations blocked (`403`), recorded pre-existing activations flagged (`existingActivationFlagged: true`), not broken. Full enforcement on existing rows stays Class C (`UNIT-07`) awaiting owner DB audit & decision. | `PENDING_HUMAN_DECISION` |
| `CF-DEC-08` & `CF-DEC-10` | Quarantine Review Owner & workflow absent; observe-only mode explicitly NOT permitted by Invocation default -> `UNIT-05` upload-outcome enforcement across `SecureEvidencePipelineService.ts` & 8+ bypass routes stays Class C `PATCH_ONLY`. | `PENDING_HUMAN_DECISION` |
| `CF-DEC-14` *(New Env/Review Delta)* | Grant commit/merge review identity (`Named Reviewer` + `Human Merger`), approve shell/CI Node 22 LTS `PATH` stabilization (outside repo), & approve merge conflict resolution on `frameworkFactoryRoutes.ts` / `frameworkMasterCatalogData.ts` / `frameworkFactoryTypes.ts`. | `PENDING_HUMAN_DECISION` |

*(All unchanged `CF-DEC-03..CF-DEC-07`, `CF-DEC-09`, `CF-DEC-11..CF-DEC-13` carry identical statuses & dependencies as Phase 0.1 `3B34C56F...`.)*
