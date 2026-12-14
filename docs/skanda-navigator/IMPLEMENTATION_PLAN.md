# SKANDA NAVIGATOR: IMPLEMENTATION PLAN & WORK PACKAGES
## Phased Engineering Roadmap, Dependency Milestones & Gating Criteria — Phases NAV-0 to NAV-7 & NAV-C

---

### 1. Phased Execution Roadmap

Navigator is organized into eight sequential engineering phases and one separately gated security phase:

```
┌────────────────────────────────────────────────────────────────────────┐
│                      NAVIGATOR PHASED ROADMAP                          │
│                                                                        │
│   [NAV-0: Discovery & Design] ──► PASSED & GATED                       │
│              │                                                         │
│              ▼                                                         │
│   [NAV-1: Foundation & Modes]                                          │
│   (User preferences, server feature flags, profile API, Migration 019)  │
│              │                                                         │
│              ├───────────────────────────────┐                         │
│              ▼                               ▼                         │
│   [NAV-2: Product Tours]           [NAV-4: Contextual Guidance]        │
│   (DOM targets, tour overlay,       (Guidance panel, four-eyes review, │
│    server progress, first-login)     content versions, sanitization)   │
│              │                               │                         │
│              │                               ▼                         │
│              │                     [NAV-5: Next Best Action]           │
│              │                     (Deterministic server engine,       │
│              │                      priorities, dedupe, events)        │
│              │                               │                         │
│              ▼                               ▼                         │
│   [NAV-3: Roadmap Workspace]       [NAV-6: AI GRC Consultant]          │
│   (UCME-1E presentation,           (Shared gateway, Mode P, RAG,       │
│    guided task workspace)           explicit unavailable state)        │
│   *BLOCKED on UCME-1E               *BLOCKED on SI-D01 for live AI     │
│              │                               │                         │
│              └───────────────┬───────────────┘                         │
│                              ▼                                         │
│                    [NAV-7: Hardening & Completion]                     │
│                    (Full regression, a11y, performance, docs)          │
│                                                                        │
│   [NAV-C: Consultant Access] (Separately Gated)                        │
│   *BLOCKED on Platform Multi-Tenant Membership Architecture            │
└────────────────────────────────────────────────────────────────────────┘
```

---

### 2. Work Package Breakdown by Phase

#### Phase NAV-1: Foundation & Experience Modes
- **WP-1.1:** DDL implementation and rehearsal of Migration 019 on isolated scratch database.
- **WP-1.2:** `NavigatorUserPreferencesRepository` (dual-stack SQLite / PostgreSQL).
- **WP-1.3:** Experience Mode resolution middleware (`NavigatorCoordinatorService`).
- **WP-1.4:** Server-side feature flag enforcement middleware for `/api/v1/navigator/*`.
- **WP-1.5:** User Preferences REST API (`GET / PUT /api/v1/navigator/preferences`).
- **Gate Criteria:** 100% green tests; Migration 019 rehearsal verified on copy; zero mutation to `data/skanda.sqlite`.

#### Phase NAV-2: Product Tour Engine
- **WP-2.1:** Global tour definition and tour step repositories (`navigator_tour_definitions`, `navigator_tour_steps`).
- **WP-2.2:** Semantic DOM element registry (`data-tour="..."`) with static CI validation.
- **WP-2.3:** Server-side tour eligibility engine (evaluates user role, permissions, and tenant flags).
- **WP-2.4:** `ProductTourOverlay.tsx` component with keyboard traps (`ArrowRight`, `Escape`, `Tab`) and backdrop focus.
- **WP-2.5:** Tour progress and completion API (`/api/v1/navigator/tours/:code/progress`).
- **WP-2.6:** First-login welcome journey ("Start Guided Setup", "Explore Platform", "Continue Existing Setup").
- **Gate Criteria:** Tours navigable via keyboard; missing DOM targets handled gracefully; progress persisted server-side.

