# LIRA — Terminology Glossary

**Purpose.** One controlled vocabulary for the programme. Terms in *italics* are the exact labels that must appear in the product, the API and the audit record. Where a term already exists in SKANDA with a different meaning, the existing meaning is stated so the two are not conflated.

| # | Term | Definition | Must not be confused with |
|---|---|---|---|
| 1 | **Legal & Regulatory Governance Intelligence (LIRA)** | The cross-framework capability described in this programme: regulatory intelligence, obligation management, applicability, legal risk, document intelligence, change management, legal review, mapping, evidence, audit. | A standalone legal-tech product; a DPDP-only feature; a chatbot. |
| 2 | **Regulatory instrument** | A discrete published legal artefact: Act, rule, regulation, notification, direction, order, guidance, standard. | A framework (a management-system model), a control, an obligation. |
| 3 | **Authority class** (binding-effect class) | One of: *Binding legislation*; *Binding subordinate regulation or rules*; *Regulatory direction (binding on regulated entities)*; *Official guidance (non-binding)*; *Industry standard*; *Advisory material*. Shown on every source and every answer. | A confidence score; the verification layer. |
| 4 | **Regulatory expectation** | What a non-binding instrument asks for. Produced only by *Official guidance* and *Advisory material*. | A *legal obligation*. Guidance is never stored or displayed as legislation. |
| 5 | **Legal obligation** | A requirement that binds the entity, traceable to a provision of a binding instrument. Stored as a requirement of kind `LEGAL_OBLIGATION` in the shared requirement library. | A control; a regulatory expectation; a contractual term (tenant-owned, never in the shared library). |
| 6 | **Provision** | The smallest citable unit of an instrument (section, sub-section, rule, article, clause, paragraph). | A requirement record (which may group provisions or split one). |
| 7 | **Citation** | `instrument → point-in-time version → provision`, resolvable to a stored record. A citation that does not resolve is removed from any answer. | A URL; a free-text reference. |
| 8 | **Official source** | A record in the source registry pointing at an authoritative publisher (gazette, regulator, official portal), governed by the *Source Terms Register*. | A search result; a law-firm summary; a model output. |
| 9 | **Unofficial consolidation** | A commercially or editorially produced "as amended" text. Never authoritative unless the publisher is the authority and the source says so. | The official text. |
| 10 | **Content verification (global)** | The platform-level lifecycle of a regulatory record: *Extracted* → *Source-verified* → *Legally reviewed*; plus terminal *Superseded*. Independent of any tenant. | Tenant applicability or implementation status. |
| 11 | **Source-verified (Layer 2)** | Stored text independently compared with the registered source; fingerprint and retrieval timestamp recorded. | *Legally reviewed*. |
| 12 | **Legally reviewed (Layer 3)** | A qualified reviewer has reviewed structure, extraction and interpretation, with a recorded approval. Requires a named qualified reviewer (Decision 1). | "Validated" in the tenant sense; "approved" by management. |
| 13 | **Extracted, unreviewed** | AI or human extraction that has not completed Layers 2 and 3. Must be visibly labelled wherever it appears, including Copilot answers. | Draft; proposed. |
| 14 | **Point-in-time version** | A version of an instrument (or provision) with `valid_from` / `valid_to` and an in-force state, queryable *as of* a date. | The latest version; the "current" record. |
| 15 | **As-of query** | A read parameterised by a date that returns the version in force on that date. Historical determinations stay attached to the version in force when made. | Re-evaluating history with today's law. |
| 16 | **Commencement** | The date a provision becomes operative, derived from the official notification, with notification reference, notification date, commencement date, transitional period and status. Provision-level, not instrument-level. | Publication date; notification date; the date a tenant started working on it. |
| 17 | **Applicability determination** | A tenant-scoped, versioned decision about whether a provision applies: *Pending Assessment* / *Applicable* / *Conditionally Applicable* / *Not Applicable* / *Requires Legal Review*, each with an approval state. | Content verification. |
| 18 | **Preliminary** | A determination or analysis that has not completed the required legal review. The UI must never state "you are subject to X" without this qualifier. | Approved. |
| 19 | **Tri-state evaluation** | Applicability conditions evaluate to *yes*, *no* or *unknown*. `unknown` produces *Pending Assessment* with the missing inputs listed. | Two-valued logic with a default. |
| 20 | **Missing information rule** | Absence of an answer can never produce *Not Applicable*. | An empty answer treated as "no". |
| 21 | **Implementation status (tenant)** | *Not Started* / *In Progress* / *Implemented* / *Under Remediation*. | Evidence sufficiency; applicability. |
| 22 | **Evidence status (tenant, per link)** | *Not Assessed* / *Insufficient* / *Partially Sufficient* / *Sufficient*, assessed for that obligation independently. | Control effectiveness; a global "evidence approved" flag. |
| 23 | **Review cadence** | *Current* / *Due* / *Overdue* for the next scheduled review of a record. | Applicability approval state. |
| 24 | **Platform-level validation** | Legal review of the shared library by qualified Skanda-side reviewers. | **Tenant-level validation** — a tenant's own reviewer approving applicability or implementation for that tenant. The same word "validated" must never be used for both without qualification. |
| 25 | **Matter** | The unit of legal confidentiality: a tenant-scoped container with membership, purpose and retention. Access requires matter membership or an audited break-glass procedure. | Tenant; department; project. |
| 26 | **Legal Confidential** | Tenant classification for legal material not asserted as privileged. Default for matter content. | *Attorney-Client Privileged*. |
| 27 | **Attorney-Client Privileged** | A classification a tenant may designate. Privilege is a legal status software cannot confer; the UI must say so. Blocks external-model processing unless the tenant has opted in under Decision 5. | Confidential; "secret". |
| 28 | **Break-glass access** | An exceptional, time-boxed, reasoned and audited access path for a person who is not a matter member. Tenant administrators do not obtain it implicitly. | Normal admin access. |
| 29 | **Governed mapping** | An obligation→control relationship written only through the shared mapping engine's approval lifecycle (proposed → under review → validated / rejected / stale), with segregation of duties and an effective-mapping read view. | A direct database write; a static crosswalk file; an AI suggestion. |
| 30 | **Relationship vocabulary** | `EQUIVALENT`, `PARTIAL_ALIGNMENT`, `RELATED`, `DEPENDENT`, `NOT_APPLICABLE` (existing `server/services/controlMapping/types.ts`). Only `EQUIVALENT` and `PARTIAL_ALIGNMENT` can contribute coverage; `RELATED` never does; `DEPENDENT` gates. | Free-text mapping strength. |
| 31 | **Sufficiency** | A per-obligation judgement that the mapped control plus its evidence actually satisfies that obligation. Mapping approval is not sufficiency. One control never proves every mapped obligation. | Mapping validity; coverage. |
| 32 | **Quarantine (regulatory change)** | The holding state for a newly detected instrument version: *Detected, unreviewed*. It can never enter a Copilot answer or an approved record until validated. | Draft; staged. |
| 33 | **Change proposal** | The output of impact analysis: a proposal requiring authorised approval. It never mutates an approved control, determination or mapping. | An automatic update. |
| 34 | **Attributable approval record** | Review ID, reviewer identity, credentials and verification state, jurisdiction, matter, decision, rationale, references, reviewed version + content fingerprint, timestamp, next review date, written after step-up authentication. | A digital/electronic **signature** (Decision 7). |
| 35 | **Reviewer credential** | A claimed professional qualification with jurisdiction, body, verification status (*Unverified* / *Verified*, method, verifier, date) and expiry. A role name never implies qualification. | A role assignment. |
| 36 | **Confidence band** | A derived band from retrieval support, source verification layer, legal review state and rule-validation results. Never the model's self-rated confidence. | Model probability; accuracy claim. |
| 37 | **Coverage disclosure** | Per-jurisdiction statement of which instruments are held, at which verification layer, as of when, and which sources are monitored / stale / unmonitored. | A completeness claim. |
| 38 | **Source health** | Last successful check, last detected change, consecutive failures per registered source. Unmonitored is displayed as *not monitored*, never as "no changes". | Source authority. |
| 39 | **Crypto-erase** | Secure deletion by destroying the per-document key, reconciled with immutable history and legal hold. | Row deletion; retention expiry. |
| 40 | **Legal hold** | A tenant-scoped instruction that blocks deletion of specified records irrespective of retention schedule. | Retention policy. |
| 41 | **Entitlement** | A server-enforced subscription capability (library access, jurisdictions, AI queries, document reviews, monitoring frequency, reviewer seats, advanced reporting). Quotas are atomic; exhaustion degrades gracefully; downgrade makes data read-only. | UI feature flag. |
| 42 | **AI interaction record** | The reconstructable record of an AI call: tenant, actor, prompt/prompt-version, retrieved source IDs + versions, model + version, timestamp, output hash, validation results, human outcome. Full text encrypted in tenant storage; audit holds references and hashes. | The audit log entry itself (which holds references/hashes). |

## Deprecated / forbidden phrasings

| Phrase | Why it is forbidden | Use instead |
|---|---|---|
| "Legally validated" (unqualified) | Conflates platform library review with tenant validation | "Legally reviewed at platform level" / "Approved by this tenant's reviewer" |
| "You are compliant with X" | Cannot be established by the product | "Implementation status for obligation X is …, supported by evidence …, last reviewed …" |
| "Guaranteed compliant" / "certified" | Legal and certification outcomes are external | "Readiness evidence for your auditor" |
| "The law says …" from model output | Model is not a source | "Instrument, version, provision, source" or the fixed refusal sentence |
| "Signature" for an approval record | No qualified signing service exists | "Attributable approval record" |
| "Immutable audit" | Only append-only by design, no external anchoring | "Append-only by application design; hash-chained; not externally anchored" |
| "No regulatory changes" (unmonitored jurisdiction) | Absence of monitoring is not absence of change | "Not monitored" |
| "Not applicable" because an answer is missing | Violates the missing-information rule | "Pending Assessment — missing inputs: …" |
