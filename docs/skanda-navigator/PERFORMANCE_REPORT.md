# SKANDA NAVIGATOR: PERFORMANCE BUDGETS & BENCHMARK SPECIFICATION
## Latency Budgets, Database Pragmas, Cache Isolation & Synthetic Load Strategy — Phase NAV-0

---

### 1. Performance Philosophy & Production Budgets

Navigator operates as an interactive overlay and guided workspace. Any latency introduced directly degrades user experience. In accordance with Section 10 of the Directive, explicit $p95$ and $p99$ latency budgets are established across all core Navigator operations:

| Operation Category | Specific Endpoint / Operation | Target $p50$ | Target $p95$ Budget | Target $p99$ Ceiling | Performance Invariant |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Contextual Guidance** | `GET /api/v1/navigator/guidance` | $\le 20\text{ms}$ | **$\le 50\text{ms}$** | $\le 100\text{ms}$ | Must load before drawer slide-in animation completes. |
| **Tour Definitions** | `GET /api/v1/navigator/tours/:code` | $\le 25\text{ms}$ | **$\le 60\text{ms}$** | $\le 120\text{ms}$ | Tour steps pre-cached on route transition. |
| **Tour Progress Write** | `POST /api/v1/navigator/tours/:code/progress`| $\le 30\text{ms}$ | **$\le 80\text{ms}$** | $\le 150\text{ms}$ | Asynchronous write-behind with local optimistic state. |
| **Next Best Action** | `GET /api/v1/navigator/recommendations` | $\le 50\text{ms}$ | **$\le 120\text{ms}$** | $\le 200\text{ms}$ | Computed asynchronously via outbox events; read from index. |
| **User Preferences** | `GET /api/v1/navigator/preferences` | $\le 10\text{ms}$ | **$\le 30\text{ms}$** | $\le 60\text{ms}$ | Hydrated during session bootstrap. |
| **Dashboard Summary** | `GET /api/v1/navigator/dashboard` | $\le 60\text{ms}$ | **$\le 150\text{ms}$** | $\le 250\text{ms}$ | Four-Fact metrics aggregated via indexed views. |

---

### 2. Database Pragmas & Query Optimization (SQLite)

In desktop and CI environments running SQLite 3.49.2:
- `PRAGMA journal_mode = WAL;` (Enables concurrent non-blocking reads during background recommendation writes).
- `PRAGMA synchronous = NORMAL;` (Ensures durability while eliminating disk flush bottlenecks).
- `PRAGMA foreign_keys = ON;` (Guarantees referential integrity cascades).
- `PRAGMA busy_timeout = 5000;` (Prevents transient SQLITE_BUSY locking errors under concurrent test execution).
- `PRAGMA temp_store = MEMORY;` (Accelerates temp tables during recommendation sorting).

---

### 3. Caching & Memory Management

- **Global Guidance Caching:** Approved global guidance definitions are cached in-memory by compound key:
  `nav:global:guide:{guidance_code}:v{content_version}`
  - Zero cross-tenant data leakage risk because content is global master data.
  - TTL: 24 hours with event-driven invalidation on new publication.
- **Tenant Data Partitioning:** Recommendations and progress are cached strictly under tenant-prefixed keys:
  `nav:tenant:{tenant_id}:rec:active`
  - Automatic invalidation when an outbox domain event is received for that tenant.

---

### 4. Synthetic Benchmark Protocol (Phase NAV-7 Certification)

To certify production readiness before Phase NAV-7 completion:
- **Synthetic Test Corpus:** 10 tenants, each with 50 users, 250 unified controls, 1,200 roadmap tasks, and 45 active recommendations.
- **Measurement Harness:** Seeded file-backed SQLite database executed via Node 22 on standard runner hardware.
- **Reporting:** Reports cold-start vs warm-start latencies, memory heap delta, and p50/p95/p99 percentiles across 1,000 iterations.
