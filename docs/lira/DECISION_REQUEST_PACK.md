# LIRA — Decision Request Pack (LIRA-0)

| Field | Value |
|---|---|
| Decision authority | KarthicK |
| Prepared | 2026-11-17 |
| Purpose | Obtain the ten business/legal/technical decisions the programme brief reserves to you, plus three confirmations needed before LIRA-1 starts |
| How to respond | Reply per item with the option letter, or with your own position. "Defer" is a valid answer where stated; it is recorded with what it blocks. |
| Effect of no answer | The affected work does not start. Nothing is assumed on your behalf, and no legal content is labelled as reviewed. |

## Summary

| ID | Decision | Recommendation | Blocks |
|---|---|---|---|
| LIRA-D1 | Who performs platform-level legal validation | Engage named qualified counsel (employed or retained) with a written scope; no "legally reviewed" label until named | LIRA-1 Layer 3, all library review claims |
| LIRA-D2 | Jurisdiction and instrument priority | Confirm Wave 1 = India DPDP only (Act + Rules), then Wave 2 = EU/UK, then Wave 3 | LIRA-1 import scope, LIRA-6 |
| LIRA-D3 | Unify obligations into the requirement library vs separate tables | **Unify** (regulation = framework, obligation = requirement, LIRA extension tables) | LIRA-1 schema |
| LIRA-D4 | Data residency and region for storage and AI processing | Decide one primary region + an EU option; do not default | Any real tenant legal data; vendor selection |
| LIRA-D5 | Privileged/legal-confidential material and external AI | Default: no external-model processing of privileged documents without tenant opt-in + legal sign-off | LIRA-3 tenant use, LIRA-4 |
| LIRA-D6 | How professional credentials are verified | Tenant-configured verification with recorded method/verifier/expiry; platform does not assert qualification | LIRA-1 reviewer credential model |
| LIRA-D7 | Are legally meaningful e-signatures in scope? | Not in LIRA-1…7; approvals are attributable approval records | Signature claims, vendor engagement |
| LIRA-D8 | Source-terms position | Official sources only for Wave 1; licensed providers deferred | Monitoring, full-text storage |
| LIRA-D9 | Disclaimer and terms wording | Draft now, release only after counsel review | Copilot release, any customer-facing legal wording |
| LIRA-D10 | Vector search / RAG infrastructure | PostgreSQL `pgvector`, gated by the database decision and PG-1 | LIRA-3 |

---

## LIRA-D1 — Platform-level legal validation

**Question.** Who performs platform-level legal validation of the shared library — qualified counsel employed or engaged by Skanda, or a legal partner — and what is the liability and terms position?

**Why it matters.** Layer 3 ("Legally reviewed") is the only basis on which LIRA may present content as reviewed. Without a named, qualified reviewer, every obligation stays "not legally reviewed", which is honest but limits the product claim. It also determines whether LIRA can offer a reliance statement to customers.

**Options.**
- **A. Named employed/engaged counsel** (recommended): a written engagement naming the reviewers, jurisdictions, scope, review cadence, record-keeping and liability position.
- **B. Legal partner firm**: broader capacity, higher cost, needs a services agreement and confidentiality terms; may restrict how their review is described.
- **C. No platform review in the near term**: product ships Layer 2 content labelled "not legally reviewed".

**Recommendation.** **A**, with per-jurisdiction named reviewers and a written scope. It is the only option that lets a jurisdiction count as "supported" under the programme's own definition.

**If unanswered:** library stays Layer ≤2; Copilot flags every answer as not legally reviewed; no jurisdiction is claimed supported.

**What I need:** named reviewer(s) or a decision to proceed with C; the review scope and cadence; whether reviewer identity may appear in customer-facing records.

---

## LIRA-D2 — Jurisdiction and instrument priority

**Question.** Confirm the jurisdiction waves and the instruments inside Wave 1.

**Options.**
- **A. Wave 1 = India DPDP Act 2023 + DPDP Rules only** (recommended): deepest vertical slice; the existing DPDP module is the tenant experience; commencement complexity is real and representative.
- **B. Wave 1 = DPDP + GDPR**: broader market appeal, doubles review effort and source-terms work.
- **C. Wave 1 = DPDP + one sectoral overlay** (e.g. CERT-In directions): useful for Indian customers, adds a second authority and instrument type.

