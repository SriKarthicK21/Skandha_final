# SKANDA AI GUARDIAN — 03b Implementation Prompt Pack (Gates 7–13)

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Follows | `03-implementation-prompts.md` (P0–P9, Gates 1–6) |
| Purpose | Get AI Guardian from "built" to "safe to run for customers": independent validation, scale, operations, detection quality, rollout, audit readiness and the go/no-go review |
| Use | Start each prompt with the Standing Rules block from 03 §0. Send one at a time. Each ends at an approval gate. |

| # | Prompt | Gate | Outcome |
|---|---|---|---|
| P10 | Independent security, privacy and evasion validation | 7 | Pen test, AI Guardian red-team, DPIA pack; all Critical/High fixed |
| P11 | Performance, scale and resilience | 8 | Measured SLOs, load and failure drills |
| P12 | Observability and operations | 9 | Runbooks, alerts, backup/restore, key-rotation drill |
| P13 | Detection quality programme | 10 | Versioned detectors, false-positive loop, measured precision/recall |
| P14 | Tenant onboarding and phased rollout | 11 | Simple setup wizard, monitor-only pilot, rollback |
| P15 | GRC and ISO 42001 audit readiness | 12 | Evidence pack, mapping review workflow, management-review inputs |
| P16 | Go / no-go release review | 13 | Release decision with evidence |
| U1–U3 | Utility prompts | any | Fix a failed gate · resume after interruption · change request |

---

## P10 — Gate 7: Independent security, privacy and evasion validation

```text
Standing Rules apply. Gate 6 is APPROVED.

Gate 7 — prove AI Guardian is safe before any customer tenant uses it. Testing and fixes
only; no new features.

1. Cross-tenant penetration test (automated + scripted manual):
   - Every aig_ endpoint and every table with tenant A and tenant B tokens: read, list,
     write, update, delete, export, search-by-id guessing, replay, cache, job queue,
     notification, evidence download, signed URL reuse.
   - IDOR, mass assignment (tenant_id in body), JWT tampering, expired/rotated keys,
     permission escalation (investigator → reveal without second approver).
   - Output: docs/ai-guardian/09-pentest-report.md with each case, command, result.
2. AI Guardian evasion red-team (against our own detectors and gateway):
   - Encoding (base64, hex, URL, unicode homoglyphs, zero-width chars), splitting a secret
     across messages, paraphrase, code blocks, file uploads, images containing text,
     prompt injection aimed at any LLM classifier, very large payloads, slow drip.
   - For each: detected? enforced? confirmed? Record real outcomes. Missed cases become
     regression corpus entries and tracked findings — do not hide misses.
   - Output: docs/ai-guardian/10-evasion-report.md.
3. Privacy validation:
   - Prove no prompt or file content is stored, logged, cached, queued or sent in
     notifications when capture is OFF (scan DB, logs, job payloads, DLQ, backups).
   - Prepare docs/ai-guardian/11-dpia-pack.md: data inventory, purposes, lawful-basis
     QUESTIONS for legal (do not give legal conclusions), retention, employee transparency,
     access controls, data subject requests, cross-border transfers (list what is
     unknown). Mark it "Draft — requires DPO / legal review".
4. Fix every Critical and High finding. Medium/Low: fix or record with risk owner and date.

Acceptance: zero open Critical/High; reports contain real commands and results; privacy
scan shows zero content fields populated. Return the Gate 7 report and STOP.
```

## P11 — Gate 8: Performance, scale and resilience

```text
Standing Rules apply. Gate 7 is APPROVED.

Gate 8 — measure and harden. No numbers may be estimated; all are measured and the test
environment is described (CPU, RAM, DB, dataset size).

1. Load tests (k6 or autocannon — justify the dependency): decision API, gateway path,
   ingestion, classification worker. Report p50/p95/p99 latency, throughput, error rate
   at 1x, 5x, 10x of a stated baseline load. Target: decision p95 < 150 ms at baseline.
2. Back-pressure: per-tenant rate limits and queue limits so one noisy tenant cannot slow
   another (prove with a two-tenant load test).
3. Failure drills — for each, the expected behaviour per policy fail mode, the observed
   behaviour, and the recorded enforcement result (must never be a false CONFIRMED_*):
   classifier timeout, DB unavailable, KMS unavailable, job worker crash mid-batch,
   DLQ overflow, provider (Gemini) outage, clock skew on signed events.
4. Capacity model: storage growth per 1,000 users per day from measured event sizes,
   with retention applied.
5. Draft SLOs (availability, decision latency, ingestion lag) in
   docs/ai-guardian/12-slo-and-capacity.md, marked "Proposed — requires approval".

Acceptance: all drills run with real output; no drill produces a false CONFIRMED_* result;
noisy-neighbour test passes. Return the Gate 8 report and STOP.
```

