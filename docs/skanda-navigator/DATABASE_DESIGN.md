# SKANDA NAVIGATOR: RELATIONAL DATABASE DESIGN
## Data Architecture, Relational Integrity & Dual-Stack Isolation Specification — Phase NAV-0

---

### 1. Dual-Stack Tenancy & Isolation Strategy

Navigator enforces Skanda's architectural dual-stack persistence model (Decision UCME-D01):
1. **Desktop SQLite Mode (Local / Embedded):**
   - Application-enforced query rewriting via `server/lib/tenantGuard.ts` (`requireTenantId()`, `tenantScopedQuery()`).
   - Hard static check: every query against tenant tables must contain an explicit parameterized `WHERE tenant_id = ?` clause.
   - Separation of global content: tables without `tenant_id` are platform master data; repository writes by tenant users are prohibited.
2. **Enterprise PostgreSQL Mode (SaaS Production):**
   - Row-Level Security (`ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY`) on all tenant tables.
   - Session variable `app.current_tenant_id` set per request connection via `RequestContext`.
   - Dedicated application role (`skanda_app`) without `BYPASSRLS`.

---

### 2. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    organizations ||--o{ navigator_user_preferences : "configures"
    navigator_tour_definitions ||--|{ navigator_tour_steps : "contains"
    navigator_tour_definitions ||--o{ navigator_tour_progress : "tracks"
    navigator_guidance_definitions ||--o{ cm_business_activities : "annotates"
    cm_implementation_tasks ||--o{ navigator_recommendations : "prompts"
    organizations ||--o{ navigator_recommendations : "receives"

    navigator_user_preferences {
        text id PK
        text tenant_id FK
        text user_id
        text experience_mode
        text guidance_density
        text theme_preference
        text resume_activity_id
        text resume_route
        integer version
    }

    navigator_tour_definitions {
        text id PK
        text tour_code UK
        text title
        text target_route
        text required_role
        integer is_active
        integer content_version
        text created_by
        text approved_by
    }

    navigator_tour_steps {
        text id PK
        text tour_id FK
        integer step_sequence
        text semantic_target_id
        text title
        text body_content
        text placement
        integer allow_skip
    }

    navigator_tour_progress {
        text id PK
        text tenant_id FK
        text user_id
        text tour_id FK
        integer tour_version
        integer last_completed_step
        integer is_completed
    }

    navigator_guidance_definitions {
        text id PK
        text guidance_code UK
        text workflow_route
        text framework_code
        text activity_code
        text title
        text what_is_this
        text why_it_matters
        text how_to_complete
        text status
        integer content_version
        text created_by
        text approved_by
    }

    navigator_recommendations {
        text id PK
        text tenant_id FK
        text source_entity_type
        text source_entity_id
        text recommendation_code
        text priority_level
        integer priority_score
        text title
        text status
        text postponed_until
        text dismissed_by
        integer version
    }
```

---

### 3. Referential Integrity & Cascades

| Foreign Key | Parent Entity | Child Entity | On Delete | Justification |
| :--- | :--- | :--- | :--- | :--- |
| `tour_id` | `navigator_tour_definitions` | `navigator_tour_steps` | `CASCADE` | Steps have zero meaning outside their parent tour definition. |
| `tour_id` | `navigator_tour_definitions` | `navigator_tour_progress` | `CASCADE` | Progress records are retired if a tour definition is permanently deleted. |
| `source_entity_id` | Domain Entity (`risks`, `tasks`) | `navigator_recommendations` | `CASCADE` / `RESTRICT` | Managed by application event handlers; completing or deleting a source entity resolves recommendation. |

---

### 4. Indexing Strategy & Query Optimization

| Table Name | Index Name | Columns Indexed | Query Target & Latency Budget |
| :--- | :--- | :--- | :--- |
| `navigator_user_preferences` | `idx_nav_pref_tenant_user` | `tenant_id, user_id` | Fast caller profile lookup ($p95 \le 20\text{ms}$). |
| `navigator_tour_definitions` | `idx_nav_tour_route_active` | `target_route, is_active` | Route change tour detection ($p95 \le 30\text{ms}$). |
| `navigator_tour_steps` | `idx_nav_tour_steps_seq` | `tour_id, step_sequence` | Sequential step hydration ($p95 \le 20\text{ms}$). |
| `navigator_tour_progress` | `idx_nav_tour_prog_lookup` | `tenant_id, user_id, tour_id` | Tour completion evaluation ($p95 \le 30\text{ms}$). |
| `navigator_guidance_definitions` | `idx_nav_guide_route` | `workflow_route, status` | Guidance panel auto-open ($p95 \le 40\text{ms}$). |
| `navigator_guidance_definitions` | `idx_nav_guide_activity` | `activity_code, status` | Activity contextual lookup ($p95 \le 40\text{ms}$). |
| `navigator_recommendations` | `idx_nav_rec_tenant_status` | `tenant_id, status, priority_score DESC` | Active recommendation cockpit ($p95 \le 50\text{ms}$). |
| `navigator_recommendations` | `idx_nav_rec_dedupe` | `tenant_id, source_entity_type, source_entity_id` | Deterministic deduplication check ($p95 \le 25\text{ms}$). |