#### Phase NAV-3: Roadmap Presentation & Guided Task Workspace
- **Prerequisite Gate:** Requires completion of Stage UCME-1E (`cm_implementation_roadmaps` and `cm_implementation_tasks`). If UCME-1E is incomplete, **Phase NAV-3 is halted**.
- **WP-3.1:** Roadmap presentation service consuming UCME-1E roadmaps without duplicate tables.
- **WP-3.2:** Versioned framework workflow definitions (phases, activity ordering, route links).
- **WP-3.3:** `GuidedTaskWorkspace.tsx` component (activity header, plain explanation, form, guidance drawer, action footer).
- **WP-3.4:** Save draft / resume integration with owning modules' draft mechanisms.
- **WP-3.5:** Four-Eyes task submission and verification workflow.
- **Gate Criteria:** Real tasks rendered from UCME-1E; draft saving persists partial work; submitter cannot self-approve.

#### Phase NAV-4: Contextual Guidance Engine
- **WP-4.1:** Global guidance repository with Four-Eyes publication workflow (`CHECK approved_by <> created_by`).
- **WP-4.2:** Guidance content model ("What is this", "Why it matters", "How to complete", "What happens next").
- **WP-4.3:** DOMPurify content sanitization allowlist (neutralizes script tags, event handlers, and arbitrary URLs).
- **WP-4.4:** `ContextualGuidanceDrawer.tsx` component with collapsible drawer, search, and glossary tooltips.
- **WP-4.5:** Version-pinned in-memory cache with event-driven invalidation.
- **WP-4.6:** Localization integration with `src/locales/{locale}/navigator.json`.
- **Gate Criteria:** Guidance rendered across all workflow routes; zero XSS vulnerabilities; Four-Eyes publication enforced.

#### Phase NAV-5: Next Best Action Engine
- **WP-5.1:** Server-side recommendation repository (`navigator_recommendations`).
- **WP-5.2:** Deterministic rule evaluation engine (scans risks, statutory gaps, overdue CAPAs, blocking dependencies).
- **WP-5.3:** Priority score calculator ($1..100$) and deduplication engine (`tenant_id, entity_type, entity_id`).
- **WP-5.4:** Event-driven recommendation updates via `OutboxBrokerService.ts` consumer.
- **WP-5.5:** Recommendation lifecycle API (`GET`, `POST dismiss`, `POST postpone`).
- **WP-5.6:** Permission-aware response hydration (suppresses unauthorized entity details).
- **Gate Criteria:** Completely replaces client-side mock engine; dismissal requires justification; underlying gaps stay open.

#### Phase NAV-6: AI GRC Consultant Integration
- **WP-6.1:** AI Gateway client connecting exclusively to `server/services/ai/gateway/AIGateway.ts`.
- **WP-6.2:** Strict Mode P enforcement returning styled unavailable states.
- **WP-6.3:** Tenant-scoped RAG retrieval pipeline querying only approved guidance definitions and metadata.
- **WP-6.4:** Prompt injection defense and XML data boundary isolation.
- **WP-6.5:** Citation validation engine asserting that every model citation references retrieved guidance IDs.
- **Gate Criteria:** Zero direct provider SDK imports; zero external outbound network bytes; Mode P verified.

#### Phase NAV-7: Hardening, Accessibility & Completion
- **WP-7.1:** Full regression test suite execution across all platform modules.
- **WP-7.2:** End-to-end persona test execution (Personas A through F).
- **WP-7.3:** Accessibility audit (contrast ratios, focus traps, screen reader announcements).
- **WP-7.4:** Synthetic performance benchmark certification ($p95 \le 100\text{ms}$).
- **WP-7.5:** Final phase report and executive handover bundle.
- **Gate Criteria:** 100% tests passing; 0 new TypeScript errors; authoritative database checksum unchanged.

#### Phase NAV-C: Consultant Access (Separately Gated)
- **Prerequisite Gate:** Requires platform multi-tenant user membership model and server-verified active tenant context. Currently **`BLOCKED_BY_DEPENDENCY`**.
- **WP-C.1:** Scoped, time-bound client delegation grant entity (`navigator_consultant_grants`).
- **WP-C.2:** Multi-tenant portfolio dashboard and client workspace switcher.
- **WP-C.3:** Cross-tenant boundary verification suite (asserts zero data leakage between client workspaces).
- **Gate Criteria:** Consultant actions strictly audited; client administrator approval required; zero unauthorized client access.
