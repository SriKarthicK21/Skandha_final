# LIRA — Phase Status Register

| Field | Value |
|---|---|
| Programme | SKANDA Legal & Regulatory Governance Intelligence (LIRA) |
| Register owner | Chief Enterprise Software Architect (agent) |
| Decision authority | KarthicK |
| Change rule | One row per phase; status changed only with evidence in `IMPLEMENTATION_LOG.md` |
| Last updated | 2026-11-17 (LIRA-0) |

## 1. Phase table

| Phase | Name | Status | Gate result | Commit range / tag | Evidence of record |
|---|---|---|---|---|---|
| LIRA-0 | Discovery and architecture (read-only) | **Implementation complete — awaiting your decision review** | Gate held: Decision Request Pack issued; no product code written | `docs/lira` commit tagged `lira-0` on branch `ai-guardian/gate-3b` | `LIRA_0_PHASE_REPORT.md`, `LIRA_CURRENT_STATE_ASSESSMENT.md`, `DECISION_REQUEST_PACK.md` |
| LIRA-1 | Foundational governance (source registry, library + versioning, commencement, obligation registry, review/approval core) | **Not started** | — | — | `LIRA_IMPLEMENTATION_ROADMAP.md` §3 |
| LIRA-2 | Applicability and legal risk | **Not started** | — | — | Roadmap §4 |
| LIRA-3 | Legal Copilot | **Not started** | — | — | Roadmap §5 |
| LIRA-4 | Document intelligence | **Not started** | — | — | Roadmap §6 |
| LIRA-5 | Continuous regulatory intelligence | **Not started** | — | — | Roadmap §7 |
| LIRA-6 | Cross-framework and DPDP integration | **Not started** | — | — | Roadmap §8 |
| LIRA-7 | Enterprise hardening | **Not started** | — | — | Roadmap §9 |

Status vocabulary (fixed): `Not started` · `In progress` · `Implementation complete — awaiting review` · `Gate passed` · `Blocked by external dependency` · `LIRA phase not complete`.

## 2. Platform prerequisites that gate LIRA (see `PREREQUISITE_GATE_STATUS.md`)

| ID | Prerequisite | Status | Blocks |
|---|---|---|---|
| PG-1 | PostgreSQL row-level security enforced for LIRA tables with a **non-owner runtime role** | **Not implemented** (mechanism exists; no split role; no activated policy) | Any real tenant legal data; DB-level isolation acceptance |
| PG-2 | Trusted actor identity (server-resolved human/system/AI actor, step-up for approvals) | **Partially implemented** (token identity yes; actor type, step-up, MFA no) | Approval records, SoD evidence, "attributable approval" claim |
| PG-3 | Canonical tenant identifiers (token code → `tenants.id` UUID) | **Not implemented** | RLS policies; cross-store joins |
| PG-4 | Managed encryption keys (KMS/HSM) for document and conversation encryption | **Blocked by external dependency** (platform decision D9/O-3 unresolved) | Privileged/confidential document custody, crypto-erase |
| PG-5 | Tamper-evident audit for LIRA records | **Partially implemented** (hash chain + UPDATE/DELETE triggers on SQLite ledger; no anchoring; TRUNCATE uncovered) | Audit claims beyond "append-only by application design" |
| PG-6 | Governed mapping lifecycle (A-6: approval, SoD, effective-mapping view) | **Not implemented** (legacy write path still live) | Any LIRA obligation→control **write**; read-only until closed |

## 3. Gate discipline

- A phase is only `Gate passed` when its acceptance criteria have executed evidence, the tagged commit exists, and the three state files are updated.
- No phase starts before the previous phase's report has been reviewed.
- LIRA-0 changed documentation only. Product code, schema, migrations, configuration and data are untouched.
