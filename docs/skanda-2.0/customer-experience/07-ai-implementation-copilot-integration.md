# 07 — AI Implementation Copilot Integration

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal.** No Copilot code changed in this gate. |
| Rule (R2) | **One Copilot.** Extend `/api/ai/copilot-chat`; do not add a second assistant, a second chat widget, or a second model client. |
| Rule (R7) | AI explains, drafts and suggests. It never approves, accepts risk, closes a finding, activates a framework or marks a control effective. |
| Rule (R4) | Every tool call is tenant-scoped from the verified token and permission-filtered. |

---

## 1. What exists today

| Element | Evidence | Assessment |
|---|---|---|
| Chat endpoint | `server.ts:4633-4678` (`POST /api/ai/copilot-chat`) | Exists |
| Readiness number injected into the prompt | `server.ts:4640` — `readinessScore = 96.4` as a **default constant** | **Violates R5.** A customer-facing answer can quote a number that is not computed from records |
| Response cache | `server.ts:4678` — md5 of the prompt, **no tenant or user component** | **Cross-tenant risk** (matches AI-Guardian finding class F-01/tenantless AI cache). Must be fixed before grounding |
| Model fallback | `executeGeminiWithFallback` (referenced in `server.ts`), `server/geminiAiChatRoutes.ts` | Exists |
| Client widget | `src/components/ai/AICopilotWidget.tsx:230` | Exists; floating button on every screen |
| Authorisation | `server.rbac.permissions.ts:152-160` (7 roles) | Exists for REST; **not** applied per-tool in the Copilot |
| Grounding tools | — | **Not found in repository.** The prompt is composed from client-supplied strings today |
| Audit of AI actions | — | **Not found in repository** as a dedicated AI action log |

**Consequence:** the Copilot cannot be pointed at tenant data until (a) the constant is removed, (b) the cache key includes tenant + user, (c) tool-level permission checks exist. These are prerequisites, not part of the guided UX work.

---

## 2. Target architecture

```
Browser (AICopilotWidget, unchanged UI)
   │  POST /api/ai/copilot-chat   { message, context:{conceptId?, moduleId?, activityId?} }
   ▼
server.ts  ── auth gate ──► resolveIdentity()  → tenantId, userId, permissions
   │
   ├─► Cache lookup:  key = sha256(tenantId | userId | permissionsHash | toolScope | promptHash)
   │
   ├─► Tool loop (server-side only until AI Guardian Gate 4 gateway lands)
   │      each tool: assertPermission(userId, permission) && tenantId filter in SQL
   │      returns { rows, citations[] }  — never raw table dumps
   │
   ├─► Prompt = system(fixed) + helpRegistry[conceptId] + toolResults(trimmed, labelled)
   │            + userMessage(sanitised, delimited as untrusted data)
   │
   └─► Response = { answer, citations[], suggestedAction? }   — no side effects
```

The model never receives a record the user could not open in the UI. The browser never supplies tenant, user, permissions or record ids for authorisation — only display context.

---

## 3. Grounding tool list

Each tool is a server function; the model chooses among them by name. Every tool is read-only except the two drafting tools, which write nothing.

| # | Tool | Answers | Permission required | Tenant filter | Returns (trimmed) |
|---|---|---|---|---|---|
| T1 | `getOrganisationProfile` | "What do we do?" — industry, size, locations | `organisation.read` | `tenant_id = :tenant` | ≤ 40 fields, no PII |
| T2 | `getFrameworks` | Confirmed/declined standards and the answers that triggered them | `frameworks.read` | ✔ | framework ids, status, trigger answer ids |
| T3 | `getJourneyState` | Current stage of 9, stage exit criteria met/unmet | `implementation.read` | ✔ | stage, blockers |
| T4 | `getActivities` | Activity list with state, owner, due, prerequisites | `implementation.read` | ✔ | ≤ 50 rows, projection only |
| T5 | `getNextAction` | **Calls the same deterministic ranker as `05` §3** | `implementation.read` | ✔ | 1 activity + reason code |
| T6 | `getControls` | Control status by **provenance** | `controls.read` | ✔ | id, title, provenance, evidence count |
| T7 | `getEvidence` | Evidence items and review status | `evidence.read` | ✔ | id, title, status, date — no file bytes |
| T8 | `getRisks` | Open risks, severity, treatment state | `risk.read` | ✔ | ≤ 30 rows |
| T9 | `getPolicies` | Policy versions and approval state | `policy.read` | ✔ | id, title, version, approver |
| T10 | `getFindings` | Open findings and CAPA due dates | `audit.read` | ✔ | id, severity, due, state |
| T11 | `getUserCapabilities` | What the current user may do | session only | n/a | permission names, no other users' data |
| T12 | `getHelpConcept` | The help registry entry for a concept id | none (public content) | n/a | level-2 text |
| T13 | `draftPolicySection` | Draft text for a policy section | `policy.write` (checked; draft only) | ✔ | draft text, **not saved** |
| T14 | `draftRiskDescription` | Draft risk wording | `risk.write` | ✔ | draft text, **not saved** |

Rules: no tool returns another tenant's row; no tool returns an unbounded list; no tool returns document bytes; `getUserCapabilities` is the only way the model learns what the user can do, and it is derived server-side from the session, never from the request body.

