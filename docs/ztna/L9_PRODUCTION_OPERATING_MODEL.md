# L9 Production Operating Model (Workstream H)

**Status:** an assessment from repository evidence. Infrastructure items are NOT_VERIFIABLE (no staging or production environment exists). No migration away from SQLite and no service adoption are proposed for appearance.

**Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.

## 1. Lifecycles (from code)

| Lifecycle | Current | Required for production |
|:--|:--|:--|
| Application start | Platform runner DDL and seed at start. ZTNA schema is lazy (P0) and jobs start at module load (guard patch: both opt-in). | A controlled migration job **before** start. The application verifies schema and refuses to start if it is absent (the guard's VERIFY_ONLY gives this per ZTNA operation; a start-up check is proposed). |
| Database | One SQLite file per instance, WAL, single connection per process | Engine decision (ZDR-06). If SQLite stays: single writer host, backup through the online backup API, `integrity_check` after restore. |
| Workers | In-process `setInterval`, `running` flag per process; the atomic ledger path prevents duplicate audit writes across processes (SQLite, single host) | One designated job instance (`SKANDA_ZTNA_JOBS=on` on exactly one); lease table proposed (migration) |
| Job recovery | Transient lock errors leave work PENDING; FAILED is terminal (dead letter) | Lease plus backoff (proposal in `ledger-concurrency-remediation.md` §6) |
| Ledger integrity | Hash chain, append-only triggers, `verifyAuditChainIntegrity()` | Scheduled verification with an alert (rule in `observability-and-monitoring.md`) |
| Error handling | ZTNA error envelope; 503 on persistence or schema unavailability | — |
| Rate limiting | Module-local, per process (not shared across instances) | A shared limiter if multi-instance (needs infrastructure; not proposed without workload evidence) |
| Tenant operational isolation | Tenant-scoped queries; one shared database | Per-tenant backup and restore is not possible in a shared SQLite file; record as a limitation |

## 2. Azure services (assessment on paper; nothing adopted)

| Service | Requirement from evidence | Migration implication |
|:--|:--|:--|
| Azure Key Vault | JWT key ring with `kid` and rotation (ASA-02 remediation); webhook secrets; NDA secret | Requires a platform-authentication change (change request). Secrets loaded at start through managed identity. |
| Azure Monitor / Application Insights | No metrics facility or structured logger today; correlation IDs exist on Item 7 routes | Needs a logging and metrics adapter (dependency approval); event schema in `observability-and-monitoring.md` §2 |
| Microsoft Sentinel | Alert rules defined as a design (10 rules) | Requires log shipping; identity-level alerts process personal data, so the retention decision (ZDR-03) comes first |
| Azure Database for PostgreSQL | ADR-001 (AI Guardian, Proposed) chooses PostgreSQL for AI Guardian. ZTNA is SQLite-only. | Moving ZTNA would require re-implementing the atomic ledger path (transaction-scoped check-insert-append or a unique key), the guard and the migrations. **Not recommended without the engine decision and workload evidence.** |

## 3. Backup and disaster recovery

- No documented procedure was found for `data/skanda.sqlite`.
- **Proposal:** a nightly online backup, integrity verification, off-host copy, restore drill, RPO and RTO set by the owner.
- **NOT_VERIFIABLE:** encryption at rest and in transit, backup, disaster recovery.
