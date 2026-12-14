# SKANDA NAVIGATOR: ENTITY REUSE MATRIX
## Capability Mapping, Single-Owner Assignments & Reuse Tests — Phase NAV-0

---

### 1. Architectural Directive: Reuse Before Extension, Extension Before New

In accordance with Section 5 (Rule 1) of the Navigator Directive:
- **Zero Parallel Subsystems:** Navigator must not create parallel task, roadmap, evidence, recommendation, AI, feature flag, audit, or notification systems.
- **The Reuse Test:** A new entity is permitted **only** when no existing platform entity can represent the concept without violating single-responsibility principles or creating polymorphic antipatterns.
- **Single Source of Truth:** Every business capability is assigned to exactly one owning module.

---

### 2. Entity Reuse & Capability Assignment Matrix

| # | Navigator Capability | Existing Platform Module | Existing Entities & Tables | Architectural Decision | Target Implementation & Owner | Reuse Justification & Safeguards |
| :-: | :--- | :--- | :--- | :---: | :--- | :--- |
| **1** | **User Profile & Demographics** | Tenant / Auth | `organizations`, `tenants`, `AuthSessionService` | **DIRECT REUSE** | `organizations`, `tenants` (Auth Module) | Reuses organization profile data. Zero duplicate tenant profile tables. |
| **2** | **User Experience Mode & Preferences** | None (Net-New) | None | **NET-NEW (MIG 019)** | `navigator_user_preferences` (Navigator) | User-level presentation mode (`GUIDED`, `PROFESSIONAL`, `CONSULTANT`), theme, and guidance density. Passed reuse test. |
| **3** | **Product Tour Definitions** | None (Net-New) | None | **NET-NEW (MIG 019)** | `navigator_tour_definitions`, `navigator_tour_steps` (Navigator) | Global governed content defining tour steps, semantic target IDs, and route triggers. |
| **4** | **Product Tour User Progress** | None (Net-New) | None | **NET-NEW (MIG 019)** | `navigator_tour_progress` (Navigator) | Tenant-isolated user progress tracking completed tour steps and versions. Passed reuse test. |
| **5** | **Roadmap Container & Versioning** | UCME Phase 1 | `cm_implementation_roadmaps` (Migration 018) | **DIRECT REUSE** | `cm_implementation_roadmaps` (UCME Module) | Navigator consumes UCME-1E roadmap versions. Rejects proposed `navigator_roadmaps` table. |
| **6** | **Roadmap Phases & Navigation Groups** | None (Net-New Content) | None | **NET-NEW (MIG 019)** | `navigator_framework_workflow_definitions` (Navigator) | Versioned, governed navigation groupings linking framework activities to real Skanda routes. |
| **7** | **Implementation Tasks** | UCME Phase 1 | `cm_implementation_tasks` (Migration 018) | **DIRECT REUSE** | `cm_implementation_tasks` (UCME Module) | Navigator displays UCME-1E tasks in guided workspace. Rejects proposed `navigator_roadmap_tasks`. |
| **8** | **Task Progress & Lifecycle State** | UCME Phase 1 | `cm_implementation_tasks.status` | **DIRECT REUSE** | `cm_implementation_tasks` (UCME Module) | State transitions (`NOT_STARTED` to `COMPLETED`) managed strictly by UCME-1E. Rejects `navigator_task_progress`. |
| **9** | **Contextual Guidance Content** | None (Net-New) | None | **NET-NEW (MIG 019)** | `navigator_guidance_definitions`, `navigator_content_versions` (Navigator) | Governed global content providing "What is this", "Why it matters", and step-by-step guidance. |
| **10**| **Regulatory Explanations & Glossary** | UCME / Platform | `src/data/regulatoryGlossaryData.ts` | **DIRECT REUSE & EXTEND** | `navigator_guidance_definitions` (Navigator) | Ingests existing regulatory glossary into governed guidance content with Four-Eyes review. |
| **11**| **Next Best Action Recommendations** | None (Server Engine) | `src/services/grc/NextBestActionEngine.ts` (Mock) | **NET-NEW (MIG 019)** | `navigator_recommendations` (Navigator Engine) | Existing frontend engine is in-memory mock. Replaced with server-persisted deterministic engine. |
| **12**| **Audit Evidence Intake & Vault** | Evidence Hub / WORM | `evidence`, `WormIntegrityLedger` | **DIRECT REUSE** | `evidence` (Evidence Module) | Guided task workspace uploads evidence directly through `evidence` service. Zero duplicate storage. |
| **13**| **Task-to-Evidence Association** | UCME Phase 1 | `cm_task_evidence_links` (Migration 018) | **DIRECT REUSE** | `cm_task_evidence_links` (UCME Module) | Links evidence to tasks with 365-day expiry and reviewer sign-off. |
| **14**| **Feature Flags & Kill-Switches** | ZTNA Module | `ztna_feature_flags` | **DIRECT REUSE & EXTEND** | `ztna_feature_flags` (Platform Infrastructure) | Stores `navigator.*` flag hierarchy in existing database table with server-side middleware enforcement. |
| **15**| **Audit Logging & Chaining** | Audit Ledger | `platform_audit_ledger`, `audit_logs` | **DIRECT REUSE** | `platform_audit_ledger` (Audit Infrastructure) | Cryptographic SHA-256 hash chaining for all Navigator events (mode changes, dismissals, publication). |
| **16**| **Event Distribution & DLQ** | Event Broker | `OutboxBrokerService`, `EnterpriseAuditService` | **DIRECT REUSE** | `OutboxBrokerService` (Platform Infrastructure) | Consumes domain events (policy approval, risk change) through existing transactional outbox broker. |
| **17**| **AI Gateway & Copilot** | Intelligence Module | `server/services/ai/gateway/AIGateway.ts` | **DIRECT REUSE** | `AIGateway.ts` (Intelligence Module) | Strict Mode P routing. Rejects any duplicate or direct AI provider integration. |
| **18**| **Client Delegation & Grants** | None (Platform Gap) | None | **DEFERRED (NAV-C)** | `navigator_consultant_grants` (NAV-C Gate) | Cross-tenant consultant grants deferred to NAV-C pending platform multi-tenant membership model. |

---

### 3. Summary of Proposed Net-New Entities in Migration 019

Based on the rigorous application of the Reuse Test, exactly **6 net-new relational entities** are proposed for Navigator:
1. `navigator_user_preferences` (Tenant-scoped user display mode and guidance preferences)
2. `navigator_tour_definitions` (Global governed tour definitions and semantic targets)
3. `navigator_tour_steps` (Global governed sequential steps per tour)
4. `navigator_tour_progress` (Tenant-scoped per-user tour step completion state)
5. `navigator_guidance_definitions` (Global governed contextual explanations and workflow guidance)
6. `navigator_recommendations` (Tenant-scoped deterministic next-best-action instances)

All proposed roadmap, task, evidence, audit, and AI entities from the initial brief were **successfully rejected in favor of direct reuse of existing platform foundations**.
