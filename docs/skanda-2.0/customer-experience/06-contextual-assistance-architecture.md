# 06 — Contextual Assistance Architecture

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal.** No help registry exists in the repository — `grep` for `helpRegistry|glossary|GLOSSARY` in `src` returns no matches. This deliverable designs it; nothing was built. |
| Goal | A first-time customer never has to leave the screen to understand it, and never has to learn GRC vocabulary first. |
| Reuse (R2) | One registry keyed by **concept id**. Components never own help text. One glossary. One drawer. The Copilot is the last level, not a parallel system. |

---

## 1. Disclosure levels

| Level | Trigger | Shows | Size budget |
|---|---|---|---|
| **0 — Inline one-liner** | Always, under a field or card title | One sentence, plain English | ≤ 90 characters |
| **1 — Tooltip / popover** | Hover, focus, or ⓘ tap | 1–2 sentences + glossary link | ≤ 200 characters |
| **2 — Help drawer** | "What is this?" link/button | The six questions (below) + example + framework citation | 150–400 words |
| **3 — Copilot** | "Still not sure — ask SKANDA" inside the drawer | Free-text answer grounded in tenant data, with citations | unbounded |

Rules: level 0 is never the only place required information lives (accessibility); the drawer is reachable by keyboard and by screen reader; level 3 always carries the level-2 content as its grounding context so an offline Copilot still leaves the user informed.

### 1.1 The six questions every concept answers

1. What is this?
2. Why is it important?
3. What do I need to do?
4. What information is required?
5. What evidence is expected?
6. What happens next?

A concept may omit an answer only by explicitly setting it to `undefined`, and the drawer then hides that section — it never renders a placeholder or invented text.

---

## 2. Help registry schema

Decision: the registry is a **typed module in the source tree**, not a database table. Rationale — content is reviewed, versioned and shipped with the release; it is not per-tenant; it needs no migration and no schema approval. A CMS-backed version would require a schema change and is explicitly deferred (`10` §3, decision C-4).

```ts
// Proposed: src/content/helpRegistry.ts  (new file; no schema change)
export type HelpStatus = 'draft' | 'grc-reviewed' | 'deprecated';

export interface HelpConcept {
  /** Stable id used by components and by navConfig.helpConceptId. Never renamed. */
  id: string;                       // e.g. 'soa', 'evidence', 'risk-assessment'
  /** Canonical term as it appears in the product. */
  term: string;                     // "Statement of Applicability"
  /** Plain-English alternative used in mode A. */
  plainTerm: string;                // "the list of rules you chose to follow"
  /** Aliases so search and the Copilot can resolve shorthand. */
  aliases?: string[];               // ['SoA', 'applicability statement']

  oneLiner: string;                 // level 0, <= 90 chars
  short: string;                    // level 1, <= 200 chars
  detail: {                         // level 2
    what: string;
    why: string;
    todo: string;
    inputs?: string[];
    evidence?: string[];
    next?: string;
    example?: string;
  };

  /** Where the concept is used, so the drawer can deep-link. */
  relatedModules?: string[];        // moduleIds
  relatedConcepts?: string[];       // concept ids
  /** Framework citations — verified master data only (R6). */
  citations?: Array<{
    frameworkId: string;            // 'iso27001:2022'
    ref: string;                    // 'Clause 6.1.3' | 'A.5.9'
    note?: string;
    /** Anything not confirmed against master data must carry this. */
    proposed?: boolean;             // renders "Proposed – requires GRC review"
  }>;

  /** Content governance. */
  version: number;
  status: HelpStatus;
  reviewedBy?: string;              // GRC reviewer name
  reviewedOn?: string;              // ISO date
  readingLevel?: number;            // Flesch-Kincaid grade, target <= 10
  locale: 'en';
}
```

### 2.1 Consumption

| Caller | API |
|---|---|
| Any component | `getHelp(conceptId)` → `HelpConcept` (throws in dev if missing) |
| Inline text | `getHelp(id).oneLiner` |
| Tooltip | `getHelp(id).short` |
| Drawer | `<ConceptHelp conceptId="soa" />` |
| Nav link | `navConfig.helpConceptId` (`04` §2.1) |
| Copilot | the same registry, server-side, as part of the system context (`07` §4) |

A build-time check (`scripts/check-help-coverage.ts`, proposed) fails the build when a `helpConceptId` used in code does not resolve, or when a `grc-reviewed` concept has no `reviewedBy`. This is the mechanism that prevents copy-paste drift.

### 2.2 Seed set (must exist before mode A ships)

30 concepts: `organisation-scope`, `interested-parties`, `risk-assessment`, `risk-treatment`, `risk-register`, `control`, `control-testing`, `soa`, `applicability`, `evidence`, `evidence-freshness`, `policy`, `policy-approval`, `procedure`, `internal-audit`, `finding`, `capa`, `management-review`, `certification`, `surveillance-audit`, `rtp` (remaining to be done), `asset`, `supplier`, `data-classification`, `personal-data`, `dpdp`, `gdpr`, `ai-system`, `ai-impact-assessment`, `maturity`.