## P12 — Gate 9: Observability and operations

```text
Standing Rules apply. Gate 8 is APPROVED.

Gate 9 — make AI Guardian operable by someone who did not build it.

1. Metrics (no content, no user identifiers in labels beyond tenant ID): decisions by
   action and result, enforcement confirmation rate, ENFORCEMENT_FAILED count, ingestion
   lag, DLQ depth, detector latency, integration health, retention job outcome.
2. Alerts with thresholds marked "Proposed": integration silent > N minutes, confirmation
   rate drop, DLQ growth, KMS errors, retention job failure, audit chain verification
   failure (EnterpriseAuditService.verifyAuditChainIntegrity).
3. Runbooks in docs/ai-guardian/runbooks/ — one page each, plain language, step by step:
   integration down, false-positive storm, suspected cross-tenant leak (Critical incident
   path), key compromise and rotation, restore from backup, tenant offboarding and data
   deletion, data subject access request, legal hold.
4. Drills (real, recorded): restore from backup with RLS intact (tenant B still cannot see
   A after restore); key rotation with zero failed signature checks; tenant offboarding
   deletes all aig_ rows for that tenant only (count before/after for both tenants).
5. Health page for admins inside the AI Governance destination using PageLayout.

Acceptance: drills recorded with real counts; every alert linked to a runbook.
Return the Gate 9 report and STOP.
```

## P13 — Gate 10: Detection quality programme

```text
Standing Rules apply. Gate 9 is APPROVED.

Gate 10 — make detection quality measurable and improvable without guessing.

1. Detector versioning: every detector and dictionary has a version; every event records
   the detector versions used. Changes need approval (ai_guardian.policy.approve) and a
   simulation run against stored events before release.
2. Feedback loop: users can dispute a coaching/block ("this was not sensitive");
   investigators label events (true positive / false positive / unsure). Labels are stored
   per tenant, never shared across tenants, and never include the raw content.
3. Metrics computed only from labelled records: precision per detector, dispute rate,
   override rate. Show the sample size next to every number; below a minimum sample show
   "Not enough data" instead of a percentage.
4. Regression corpus: synthetic samples (no real customer data) from P10 evasion misses
   and disputes; CI fails if a detector change lowers measured recall on the corpus.
5. Policy tuning assistant: AI may SUGGEST a rule change with the simulation result;
   only a human with approval permission can apply it (Standing Rule 10).
6. No training or fine-tuning on tenant content. Any future proposal needs an ADR and
   explicit tenant opt-in.

Acceptance: per-detector metrics with sample sizes; CI regression gate demonstrated
(intentionally weakened detector fails CI). Return the Gate 10 report and STOP.
```

## P14 — Gate 11: Tenant onboarding and phased rollout

```text
Standing Rules apply. Gate 10 is APPROVED.

Gate 11 — make it easy and safe for a tenant to switch on. Language must be simple enough
for a 10th-standard student.

1. Setup wizard under AI Governance (reuse OnboardingWizard patterns and ProductTour):
   Step 1 Connect (pick an available integration; show what it can and cannot see from its
   coverage manifest) → Step 2 Choose starter policies (monitor-only by default per D5) →
   Step 3 Tell employees (transparency page preview) → Step 4 Test with a sample →
   Step 5 Turn on. Every step can be undone. Locked steps explain why.
2. Starter policy templates (secrets, personal data, customer data) — clearly labelled as
   templates to review, not compliance guarantees.
3. Employee transparency notice: an editable TEMPLATE the tenant must review with their
   own legal/HR; mark "Template — not legal advice". Shows what is monitored, what is not,
   retention, and who to contact.
4. Phased rollout controls: monitor-only → coach → enforce, per policy and per group, with
   a one-click rollback to monitor-only (audited).
5. Pilot plan in docs/ai-guardian/13-pilot-plan.md: one internal tenant (tenant_skanda)
   then one design-partner tenant; success criteria proposed as measurable items
   (e.g. confirmation rate, dispute rate, latency) with targets marked "Proposed".

Acceptance: wizard UI tests + screenshots (390/768/1280/1440, light/dark), axe clean,
rollback test, two-tenant test on every wizard API. Return the Gate 11 report and STOP.
```

