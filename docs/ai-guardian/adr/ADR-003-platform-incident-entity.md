# ADR-003 — Platform incident entity

| Field | Value |
|---|---|
| Status | **Proposed** |
| Date | 2026-11-13 |
| Decision owner | KarthicK |
| Implements | D4 |
| Affects | Gate 5 (entity); consumed by AI Guardian from Gate 3e as a forward reference |

## Context

AI Guardian must raise incidents from policy rules, but Standing Rule 3 forbids a second incident engine. The question is whether one exists to extend.

What exists, and what each is:

| Candidate | Evidence | Why it is not an incident engine |
|---|---|---|
| `ProductionReadinessService.incidentLedger` | `server/services/ProductionReadinessService.ts:126`; seeded `INC-SEC-2026-001` at `:429` | In-memory `Map`; seeded demo data; not tenant-scoped |
| Incident UI/types | `src/types/serviceManagementTypes.ts:238`, `src/types/dpdpPlatformTypes.ts:608`, `src/types/regulatoryTypes.ts:271` | Three client-side type families; no server entity |
| Live-monitoring findings | `server/liveMonitoringRoutes.ts` `/findings…`; `server/repositories/LiveMonitoringRepository.ts` | Real and durable, with de-duplication, retest and verified closure — but findings, not incidents |
| CAPA | `CapaLifecycleEngine`, SQLite-backed | Corrective-action workflow, no incident record |
| Permissions | `server/rbac/permissions.ts:56-57` (`ciso.incident.read/manage`) | Permissions exist with nothing durable behind them |

So: no tenant-scoped, persisted security-incident entity exists. **"Not found in repository"** for a canonical incident table.

## Options

### (a) One platform incident entity extending live-monitoring findings + CAPA — **chosen**

Pros: satisfies "one incident engine"; findings already have the hard parts (tenant scoping, dedup, verified closure); CAPA already models the follow-up; other modules can adopt it later without a migration of their own.

Cons: designing a platform-scale entity is larger than AI Guardian's needs and belongs to Gate 5; until it exists AI Guardian can only hold a forward reference.

### (b) AI Guardian-only incidents

Pros: fastest; self-contained.

Cons: directly violates Standing Rule 3 and creates the fourth incident representation in the product. Rejected.

## Decision

1. Adopt **(a)**. The platform incident entity is designed and built at **Gate 5**, extending live-monitoring findings (as the detection-side record) and CAPA (as the remediation-side workflow).
2. AI Guardian does **not** own an incident lifecycle. It stores `aig_events.incident_ref` (nullable, no FK yet) and `INCIDENT_CREATED` audit entries.
3. Until the entity exists, AI Guardian may create a **finding** through the existing live-monitoring mechanism (which is durable and tenant-scoped) and must not label it an incident.
4. Humans triage and close incidents. AI may draft a summary; it never closes (Standing Rule 10).
5. Severity and thresholds are set per policy rule, and incident creation is audited with the rule id and policy version that triggered it.

## Consequences

- Positive: one lifecycle for security incidents across the product; no throwaway AI-only engine; incident evidence links to the same findings and CAPA records auditors already see.
- Negative: AI Guardian's "incidents" workspace at Gate 5 depends on a platform deliverable; a slip in Gate 5 slips the workspace.
- Neutral: `incident_ref` is intentionally a soft reference so no migration is needed when the entity lands.

## New dependencies

**None.** Reuses the existing finding and CAPA mechanisms.

## Verification

Gate 5 lifecycle tests; `07-test-plan.md` ENF-03 (drift/incident creation path).
