# SKANDA 2.0 – SaaS Customer Lifecycle Architecture & Entitlements
**Document Reference:** `docs/skanda-2.0/15-saas-customer-lifecycle-architecture.md`  
**Execution Gate:** Gate 2 – Deliverable 15  
**Timestamp:** 2026-11-13T11:05:00+05:30  
**Status:** Complete Architecture Specification  

---

## Document Metadata

- **Purpose:** Architect the commercial SaaS customer lifecycle for SKANDA 2.0. Define the 16 sequential lifecycle stages from initial registration through subscription provisioning, trial management, usage metering, entitlement enforcement, payment dunning, tenant suspension, data export, and cryptographic data deletion. Establish tiered subscription models (Starter, Growth, Enterprise) without allowing commercial entitlements to ever override security permissions, and specify billing integration contracts without premature vendor lock-in.
- **Sources Inspected:**
  - `server/billingRoutes.ts:1-120` (Active Stripe billing webhook and entitlements endpoints)
  - `src/components/modules/EnterpriseSaaSHub.tsx:1-420` (Subscription management and tier visualizer)
  - `docs/skanda-2.0/01-architecture-assessment.md` & `02-feature-inventory.md`
  - SOC 2 Type II Common Criteria CC6.8 (Disposal of Assets & Data Retention)
- **Key Findings:**
  1. Existing billing logic in `billingRoutes.ts` was partially stubbed; entitlements were evaluated using basic boolean flags that did not meter AI query volume or storage bytes.
  2. A critical security principle must be established: **Commercial entitlements control feature availability (e.g. Can this tenant activate ISO 42001?), but NEVER grant or override security permissions (e.g. Can this specific user approve a policy?).**
  3. Customers require a self-service "Tenant Data Export" capability to satisfy ISO 27001 vendor lock-in avoidance and GDPR/DPDP data portability mandates.
- **Open Questions:**
  1. *Billing Provider Abstraction:* How should billing gateways be handled? (*Decision: Define a generic `IBillingGateway` interface supporting Stripe as the primary implementation, with mock providers for local development and offline enterprise billing*).

---

## 1. The 16-Stage SaaS Customer Lifecycle

```mermaid
flowchart TD
    subgraph Acquisition [Acquisition & Onboarding]
        S1[1. Customer Registration] --> S2[2. Email Verification]
        S2 --> S3[3. Tenant Provisioning]
        S3 --> S4[4. Organisation Setup]
        S4 --> S5[5. Subscription Selection]
        S5 --> S6[6. 14-Day Full Trial Activation]
    end

    subgraph Operation [Active Operation & Metering]
        S6 --> S7[7. Feature Entitlements Enforced]
        S7 --> S8[8. Continuous Usage Metering]
        S8 --> S9[9. Subscription Upgrades / Downgrades]
    end

    subgraph Dunning [Dunning & Exception Handling]
        S9 --> S10[10. Payment Failure Notification]
        S10 --> S11[11. 14-Day Grace Period & Dunning]
        S11 --> S12[12. Tenant Suspension / Read-Only]
        S12 --> S13[13. Payment Recovery & Reactivation]
    end

    subgraph Offboarding [Offboarding & Governance]
        S12 --> S14[14. Self-Service Data Export Package]
        S14 --> S15[15. Tenant Offboarding & Archive]
        S15 --> S16[16. Cryptographic Data Deletion / Zero-Fill]
    end
```

---

## 2. Detailed Lifecycle Stage Specifications

---

### Stage 1: Customer Registration
- **Event:** User submits email and corporate name on signup portal.
- **System Action:** Validates domain is corporate (blocks free mail domains in production mode); creates unverified tenant record in `tenants` with status `PENDING_VERIFICATION`.
- **Security Check:** IP rate limiting (10 signups/hour per IP); bot protection with invisible CAPTCHA.

### Stage 2: Email Verification & Workspace Activation
- **Event:** User clicks single-use magic link or enters 6-digit OTP sent via email.
- **System Action:** Verifies token signature within 15-minute window; marks user email as verified; sets tenant status to `ACTIVE_TRIAL`.
- **Security Check:** Token is single-use; invalidated immediately upon verification in database.

### Stage 3: Tenant Provisioning & Isolated Storage
- **Event:** Workspace initialization triggered.
- **System Action:** Generates immutable `tenant_id` (UUIDv4); creates isolated directory paths for evidence storage (`vault/{tenant_id}/`); initializes WORM audit ledger genesis block; seeds master normative framework catalogs.
- **Security Check:** Verifies tenant partition isolation; zero data seeded from other tenants (Zero Fake Data Protocol).

