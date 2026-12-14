# SKANDA Transformation — Iteration 2: Remediation Plan

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-16 |
| Inputs | `00-iteration-0-system-map-and-baseline.md`, `01-iteration-1-findings-register.md` |
| Ordering rule | P0 before P1 before AI Guardian foundation before guided journey before UX before P2/P3 |
| Approval rule | Routine, reversible code fixes proceed; architectural, schema-destructive, infrastructure or paid-service items stop for written approval |

---

## 1. What was already done (cycle 1, approved-by-default)

| Finding | Change | Reversible by |
|---|---|---|
| P0-01 | Fail-closed API gate (`server/lib/apiAuthPolicy.ts`) | Deleting the module and restoring the three-line `enforceAuth` expression; behaviour returns to fail-open |
| P0-02 | Token-only tenant in 10 routers | Per-router revert; no schema or data touched |
| P0-03 | Process-global active tenant removed | Same file revert; nothing persisted |
| P0-04 | Cross-tenant blob overwrite refused with 409 | Removing the ownership check block in `server.ts` |

No schema, migration, dependency or infrastructure change was made in cycle 1.

---

## 2. Sequencing and effort

Effort is engineering days for one senior engineer with the existing test harness; it excludes review and owner decision latency.

### Wave A — close the remaining tenant-boundary work (P0/P1, ≈6–8 d)

| # | Work | Findings | Effort | Approval | Notes |
|---|---|---|---|---|---|
| A1 | Per-router 401/403 HTTP assertions for onboarding, discovery, policy-governance, implementation, cross-framework, phase-12 | P0-02 (remaining 6) | 1 d | none | Same pattern as `tests/tenant-isolation/api-auth-policy.test.ts`; no code change expected |
| A2 | Cross-tenant organisation refusal test with a real second-tenant organisation | P0-03 | 0.5 d | none | Requires a test fixture tenant with one organisation; write to a temp data dir, not `data/` |
| A3 | Decide and design the tenancy model: PostgreSQL + RLS as designed (D1) vs partitioned files | P0-05, Q-2 | 2 d design | **owner decision** | Blocks A4 |
| A4 | Implement per-tenant storage; migrate existing JSON/SQLite data; dual-write cutover | P0-05 | 5–8 d | **approval required** (schema + data migration) | Rollback: keep the blob read-only snapshot for 30 days, feature-flag the read path |
| A5 | Split the persistence blob API into per-tenant snapshots or retire it in favour of the repository API | P0-04 residual | 2 d | **approval required** (API contract) | Versions the API (`/api/v2/persistence`) |

### Wave B — make quality a gate (P1, ≈4–6 d)

| # | Work | Findings | Effort | Approval |
|---|---|---|---|---|
| B1 | Fix the 146 type errors: `PolicyDocxGenerator` (64), `MySqlGrcRepository` (43), then the 22 one-line defects | P1-04 | 3–4 d | none |
| B2 | Add CI (GitHub Actions or equivalent) running `tsc`, `npm test`, `npm run build`, `npm audit --omit=dev` | P1-05 | 1 d | none (repo-local file) |
| B3 | Add coverage measurement and a threshold for new code (80%) | P2-03 | 0.5 d | none |
| B4 | Add Playwright + axe smoke suite for five core journeys | P2-03 | 2 d | none (dev dependency) |

### Wave C — AI Guardian foundation, truthful by construction (the differentiator, ≈15–20 d)

This is the mandate's centre of gravity. It must be built on the telemetry truth model **first**, so that no number can exist without an evidence class.

| # | Work | Effort | Approval |
|---|---|---|---|
| C1 | Tenancy + schema for `aig_*` tables (14 tables per `docs/ai-guardian/05-data-model.md`), RLS on PostgreSQL, SQLite parity for tests | 4 d | **approval required** (schema) |
| C2 | Connector framework + 2 connectors that can be tested without new paid services: (a) SKANDA's own AI gateway (Observed, content-metadata only), (b) inbound signed webhook/SIEM push (Observed) | 4 d | none for gateway; webhook already exists |
| C3 | Detection engine: deterministic + checksum + entropy layers with per-detector labelled corpus and measured precision/recall; credential redaction before persistence | 4 d | none |
| C4 | Pipeline: ingest → normalise → classify → score → policy → incident → audit, idempotent, dead-letter, replay | 3 d | none |
| C5 | Coverage panel and incident/investigation UI that renders "No telemetry source connected" / "Telemetry stale since …" | 3 d | none |
| C6 | Enterprise AI-platform connectors (OpenAI/Anthropic/Azure audit APIs, CASB, DNS, EDR, Purview) | per connector | **Blocked by external integration** — requires customer-side credentials/tenant and, for Purview, a Microsoft tenant; each needs its own approval |

Hard rules carried from the mandate into the implementation:
- No "Blocked" state without an enforcement-integration confirmation; otherwise "Detect only" / "Block requested".
- No real-time claim without a live source; ingestion mode labelled (streaming / polled / batch) with latency.
- AI Guardian never implies ISO 42001 compliance; per-control coverage shows Automated evidence / Manual / Not covered.

