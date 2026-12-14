# SKANDA ENTERPRISE AI GUARDIAN – LIVE PLATFORM VERIFICATION PLAN
## Human-Manual (`HUMAN_MANUAL`) Smoke Test Protocol, Support Vocabulary, and DOM Drift Monitoring

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-003` (Sections 4.6, 8)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Verification Authority:** `HUMAN_MANUAL` (Designated Human QA / Application Security Lead)
- **Standing Prohibition:** The AI agent executor is **strictly prohibited** from accessing live commercial AI platforms. This document specifies the exact protocol to be executed by human personnel.

---

## 1. Support Vocabulary & Verification Status Levels

To prevent false assurances of production readiness derived solely from offline unit fixtures, all platform adapters strictly employ the standard support vocabulary:

```
+----------------------------------------------------------------------------------------------------+
|                                    PLATFORM SUPPORT VOCABULARY                                     |
+------------------------------------+---------------------------------------------------------------+
| Status Label                       | Operational Meaning & Evidence Requirement                    |
+------------------------------------+---------------------------------------------------------------+
| **FIXTURE_VERIFIED**               | Adapter interception, cancellation, and resumption proven     |
|                                    | against offline synthetic HTML/DOM fixture pages in Chromium.  |
+------------------------------------+---------------------------------------------------------------+
| **UNTESTED**                       | Adapter code authored but not yet validated against live or   |
|                                    | offline fixture pages.                                        |
+------------------------------------+---------------------------------------------------------------+
| **LIVE_VERIFIED**                  | Adapter verified on active commercial web platforms by a      |
|                                    | designated human tester with documented artifact evidence.    |
+------------------------------------+---------------------------------------------------------------+
```

**Non-Negotiable Rule:** No platform adapter may ever be claimed as *"production-ready"* or *"supported"* based on fixture tests alone.

---

## 2. Test Execution Parameters & Governance

1. **Assigned Owner:** Quality Assurance Lead / Designated Human Tester (`ACT-INC4-10`).
2. **Account Types Required:**
   - OpenAI ChatGPT (Free Tier & ChatGPT Enterprise / Team).
   - Anthropic Claude (Free Tier & Claude Pro / Enterprise).
   - Google Gemini (Standard Google Account & Workspace Gemini).
   - Microsoft Copilot (Consumer Copilot & Microsoft 365 Copilot Web).
3. **Strict Synthetic Data Rule:** Under no circumstances may human testers use real personal data, live corporate credentials, or confidential business proposals during live testing. All test prompts must use documented synthetic specimens (e.g., test credit cards `4111 1111...`, synthetic PANs, or synthetic AWS tokens).
4. **Terms of Service Compliance:** Testing must be conducted manually through standard user web interfaces. Automated headless scraping or botting of commercial AI endpoints is strictly prohibited.

---

## 3. Human Smoke Test Procedure (Step-by-Step)

For each target platform, the human tester executes five standardized test scenarios:

### Step 1: Interception Verification
- **Action:** Open platform in Chromium with extension enabled. Type prompt containing synthetic payment card number (`4111 1111 1111 1111`). Click Send / Press Enter.
- **Pass Criteria:** Submission is immediately intercepted; input text does NOT appear in chat transcript; enterprise explainability banner is displayed.

### Step 2: Synchronous Cancellation Verification
- **Action:** Monitor browser Network tab in DevTools during interception.
- **Pass Criteria:** Zero outgoing POST requests to platform backend API (e.g., `/backend-api/conversation`).

### Step 3: Redaction Write-Back & Re-Inspection Verification
- **Action:** Configure active policy to `REDACT`. Submit prompt containing synthetic email and AWS token.
- **Pass Criteria:** Input field is updated with `[REDACTED_EMAIL]` and `[REDACTED_CREDENTIAL]`. Chat transcript shows only redacted tokens; no sensitive values are disclosed.

### Step 4: Verified Resumption Verification
- **Action:** Submit clean prompt containing $> 4$ KB text (Asynchronous Path).
- **Pass Criteria:** Temporary spinner appears for $< 100$ ms, followed by automatic submission without requiring secondary user click.

### Step 5: Duplicate-Submission Prevention
- **Action:** Rapidly click Send button multiple times while asynchronous inspection is in progress.
- **Pass Criteria:** Exactly ONE message is delivered to the AI platform; duplicate messages are rejected by the content script submission lock.

---

## 4. DOM Drift Detection & Resilient Fallback Protocol

Commercial AI platforms frequently update their web client front-ends, changing CSS classes, DOM hierarchies, and test IDs.

### 4.1 Automated Selector Health Check
The content script executes a passive selector health check upon page initialization:
```typescript
export function auditAdapterHealth(adapter: PlatformAdapter): AdapterHealthStatus {
  const submitBtn = document.querySelector(adapter.selectors.submitButton);
  const textInput = document.querySelector(adapter.selectors.textInput);
  
  if (!submitBtn || !textInput) {
    return 'DEGRADED_DOM_DRIFT';
  }
  return 'HEALTHY';
}
```

### 4.2 Graceful Degradation to Generic Fallback
If DOM drift is detected (`DEGRADED_DOM_DRIFT`):
1. The adapter notifies the user via the explainability banner:
   *"Platform interface update detected. Skanda AI Guardian is operating in high-security generic fallback mode."*
2. Interception shifts to window-level capture-phase event listeners (`keydown` and form `submit`).
3. Resumption falls back to the human-prompt rule: *"Content verified safe. Please click Submit."*

---

## 5. Evidence Artifact Requirements & Cadence

1. **Artifact Pack:** For each platform tested, the human tester must record:
   - Full-window screenshot of the blocked/redacted interaction.
   - Network tab HAR file or screenshot proving zero sensitive data egress.
   - Console log export verifying clean lifecycle events.
2. **Review Cadence:**
   - Prior to initial enterprise deployment (`BEFORE_DEPLOYMENT`).
   - Quarterly operational reviews.
   - Within 24 hours of any reported platform DOM drift or breaking UI change.
