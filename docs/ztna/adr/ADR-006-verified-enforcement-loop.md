# ADR-006 — Verified enforcement loop

- **Status:** Accepted (implemented provider-agnostically; no real provider yet)
- **Date:** 2026-11-12
- **Context:** Previous code marked sessions `REVOKED` when a command was merely sent, or when a simulated adapter returned "confirmed". Non-negotiable rule 2 forbids presenting pending or simulated decisions as enforced.

## Decision

All Policy Administrator → PEP commands go through `server/services/ztna/ZtnaEnforcementService.ts`.

```
decision ─► ENFORCEMENT_REQUESTED (persisted, audited, session state unchanged)
            │
            ├─ no adapter / capability off / no configured connection ─► ENFORCEMENT_UNSUPPORTED
            ├─ provider call throws or exceeds timeout (default 10 s)   ─► ENFORCEMENT_FAILED
            ├─ provider returns CONFIRMED                               ─► ENFORCEMENT_CONFIRMED (PROVIDER_SYNCHRONOUS)
            └─ provider accepted, not confirmed ─► follow-up read (confirmSessionRevocation)
                    ├─ CONFIRMED                 ─► ENFORCEMENT_CONFIRMED (FOLLOW_UP_READ)
                    └─ not yet                   ─► stays REQUESTED → reconciliation job
                                                     └─ older than confirmation window (5 min) ─► ENFORCEMENT_FAILED + HIGH drift finding
```

- Session state (`TERMINATED`, `REVOKED`, `RESTRICTED`, `STEP_UP_REQUIRED`) is written **only** on `ENFORCEMENT_CONFIRMED`.
- Every action is a row in `ztna_enforcement_actions` with `eventReceivedAt`, `decidedAt`, `requestedAt`, `providerAcknowledgedAt`, `confirmedAt` (feeds the SLO report).
- Reconciliation (`reconcile`, scheduled every 60 s for ZTNA-enabled tenants, also `POST /enforcement/reconcile`) re-reads pending actions and, where the provider supports session visibility, raises `REVOKED_IN_SKANDA_ACTIVE_AT_PROVIDER` (CRITICAL) drift findings.
- Only `REVOKE_SESSION`, `TERMINATE_SESSION` and `DEPROVISION_JIT_ACCESS` map to an adapter contract today; `RESTRICT_SESSION`, `REQUIRE_REAUTHENTICATION`, `QUARANTINE_DEVICE` are recorded as `ENFORCEMENT_UNSUPPORTED` until a documented provider operation exists.

## Consequences

- With the shipped adapters (all `NOT_IMPLEMENTED`), every enforcement is `ENFORCEMENT_UNSUPPORTED` and sessions stay `ACTIVE`. This is the truthful state until P0 item 3.
- The loop is proven with a test double (`tests/ztna/helpers.ts › FakeProviderAdapter`) covering confirm, accept-then-confirm, never-confirm, timeout and error.