**Recommendation.** **A**, then Wave 2 = GDPR, UK GDPR/DPA 2018, EU AI Act; Wave 3 = remaining Indian instruments, NIS2 + transpositions, DORA, US state privacy + HIPAA, Singapore PDPA + MAS TRM, as in the brief.

**Explicit constraint:** a jurisdiction counts as supported only when sources are registered with terms, text is imported and verified, obligations are extracted and legally reviewed to the stated layer, commencement is modelled, mappings exist with provenance, monitoring coverage is stated and tests pass. No jurisdiction is "supported" in LIRA-1.

**What I need:** confirmation of Wave 1 scope and whether any customer commitment already exists for another jurisdiction.

---

## LIRA-D3 — Unified obligation model vs separate legal tables

**Question.** Represent a regulation as a framework and an obligation as a requirement in the shared library (default), or create `LegalObligations` / `ObligationControlMappings` tables?

**Options.**
- **A. Unify** (recommended): regulation = framework of kind `REGULATION`; obligation = `cm_requirements` of kind `LEGAL_OBLIGATION`; legal fields in `lira_*_profile`; mapping through the existing governed engine. One mapping engine, one readiness calculation, one provenance model.
- **B. Separate legal tables**: cleaner legal vocabulary, but a second mapping path, duplicated governance and a permanent reconciliation problem. Requires an ADR and your approval under the brief.

**Recommendation.** **A.** The existing `controlMapping` types already include `LEGAL_OBLIGATION`, and migration 013 already models versions, freeze, reviews and lineage. Only the legal-specific fields need a home.

**Consequences of A that you should know:** the library schema (013) must be applied, and the mapping write path stays blocked until A-6 completes; LIRA's applicability vocabulary needs an additive extension (tri-state, conditional, requires-review).

**What I need:** confirm A or instruct B with an ADR.

---

## LIRA-D4 — Data residency and AI processing region

**Question.** Which region(s) host tenant legal data and AI processing?

**Options.**
- **A. Single platform region now, EU region as a later option**: fastest, but Indian and EU customers may require local processing.
- **B. India region for Indian tenants and EU region for EU tenants from the start**: meets the most likely customer requirements; doubles infrastructure and provider contracting.
- **C. Defer**: LIRA stays synthetic-only; no real tenant legal data anywhere.

**Recommendation.** **B** if the commercial pipeline includes Indian or EU regulated customers; otherwise **A** with an explicit disclosure that data is processed outside those regions. Do not default silently: residency is a customer-contractual term.

**Dependencies:** this decision constrains PG-4 (key custody region), the model provider endpoint, document-intelligence vendor choice and backup locations.

**What I need:** the primary region, whether an EU/India region is required, and whether any customer contract already fixes residency.

---

## LIRA-D5 — Privileged and legal-confidential material and AI

**Question.** What is the processing policy for designated privileged documents and matter content?

**Options.**
- **A. Default block, opt-in per tenant with legal sign-off** (recommended): privileged material never leaves the platform boundary; `LEGAL_CONFIDENTIAL` may be processed only under the tenant's recorded approval; every block/allow is audited.
- **B. Allow by tenant setting without legal sign-off**: simpler, weakens the privilege position.
- **C. No AI on any matter content**: strongest, removes the document-analysis value.

**Recommendation.** **A.** It matches the brief's default and keeps the product usable for non-privileged matter content.

**What I need:** confirmation of A; whether any tenant may ever process privileged material externally; whether Skanda's own counsel must approve the wording of the in-product privilege warning.

---

## LIRA-D6 — Credential verification

**Question.** How are professional credentials (bar admission, practising certificate, in-house qualification) verified?

**Options.**
- **A. Tenant-configured verification with recorded method/verifier/expiry** (recommended): the tenant records how it verified; the platform stores claim, jurisdiction, body, status, method, verifier, date, expiry; the platform never asserts qualification.
- **B. Platform-verified against a registry**: requires integrations with bar/regulator registries (new vendors, terms, regional coverage) — a separate programme.
- **C. Self-declaration only**: cheapest, but "verified reviewer" cannot be claimed.

**Recommendation.** **A** now, revisit **B** only if a customer requires platform-level verification.

**What I need:** whether any customer contract requires platform-level verification; if so, which jurisdictions.

---

## LIRA-D7 — Electronic signatures

**Question.** Are legally meaningful electronic signatures in scope?

