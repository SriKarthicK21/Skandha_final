# SKANDA NAVIGATOR: TEST STRATEGY & VERIFICATION PROTOCOL
## Multi-Tiered Verification, Synthetic Oracles, Security Assertions & Regression Harness — Phase NAV-0

---

### 1. Testing Philosophy & Standards

In accordance with Section 13 and Section 18:
1. **Synthetic Data Exclusively:** All tests execute against synthetic, labeled test fixtures (e.g. `SYNTHLAND_ENTERPRISE_ORG`, `SYNTH_TOUR_001`). Zero real customer or production data is used.
2. **Negative Tests Equal Positive:** Every authorization check, input validation, and state machine transition has as many negative rejection tests as positive success tests.
3. **Zero Weakening of Baselines:** Existing test suites must remain 100% passing. Zero test deletions, skips, or loosened assertions.
4. **Honest Exit Code Reporting:** Test results must report exact commands, real process exit codes, and assertion counts.

---

### 2. Multi-Tiered Test Architecture

```
                 ▲
                / \
               /   \
              / E2E \       Tier 4: End-to-End Persona Scenarios (6 Personas)
             /-------\
            / Security\     Tier 3: Tenancy, IDOR, Injection & Mode P Assertions
           /-----------\
          / Integration \   Tier 2: API Routes, DB Isolation, Outbox & Event Tests
         /---------------\
        /    Unit Tests   \ Tier 1: State Machines, Deduplication, Ranking Math
       /-------------------\
```

#### Tier 1: Unit Test Coverage
- **State Machine Invariants:** Full transition matrix for recommendations (6 states) and guidance (5 states).
- **Priority Ranking Math:** Property-based sorting assertions ensuring Critical Risks always outrank operational reviews.
- **Deduplication Engine:** Verifies that multiple events targeting the same entity update existing recommendations rather than spawning duplicates.
- **Content Sanitization:** Verifies that script tags, `javascript:` pseudo-protocols, and malicious event handlers are stripped.

#### Tier 2: Integration Test Coverage
- **API Endpoint Contracts:** 14 endpoints tested with valid and invalid DTOs, verifying HTTP status codes and error payloads.
- **Tenant Context Enforcement:** Verifies that changing `tenant_id` in request headers or body is rejected or ignored.
- **Event Outbox Processing:** Simulates outbox broker dispatches; verifies idempotent consumer handling.
- **AI Gateway Seam (Mode P):** Verifies that AI queries in Mode P return styled unavailable states without outbound network egress.

#### Tier 3: Security & Isolation Test Coverage
- **`SEC-NAV-01` (Tenant Isolation):** Tenant A attempts to read Tenant B's recommendations or tour progress $\to$ Returns `404 Not Found`.
- **`SEC-NAV-02` (Global Content Write Block):** Tenant user attempts to edit a global guidance definition $\to$ Returns `403 Forbidden`.
- **`SEC-NAV-03` (Privilege Escalation Block):** User changes `experience_mode` to `CONSULTANT` and probes administrative endpoints $\to$ Returns `403 Forbidden`.
- **`SEC-NAV-04` (Four-Eyes Enforcement):** Author of guidance definition attempts to approve it $\to$ Returns `403 Forbidden` (Trigger rejection).
- **`SEC-NAV-05` (AI Egress Trap):** Network-level assertion verifying 0 bytes transmitted outside localhost during AI guidance requests.

#### Tier 4: End-to-End Persona Scenarios
- **Scenario A (Non-Technical Lead):** Guided Mode $\to$ Welcome Tour $\to$ Contextual Guidance $\to$ Save Draft Task $\to$ Resume.
- **Scenario B (Experienced CISO):** Professional Mode $\to$ Collapsed Guidance $\to$ Direct NBA Review $\to$ Dismiss with Justification.
- **Scenario C (External Consultant):** Consultant Mode presentation $\to$ Cross-tenant access denied without explicit grant.
- **Scenario D (Returning User):** Restores exact last active task from server-side resume pointer.
- **Scenario E (Framework Expansion):** Adding a new framework preserves completed task history in a new versioned roadmap.
- **Scenario F (Tenant Isolation):** Two concurrent sessions from Tenant Alpha and Tenant Beta never observe each other's data.

---

### 3. Accessibility & Layout Verification Methodology

- **Automated DOM Query Testing:** Emulate screen reader navigation via `@testing-library/dom` verifying `aria-live`, `role="dialog"`, and focus traps.
- **Measured Layout Assertions:** Programmatically measure DOM element bounding boxes at viewports $1920\text{px}$, $1024\text{px}$, and $390\text{px}$ to verify zero element clipping, zero negative margins, and zero horizontal overflow (`scrollWidth <= clientWidth`).
- **Pseudo-Locale Harness:** Render views with pseudo-locale strings ($30\%$ text expansion); assert that text containers dynamically expand without truncating labels.