## P15 — Gate 12: GRC and ISO 42001 audit readiness

```text
Standing Rules apply. Gate 11 is APPROVED.

Gate 12 — connect AI Guardian outputs to SKANDA's GRC workflows so auditors can trace them.

1. Mapping review workflow: aig_control_mappings move PROPOSED_REQUIRES_GRC_REVIEW →
   CONFIRMED / REJECTED only by a named reviewer with a reason; audited; controlCodes from
   src/data/iso42001MasterData.ts only. Use 08-iso42001-title-reconciliation.md outcomes.
2. Evidence pack generator: for a chosen period, produce a signed (SHA-256) bundle of
   policy versions and approvals, simulation reports, coverage snapshots, enforcement
   result summaries, incident summaries, exception register, access-to-content log,
   retention job results. Counts only; no content. Stored via the canonical evidence path.
3. Links: AI application → AI-SIA → risk register entry → controls → evidence. Show gaps
   ("No AI-SIA for this approved application") as tasks, not hidden.
4. Management review inputs: a read-only summary for the period, every number traceable to
   records, with coverage scope and limitations stated.
5. Statement on every report: "AI Guardian provides supporting evidence. It does not by
   itself establish ISO/IEC 42001 conformity."

Acceptance: an evidence pack generated for tenant_skanda with its digest verified; every
figure in the management summary traced to a query; mapping workflow tests incl.
two-tenant. Return the Gate 12 report and STOP.
```

## P16 — Gate 13: Go / no-go release review

```text
Standing Rules apply. Gate 12 is APPROVED.

Gate 13 — release decision. No new code except fixes for blockers.

Produce docs/ai-guardian/14-release-readiness.md:
1. Findings ledger: G-01…G-19 plus every finding from Gates 2–12 with status
   (closed with evidence link / accepted with risk owner and date / open).
   Any open Critical = NO-GO.
2. Test evidence: final run of all suites with real counts (isolation, privacy, accuracy,
   enforcement truthfulness, performance, UI, axe, CI link).
3. Coverage statement per integration: what is observed, decided, enforced and confirmed,
   and what is not covered.
4. Operational readiness: runbooks, alerts, on-call owner, backup/restore and key-rotation
   drill dates.
5. Privacy readiness: DPIA pack status (reviewed by DPO/legal: yes/no — do not assume),
   transparency template status, retention settings.
6. Rollback plan and feature-flag state per tenant.
7. Release notes in plain language, including known limitations.
8. Recommendation: GO / NO-GO / GO WITH CONDITIONS, with reasons. The decision is mine.

Return the Gate 13 report and STOP.
```

---

## Utility prompts

### U1 — A gate failed acceptance

```text
Standing Rules apply. Gate <N> is NOT approved. Failed items:
<paste the failed acceptance criteria or my comments>

Fix only these items. Do not expand scope. Re-run the affected tests and the full
isolation suite, and return a delta Gate <N> report (what changed, real results).
Then STOP.
```

### U2 — Resume after an interruption

```text
Standing Rules apply. We are in Gate <N>, prompt P<N>. Before doing anything:
1. Read docs/ai-guardian/00-decision-log.md, the latest gate report and `git status`.
2. List what is done, what is partly done and what is not started for this gate, with
   file:line evidence.
3. Continue only the remaining items. Do not redo completed work.
Return the Gate <N> report and STOP.
```

### U3 — Change request during a gate

```text
Standing Rules apply. Change request during Gate <N>: <describe the change>.

Do not implement yet. Return: impact on scope, schema, privacy, tenant isolation,
enforcement defaults and timeline; which ADRs or decisions change; the options with your
recommendation. Then STOP and wait for my decision.
```