**Options.**
- **A. Out of scope** (recommended): approvals are **attributable approval records** (identity, credential, rationale, fingerprint, timestamp, step-up when available), explicitly not signatures.
- **B. Qualified/advanced e-signature service**: requires a qualified trust service provider per jurisdiction, procurement, identity proofing and a new vendor dependency.

**Recommendation.** **A.** No signature claim is made anywhere; the wording is enforced in the glossary and UI.

**What I need:** confirm A, or name the jurisdictions and standard required for B.

---

## LIRA-D8 — Source terms position

**Question.** Official sources only, or also licensed legal-content providers?

**Options.**
- **A. Official sources only for Wave 1** (recommended): gazettes, regulators, official portals; terms recorded per source; link-first where storage is restricted.
- **B. Add a licensed provider** (e.g. a commercial legal database): richer consolidations and cross-references; requires a contract, licensing terms, attribution rules and a vendor ADR.

**Recommendation.** **A** for Wave 1; **B** is `Blocked by external dependency` until a provider is engaged and its terms are reviewed.

**What I need:** confirmation of A; whether any provider relationship already exists; who reviews source terms (content administrator or counsel).

---

## LIRA-D9 — Disclaimer and terms wording

**Question.** Approve the disclaimer/terms wording, and who reviews it?

**Proposed baseline (requires counsel review before release):**

> Skanda Legal Copilot provides AI-assisted regulatory information and preliminary compliance analysis. It does not constitute legal advice, a legal opinion or a substitute for qualified legal counsel. Regulatory applicability and legal interpretations should be independently validated by appropriately qualified professionals.

**Options.** Approve as-is pending counsel review (recommended) · provide replacement wording · defer and ship no Copilot to customers.

**What I need:** the reviewing counsel and whether wording may appear in-product before formal sign-off (with a "draft, pending legal review" label).

---

## LIRA-D10 — Retrieval / vector infrastructure

**Question.** Which retrieval store backs the Copilot?

**Options.**
- **A. PostgreSQL `pgvector`** (recommended): one database, RLS applies to the index, tenant predicate enforceable in SQL, no new vendor; needs the database decision (PG-1/PG-3) and an embedding model choice.
- **B. Existing platform infrastructure** (if a search index exists): none found today, so this is not currently an option.
- **C. Managed search service**: strong retrieval features, new vendor, separate tenancy model, extra data-residency question.

**Recommendation.** **A**, with the embedding model recorded per chunk and re-indexing required on model change (which itself triggers the golden-set regression gate).

**What I need:** confirm A (with the database direction) or request C with a vendor evaluation.

---

## Confirmations needed before LIRA-1 (not new business decisions)

| ID | Confirmation | Recommendation |
|---|---|---|
| C-1 | **Prerequisite sequencing** in `PREREQUISITE_GATE_STATUS.md` §4: LIRA-1 on synthetic/public content, PG-3+PG-1 before LIRA-2, PG-4 before LIRA-4, PG-6 before LIRA-6 | Confirm |
| C-2 | **Migration 013 rollout**: LIRA-1 depends on `cm_*` being applied in the LIRA-1 test environment and a migration runner existing for the full chain | Approve the rollout approach; name the environment |
| C-3 | **Source allowlist governance**: who may add an official domain to the allowlist, and whether additions require counsel review | Content administrator + audit; counsel for non-obvious domains |
| C-4 | **Phase report packaging**: this phase delivered Markdown narratives plus CSV registers. Native `.xlsx` (filters, severity fills) and `.docx`/PDF packaging requires either adding tooling or an approved generation step. | Confirm whether to add a report-packaging step in LIRA-1 (no new runtime dependency needed: `docx` and `jszip` are already present) |
| C-5 | **LIRA-1 environment**: synthetic-only tenant data, a disposable PostgreSQL 16 instance for RLS/migration tests, and no writes to the real `data/` directory | Approve |

## Response template

```
LIRA-D1: A | B | C | defer — notes:
LIRA-D2: A | B | C | defer — notes:
LIRA-D3: A | B — notes:
LIRA-D4: A | B | C — primary region: ___ ; EU/India region: yes/no
LIRA-D5: A | B | C — notes:
LIRA-D6: A | B | C — notes:
LIRA-D7: A | B — notes:
LIRA-D8: A | B — notes:
LIRA-D9: approve draft | replacement wording attached | defer
LIRA-D10: A | C — notes:
C-1…C-5: confirm / amend
```