### Stage 4: Organisation Setup & Context Definition
- **Event:** User completes Steps 3–6 of the guided onboarding wizard (legal name, industry, operating locations).
- **System Action:** Creates primary record in `organisations` and initializes draft `organization_scopes`.

### Stage 5: Subscription Selection
- **Event:** User selects their target tier (Starter, Growth, Enterprise).
- **System Action:** Binds selected tier plan ID to `tenant_subscriptions` with 14-day trial flag.

### Stage 6: 14-Day Full-Feature Trial Activation
- **Event:** Trial starts immediately without requiring credit card upfront.
- **System Action:** Grants temporary **Growth Tier** entitlements for 14 days, allowing the user to experience AI policy generation, automated cloud discovery, and guided implementation.
- **UX Indicator:** Persistent, friendly header banner: *"Trial Day 3 of 14: You have 11 days remaining on your full-featured trial. [Add Payment Method]"*.

### Stage 7: Feature Entitlements Enforcement
- **Event:** User accesses platform modules.
- **System Action:** The API gateway executes the `verifyEntitlement` middleware:
  ```typescript
  export const verifyEntitlement = (requiredFeature: keyof TenantEntitlements) => {
    return (req: Request, res: Response, next: NextFunction) => {
      const entitlements = req.tenant.entitlements;
      if (!entitlements[requiredFeature]) {
        return res.status(403).json({
          type: "https://api.skanda.io/errors/UPGRADE_REQUIRED",
          title: "Plan Upgrade Required",
          status: 403,
          detail: `Your current plan (${req.tenant.planName}) does not include ${requiredFeature}. Upgrade to Growth or Enterprise to unlock this capability.`,
          upgradeUrl: "/admin/subscription"
        });
      }
      next();
    };
  };
  ```

### Stage 8: Continuous Usage Metering
- **Event:** User performs metered actions (submits AI Copilot queries, uploads evidence files, invites users).
- **System Action:** Increments monthly counters in `entitlement_usage_ledger`. When usage reaches 80% and 100% of plan limits, warning emails are dispatched to the Tenant Admin.

### Stage 9: Subscription Upgrades & Downgrades
- **Event:** Tenant Admin changes plan tier in `/admin/subscription`.
- **System Action:**
  - *Upgrade:* Immediately unlocks higher entitlements and prorates billing via Stripe webhook.
  - *Downgrade:* Schedules plan change for the end of the current billing cycle. Displays an explicit warning modal if current usage exceeds lower tier limits (e.g. "You have 3 active frameworks; Starter includes 1. Please archive 2 frameworks before downgrading").

### Stage 10: Payment Failure Notification
- **Event:** Stripe dispatches `invoice.payment_failed` webhook.
- **System Action:** Logs failure event; sends urgent notification email to Billing Admins with a secure payment update link; enters Stage 11.

### Stage 11: 14-Day Grace Period & Automated Dunning
- **Event:** Unpaid invoice remains open.
- **System Action:**
  - Days 1–7: Full platform access continues; prominent warning banner in app header.
  - Days 8–14: Warning escalates to yellow modal prompt on login; daily automated dunning emails.

### Stage 12: Tenant Suspension (Read-Only Mode)
- **Event:** Invoice remains unpaid after 14-day grace period.
- **System Action:** Tenant status updated to `SUSPENDED_READ_ONLY`:
  - Users can log in and view existing policies, reports, and evidence.
  - All write operations (new evidence, policy changes, AI queries, automated CCM scans) are blocked with HTTP 403 `TENANT_SUSPENDED`.
  - Public Customer Trust Center remains online for 30 additional days to protect enterprise buyer relationships.

### Stage 13: Payment Recovery & Instant Reactivation
- **Event:** Tenant Admin enters valid payment method; Stripe confirms `invoice.paid`.
- **System Action:** Tenant status immediately restored to `ACTIVE`; all write restrictions removed within 5 seconds; confirmation email dispatched.

### Stage 14: Self-Service Tenant Data Export Package
- **Event:** Tenant Admin clicks *"Export Complete Organization Archive"* in `/admin/subscription`.
- **System Action:** Compiles an offline, vendor-neutral compliance archive:
  - All policies exported in Markdown and PDF.
  - Complete Risk Register exported in Excel / CSV.
  - Statement of Applicability exported in Excel.
  - All evidence files with digital SHA-256 manifest.
  - Complete WORM audit log in JSONL format.
- **Security Check:** Requires Tenant Admin role + Step-Up MFA confirmation.

### Stage 15: Tenant Offboarding & De-Provisioning
- **Event:** Customer formally terminates contract or requests account closure.
- **System Action:** All active user sessions revoked immediately; API access disabled; integrations disconnected; tenant marked `OFFBOARDED`.