---

## 3. Glossary

One page (`/app/support_centre` → Glossary tab), alphabetical, every term with plain definition, alias list and "where you will see this". The drawer links to it; the glossary links back to the concept drawer.

| Term | Plain definition (≤ 20 words) | Concept id |
|---|---|---|
| Audit | A planned check that what you say you do is really happening. | `internal-audit` |
| CAPA | The fix you make after a problem is found, plus how you stop it repeating. | `capa` |
| Certification | An independent body confirming your management system meets a standard. It is not a guarantee that nothing will go wrong. | `certification` |
| Control | Something you put in place to reduce a risk. | `control` |
| Control testing | Checking that a control actually works, not just that it exists. | `control-testing` |
| Evidence | Proof that you did what you said — a screenshot, a signed document, a system export. | `evidence` |
| Finding | A gap or problem an audit or test identified. | `finding` |
| Gap assessment | Comparing what you do today with what the standard asks for. | `risk-assessment` (linked) |
| Interested party | Anyone affected by your organisation or who expects something from it. | `interested-parties` |
| Internal audit | Checking your own work before an outside auditor does. | `internal-audit` |
| Management review | A scheduled meeting where leaders look at the compliance programme and decide what to change. | `management-review` |
| Maturity | How embedded a practice is — from "we do it by accident" to "we measure and improve it". | `maturity` |
| Policy | A written rule approved by leaders that says what the company expects. | `policy` |
| Procedure | The step-by-step way a task is actually carried out. | `procedure` |
| Requirement | One thing the standard says you must do. | `applicability` |
| Risk | The chance something bad happens, and how bad it would be. | `risk-register` |
| Risk assessment | Working out what could go wrong and how serious it would be. | `risk-assessment` |
| Risk treatment | Deciding what to do about a risk: reduce it, accept it, avoid it or share it. | `risk-treatment` |
| Scope | The parts of your business the compliance programme covers. | `organisation-scope` |
| SoA (Statement of Applicability) | The list of every control, whether it applies to you, and why. | `soa` |
| Surveillance audit | A smaller follow-up audit after certification, usually once a year. | `surveillance-audit` |
| Verified | Someone independent of the person who did the work has checked it. | `evidence` |

Full glossary: 40 entries in the same structure. Acronyms are expanded on first use in every screen (`02` §4).

---

## 4. Content governance and review workflow

| Step | Who | Artefact |
|---|---|---|
| 1 Draft | Product / UX writer | `HelpConcept` with `status: 'draft'`, `readingLevel` computed |
| 2 Technical check | Engineer | Citations resolve against framework master data; module ids valid |
| 3 GRC review | GRC expert (internal or accredited consultant) | Sets `status: 'grc-reviewed'`, `reviewedBy`, `reviewedOn` |
| 4 Ship | Release | Registry is versioned with the app; `version` increments on any text change |
| 5 Re-review | On framework edition change, or 12 months, whichever is first | New `version`; old text retained in git history |

Rules:

- **R6:** every `citations[].ref` must resolve to a clause/control id in verified master data. If it cannot, the citation carries `proposed: true` and the drawer renders **"Proposed – requires GRC review"** inline, coloured as a warning, never hidden.
- No marketing claim ("guaranteed", "fully compliant", "certified in 30 days") may appear in help content; a lint rule over the registry rejects a banned-phrase list.
- A concept may not be `grc-reviewed` and cite a non-existent clause: the check script fails the build.
- Content is not tenant-specific and never contains tenant data.

---

## 5. Accessibility requirements

| Requirement | Implementation |
|---|---|
| Keyboard | Drawer opens with Enter/Space, traps focus, closes with Esc and returns focus to the trigger |
| Screen reader | Trigger has `aria-expanded` + `aria-controls`; drawer is `role="dialog"` with `aria-labelledby` |
| Not colour-only | "Proposed – requires GRC review" is a label with an icon, not just amber text |
| Text size | ≥ 12 px everywhere (existing scale in `src/index.css`), help body 14 px |
| Motion | `prefers-reduced-motion` disables drawer slide |
| Offline | The drawer content is bundled, so it works without the Copilot |

---

## 6. Copilot hand-off

The drawer's last control is **"Still not sure — ask SKANDA"**. It opens the existing widget with `{ conceptId, moduleId, activityId }` as context. The Copilot then answers with the concept's level-2 text as grounding plus tenant records (`07` §4). This keeps one help system: the drawer is the deterministic floor, the Copilot is the conversational ceiling.

## 7. Open items

| ID | Item | Owner |
|---|---|---|
| H-1 | Who is the named GRC reviewer for the first 30 concepts? | Product |
| H-2 | Confirm the reading-level tool (Flesch-Kincaid vs. a manual checklist) | UX writing |
| H-3 | Approve that help content ships in the bundle rather than a CMS (decision C-4) | Architecture |
