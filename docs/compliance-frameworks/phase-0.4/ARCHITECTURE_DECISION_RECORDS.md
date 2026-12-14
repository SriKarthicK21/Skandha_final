# SKANDA ENTERPRISE GRC — ARCHITECTURE DECISION RECORDS (`ADR-011` TO `ADR-015`)

**Document ID:** `SKD-CF-P04-015`  
**Sequence Verification:** Highest existing ADR in repository is **`ADR-010`** (`docs/skanda-transformation/adr/ADR-010-fail-closed-api-auth.md`, alongside `ADR-001..009` in `docs/ai-guardian/adr/` and `ADR-006..010` in `docs/ztna/adr/`).  
**Status of All New Records Below:** **`PROPOSED`** (pending `CF-DEC-01`..`CF-DEC-14` human sign-offs)

---

## ADR-011 — Capability-Driven Registry & Server-Derived Availability States (`PROPOSED`)
- **Context:** Static frontend catalogs previously labeled unimplemented frameworks (`HIPAA`, `PCI_DSS`, `NIST_SP_800_53`, `CIS_CONTROLS`) as `ACTIVE` with synthetic placeholder SHA-256 hashes.
- **Decision:** Elevate `AuthoritativeFrameworkRegistry.exportCapabilityManifest()` as the single backend source of truth exposed via `GET /api/v1/frameworks/capabilities` and `GET /api/v1/frameworks/:id/capability`. UI badges (`BLOCKED — LICENCE REQUIRED`, `IN DEVELOPMENT`, `PRODUCTION AVAILABLE`) derive strictly from capability flags with `AVAILABLE_FOR_PREVIEW` suppressed by default (`CF-DEC-03`).
- **Consequences:** Eliminates UI/backend claim drift; blocks unverified activations on **new tenants** while flagging pre-existing activations (`CF-DEC-02`).

## ADR-012 — Zero-Redistribution Regulatory Content Provenance & BYOL Isolation (`PROPOSED`)
- **Context:** Copyrighted frameworks (`PCI DSS v4.0.1`, `CIS Controls v8`, `ISO 27001/27701:2025/42001`) forbid bundling copyrighted prose into source code without commercial rights.
- **Decision:** Hard-block copyrighted standards at ingestion, requirement display, and AI retrieval unless `licenceStatus` reaches `LICENSE_ACQUIRED` or tenant-isolated `CUSTOMER_SUPPLIED_AUTHORIZED_SOURCE` (`BYOL`, `CF-DEC-05`). Store official SHA-256 source digests on every imported statutory artifact (`eCFR`, `NIST OSCAL 5.2.0`).
- **Consequences:** Guarantees strict IP compliance while allowing architecture/UI progress safely.

## ADR-013 — Mandatory Fail-Closed Regulated Data Screening & Isolated Quarantine (`PROPOSED`)
- **Context:** Six legacy upload/analysis endpoints bypass `RegulatedDataScreener`, risking unscreened PAN/ePHI ingestion into Evidence Vault or external LLM gateways.
- **Decision:** Require synchronous `RegulatedDataScreener` execution across every upload, OCR (`DocumentExtractionService`), bulk import, and AI context route prior to storage or inference, routing detected regulated payloads/unverified binaries into an owner-governed, encrypted, TTL-enforced Quarantine Vault (`CF-DEC-08`). Prohibit observe-only production screening.
- **Consequences:** Prevents toxic-data spills; blocks activating `UNIT-05` until Quarantine Owner and storage SLA are approved.

## ADR-014 — Centralized Cross-Programme SQL Migration Registry & SHA-256 Checksum Lock (`PROPOSED`)
- **Context:** Parallel workstreams independently selected prefixes `017` and `018`, creating collisions, while `schema_migrations` lacks SHA-256 verification.
- **Decision:** Enforce CI pre-merge execution of `scripts/checkMigrationAllocation.cjs --strict-sequence --checksum-manifest=...` verifying monotonic prefixes, duplicate stems, `-- DEPENDS_ON:` DAG order, rollback companions (`>=013`), and immutable checksums backed by `proposals/UNNUMBERED_migration_checksum_tracking.sql` (`CF-DEC-07`).
- **Consequences:** Eliminates cross-programme schema collisions and silent migration tampering.

## ADR-015 — Pinned LTS Node Runtime (`22.x / ABI 127`) & Windows-Safe Execution Discipline (`PROPOSED`)
- **Context:** Unpinned Node `v26.13.0` (`ABI 147`) fails `better-sqlite3` (`ABI 127`), while Vite 6's `fs.realpathSync.native` fails with `EPERM` inside Vitest worker pools under Windows sandboxing.
- **Decision:** Pin Node `22 LTS` via `.nvmrc` + `validateRuntimeEnv.cjs` in CI (`CF-DEC-11`), keep `package.json` `engines` untouched until platform owner approval, and support direct `node-v22.23.5 --import tsx` suite runners alongside Vitest in Linux CI.
- **Consequences:** Guarantees deterministic native SQLite behavior and zero silent test bypasses.
