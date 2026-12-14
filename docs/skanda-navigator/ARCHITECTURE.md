# SKANDA NAVIGATOR: ENTERPRISE ARCHITECTURE SPECIFICATION
## Clean Architecture Blueprint, Guidance Layer Principles & Boundary Definitions — Phase NAV-0

---

### 1. Architectural Philosophy & Core Product Principles

SKANDA Navigator is an intelligent guidance, user journey, and contextual assistance layer designed to sit atop Skanda’s core GRC platform. It provides role-aware walkthroughs, contextual explanations, guided task workspaces, and deterministic next-best-action recommendations.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        SKANDA NAVIGATOR LAYER                          │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────────┐  │
│  │ Product Tour     │  │ Contextual       │  │ Next Best Action     │  │
│  │ Engine (NAV-2)   │  │ Guidance (NAV-4) │  │ Engine (NAV-5)       │  │
│  └────────┬─────────┘  └────────┬─────────┘  └──────────┬───────────┘  │
│           │                     │                       │              │
│  ┌────────▼─────────────────────▼───────────────────────▼───────────┐  │
│  │ Guided Task Workspace & Presentation Coordinator (NAV-3)          │  │
│  └──────────────────────────────┬───────────────────────────────────┘  │
└─────────────────────────────────┼──────────────────────────────────────┘
                                  │ (Delegates & Writes Through)
┌─────────────────────────────────▼──────────────────────────────────────┐
│                    EXISTING SKANDA DOMAIN SERVICES                     │
│  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐  ┌─────────┐  │
│  │ UCME-1E       │  │ Risk & Asset  │  │ Evidence &    │  │ Policy  │  │
│  │ Roadmap/Tasks │  │ Engines       │  │ WORM Hub      │  │ Registry│  │
│  └───────────────┘  └───────────────┘  └───────────────┘  └─────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

#### Non-Negotiable Product Principles (Testable Invariants)
1. **Zero Compliance Data Ownership:** Navigator never stores, modifies, or duplicates core compliance records (risks, controls, evidence, policies, framework mappings). All mutations write directly through the owning module’s domain service under that module’s validation, authorization, and Segregation of Duties (SoD) triggers.
2. **Zero False Compliance Claims:** Navigator never declares an organization "compliant," "audit-ready," or "certified," and never equates task completion with statutory compliance.
3. **Strict Visibility Boundary:** Personalization and recommendations use strictly what the authenticated caller is permitted to see via `PolicyRegistry.ts`. Navigator never reveals data across tenant boundaries or to unauthorized roles.
4. **No Autonomous Decision-Making:** No approval, risk acceptance, applicability determination, framework adoption, or audit sign-off is ever executed autonomously by Navigator or its AI assistant.
5. **Presentation-Only Experience Modes:** Experience mode (Guided, Professional, Consultant) is a display preference. It never elevates, reduces, or alters security permissions.
6. **Governed Content Provenance:** Every statement explaining a regulatory framework or requirement comes from approved, human-reviewed, version-pinned guidance content adhering strictly to copyright licensing (`IDENTIFIERS_ONLY` / `PARAPHRASE_ONLY`).

---

### 2. Clean Architecture Layering

```
                     ┌────────────────────────────────┐
                     │          Presentation          │
                     │  (React 18 / Tailwind / UI)    │
                     └───────────────┬────────────────┘
                                     │ DTOs / Events
                     ┌───────────────▼────────────────┐
                     │          Application           │
                     │  (NavigatorCoordinator,        │
                     │   TourService, GuidanceService,│
                     │   NextBestActionService)       │
                     └───────────────┬────────────────┘
                                     │ Domain Interfaces
                     ┌───────────────▼────────────────┐
                     │             Domain             │
                     │  (Aggregates, State Machines,  │
                     │   Ranking Rules, Value Objects)│
                     └───────────────┬────────────────┘
                                     │ Repositories / Adapters
                     ┌───────────────▼────────────────┐
                     │         Infrastructure         │
                     │  (SQLite/Postgres Repositories,│
                     │   OutboxBroker, AIGatewaySeam) │
                     └────────────────────────────────┘
```