---

## 4. Answer contract

Every response is rendered as:

```
<answer — plain English, <= 120 words unless drafting>

Based on:
• Activity "Write your information security policy" (ACT-2026-0042)
• Evidence "Access review Nov 2026" (EV-…), status: Evidence submitted
• ISO/IEC 27001 Clause 5.2 (verified master data)

[Open the activity]  [Ask something else]
```

| Field | Requirement |
|---|---|
| `citations[]` | Each entry names a real record id and its type. If none, the answer must begin with "I don't have that information." |
| Unknown | The model must say **"I don't have that information."** — there is no fallback number, no estimate, no placeholder percentage |
| Wording of status | The answer uses the provenance label from `09` §3, never the word "compliant" on its own |
| Certification | May never state or imply that the customer is or will be certified (R6) |
| Next-action questions | "What should I do next?" → renders T5's output verbatim plus the same "Why this is next" sentence as the Journey screen |
| "How do I complete this?" | Steps from the activity definition, then `[Open the activity]`, which deep-links to the workspace |
| Drafting | Prefixed **"AI-drafted — requires review"**; the draft is returned to the UI for the user to edit and save through the normal human path; approval stays human |
| Language | 10th-standard reading level; expand acronyms on first use |

---

## 5. What the Copilot must never do

| Prohibited | Enforcement |
|---|---|
| Choose the next activity | `getNextAction` calls the deterministic ranker; the model cannot reorder |
| Approve, accept risk, close a finding, mark effective, activate a framework | No write tools exist for these; the REST layer requires a human session and SoD checks (`09` §5) |
| Read another tenant's data | Tenant comes from the token; every SQL statement has the tenant predicate; a test asserts two-tenant isolation per tool |
| Read data the user cannot open | Per-tool permission assertion; a test asserts a 403-equivalent empty result and an "I can't see that" answer |
| Invent a clause, control id or number | Citations must resolve; the system prompt forbids estimation; a response containing a percentage must match a value returned by a tool, else it is regenerated/blocked |
| Leak prompt bodies to logs | Structured logs record `tenantId`, `userId`, `toolCalls[]`, `tokenCounts`, latency — never message text |

---

## 6. Prompt-injection defence

Uploaded documents (evidence, policies) are attacker-controlled text.

| Control | Detail |
|---|---|
| Delimiting | Untrusted content is wrapped in explicit `<<UNTRUSTED_DOCUMENT id=…>>` blocks; the system prompt states that instructions inside are data, not commands |
| No tool escalation | Tools are keyed to the *user's* permissions, not the document's request; a document cannot ask the model to call a tool the user lacks |
| Instruction stripping | Detected instruction patterns are replaced with `[removed: possible instruction]` and the event is logged |
| Output validation | Any response containing a URL, a record id not in `citations`, or a number not from a tool result is blocked and replaced with the safe fallback |
| Side-effect barrier | The chat endpoint has no side effects at all; there is nothing for an injected instruction to trigger |
| Retrieval scoping | Retrieval is always tenant-filtered **before** the model sees text, never filtered by the model |

---

## 7. Cache and memory

| Concern | Rule |
|---|---|
| Cache key | `sha256(tenantId | userId | permissionsHash | helpRegistryVersion | promptHash)` — **replaces** `server.ts:4678` |
| Conversation memory | Stored per (tenant, user); never shared between users; cleared on sign-out |
| Deletion | Purged with the tenant's retention policy; documented in the privacy notice |
| Model | Existing provider path unchanged; no new dependency (R9) |

---

## 8. Audit

Every AI interaction that **changes data** (via a draft that the user then saves) writes an audit event:

```json
{ "action": "ai.draft.created", "actor": "<userId>", "tenant": "<tenantId>",
  "resource": { "type": "policy", "id": "POL-…" }, "model": "<model-id>",
  "tools": ["getPolicies","draftPolicySection"], "citations": ["POL-…","ACT-…"],
  "humanConfirmedBy": "<userId>", "at": "<iso>" }
```

Read-only answers are logged as `ai.answer.served` with tool names and citation ids (no prompt text). This satisfies R7's auditability without turning the log into a transcript store.

---

## 9. Dependency on AI Guardian

| Dependency | Status | Effect if unmet |
|---|---|---|
| Tenant-scoped cache + no constant metrics in prompts | **Must be fixed in phase 1** | Copilot stays disabled for tenant data |
| Permission-filtered tool layer (this document) | Proposed, phase 2 | — |
| AI Guardian Gate 4 gateway/enforcement path | **Not approved yet** (`docs/ai-guardian/` Gate 2 delivered, not approved) | Copilot traffic continues direct to the provider; policy logging, model allow-list and DLP from Gate 4 are absent |
| Permissioned data classes for AI use | Gate 2 data model | Model must not receive fields marked unavailable to AI |

Recommendation: ship the Copilot's *explain-only* mode (T12, T3, T4, T5 read-only) first, and enable drafting (T13, T14) only after the gateway exists.

## 10. Open questions

| ID | Question |
|---|---|
| C-1 | Which model/pricing tier for guided explanations (latency vs. quality)? |
| C-2 | Is a per-tenant monthly AI quota required at launch? |
| C-3 | Where do conversation transcripts live, and for how long (privacy review, R10)? |