### Wave D — guided journey and entitlements (≈10–12 d)

| # | Work | Findings | Effort |
|---|---|---|---|
| D1 | Framework-and-subscription-aware module registry; nav/workflow/report gating; four customer profiles as fixtures and tests | P1-07 | 5 d |
| D2 | 13-step stateful resumable journey with persisted progress | P1-07 | 4 d |
| D3 | Next-best-action engine driven by real state (overdue evidence, unassigned controls, unreviewed risks) | P1-07 | 2 d |

### Wave E — truthfulness of existing surfaces (≈4 d)

| # | Work | Findings |
|---|---|---|
| E1 | Replace the hard-coded drill-down/lineage records with real queries, or remove the screen until data exists | P1-02 |
| E2 | Mark seed/demo records with a `sample` flag and label them in the UI; decide the demo tenant's fate | P1-03, Q-1 |
| E3 | Fix the 500 on malformed webhook bodies; return 400 with a correlation ID | P2-01 |

### Wave F — UX, performance, operability (after A–E)

| # | Work | Findings |
|---|---|---|
| F1 | Route-level splitting for `ComplianceWorkspace` (3.1 MB) and `index` (2.3 MB); measure TTI before/after | P1-06, P3-01 |
| F2 | axe scan per screen, light and dark, with fixes | P2-06 |
| F3 | Structured logs with correlation IDs, metrics, SLOs, runbooks, backup/restore verification | P2-04 |
| F4 | Dependency advisory remediation (upgrade `electron`/`electron-builder`/`vitest` majors, or document accepted risk) | P2-02 |
| F5 | Split `server.ts` (7,351 lines) into routers/services | P3-02 |

---

## 3. Decisions required from the owner

| ID | Decision | Recommendation | Blast radius | Rollback |
|---|---|---|---|---|
| R-1 | **Tenancy model** (P0-05): PostgreSQL + RLS per D1, or per-tenant file partitioning | PostgreSQL + RLS, as already designed. It is the only option that gives a database-level control, and the transaction/RLS mechanism already exists and is tested | Every repository and module; a data migration | Keep dual-write for one release; the blob remains a read-only fallback |
| R-2 | Restore or discard the 11 deleted tracked files (Q-1) | Restore `README.md`, `LICENSE.txt`, `electron-builder.json`, `bun.lock`; discard the two oddly-named PDFs if they are duplicates | Packaging; repository hygiene | Files are recoverable from git |
| R-3 | Which KMS provider (O-3, blocking AI Guardian evidence encryption) | Decide before Wave C1 lands; the `IKmsProvider` seam means the choice is reversible | AI Guardian key custody only | Provider interface unchanged |
| R-4 | Whether the recorded AI Guardian gate plan (3e–5) is superseded by this mandate | Adopt Waves C1–C6 as the plan of record; they implement the same gates with the mandate's truth model added | Documentation/sequencing only | — |
| R-5 | Demo tenant policy (P1-03): keep as labelled demo, or remove | Keep, explicitly labelled `sample`, and exclude from every scored metric | UI + one data flag | Flag is additive |

---

## 4. What is blocked externally (not by us)

| Item | Blocker |
|---|---|
| Enterprise AI-platform / CASB / EDR / DNS / Purview connectors | Customer tenant credentials, per-connector agreements, and for Purview a Microsoft 365 tenant. Each is "Blocked by external integration" until supplied. |
| Live PostgreSQL RLS proof (prior O-21) | A reachable PostgreSQL DSN; port 5432 answers but rejects both documented credentials (`28P01`) and SSL |
| Real-time claims for AI Guardian | Requires C2 + C6 to be live; until then the product must state polling/coverage limits |
| DAST against staging | No staging environment exists |

---

## 5. Definition of done for the readiness score to move

| Criterion (max) | Now | Wave A | Wave B | Wave C | Wave D | Wave E | Wave F |
|---|---|---|---|---|---|---|---|
| Security & tenant isolation (20) | 9 | 14 | 15 | 15 | 15 | 15 | 16 |
| Functional completeness (20) | 7 | 7 | 7 | 11 | 15 | 16 | 17 |
| AI Guardian truthfulness & detection (15) | 2 | 2 | 2 | 10 | 10 | 10 | 10 |
| Test coverage & quality (15) | 4 | 6 | 10 | 12 | 13 | 13 | 13 |
| Data integrity & migration safety (10) | 3 | 5 | 5 | 7 | 7 | 8 | 8 |
| Performance & reliability (10) | 3 | 3 | 3 | 4 | 4 | 4 | 7 |
| UX & accessibility (5) | 2 | 2 | 2 | 3 | 3 | 3 | 4 |
| Operability & docs (5) | 2 | 2 | 3 | 3 | 3 | 3 | 4 |
| **Total** | **32** | 41 | 47 | 65 | 70 | 72 | 79 |

Wave A removes the last open P0, which lifts the hard-gate cap of 60; the score does not cross 60 until Wave C completes, and "production-ready" additionally requires Wave F.
