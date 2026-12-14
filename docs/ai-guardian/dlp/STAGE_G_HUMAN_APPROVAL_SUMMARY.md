# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 4 – STAGE G
# HUMAN EXECUTIVE APPROVAL & IMPLEMENTATION ENTRY SUMMARY

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-STG-G-002` (Section 14.2)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Enterprise Data Loss Prevention (Stage G – Telemetry Schema v2)
- **Document Version:** `1.0.0-MODE-D`
- **Document Status:** `BLANK EXECUTIVE APPROVAL SUMMARY (AWAITING HUMAN ACTION)`
- **Operating Mode Declared:** `MODE D – Engineering Design Validation`
- **Notice on Evidentiary Value:** *In accordance with Section 1.1 of Directive SG-002, completed fields inside this document constitute valid governance evidence ONLY when submitted through the formal canonical template route tied to a stored session Invocation by cryptographic SHA-256 digest.*

---

## 1. What Is Being Approved

Formal executive authorization for the engineering team to transition from Mode D (Design Only) to Mode I (Controlled Implementation) for **Stage G (Enterprise Telemetry Schema v2)** exclusively. 

Approval covers:
1. Implementation of strongly typed Schema v2 wire contracts and batch envelopes in `server/services/aiGuardian/telemetry/types.ts`.
2. Integration of the 15-step ordered ingestion validation sequence and dual-schema parser in `server/routes/telemetryRoutes.ts` and `server/services/aiGuardian/telemetry/ingestionService.ts`.
3. Enforcement of positive privacy allowlists and anti-reflection rules in `server/services/aiGuardian/telemetry/privacyGuard.ts` and middleware.
4. Cryptographic device authentication and server-side tenant attribution in `server/middleware/deviceAuthMiddleware.ts`.
5. Creation of proposed additive database migration `023_ai_guardian_stage_g_schema_v2.sql` and ephemeral scratch rehearsal.
6. Execution of specification-first unit, integration, and synthetic canary privacy red-team test suites in disposable scratch copies.

---

## 2. Why It Is Required

Increment 3 established enterprise device enrollment and baseline telemetry (Schema v1). Increment 4 introduces advanced Data Loss Prevention (DLP) inspection, multi-detector enforcement, and attachment controls. 

Schema v2 is required to:
- Ingest device-reported DLP enforcement decisions (`BLOCK`, `WARN`, `REDACT`, `ALLOW`) with detector match summaries.
- Provide structured, tamper-proof, privacy-safe telemetry without capturing raw user prompts or employee-attributable data.
- Supply the ingestion and persistence foundation required by Real-Time Monitoring (RTM Stage R1 query APIs and Stage R2 KPI aggregation).
- Protect multi-tenant database integrity through composite unique idempotency constraints and canonical payload conflict detection.

---

## 3. Exact Source and Database Scope (Zero Wildcards)

Implementation is strictly confined to the following named file paths:

### 3.1 Application Source Files to Extend
- `server/services/aiGuardian/telemetry/types.ts`
- `server/services/aiGuardian/telemetry/ingestionService.ts`
- `server/services/aiGuardian/telemetry/privacyGuard.ts`
- `server/services/aiGuardian/telemetry/deduplicationService.ts`
- `server/middleware/telemetryValidationMiddleware.ts`
- `server/middleware/deviceAuthMiddleware.ts`
- `server/routes/telemetryRoutes.ts`

### 3.2 New Migration and Test Files to Create
- `server/db/migrations/023_ai_guardian_stage_g_schema_v2.sql` (Additive DDL only)
- `tests/ai-guardian/stage-g-telemetry-security-privacy.test.ts`
- `tests/ai-guardian/stage-g-telemetry-v1-compatibility.test.ts`

### 3.3 Database Scope
- Target Table: `aig_telemetry_events_v2` (New dedicated table)
- Target View: `aig_telemetry_events_unified` (New cross-version query view)
- **Authoritative Database Exclusion:** `data/skanda.sqlite` must **NEVER** be opened directly, migrated, or mutated. Migration rehearsals execute exclusively on ephemeral scratch copies (`scratch/test_db.sqlite`).

---

## 4. Required Implementation Permissions (`SG-P` Rows)

| Permission ID | Explicit Permitted Scope | Required Approver Role |
|:---|:---|:---|
| **`SG-P-01`** | Server source modifications (`ingestionService.ts`, `privacyGuard.ts`, `deviceAuthMiddleware.ts`, `telemetryRoutes.ts`). | Lead Enterprise Security Architect & CTO |
| **`SG-P-02`** | Shared telemetry contract modification (`types.ts`). | Principal Telemetry Platform Architect |
| **`SG-P-03`** | Extension-side DLP event serializer utility. | Lead Browser Extension Architect |
| **`SG-P-04`** | Package dependencies (Zero new runtime dependencies allowed). | Security Architect & DevSecOps Lead |
| **`SG-P-05`** | Staging additive migration file `023_ai_guardian_stage_g_schema_v2.sql`. | Principal Database Architect |
| **`SG-P-06`** | Disposable scratch database migration rehearsal (`scratch/test_db.sqlite`). | Quality Assurance Lead |
| **`SG-P-07`** | Creation of Stage G security, privacy, and compatibility test files. | Lead Quality Engineer |
| **`SG-P-08`** | Execution of existing tests in disposable scratch environment. | Principal Assurance Lead |

---

## 5. Technical Risks & Privacy Implications

### 5.1 Technical Risks
1. **Ingestion Flooding / DoS:** Addressed by hard 256 KB pre-parse body stream cap, 50-event batch limit, and token-bucket device rate limiting.
2. **Replay & Idempotency Collisions:** Addressed by composite database constraint `UNIQUE (tenant_id, device_id, event_id)` and SHA-256 payload digest conflict checks.
3. **V1 Fleet Breaking Changes:** Addressed by server-side dual-schema parser and rejection of mixed-version batches.

### 5.2 Privacy-by-Design Implications
1. **Zero Class A Egress:** Prompts, matched text strings, document contents, file names, character offsets, and clipboard data are strictly prohibited from escaping the local browser boundary.
2. **Anti-Reflection Defense:** Unknown payload properties are rejected; property names are strictly suppressed from error responses and logs to defeat injection/exfiltration.
3. **Pseudonymous Attribution:** Only software-bound `device_id` is transmitted. Employee identity fields (`user_id`, email, name) are completely omitted.

---

## 6. Conditions of Approval (`PROPOSED` for Human Review)

The following conditions are recommended for executive endorsement:
1. **Condition 1 (Authoritative DB Isolation):** Zero connections, writes, or migrations may touch `data/skanda.sqlite`.
2. **Condition 2 (Additive DDL Integrity):** Migration `023` must be purely additive; existing tables must remain untouched.
3. **Condition 3 (Zero New Runtime Dependencies):** Schema validation must execute via zero-dependency deterministic TypeScript routines.
4. **Condition 4 (Privacy Canary Gate):** Automated synthetic canary tests (`SG-PRV-01` to `SG-PRV-04`) must pass with 100% verified zero canary leakage before any code merge.
5. **Condition 5 (Independent Assurance Gate):** An independent human validator must certify the implementation dossier prior to technical acceptance.

---

## 7. Explicit Exclusions (Strictly NOT Authorized by This Approval)

The following activities are **EXPLICITLY EXCLUDED** from this approval scope:
- Parent Increment 4 full-phase implementation approval (enforcement, attachments, DOM interception).
- Real-Time Monitoring (RTM) implementation (query endpoints, dashboards, alerting).
- Employee-attributable monitoring capabilities and user-level analytics.
- Identity reveal workflows and employee re-identification.
- Production deployment, staging deployment, cloud hosting, or public release.
- Extension store publishing or enterprise webstore updates.
- Cryptographic capability unlocks or activation-lock toggling (`LIVE_TELEMETRY_INGESTION`).
- Direct mutations or schema operations on persistent production databases.
- Any file path or capability not explicitly listed in Section 3.

---

## 8. Blank Human Executive Decision & Governance Record

*(To be completed by designated human authorities only; must not be pre-populated or inferred by AI)*

### 8.1 Governance Sign-Off

| Governance Item | Executive Decision (APPROVE / REJECT / CONDITIONAL) | Approver Full Name | Corporate Role / Title | Date (UTC) | Formal Governance Reference / Ticket ID | Recorded Human Conditions / Notes |
|:---|:---|:---|:---|:---|:---|:---|
| **Parent Increment 4 Implementation Gate (G-01..14)** | `[                      ]` | `[                ]` | `[                      ]` | `[          ]` | `[                                    ]` | `[                                    ]` |
| **Stage G Implementation Permissions (SG-P-01..08)** | `[                      ]` | `[                ]` | `[                      ]` | `[          ]` | `[                                    ]` | `[                                    ]` |
| **Gating Technical Decisions (SG-D-01..11)** | `[                      ]` | `[                ]` | `[                      ]` | `[          ]` | `[                                    ]` | `[                                    ]` |
| **Appointment of Independent Human Validator** | `[                      ]` | `[                ]` | `[                      ]` | `[          ]` | `[                                    ]` | `[                                    ]` |

### 8.2 Architectural Decisions Disposition (`SG-D-01` to `SG-D-12`)

| Decision ID | Decision Title | Human Disposition (APPROVE / REJECT / DEFER) | Approver Name | Date (UTC) | Mandatory Conditions |
|:---|:---|:---|:---|:---|:---|
| **`SG-D-01`** | Dedicated Table `aig_telemetry_events_v2` | `[                      ]` | `[                ]` | `[          ]` | `[                                    ]` |
| **`SG-D-02`** | Versioned Payload on Existing Endpoint | `[                      ]` | `[                ]` | `[          ]` | `[                                    ]` |
| **`SG-D-03`** | Embedded Detections Collection | `[                      ]` | `[                ]` | `[          ]` | `[                                    ]` |
| **`SG-D-04`** | Unknown-Field Rejection & Anti-Reflection | `[                      ]` | `[                ]` | `[          ]` | `[                                    ]` |
| **`SG-D-05`** | 50-Event / 256 KB / 8 KB Size Caps | `[                      ]` | `[                ]` | `[          ]` | `[                                    ]` |
| **`SG-D-06`** | Retention Schedule (90d Operational / 365d Compliance) | `[                      ]` | `[                ]` | `[          ]` | `[                                    ]` |
| **`SG-D-07`** | Server-Derived Severity Ownership | `[                      ]` | `[                ]` | `[          ]` | `[                                    ]` |
| **`SG-D-08`** | Clock Skew ($\pm 300$ s) & Max Age (86,400 s) | `[                      ]` | `[                ]` | `[          ]` | `[                                    ]` |
| **`SG-D-09`** | 7-Day Deduplication Window & Conflict Status | `[                      ]` | `[                ]` | `[          ]` | `[                                    ]` |
| **`SG-D-10`** | Shared Contract in `types.ts` | `[                      ]` | `[                ]` | `[          ]` | `[                                    ]` |
| **`SG-D-11`** | Dual-Schema Parser & Backward Compatibility | `[                      ]` | `[                ]` | `[          ]` | `[                                    ]` |
| **`SG-D-12`** | Production PostgreSQL 15+ & Fleet Capacity Input | `[                      ]` | `[                ]` | `[          ]` | `[                                    ]` |
