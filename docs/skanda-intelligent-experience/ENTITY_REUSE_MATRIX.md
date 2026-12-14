# SKANDA GUIDED GRC EXPERIENCE (AGX) — Entity Reuse Matrix & Data Architecture Boundaries

| Field | Value |
|---|---|
| Document ID | `AGX-0-ENT-001` |
| Title | Cross-Module Entity Reuse Matrix, Architectural Boundaries & Zero-Duplication Invariants |
| Phase | `[AGX-0]` Design Gate |
| Status | Complete — Validated against Canonical Schema & Upstream Specifications |
| Author Role | SKANDA CTO & Principal Enterprise Software Architect |
| Governing Document | Programme Charter (v2) Section 2 |

---

## 1. Executive Summary & Zero-Duplication Invariant

A critical architectural failure mode in multi-workstream platforms is entity duplication: creating parallel tables for roadmaps, tasks, guidance notes, policies, or profiles under different namespace prefixes. 

To prevent schema bloat, conflicting source-of-truth states, and broken foreign key relationships, AGX enforces the **Single Store Invariant**:
* Every business entity in the Skanda platform has exactly **one canonical database table**.
* AGX strictly **reuses existing platform, UCME-1E, and Navigator tables**.
* AGX introduces **only four net-new tables** strictly required for governed terminology and document generation.

---

## 2. Canonical Entity Reuse Matrix

The following matrix defines the authoritative data ownership across all participating subsystems:

| Entity Name | Canonical Schema Source | Owning Programme | AGX Interaction Mode | Duplication Prohibition / Boundary Rule |
|---|---|:---:|:---:|---|
| `tenants` | `server/db/schema.ts` | **Platform Core** | Read-Only (Context) | Zero custom tenant tables. All AGX data joins on `tenantId`. |
| `users` | `server/db/schema.ts` | **Platform Core** | Read-Only (Actor) | User identities, sessions, and roles are mastered exclusively here. |
| `audit_logs` | `server/db/schema.ts` | **Platform Core** | Append-Only (Write) | All policy generation, SoD approvals, and acknowledgement events write here. |
| `policies` | `server/db/schema.ts` | **Platform Core** | Read / Write | Canonical store for all drafted, reviewed, approved, and published policies. AGX drafts write here. |
| `policy_acknowledgements` | `server/db/schema.ts` | **Platform Core** | Read / Write | Canonical store for individual employee cryptographic sign-offs. |
| `cm_frameworks` | `docs/ucme/phase1/` | **UCME-1E** | Read-Only | Normative framework library (ISO 27001, SOC 2). Zero parallel framework lists. |
| `cm_requirements` | `docs/ucme/phase1/` | **UCME-1E** | Read-Only | Clause and control requirement registry. Templates link to requirement IDs here. |
| `cm_roadmaps` | `docs/ucme/phase1/` | **UCME-1E** | Read-Only | Authoritative implementation DAG. AGX never stores duplicate roadmaps. |
| `cm_roadmap_tasks` | `docs/ucme/phase1/` | **UCME-1E** | Read-Only | Authoritative tasks. Policy generation activities resolve to task IDs here. |
| `cm_organization_profiles` | `docs/ucme/phase1/` | **UCME-1E** | Read-Only | Self-reported company profile. Deterministic generator queries variables here. |
| `nav_tours` | `docs/skanda-navigator/` | **Navigator** | Read-Only | Welcome and feature tour definitions. AGX never creates parallel tour tables. |
| `nav_tour_progress` | `docs/skanda-navigator/` | **Navigator** | Read / Write | Tracking user onboarding completion. |
| `nav_guidance_definitions`| `docs/skanda-navigator/` | **Navigator** | Read-Only | Contextual guidance ("Skanda Guide") popovers and sidebar notes. |
| `nav_recommendations` | `docs/skanda-navigator/` | **Navigator** | Read / Write | Next Best Action queue. Incomplete policy drafts trigger recommendations here. |
| `nav_preferences` | `docs/skanda-navigator/` | **Navigator** | Read / Write | User experience mode (`BEGINNER` / `PROFESSIONAL`) and terminology display override. |

---

## 3. Net-New AGX Entities

AGX introduces exactly **four net-new entities** (proposed for Migration 020). None of these entities duplicate any existing or planned platform capabilities:

```
+------------------------------------+
|     agx_terminology_entries        |  <-- Dual terminology pairs & definitions
+------------------------------------+

+------------------------------------+
|          agx_templates             |  <-- Master catalog of governed policy templates
+------------------------------------+
                 |
                 | 1:N
                 v
+------------------------------------+
|       agx_template_versions        |  <-- Immutable published template versions
+------------------------------------+
                 |
                 | 1:N
                 v
+------------------------------------+
|       agx_generated_drafts         |  <-- Audit record linking generator inputs to output
+------------------------------------+
                 |
                 | 1:1
                 v
+------------------------------------+
|             policies               |  <-- Canonical platform policy record (server/db/schema.ts)
+------------------------------------+
```

### 3.1 Entity Descriptions
1. **`agx_terminology_entries`**: Stores governed bilingual terminology pairs (professional term, beginner wording, short definition, framework reference, meaning equivalence sign-off, search tokens) across supported locales.
2. **`agx_templates`**: Governed template root record identifying policy category, target standard, and authoring metadata.
3. **`agx_template_versions`**: Immutable, cryptographically sealed template bodies (semver, Markdown content, schema variables, dual-approval records).
4. **`agx_generated_drafts`**: Provenance junction linking a generated draft to its source template version, input questionnaire snapshot hash, generator version, and the target `policies` table row.

---

## 4. Forbidden Data Patterns & Enforcement

To safeguard this architecture during future development phases (AGX-1 through AGX-5):
1. **No Duplicate Profiling Tables:** AGX shall never create a `company_info`, `tenant_onboarding`, or `discovery_answers` table. All customer profile data must be read from `cm_organization_profiles`.
2. **No Parallel Task Queue:** Document drafting tasks must exist as `cm_roadmap_tasks` in UCME-1E; drafting progress is reflected via standard task status transitions.
3. **No Detached AI Logs:** AI completions during policy generation must write directly to the centralized gateway audit tables (`ai_gateway_requests`, `ai_audit_events`), never into private AGX logging files.
4. **No Bypassing Canonical Policy Storage:** Generated policies must be inserted into the canonical `policies` table; the UI must read and edit policies exclusively through standard policy API endpoints.
