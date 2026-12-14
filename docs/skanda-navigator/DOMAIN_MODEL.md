# SKANDA NAVIGATOR: DOMAIN MODEL SPECIFICATION
## Domain-Driven Design (DDD) Bounded Contexts, Invariants & Aggregates — Phase NAV-0

---

### 1. Bounded Contexts

```
┌────────────────────────────────────────────────────────────────────────┐
│                     SKANDA NAVIGATOR BOUNDED CONTEXT                   │
│                                                                        │
│  ┌──────────────────────────────┐    ┌──────────────────────────────┐  │
│  │ Context 1: User Experience   │    │ Context 2: Product Tours     │  │
│  │ & Preferences Aggregate      │    │ & Interactive Guides         │  │
│  │ - ExperienceMode (Value)     │    │ - TourDefinition (Root)      │  │
│  │ - GuidanceDensity (Value)    │    │ - TourStep (Entity)          │  │
│  │ - ResumePointer (Value)      │    │ - TourProgress (Aggregate)   │  │
│  └──────────────────────────────┘    └──────────────────────────────┘  │
│                                                                        │
│  ┌──────────────────────────────┐    ┌──────────────────────────────┐  │
│  │ Context 3: Contextual        │    │ Context 4: Next Best Action  │  │
│  │ Guidance & Governance        │    │ & Recommendation Engine      │  │
│  │ - GuidanceDefinition (Root)  │    │ - Recommendation (Root)      │  │
│  │ - ContentVersion (Value)     │    │ - PriorityRule (Value)       │  │
│  │ - FourEyesApproval (Policy)  │    │ - DedupeKey (Value Object)   │  │
│  └──────────────────────────────┘    └──────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

---

### 2. Aggregates & Domain Invariants

#### 2.1 User Experience Aggregate (`UserPreferenceAggregate`)
- **Root Entity:** `UserPreferences`
- **Value Objects:** `ExperienceMode` (`GUIDED`, `PROFESSIONAL`, `CONSULTANT`), `GuidanceDensity` (`MINIMAL`, `STANDARD`, `DETAILED`), `ResumePointer` (`activityId`, `route`).
- **Domain Invariants:**
  1. Setting `ExperienceMode = CONSULTANT` grants **zero cross-tenant permissions**. It changes only layout density and displays multi-tenant navigation affordances.
  2. A resume pointer is valid only if the target activity exists, is not completed, and the caller is authorized to access it.

#### 2.2 Product Tour Aggregate (`TourDefinitionAggregate` & `TourProgressAggregate`)
- **Root Entities:** `TourDefinition` (Global Master), `TourProgress` (Tenant Instance).
- **Entities / Values:** `TourStep`, `SemanticTargetId` (`data-tour="..."`), `TourPlacement`.
- **Domain Invariants:**
  1. A tour step's `semantic_target_id` must match a registered token in the semantic UI registry.
  2. A tour is eligible for a user only if the user holds the minimum required role and active feature flags.
  3. Completing a tour updates the user's progress record to `is_completed = 1`. A completed tour does not auto-launch again unless a new major `content_version` is approved.

#### 2.3 Contextual Guidance Aggregate (`GuidanceDefinitionAggregate`)
- **Root Entity:** `GuidanceDefinition`
- **Value Objects:** `WorkflowRoute`, `RegulatoryContext`, `GuidanceContent`, `ContentVersion`.
- **Domain Invariants:**
  1. **Four-Eyes Segregation of Duties:** The author who creates or modifies a guidance definition **cannot approve or publish it** (`approverId !== authorId`).
  2. Guidance content must never include raw standard clause text without explicit provenance (`IDENTIFIERS_ONLY` / `PARAPHRASE_ONLY`).
  3. External links must strictly match an approved HTTPS regulatory allowlist (e.g., `iso.org`, `nist.gov`, `cisa.gov`).

#### 2.4 Next Best Action Aggregate (`RecommendationAggregate`)
- **Root Entity:** `Recommendation`
- **Value Objects:** `PriorityLevel` (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`), `PriorityScore` (1..100), `SourceEntityReference`, `DedupeKey`.
- **Domain Invariants:**
  1. **Strict Determinism:** Recommendations are generated purely from deterministic rules applied to persisted database state. AI cannot create, rank, or delete recommendations.
  2. **Non-Destructive Dismissal:** Dismissing or postponing a recommendation mutates only the presentation card status (`DISMISSED` / `POSTPONED`). The underlying statutory defect or risk in the owning module remains open.
  3. **Permission-Filtered Hydration:** A user who lacks read permissions for risks never sees risk titles or risk scores in recommendations.

---

### 3. Recommendation Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Deterministic Rule Trigger
    ACTIVE --> POSTPONED : User Postpones (with TTL)
    ACTIVE --> DISMISSED : User Dismisses (Audited Reason)
    ACTIVE --> COMPLETED : Source Entity Resolved in Owning Module
    ACTIVE --> EXPIRED : Expiration Deadline Passed
    POSTPONED --> ACTIVE : TTL Lapses or Source Mutates
    DISMISSED --> ACTIVE : Admin Reopens or Critical Escalation
    EXPIRED --> [*]
    COMPLETED --> [*]
```

### 4. Deterministic Priority Ranking Rules

Recommendations are sorted by `priority_score` (descending), calculated deterministically:
1. **Critical Unresolved Risks:** Score `95..100` (e.g. Risk score $\ge 20$ exceeding Board Appetite).
2. **Mandatory Statutory Compliance Gaps:** Score `85..94` (e.g. Unmapped high-priority statutory requirements).
3. **Overdue / Imminent CAPAs:** Score `75..84` (e.g. Stage-2 audit findings with open corrective actions).
4. **Blocking Implementation Dependencies:** Score `65..74` (e.g. Prerequisite control implementations uncompleted).
5. **Expiring Evidence & WORM Renewals:** Score `50..64` (e.g. Evidence expired or nearing 365-day validity window).
6. **Recommended Continuous Activities:** Score `30..49` (e.g. Periodic access reviews, vendor risk updates).
