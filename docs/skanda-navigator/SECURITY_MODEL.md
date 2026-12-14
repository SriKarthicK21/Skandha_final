# SKANDA NAVIGATOR: SECURITY & PRIVACY MODEL
## Zero-Trust Architecture, Tenancy Contracts, RBAC/ABAC & Threat Mitigation — Phase NAV-0

---

### 1. Zero-Trust Architecture & Threat Model

Navigator processes guidance and tour interactions across varying tenant maturity levels. It is designed to assume zero implicit trust in the client, treating the frontend browser as an untrusted presentation node:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        ZERO-TRUST SECURITY MODEL                       │
│                                                                        │
│   [Untrusted Client] ──► [Edge TLS & Session Auth]                    │
│                                  │                                     │
│                                  ▼                                     │
│                     [RequestContext Derivation]                        │
│                     (actor_id, tenant_id, roles)                       │
│                                  │                                     │
│                                  ▼                                     │
│                     [PolicyRegistry ABAC Guard]                        │
│                                  │                                     │
│                                  ▼                                     │
│                     [Tenant-Predicate Isolation]                       │
│                                  │                                     │
│                                  ▼                                     │
│                     [DOMPurify / Sanitization]                         │
│                                  │                                     │
│                                  ▼                                     │
│                     [Append-Only SHA-256 Audit]                        │
└────────────────────────────────────────────────────────────────────────┘
```

#### STRIDE Threat Mitigation Register

| Threat Category | Threat Scenario | Technical Countermeasure | Test Verification ID |
| :--- | :--- | :--- | :--- |
| **Spoofing** | Caller injects `X-Tenant-ID` header to inspect another tenant's recommendations. | Edge gateway strictly strips client tenant headers; tenant is resolved from cryptographically verified server session JWT. | `SEC-NAV-01` |
| **Tampering** | Malicious user injects JavaScript into guidance content (`<script>alert(1)</script>`). | Content ingestion pipeline strictly rejects HTML; guidance is rendered as markdown via sanitized DOMPurify parser allowlist. | `SEC-NAV-02` |
| **Repudiation** | User denies dismissing a mandatory compliance recommendation. | Dismissals require mandatory justifications and are logged to `platform_audit_ledger` with immutable SHA-256 chaining. | `SEC-NAV-03` |
| **Information Disclosure** | Unauthorized employee inspects critical risk findings in recommendations. | Recommendation generation engine applies caller permissions; unauthorized categories are suppressed or generalized. | `SEC-NAV-04` |
| **Denial of Service** | Caller floods recommendation generation or tour reset endpoints. | Rate-limiting applied per IP and per tenant (max 120 req/min per user); caching on approved guidance definitions. | `SEC-NAV-05` |
| **Elevation of Privilege** | User switches experience mode to `CONSULTANT` to access other tenants. | `ExperienceMode` is strictly a presentation flag; zero tenant access grants are conferred by mode selection. | `SEC-NAV-06` |

---

### 2. Tenant Isolation Verification Contracts

1. **Static Tenant Predicate Enforcement:** Every SQL query executed against tenant-scoped tables (`navigator_user_preferences`, `navigator_tour_progress`, `navigator_recommendations`) must contain a parameterized `tenant_id = ?` predicate. Direct concatenation is prohibited.
2. **Global Master Protection:** Platform master tables (`navigator_tour_definitions`, `navigator_tour_steps`, `navigator_guidance_definitions`) have `tenant_id IS NULL`. Schema triggers and repository middleware reject any update/delete operations originating from tenant sessions.
3. **Cross-Tenant Cache Partitioning:** Any in-memory or Redis cache keys must include the tenant ID prefix (`nav:tenant:{tenantId}:rec:{id}`). Global guidance is cached strictly by version (`nav:global:guide:{code}:v{ver}`).

---

### 3. Segregation of Duties (Four-Eyes Principle)

- **Guidance & Tour Publishing:** Enforced by database triggers and API policy:
  ```sql
  CHECK (approved_by IS NULL OR approved_by <> created_by)
  ```
  A content administrator who drafts a tour or guidance definition cannot approve or publish it.
- **Scope & Task Approvals:** Compliance leads who complete tasks cannot self-approve them; approvals require independent review by an `AUTHORIZED_APPROVER`.

---

### 4. Privacy & Data Minimization (GDPR / DPDP)

- **Minimal Resume Pointers:** Activity resume records store only `resume_activity_id` and `resume_route`. Zero document content or sensitive inputs are stored in Navigator tables.
- **Right to Erasure (Crypto-Erase):** When a user or tenant is deleted, user preferences and tour progress records are hard-deleted or crypto-shredded via foreign key cascades.
- **Telemetry Anonymization:** Tour and guidance analytics record aggregate counts only. No free-text prompts, document titles, or employee PII are written to analytics logs.
