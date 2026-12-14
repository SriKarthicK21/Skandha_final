# SKANDA ENTERPRISE GRC — PHASE 1 ARCHITECTURE DECISION RECORDS (`ADR-016` TO `ADR-019`)

**Document ID:** `SKD-CF-P1-003`  
**Prior Baseline:** Repository holds `ADR-001`..`ADR-010` (`ai-guardian/`, `ztna/`, `skanda-transformation/`) and Phase 0.4 `ADR-011`..`ADR-015` (`PROPOSED`).  
**Status of All Phase 1 ADRs:** **`PROPOSED`**

---

## ADR-016 — Modular Monolith Bounded Contexts & Transactional Outbox (`PROPOSED`)
- **Context:** Twelve GRC bounded contexts require strict schema isolation and reliable asynchronous reporting updates without distributed microservice operational complexity or eventual-consistency tenant races.
- **Decision:** Implement a modular monolith inside `server/services/regulatory/` where each context owns distinct `ufe_*` tables, prohibits cross-context direct SQL writes, and emits typed domain events into `ufe_domain_outbox` inside the same ACID transaction as the state mutation.
- **Consequences:** Enables zero-dependency transactional guarantees in SQLite today (`PRAGMA foreign_keys = ON`) and clean module extraction if independent scaling is ever warranted later.

## ADR-017 — Two-Level Control Model & ISO Anti-Corruption Layer (`PROPOSED`)
- **Context:** Existing ISO 27001/27701/42001 modules hold tenant data in separate structures while UCME defines global Unified Controls (`cm_*`).
- **Decision:** Separate global platform-curated Canonical Controls (UCF, read-only to tenants) from tenant-owned Organizational Controls (`Sprint 2`), allowing requirements to map to Canonical Controls and tenants to map implementations without rewriting or migrating live ISO tenant datasets. Expose ISO data solely through a read-only Anti-Corruption Adapter.
- **Consequences:** Eliminates data duplication across frameworks and preserves zero regression on ISO 27001/27701/42001 production workflows.

## ADR-018 — SQLite Database-Level Tenant Isolation via Composite `(tenant_id, id)` Keys & Triggers (`PROPOSED`)
- **Context:** Production SQLite runtime (`SqliteManager.ts`) lacks PostgreSQL Row-Level Security (`FORCE ROW LEVEL SECURITY`, `ADR-001` pending). Application-only `WHERE tenant_id = ?` filters fail catastrophically if one query omits the predicate.
- **Decision:** Every tenant-owned table requires `tenant_id TEXT NOT NULL CHECK (length(trim(tenant_id)) > 0)`, declares `PRIMARY KEY (tenant_id, id)` or `UNIQUE (tenant_id, id)`, enforces composite `FOREIGN KEY (tenant_id, parent_id)` relationships, and installs `BEFORE INSERT`/`BEFORE UPDATE` SQLite triggers rejecting cross-tenant links and tenant reassignment (`RAISE(ABORT, 'CROSS_TENANT_REFERENCE_BLOCKED')`).
- **Consequences:** Cross-tenant association bugs fail inside SQLite itself (`phase-1-sprint-1-foundation.test.ts` verified).

## ADR-019 — Version-Bound CQRS Read Models & Tamper-Evident History Triggers (`PROPOSED`)
- **Context:** Historical assessments, requirements, and release approvals must remain intact when regulatory editions evolve (`DPDP Rules 2025`, `ISO 27701:2025`, `NIST SP 800-53 r5.2.0`), and reporting queries must avoid N+1 scans.
- **Decision:** Freeze published `ufe_framework_versions`, `ufe_requirement_history`, `ufe_domain_outbox` payloads, and `ufe_audit_log` rows via append-only triggers (described strictly as **tamper-evident**, never absolute immutability). Serve reporting queries via single-query indexed CQRS read paths (`queryCount = 1`).
- **Consequences:** Prevents historical compliance posture rewrite upon new framework releases and enforces auditable lineage.
