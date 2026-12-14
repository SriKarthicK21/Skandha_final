# SKANDA NAVIGATOR: SCHEMA FIT ASSESSMENT & MIGRATION PROPOSAL
## Database Schema Evaluation, Additive DDL Blueprint & Rehearsal Protocol — Phase NAV-0

---

### 1. Schema Fit Assessment & Entity Classification

In strict compliance with Section 7 of the Navigator Directive:
- **Global Governed Content (`tenant_id IS NULL`):** Platform-wide tour definitions, sequential steps, and contextual guidance content. Read-only to tenant users. Protected by schema triggers and repository guards preventing tenant modification.
- **Tenant-Scoped Data (`tenant_id = UUID`):** User preferences, tour progress, and next-best-action recommendations. Carries mandatory `tenant_id` columns with application-enforced SQLite predicate guards and PostgreSQL RLS contracts.
- **Zero Authoritative Database Mutation:** Migration 019 is documented as a proposal only. It will not be applied to `data/skanda.sqlite` during NAV-0.

---

### 2. Proposed Migration 019 DDL Outline (Additive)

#### File: `server/db/migrations/019_navigator_foundation_and_guidance.sql`

```sql
-- ============================================================================
-- SKANDA MIGRATION 019: NAVIGATOR FOUNDATION, TOURS & CONTEXTUAL GUIDANCE
-- Additive DDL for SQLite and PostgreSQL Dual-Stack Support
-- ============================================================================

-- 1. Tenant User Experience Preferences
CREATE TABLE IF NOT EXISTS navigator_user_preferences (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    experience_mode TEXT NOT NULL DEFAULT 'GUIDED', -- GUIDED, PROFESSIONAL, CONSULTANT
    guidance_density TEXT NOT NULL DEFAULT 'STANDARD', -- MINIMAL, STANDARD, DETAILED
    theme_preference TEXT NOT NULL DEFAULT 'SYSTEM', -- LIGHT, DARK, SYSTEM
    active_framework_filter TEXT DEFAULT '[]', -- JSON array of pinned framework codes
    resume_activity_id TEXT, -- Pointer to last active business activity
    resume_route TEXT, -- Last active workflow URL route
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    UNIQUE (tenant_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_nav_pref_tenant_user 
ON navigator_user_preferences (tenant_id, user_id);

-- 2. Global Governed Product Tour Definitions
CREATE TABLE IF NOT EXISTS navigator_tour_definitions (
    id TEXT PRIMARY KEY,
    tour_code TEXT UNIQUE NOT NULL, -- e.g. 'TOUR-FIRST-LOGIN', 'TOUR-RISK-ASSESSMENT'
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    target_route TEXT NOT NULL, -- Route where tour auto-triggers or can launch
    required_role TEXT, -- Minimum role required (e.g. 'GRC_MANAGER')
    required_entitlement TEXT, -- Feature flag/entitlement check
    is_active INTEGER NOT NULL DEFAULT 1,
    content_version INTEGER NOT NULL DEFAULT 1,
    created_by TEXT NOT NULL,
    approved_by TEXT,
    approved_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    CHECK (approved_by IS NULL OR approved_by <> created_by) -- Four-Eyes Rule
);

-- 3. Global Governed Tour Steps
CREATE TABLE IF NOT EXISTS navigator_tour_steps (
    id TEXT PRIMARY KEY,
    tour_id TEXT NOT NULL REFERENCES navigator_tour_definitions(id) ON DELETE CASCADE,
    step_sequence INTEGER NOT NULL,
    semantic_target_id TEXT NOT NULL, -- Data attribute e.g. 'data-tour="sidebar-risk"'
    title TEXT NOT NULL,
    body_content TEXT NOT NULL,
    placement TEXT NOT NULL DEFAULT 'BOTTOM', -- TOP, BOTTOM, LEFT, RIGHT, CENTER
    allow_skip INTEGER NOT NULL DEFAULT 1,
    backdrop_enabled INTEGER NOT NULL DEFAULT 1,
    action_trigger TEXT, -- e.g. 'CLICK_NEXT', 'ROUTE_CHANGE'
    created_at TEXT NOT NULL,
    UNIQUE (tour_id, step_sequence)
);

CREATE INDEX IF NOT EXISTS idx_nav_tour_steps_seq 
ON navigator_tour_steps (tour_id, step_sequence);

-- 4. Tenant User Tour Progress Tracking
CREATE TABLE IF NOT EXISTS navigator_tour_progress (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    tour_id TEXT NOT NULL REFERENCES navigator_tour_definitions(id) ON DELETE CASCADE,
    tour_version INTEGER NOT NULL,
    last_completed_step INTEGER NOT NULL DEFAULT 0,
    is_completed INTEGER NOT NULL DEFAULT 0,
    is_skipped INTEGER NOT NULL DEFAULT 0,
    completed_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (tenant_id, user_id, tour_id, tour_version)
);

CREATE INDEX IF NOT EXISTS idx_nav_tour_prog_lookup 
ON navigator_tour_progress (tenant_id, user_id, tour_id);

-- 5. Global Governed Contextual Guidance Definitions
CREATE TABLE IF NOT EXISTS navigator_guidance_definitions (
    id TEXT PRIMARY KEY,
    guidance_code TEXT UNIQUE NOT NULL, -- e.g. 'GUIDE-RISK-ASSESSMENT-001'
    workflow_route TEXT NOT NULL, -- e.g. '/app/risk-register'
    framework_code TEXT, -- e.g. 'ISO_27001_2022' or NULL (cross-framework)
    activity_code TEXT, -- e.g. 'SK-RSK-001'
    title TEXT NOT NULL,
    what_is_this TEXT NOT NULL, -- Plain language explanation
    why_it_matters TEXT NOT NULL, -- Regulatory & business context
    required_inputs_json TEXT NOT NULL DEFAULT '[]', -- JSON array of expectations
    how_to_complete TEXT NOT NULL, -- Step-by-step guidance
    what_happens_next TEXT NOT NULL, -- Post-completion workflow state
    external_reference_url TEXT, -- Strictly allowlisted links
    content_version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, APPROVED, PUBLISHED, RETIRED
    created_by TEXT NOT NULL,
    approved_by TEXT,
    approved_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    CHECK (approved_by IS NULL OR approved_by <> created_by) -- Four-Eyes Rule
);

CREATE INDEX IF NOT EXISTS idx_nav_guide_route 
ON navigator_guidance_definitions (workflow_route, status);

CREATE INDEX IF NOT EXISTS idx_nav_guide_activity 
ON navigator_guidance_definitions (activity_code, status);

-- 6. Tenant Next Best Action Recommendations
CREATE TABLE IF NOT EXISTS navigator_recommendations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    source_entity_type TEXT NOT NULL, -- 'RISK', 'TASK', 'CAPA', 'EVIDENCE', 'AUDIT'
    source_entity_id TEXT NOT NULL,
    recommendation_code TEXT NOT NULL, -- Deterministic rule ID e.g. 'REC-CRIT-RISK-01'
    priority_level TEXT NOT NULL, -- 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'
    priority_score INTEGER NOT NULL, -- Deterministic score 1..100
    title TEXT NOT NULL,
    reason TEXT NOT NULL,
    recommended_action TEXT NOT NULL,
    impact_if_ignored TEXT NOT NULL,
    target_route TEXT NOT NULL,
    assigned_role TEXT, -- e.g. 'CISO', 'CONTROL_OWNER'
    assigned_user_id TEXT,
    status TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, POSTPONED, DISMISSED, COMPLETED, EXPIRED
    postponed_until TEXT,
    dismissed_by TEXT,
    dismissed_reason TEXT,
    dismissed_at TEXT,
    completed_at TEXT,
    expires_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_nav_rec_tenant_status 
ON navigator_recommendations (tenant_id, status, priority_score DESC);

CREATE INDEX IF NOT EXISTS idx_nav_rec_dedupe 
ON navigator_recommendations (tenant_id, source_entity_type, source_entity_id);
```

