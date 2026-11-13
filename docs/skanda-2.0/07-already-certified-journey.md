# 07 — Already-Certified Journey (Mode C)

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Reference customer | Scenario D: ISO/IEC 27001-certified organisation moving to continuous compliance |
| Existing assets | Continuous compliance engine (M29), live monitoring (M30), CAPA (M25), management review (M26), accreditation registry (`GlobalAccreditationRegistryModule`), evidence freshness service (`src/services/evidenceFreshnessService.ts`) |

## 1. Certification cycle model

ISO/IEC 27001 certification under accredited schemes typically follows a three-year cycle: initial certification, surveillance audits (normally annually in years 1 and 2), and a recertification audit before expiry. Exact timing is set by the certification body and accreditation rules — SKANDA records the dates from the certificate and the certification body's audit plan rather than assuming them. **[A — confirm per certification body]**

```mermaid
gantt
  title Certification cycle (illustrative — dates come from the customer's certificate)
  dateFormat YYYY-MM-DD
  section Certificate
  Certificate validity            :active, c1, 2026-01-15, 1095d
  section Audits
  Surveillance audit 1            :milestone, s1, 2027-01-10, 0d
  Surveillance audit 2            :milestone, s2, 2028-01-10, 0d
  Recertification audit           :milestone, r1, 2028-11-15, 0d
  section Continuous
  Internal audit programme        :i1, 2026-03-01, 1000d
  Management reviews              :m1, 2026-06-01, 900d
```

## 2. Journey

| # | Step | SKANDA does | Human does | Gate | Builds on |
|---|---|---|---|---|---|
| 1 | Onboard as certified | Mode C recommended when "certified = yes" | Selects Mode C | — | New |
| 2 | Record certification | Captures certificate number, standard & edition, scope statement, certification body, accreditation body, issue/expiry, audit plan; stores certificate file as evidence | Upload certificate; confirm data | Record approved by authorised user | `GlobalAccreditationRegistryModule`, `certificationVerificationEngine.ts` — persist server-side |
| 3 | Import baseline | Imports current SoA, risk register, policies, evidence index, open NCs from last audit | Confirm mappings | Imported items flagged `source=import`, status "requires attestation" | Import endpoints |
| 4 | Generate surveillance plan | Back-schedules from audit dates: internal audit coverage, management review, CAPA closure, evidence refresh, risk reassessment | Approve plan | Plan approved | Roadmap engine in "maintenance" template |
| 5 | Continuous monitoring | Control monitoring from integrations; drift alerts; evidence expiry; policy review dates; vendor reviews; awareness completion | Respond to alerts | — | M29, M30, M33 |
| 6 | Drift handling | Drift creates a finding draft with impacted controls/requirements | Triage: accept, fix (CAPA), or raise exception | Human decision logged | CAPA engine, exceptions |
| 7 | Surveillance readiness | Checklist: audit-programme coverage, open NCs, management review held, evidence current, scope changes notified | Authorised user records readiness decision | Decision logged | Replaces score-based readiness |
| 8 | Auditor engagement | Time-boxed clean room with approved evidence | External auditor reviews; records findings | Engagement closed; access revoked | M27 |
| 9 | Post-audit | Findings → CAPA with due dates aligned to certification body requirements | Close CAPA; verify effectiveness | CAPA closed | M25 |
| 10 | Recertification | Generates recertification roadmap; highlights changes in scope, standard edition and controls | Approve | — | Roadmap engine |

## 3. Continuous-compliance signals

| Signal | Source today | Status | Required change |
|---|---|---|---|
| Evidence expiry | `evidenceFreshnessService.ts` (client) | Partial | Server-side `expires_at`, scheduler, notifications |
| Control monitoring | `LiveMonitoringPipeline.ts`, connectors | Partial | Tenant-scoped connector credentials; ingestion authenticated (fix F-02) |
| Drift detection | `ControlDriftWorkspace`, CCM engine | Partial | Persist drift events per tenant |
| Risk reassessment | — | **Not found** (no schedule) | Review cadence per risk |
| Policy review | Policy lifecycle | Partial | Review-due scheduler |
| Vendor reviews | `TprmScheduledReminderService.ts` | Partial | Persist; tenant loop verified |
| Incident tracking | Incident command (client) | Partial | Server entity |
| Awareness tracking | Policy acknowledgements | Partial | Training records entity |
| AI governance monitoring | ISO 42001 module | Partial | AI system review cadence |
| Audit / management review scheduling | Audit calendar data (`auditCalendarData.ts`, static) | Stub | Scheduler entity |

## 4. Escalation workflow

```mermaid
stateDiagram-v2
  [*] --> Raised
  Raised --> Acknowledged: owner acknowledges (SLA 1)
  Raised --> Escalated_L1: SLA 1 breached → Dept Head
  Acknowledged --> InRemediation
  Escalated_L1 --> Escalated_L2: SLA 2 breached → GRC Manager
  Escalated_L2 --> Escalated_L3: SLA 3 breached → CISO
  InRemediation --> PendingVerification
  PendingVerification --> Closed: independent verifier approves
  PendingVerification --> InRemediation: rejected
  Closed --> [*]
```

All transitions are permission-checked server-side and written to the durable audit ledger.

## 5. Guardrails specific to Mode C

1. SKANDA never states that a certificate is "maintained" or "at risk" as fact; it reports objective conditions (e.g. "3 major nonconformities open past their agreed date").
2. Imported historical evidence is labelled as such and never satisfies a current-period requirement without re-approval.
3. Scope changes trigger a prompt to notify the certification body (customer obligation) — SKANDA records the notification decision.