#### 2.1 Presentation Layer
- **Components:** `NavigatorGuidanceDrawer`, `ProductTourOverlay`, `GuidedTaskWorkspace`, `NextBestActionBanner`, `ExperienceModeSelector`.
- **UI Architecture:** Built entirely upon Skanda's existing `src/components/ui/premium/` design system components (`PremiumButton`, `PremiumDrawer`, `PremiumModal`, `PremiumKpi`, etc.). Parity across Light and Dark themes.
- **Client Cache Rules:** `localStorage` is treated strictly as an untrusted, disposable presentation cache (e.g. collapsed sidebars). All tour progress, resume pointers, and user preferences are persisted server-side.

#### 2.2 Application Layer
- **`NavigatorCoordinatorService`:** Resolves user context, active experience mode, server-side feature flags, and active tours.
- **`ProductTourService`:** Evaluates tour eligibility based on caller roles, permissions, and tenant entitlements. Persists step completion and tour versions.
- **`ContextualGuidanceService`:** Retrieves sanitized, version-pinned explanations for the active workflow route, role, and adopted frameworks.
- **`NextBestActionService`:** Deterministically evaluates persisted entity state across modules (risks, tasks, evidence, findings) and outputs prioritized, deduplicated recommendations.

#### 2.3 Domain Layer
- **Aggregates:** `UserPreferenceAggregate`, `TourProgressAggregate`, `RecommendationAggregate`, `GuidanceAggregate`.
- **State Machines:**
  - *Recommendation Lifecycle:* `ACTIVE` $\to$ `POSTPONED` / `DISMISSED` / `COMPLETED` / `EXPIRED` $\to$ `REOPENED`.
  - *Tour Progress Lifecycle:* `NOT_STARTED` $\to$ `IN_PROGRESS` $\to$ `COMPLETED` / `SKIPPED`.
  - *Guidance Content Lifecycle:* `DRAFT` $\to$ `IN_REVIEW` $\to$ `APPROVED` $\to$ `PUBLISHED` $\to$ `SUPERSEDED` / `RETIRED`.
- **Invariants:**
  - An author of a guidance or tour definition **cannot approve their own submission** (Four-Eyes principle).
  - Dismissing a recommendation hides only the presentation card; the underlying gap remains active in the source module and in Navigator's blocker view.

#### 2.4 Infrastructure Layer
- **Persistence:** Dual-stack persistence model (parameterized query rewrite in SQLite; Row-Level Security in PostgreSQL).
- **Event Outbox:** Consumes domain events emitted by core modules via `OutboxBrokerService.ts`.
- **AI Gateway Seam:** All AI interactions route exclusively through `server/services/ai/gateway/AIGateway.ts`. In Mode P, the adapter returns an explicit unavailable state.

---

### 3. Cross-Cutting Architectural Controls

| Cross-Cutting Concern | Architecture Pattern & Enforcement Mechanism |
| :--- | :--- |
| **Tenant Isolation** | All tenant-owned tables (`navigator_user_preferences`, `navigator_tour_progress`, `navigator_recommendations`, `navigator_activity_resumes`) carry mandatory `tenant_id` columns guarded by `server/lib/tenantGuard.ts` and `persistenceKeyGuard.ts`. |
| **Global Content Protection** | Global guidance and tour definitions (`tenant_id IS NULL`) are protected by schema triggers and repository guards prohibiting tenant writes from modifying platform master content. |
| **Anti-XSS & Sanitization** | Guidance text and tour HTML tooltips are parsed through a strict DOMPurify/sanitization allowlist. Raw script execution, inline event handlers, and arbitrary URLs are neutralized at ingestion. |
| **Idempotency & Concurrency** | State-mutating routes require an `Idempotency-Key` header. Entity updates enforce optimistic concurrency via `If-Match` ETag headers matching `version`. |
| **Audit Chaining** | Every mode change, recommendation dismissal, content publication, and tour completion is written to `platform_audit_ledger` with cryptographic SHA-256 hash chaining. |
