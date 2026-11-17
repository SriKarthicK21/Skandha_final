# LIRA — Decisions, ADR Index and Authorisations

| Field | Value |
|---|---|
| Purpose | Single place for open decisions, proposed ADRs, inherited platform constraints and anything awaiting your authorisation |
| Rule | A decision is only "recorded" when the authority's answer is written here with a date. A proposal in a design document is not a decision. |
| Last updated | 2026-11-17 (LIRA-0) |

## 1. Open decisions (business, legal, technical)

| ID | Decision | Status | Owner | Blocks | Detail |
|---|---|---|---|---|---|
| LIRA-D1 | Platform-level legal validation reviewers and terms | **Open** | KarthicK | LIRA-1 Layer 3; "legally reviewed" label | `DECISION_REQUEST_PACK.md` LIRA-D1 |
| LIRA-D2 | Jurisdiction waves and Wave-1 scope | **Open** (recommendation: DPDP only) | KarthicK | LIRA-1 import scope | same, LIRA-D2 |
| LIRA-D3 | Unified library vs separate legal tables | **Open** (recommendation: unify) | KarthicK | LIRA-1 schema | same, LIRA-D3 |
| LIRA-D4 | Data residency and AI processing region | **Open** | KarthicK | Any real tenant legal data; PG-4; vendor choice | same, LIRA-D4 |
| LIRA-D5 | Privileged/confidential material and external AI | **Open** (recommendation: default block + opt-in) | KarthicK | LIRA-3 tenant use; LIRA-4 | same, LIRA-D5 |
| LIRA-D6 | Credential verification method | **Open** (recommendation: tenant-recorded verification) | KarthicK | LIRA-1 reviewer model | same, LIRA-D6 |
| LIRA-D7 | Electronic signature scope | **Open** (recommendation: out of scope) | KarthicK | Any signature claim | same, LIRA-D7 |
| LIRA-D8 | Source-terms position | **Open** (recommendation: official sources only) | KarthicK | Import; monitoring | same, LIRA-D8 |
| LIRA-D9 | Disclaimer and terms wording | **Open** | KarthicK + counsel | Copilot release | same, LIRA-D9 |
| LIRA-D10 | Retrieval / vector infrastructure | **Open** (recommendation: pgvector) | KarthicK | LIRA-3 | same, LIRA-D10 |
| C-1 | Prerequisite sequencing | **Awaiting confirmation** | KarthicK | LIRA-1 start | `DECISION_REQUEST_PACK.md` C-1 |
| C-2 | Migration 013 rollout + runner | **Awaiting confirmation** | KarthicK | LIRA-1 | C-2 |
| C-3 | Source allowlist governance | **Awaiting confirmation** | KarthicK | Source registration | C-3 |
| C-4 | Report packaging (.xlsx/.docx) | **Awaiting confirmation** | KarthicK | Client-facing report format | C-4 |
| C-5 | LIRA-1 environment (synthetic, disposable PostgreSQL) | **Awaiting confirmation** | KarthicK | LIRA-1 execution | C-5 |

## 2. Inherited platform decisions that constrain LIRA

These are already recorded elsewhere; they are repeated here only because LIRA cannot proceed without them.

| Platform item | Effect on LIRA | Source |
|---|---|---|
| **D9 / O-3 — KMS provider deferred** | No managed keys; no per-document keys; privileged document custody cannot be claimed | `docs/ai-guardian/00-decision-log.md` D9, O-3 |
| **O-6 — notification provider unchosen** | LIRA can store notification intents, not deliver them | same, O-6 |
| **A-6 DQ-1…DQ-10 — governed mapping decisions** | LIRA mapping writes blocked until the governed gateway exists | `docs/control-mapping/a6/00-preflight-and-write-path-register.md` §5 |
| **Platform D1 — PostgreSQL + RLS for AI Guardian** | Establishes the pattern LIRA follows; does not itself cover LIRA tables | `docs/ai-guardian/adr/ADR-001-system-of-record-and-rls.md` |
| **A-6 DQ-5 — governed approvals require PostgreSQL; SQLite returns 503** | LIRA must mirror this: no un-enforced legal approval in SQLite mode | A-6 §5 |

## 3. Proposed ADRs (LIRA)

| ADR | Subject | Status | Decided in |
|---|---|---|---|
| ADR-L01 | Regulation-as-framework, obligation-as-requirement, LIRA extension tables | **Proposed** | LIRA-1 (after LIRA-D3) |
| ADR-L02 | Three-realm storage, write-role split and RLS for LIRA tables | **Proposed** | LIRA-1/LIRA-2 (after PG-1/PG-3) |
| ADR-L03 | Point-in-time versioning and as-of query semantics | **Proposed** | LIRA-1 |
| ADR-L04 | Provision commencement derivation, verification and effective-date computation | **Proposed** | LIRA-1 |
| ADR-L05 | High-impact determination definition and review thresholds | **Proposed** | LIRA-2 |
| ADR-L06 | Retrieval store and embedding model | **Proposed** | LIRA-3 (after LIRA-D10) |
| ADR-L07 | Copilot guardrail enforcement and confidence-band formula | **Proposed** | LIRA-3 |
| ADR-L08 | Document retention, per-document keys, crypto-erase and legal hold | **Proposed** | LIRA-4 (after LIRA-D4/D5, PG-4) |
| ADR-L09 | Notification channels, escalation and minimal content | **Proposed** | LIRA-5 |
| ADR-L10 | Entitlement enforcement and atomic quota accounting | **Proposed** | LIRA-7 |
| ADR-L11 | Event-driven vs synchronous boundaries (CQRS only where justified) | **Proposed** | LIRA-5 |
| ADR-L12 | Qualified electronic signature scope | **Proposed** | Only if LIRA-D7 changes |

## 4. Items awaiting authorisation (none granted in LIRA-0)

| Item | Why authorisation is needed | Status |
|---|---|---|
| Write product code / schema / migration | LIRA-0 is doc-only | **Not requested**; LIRA-1 needs C-1/C-2/C-5 |
| Register or contact any legal source | Source-terms and allowlist governance | **Not requested** |
| Send any tenant content to an external AI service | Privacy/legal decision | **Not requested**, and blocked by LIRA-D5 default |
| Store any real tenant legal document | Prerequisite gate PG-1/PG-4 | **Not requested** |
| Add a dependency (KMS, vector store, e-signature, legal-content provider) | New external dependency rule | **Not requested** |
| Publish any customer-facing legal wording | Counsel review | **Not requested** |
| Deploy to production | Production gate | **Not requested** |

## 5. Decision log format

When a decision is made, append:

```
### LIRA-Dx — <title>
Decision: <answer>
Date / authority: <date> — <name>
Rationale: <owner's words or summary>
Consequences accepted: <what this makes impossible or deferred>
Implemented at: <phase / ADR>
```
