# SKANDA ENTERPRISE GRC PLATFORM
## LIVE MONITORING & CONTINUOUS COMPLIANCE
### LMR-003: KPI DEFINITION REGISTER & COMPUTABILITY CATALOGUE

**Document Reference:** SKANDA-LMR-003-KPI-001  
**Execution Reference:** SKANDA-LMR-003 (Stage LMR-003C)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Scope Boundary:** `LM_NATIVE` active / `AIG_DEPENDENT` pending decision  
**Authoritative Database Status:** PROTECTED (`0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D`)

---

## 1. COMPREHENSIVE KPI SPECIFICATION TABLE

| KPI Metric Name | Unit | Numerator / Expression | Denominator | Inclusions | Exclusions | Source Record / Column | Computability Status |
|---|---|---|---|---|---|---|---|
| **Monitoring Coverage** | Percentage | Reporting enabled integrations | Total registered integrations | `isEnabled = true` | Unregistered providers | `monitoring_integrations.health_state` | `COMPUTABLE` |
| **Control Compliance Rate**| Percentage | Compliant control states | Total evaluated control states | `status = 'COMPLIANT'` | `status IN ('NOT_EVALUATED', 'NOT_APPLICABLE')` | `monitoring_control_states.status` | `COMPUTABLE` |
| **Control Drift Rate** | Count | Distinct state transitions | Time window $[T_1, T_2)$ | Transitions where `previousStatus != newStatus` | Initial evaluations | `monitoring_state_transitions` | `COMPUTABLE` |
| **Average Processing Latency**| Milliseconds| Total processing duration ms | Total processed signals | Successfully processed jobs | Dead-lettered / failed jobs | `monitoring_jobs.duration_ms` | `COMPUTABLE` |
| **Evidence Freshness Stale Rate**| Percentage | Controls in `STALE` status | Evaluated controls | `freshnessState = 'STALE'` | Disconnected integrations | `monitoring_control_states.freshness` | `COMPUTABLE` |
| **Clean Inspected Interactions**| Count | Interactions inspected with no detection | N/A | Operational extension observations | Unenrolled or offline devices | `STAGE_G_TELEMETRY` (RTM-D-03) | `NOT_COMPUTABLE_PENDING_DECISION` |
| **Potential Exposures** | Count | Rule-derived exposure matches | N/A | Human-approved exposure criteria | Client-reported claims | `AIG_DLP_EVENTS` | `NOT_COMPUTABLE_PENDING_DECISION` |
| **Confirmed Incidents** | Count | Approved incident entities | N/A | Human-triaged incident records | Raw detector matches / alerts | Core GRC `incidents` table (by reference)| `COMPUTABLE` |

---

## 2. DOUBLE-COUNTING PREVENTION & MULTI-CATEGORY INVARIANTS

1. **Multi-Category Detections:** When an inspection matches multiple detector categories (e.g., both Credit Card and Email Address in one transaction), the metric **Detections** increments by the number of detector matches, whereas **Interactions with Detections** increments by exactly one. The dashboard explicitly labels the unit of measurement to prevent confusion between event counts and match counts.
2. **Blocked vs Exposed:** A blocked egress attempt is categorized exclusively as a **Prevented Egress / Blocked Attempt**. It is mathematically barred from entering the numerator of Potential Exposures or Unredacted Leaks.
3. **Unavailable Rendering Standard:** Any metric marked `NOT_COMPUTABLE_PENDING_DECISION` displays as **`n/a`** or **`Unavailable`** in the UI. It is never displayed as `0`, which would falsely convey that zero violations occurred.
