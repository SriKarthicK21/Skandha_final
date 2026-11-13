# 04 — Customer Persona Analysis

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Basis | Target-experience specification; existing role models in `server/rbac/permissions.ts` (7 roles), `server/middleware/authMiddleware.ts:242-380` (role switch), `src/types.ts:15` (`UserRole`, 11 values) |
| Note | Persona goals and literacy levels are design assumptions **[A]** pending customer research; role/permission mappings are **[V]** against code. |

## 1. Persona → existing role reconciliation

| Persona (target) | Closest existing role(s) | Gap |
|---|---|---|
| Organisation Administrator | `GRC_ADMINISTRATOR` (server), `COMPANY_ADMIN` (frontend only) | `COMPANY_ADMIN` absent server-side; subscription management not permission-modelled |
| CISO / Top Management | `CISO`, `EXECUTIVE_VIEWER` | Adequate; "Top Management" (non-security exec) should map to `EXECUTIVE_VIEWER` + approval rights for management review and risk acceptance |
| GRC Manager | `GRC_ADMINISTRATOR`, `GRC_ANALYST`; `GRC_MANAGER` in `authMiddleware` switch only | Three vocabularies must be unified |
| Department Head | **Not found** (`DEPARTMENT_CONTRIBUTOR` in frontend type only) | New server role + department ABAC required |
| Employee | **Not found** | New least-privilege role |
| External Auditor | `EXTERNAL_AUDITOR` + clean-room engagement scope (`authorizationService.ts:275 requireEngagementScope`) | Time-bound expiry not persisted; evidence must be limited to approved items |
| (Platform staff) | `SUPER_ADMINISTRATOR`, `PLATFORM_ADMIN` | Must be separated from tenant roles (doc 12) |

## 2. Persona profiles

### P1 — Organisation Administrator
| Attribute | Detail |
|---|---|
| Goals | Get the organisation set up quickly; invite the right people; control cost and access |
| GRC literacy | Low–medium (often an operations or IT lead in Mode A customers) |
| Permissions | Users, roles, departments, SSO/SCIM, subscription, tenant settings, audit-ledger read. **Not** risk acceptance or control approval by default (separation of duties). |
| Primary tasks | Complete welcome & mode selection; invite users; define departments; connect SSO; manage plan; review access reviews |
| Mode A needs | Checklist of setup steps; plain explanation of each role |
| Success signal | All required roles assigned; SSO connected (if applicable); no orphaned admin accounts |

### P2 — CISO / Top Management
| Attribute | Detail |
|---|---|
| Goals | Know posture in under a minute; make and record decisions (risk acceptance, scope, management review) |
| GRC literacy | High (CISO) / low (CEO, MD) |
| Permissions | Read all tenant posture; approve risk acceptance above appetite, SoA exclusions (dual custody), management review outputs, roadmap overrides |
| Primary tasks | Review Home "Where do we stand?"; act on decision queue; chair management review; sign policies |
| Mode A needs | Decision cards that explain consequence in business terms |
| Success signal | Decisions recorded with rationale; no overdue approvals |

### P3 — GRC Manager
| Attribute | Detail |
|---|---|
| Goals | Run the programme end-to-end across one or more frameworks with minimum rework |
| GRC literacy | Medium (Mode A, "accidental compliance owner") to expert (Mode B/C) |
| Permissions | Manage frameworks, roadmap, risk assessments, controls, policies, evidence requests, internal audit planning; cannot self-approve own submissions |
| Primary tasks | Run discovery; select frameworks; generate & adjust roadmap; assign activities; review evidence; prepare audits |
| Mode A needs | Guided workspace (8 steps per activity), Copilot, templates |
| Mode B/C needs | Direct module access, bulk operations, unified mapping, methodology configuration |
| Success signal | Roadmap on track; evidence approved before due date; zero blocked activities without owner |

### P4 — Department Head
| Attribute | Detail |
|---|---|
| Goals | Finish assigned compliance work without learning ISO |
| GRC literacy | Low |
| Permissions | **ABAC**: read/write only records where `department_id ∈ user.departments`; approve evidence from their team (not their own) |
| Primary tasks | Answer department discovery questions; complete department risk assessment; upload/approve evidence; respond to audit findings |
| Mode A needs | Task list with due dates, plain-language "why", one-click evidence submission |
| Success signal | Assigned activities completed independently (definition of success #5) |

### P5 — Employee
| Attribute | Detail |
|---|---|
| Goals | Do the minimum required correctly: acknowledge policies, complete awareness, submit requested evidence |
| GRC literacy | None |
| Permissions | Own tasks only; read published policies; submit evidence to assigned requests |
| Primary tasks | Acknowledge policies; complete training; upload requested evidence |
| Success signal | Acknowledgement/awareness completion within SLA |

### P6 — External Auditor
| Attribute | Detail |
|---|---|
| Goals | Inspect objective evidence efficiently; raise findings |
| GRC literacy | Expert |
| Permissions | Time-bound (engagement start/end), read-only, scoped to engagement frameworks; approved evidence only; can create findings in engagement scope; cannot see drafts, AI conversations, other engagements or other tenants |
| Primary tasks | Review SoA, risk assessment, evidence binder; sample; record findings |
| Success signal | Engagement completes inside clean room; full access log |

## 3. Persona × destination matrix (default visibility)

| Destination | P1 Admin | P2 CISO/Exec | P3 GRC Mgr | P4 Dept Head | P5 Employee | P6 Auditor |
|---|---|---|---|---|---|---|
| Home | ✓ | ✓ (executive view) | ✓ | ✓ (my work) | ✓ (my work) | Engagement home |
| My Compliance | Read | ✓ | ✓ | Dept activities | — | Scoped read |
| Organisation | ✓ | Read | ✓ | Own department | — | Scope read |
| Risks & Controls | Read | ✓ approve | ✓ | Dept risks/controls | — | Scoped read |
| Evidence | — | Read | ✓ | Dept | Own submissions | Approved only |
| Audits | Read | ✓ | ✓ | Dept findings | — | Engagement |
| AI Governance | Read | ✓ | ✓ | If AI owner | — | If in scope |
| Monitoring | ✓ (integrations) | Read | ✓ | — | — | — |
| Reports | Read | ✓ | ✓ | Dept | — | Engagement pack |
| Administration | ✓ | Read audit ledger | Workflows | — | — | — |

## 4. Persona × mode

| Persona | Mode A | Mode B | Mode C |
|---|---|---|---|
| Admin | Setup checklist | Full admin | Full admin + access reviews |
| CISO/Exec | Plain-language posture + decisions | Executive dashboards | Surveillance and drift posture |
| GRC Manager | Guided roadmap & Copilot-first | Module-first | Continuous compliance & recertification |
| Dept Head / Employee | Always task-first, plain language (mode-independent) | same | same |
| Auditor | Mode-independent clean room | same | same |

Implication: **mode is a tenant-level default with per-user override**, and for P4–P6 the experience is role-driven rather than mode-driven.
