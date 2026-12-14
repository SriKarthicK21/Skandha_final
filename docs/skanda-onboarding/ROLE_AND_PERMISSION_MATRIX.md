# SKANDA ADAPTIVE TENANT ONBOARDING — Role & Permission Matrix

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| Document ID | `SKD-ONB-ROLE-001` |
| Governing Directive | `docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md` (Section 8 & Section 12 [Decision 6 & 7]) |
| Author | Principal Enterprise SaaS Architect, Senior Security Engineer |
| Status | **AUTHORITATIVE ACCESS CONTROL & DELEGATION POLICY SPECIFICATION** |

---

## 1. Enterprise Role Definitions in Onboarding

| Role Code | Role Title | Functional Scope & Responsibility | Tenant Scope |
|---|---|---|---|
| **`PLATFORM_ADMIN`** | Platform Administrator | Global platform infrastructure monitoring, tenant provisioning oversight, audit ledger review. Cannot mutate client answers without explicit invitation. | Cross-Tenant (Global) |
| **`COMPANY_ADMIN`** | Company Administrator | Organization executive or startup founder. Full authority to initialize sessions, edit profiles, approve scope, invite collaborators, and activate workspaces. | Single Tenant (Own) |
| **`CISO`** | Chief Information Security Officer | Information security authority. Edits security, cloud infrastructure, and data classification stages; reviews and approves compliance scope. | Single Tenant (Own) |
| **`GRC_MANAGER`** | Compliance & Risk Manager | Lead compliance specialist. Configures framework selections, coordinates stage assignments, reviews quality gaps, and assists in final review. | Single Tenant (Own) |
| **`DEPARTMENT_CONTRIBUTOR`** | Section Contributor (HR, IT, Ops) | Delegated stakeholder. Authorized to answer questions in their assigned stages (e.g., IT Lead in Stage 3/4; HR Lead in Stage 7). Cannot activate workspace. | Single Tenant (Own) |
| **`EXTERNAL_AUDITOR`** | Independent Third-Party Auditor | Read-only cleanroom access to verified onboarding session data and cryptographic audit ledger. Cannot modify data or approve scope. | Single Tenant (Audited) |
| **`CONSULTANT`** | External GRC Consultant | Delegated advisory specialist managing client onboarding. Requires explicit, time-bound client authorization grant. | **BLOCKED_BY_DEPENDENCY** |

---

## 2. Onboarding RBAC Permission Matrix

| Granular Permission Code | Permission Description | `PLATFORM_ADMIN` | `COMPANY_ADMIN` | `CISO` | `GRC_MANAGER` | `CONTRIBUTOR` | `AUDITOR` |
|---|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **`onboarding.read`** | View onboarding session status and stage answers | ✓ | ✓ | ✓ | ✓ | ✓ (Assigned) | ✓ (Read-Only) |
| **`onboarding.create`** | Initialize a new onboarding session for tenant | ✗ | ✓ | ✓ | ✓ | ✗ | ✗ |
| **`onboarding.update`** | Save answers, update profile, and autosave progress | ✗ | ✓ | ✓ | ✓ | ✓ (Assigned) | ✗ |
| **`onboarding.upload`** | Upload reference documents and certificates (ONB-3B) | ✗ | ✓ | ✓ | ✓ | ✓ | ✗ |
| **`onboarding.assign`** | Delegate stages or questions to specific team roles | ✗ | ✓ | ✓ | ✓ | ✗ | ✗ |
| **`onboarding.approve`** | Formally approve and lock statutory scope statement | ✗ | ✓ | ✓ | ✗ | ✗ | ✗ |
| **`onboarding.activate`** | Trigger final workspace provisioning and module activation | ✗ | ✓ | ✓ | ✗ | ✗ | ✗ |
| **`onboarding.admin`** | Reset session, purge draft data, manage feature flags | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ |

---

## 3. Single-Administrator Approval Policy (Decision 6)

1. **Context:** Early-stage startups and small businesses often operate with a single designated administrator who fulfills all business, IT, and security functions.
2. **Policy Provision:** A single authorized `COMPANY_ADMIN` is permitted to confirm onboarding declarations and approve the initial compliance scope statement without requiring a secondary approver.
3. **Audit Invariant:** When single-person approval occurs, the audit event explicitly records:
   ```json
   {
     "approvalMode": "single-person approval, no independent review",
     "actorEmail": "founder@startup.io",
     "actorRole": "COMPANY_ADMIN",
     "signOffTimestamp": "2026-11-19T13:30:00.000Z"
   }
   ```
4. **Segregation of Duties (SoD) Non-Negotiable:** Single-person approval applies **strictly to initial tenant onboarding configuration**. It is strictly prohibited from relaxing downstream Segregation of Duties rules in production GRC operations (e.g. policy publication, risk acceptance, exception granting, and control testing must adhere to standard SoD policies).

---

## 4. Team Invitation & Token Governance (Decision 7)

1. **Cryptographic Token Architecture:**
   * Tokens are generated using `crypto.randomBytes(32)` and signed via HMAC-SHA-256 using the tenant's derived key.
   * Format: `inv_<tenantId>_<randomHex>.<hmacSignature>`
   * Payload claims: `tenantId`, `invitedEmail`, `assignedRole`, `expiresAt` (Unix timestamp, 72-hour TTL), `nonce`.
2. **Single-Use Invariant:** Upon successful registration or authentication, the token is recorded as consumed in `onb_invitations` and cannot be replayed.
3. **Delivery Channel Gating:** In development and staging environments, invitation tokens are returned in API responses and displayed directly in the administrative UI for copy-pasting. Real email delivery via SMTP/SES is gated behind an explicit administrative approval gate and verified sending domain.