### Stage 16: Cryptographic Data Deletion & Zero-Fill
- **Event:** 90 days following offboarding (or immediately upon verified GDPR/DPDP "Right to Erasure" request).
- **System Action:**
  - Physical evidence files overwritten with zero-byte padding and deleted from S3 storage buckets.
  - Tenant records purged from database tables (`DELETE FROM tenants WHERE id = ?`).
  - Cryptographic deletion certificate generated with timestamp and SHA-256 confirmation, delivered to customer legal contact.

---

## 3. Tiered Entitlements Architecture

```
+--------------------------------------------------------------------------------------------------------+
|                                    SKANDA 2.0 SUBSCRIPTION TIERS                                       |
+---------------------+----------------------------+----------------------------+------------------------+
| CAPABILITY / METER  | STARTER (SMB / SEED)       | GROWTH (SERIES A/B SCALE)  | ENTERPRISE (GLOBAL)    |
+---------------------+----------------------------+----------------------------+------------------------+
| **Target Customer** | 1–25 employees; 1st audit  | 25–250 employees; multi-fw | 250+ employees; CISO   |
| **Experience Mode** | Mode A (Guided Compliance) | Mode A & Mode B (Pro GRC)  | Modes A, B, and C (CCM)|
| **Framework Limit** | 1 Framework (ISO 27001 or  | Up to 3 Active Frameworks  | Unlimited Active &     |
|                     | SOC 2 Type I/II)           | (e.g. ISO 27001+42001+SOC2)| Custom Frameworks      |
| **User Seats**      | Up to 5 User Seats         | Up to 25 User Seats        | Unlimited Seats        |
| **Departments**     | 1 Department (Unified)     | Up to 5 Departments        | Unlimited Departments  |
| **AI Copilot**      | 100 Queries / Month        | 1,000 Queries / Month      | 10,000 Queries / Month |
| **Evidence Storage**| 5 GB Secure Storage        | 50 GB Secure Storage       | 500 GB+ Dedicated S3   |
| **Evidence Ingest** | Manual Upload & Dropzone   | Manual + Google/M365 Sync  | Full Cloud/IdP/API Sync|
| **Monitoring**      | Manual Assessment Reviews  | Weekly Automated Scans     | 24/7 Continuous CCM    |
| **Integrations**    | Google Workspace, GitHub   | AWS, GCP, Azure, Okta      | Custom Webhooks & ZTNA |
| **Reporting**       | Executive 1-Pager (PDF)    | Full Audit Pack + SoA Diff | Board Risk Committee   |
|                     |                            |                            | Deck + FAIR Simulator  |
| **Auditor Portal**  | Standard ZIP Export        | Auditor Clean Room Link    | Dedicated Clean Room + |
|                     |                            | (1 Auditor seat)           | Multi-Auditor Sampling |
| **Trust Center**    | Basic Watermarked Page     | Custom Branded Trust Center| Custom Domain + NDA    |
+---------------------+----------------------------+----------------------------+------------------------+
```

---

## 4. Architectural Separation of Entitlements vs Security Permissions

```mermaid
flowchart LR
    subgraph Request [Incoming API Request]
        UserReq[User Action: e.g. POST /api/v1/policy-governance/documents/publish]
    end

    subgraph Layer1 [Layer 1: Commercial Entitlement Gate]
        EntitlementCheck{Tenant Entitlement?}
        EntitlementCheck -- No --> 403Ent[403 Upgrade Required: Plan does not include Policy Studio]
    end

    subgraph Layer2 [Layer 2: Multi-Tenant Boundary Gate]
        TenantCheck{Tenant Scoping Verified?}
        TenantCheck -- No --> 403Ten[403 Forbidden: Cross-Tenant Access Violation]
    end

    subgraph Layer3 [Layer 3: RBAC / ABAC Permission Gate]
        PermCheck{User Holds 'policies:approve'?}
        PermCheck -- No --> 403Perm[403 Forbidden: User role lacks approval permission]
    end

    subgraph Execution [Execution]
        Success[Execute Business Logic & Log WORM Audit Entry]
    end

    UserReq --> Layer1
    Layer1 -- Yes --> Layer2
    Layer2 -- Yes --> Layer3
    Layer3 -- Yes --> Execution
```

### Architectural Guarantees:
1. **Never Bypass Security:** A tenant purchasing the Enterprise tier does not automatically grant all its users administrator rights. Every request still requires explicit RBAC permission evaluation.
2. **Deterministic Enforcement:** Entitlement checks occur at the API middleware layer before database transactions begin, preventing resource waste on unauthorized feature calls.
3. **Offline & Self-Hosted Capability:** Entitlements can be verified via signed cryptographic license tokens (`skanda_license.jwt`), ensuring that air-gapped on-premise enterprise deployments function smoothly without calling external billing APIs.