---

### 3. Proposed Rollback DDL Outline

#### File: `server/db/migrations/rollback/019_navigator_foundation_and_guidance.rollback.sql`

```sql
DROP TABLE IF EXISTS navigator_recommendations;
DROP TABLE IF EXISTS navigator_guidance_definitions;
DROP TABLE IF EXISTS navigator_tour_progress;
DROP TABLE IF EXISTS navigator_tour_steps;
DROP TABLE IF EXISTS navigator_tour_definitions;
DROP TABLE IF EXISTS navigator_user_preferences;
```

---

### 4. Migration Rehearsal & Verification Protocol

When authorized to implement in Phase NAV-1:
1. **Fresh Isolated Database:** Rehearsals will execute on an isolated scratch copy (`scratch/skanda_rehearsal_019.sqlite`) created from `data/backups/skanda_pre_016.sqlite`.
2. **Rehearsal Checks:**
   - *Check 1 (Schema Creation):* Verify 6 tables, 8 indexes, and 2 unique constraints.
   - *Check 2 (Constraint Validation):* Verify foreign key cascades and Four-Eyes check constraints (`approved_by <> created_by`).
   - *Check 3 (Failure Atomicity):* Inject transaction error; verify complete atomic rollback with zero partial tables.
   - *Check 4 (Rollback & Reapply):* Execute rollback script; verify clean restoration to pre-019 schema; re-apply successfully.
   - *Check 5 (Authoritative Database Invariant):* Compute SHA-256 and byte length of `data/skanda.sqlite` before and after; confirm zero byte difference.
