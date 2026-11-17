# LIRA — Source Terms Register Plan

| Field | Value |
|---|---|
| Purpose | Define how LIRA records, governs and honours the terms attached to every legal source, before any retrieval or storage of legal text |
| Version / date | 1.0 · 2026-11-17 |
| Status | **Design only.** No source has been contacted, registered or fetched. No term is asserted. |
| Governing rule | Do not store or automatically retrieve official text where the source's terms are unclear or restrictive. When in doubt: cite, excerpt only if permitted, and link. |

## 1. Why a register, not a list in code

A URL in a code constant is not a source record. LIRA needs, per source, the authority, the exact URL, the instrument types it publishes, whether automated retrieval is permitted, whether full-text storage and reproduction are permitted, the attribution requirement, the language that is authoritative, who reviewed the terms and when. Without that, "we monitor the regulator" and "we store the official text" are unverifiable claims.

## 2. Register schema (`lira_source_terms`)

| Field | Type | Rule |
|---|---|---|
| `id` | UUID | |
| `source_id` | FK `lira_regulatory_sources` | unique per source + terms version |
| `terms_version` | text | e.g. site terms dated 2025-04-01 |
| `terms_url` | text | the URL of the terms themselves |
| `terms_retrieved_at` | timestamptz | when the terms text was captured |
| `terms_fingerprint` | char(64) | SHA-256 of the captured terms text |
| `storage_permission` | enum `PERMITTED` / `EXCERPT_ONLY` / `LINK_ONLY` / `NOT_PERMITTED` / `UNCLEAR` | |
| `reproduction_permission` | same enum | governs display to tenants and in exports |
| `automated_retrieval_permission` | same enum | governs schedulers and crawlers |
| `retrieval_methods_permitted` | text[] | `API`, `FEED`, `MANUAL_DOWNLOAD`, `PERMITTED_FETCH` |
| `attribution_required` | boolean + text | exact attribution string |
| `rate_limits` / `robots_notes` | text | observed constraints, with date |
| `authoritative_language` | text | and whether translations are authoritative |
| `reviewed_by` | user id | content administrator or counsel |
| `reviewed_at` | timestamptz | |
| `next_review_at` | timestamptz | terms change; default annual |
| `status` | enum `VERIFIED` / `NEEDS_VERIFICATION` / `CHANGED_SINCE_REVIEW` / `BLOCKED` | default `NEEDS_VERIFICATION` |

**Default position for every source: `NEEDS_VERIFICATION`, storage `LINK_ONLY`, automated retrieval `NOT_PERMITTED`** until a human records a different, evidenced position.

## 3. Source registry (`lira_regulatory_sources`)

Fields: authority, name, official URL, domain, instrument types, monitoring flag, last check, last change, consecutive failures, health state (`HEALTHY` / `DEGRADED` / `STALE` / `UNMONITORED`), `terms_id`.

Rules:

1. URL must match the server-side **official-domain allowlist**. A URL outside the allowlist cannot be registered without a recorded exception and legal review.
2. The allowlist is data, not code, so it can be extended by an authorised administrator with an audit record.
3. One source record per publisher surface (e.g. a gazette and a regulator's notice index are different sources even under one authority).
4. `monitoring_enabled` requires `automated_retrieval_permission = PERMITTED` and `retrieval_methods_permitted` non-empty.
5. A source with no terms record is `UNMONITORED` and its coverage is displayed as *not monitored*, never as "no changes".

## 4. Candidate Wave-1 sources (register them, verify nothing yet)

The following are **candidate official publishers** for the Wave-1 jurisdictions. No URL below has been verified, no terms have been read, no text has been retrieved, and no instrument's status is asserted. Each row must be registered and its terms recorded by a content administrator before any import.

| Jurisdiction | Candidate official publisher | Candidate domain | Terms status | Instrument scope (candidate) |
|---|---|---|---|---|
| India | Ministry of Electronics and Information Technology | `meity.gov.in` | **Not recorded** | DPDP Act 2023, DPDP Rules |
| India | e-Gazette (Department of Publication) | `egazette.gov.in` | **Not recorded** | Gazette notifications, commencement notifications |
| India | Indian Computer Emergency Response Team (CERT-In) | `cert-in.org.in` | **Not recorded** | Directions under the IT Act |
| India | Reserve Bank of India | `rbi.org.in` | **Not recorded** | Sectoral directions/notifications (Wave 3) |
| India | Securities and Exchange Board of India | `sebi.gov.in` | **Not recorded** | CSCRF and sectoral requirements (Wave 3) |
| EU | EUR-Lex (Publications Office) | `eur-lex.europa.eu` | **Not recorded** | GDPR, AI Act, NIS2, DORA |
| EU | European Data Protection Board | `edpb.europa.eu` | **Not recorded** | Official guidance (non-binding) |
| UK | legislation.gov.uk (The National Archives) | `legislation.gov.uk` | **Not recorded** | UK GDPR, Data Protection Act 2018 |
| UK | Information Commissioner's Office | `ico.org.uk` | **Not recorded** | Official guidance (non-binding) |
| US (federal) | Federal Trade Commission | `ftc.gov` | **Not recorded** | Federal privacy enforcement/guidance |
| US (federal) | Department of Health and Human Services | `hhs.gov` | **Not recorded** | HIPAA rules (Wave 3) |
| US (California) | California Attorney General | `oag.ca.gov` | **Not recorded** | CCPA/CPRA regulations |
| Singapore | Personal Data Protection Commission | `pdpc.gov.sg` | **Not recorded** | PDPA, advisory guidelines |
| Singapore | Monetary Authority of Singapore | `mas.gov.sg` | **Not recorded** | MAS TRM notices/guidelines |
| International | NIST | `nist.gov` | **Not recorded** | CSF, AI RMF (standards, not legislation) |

**Explicit non-claims:** a listed domain is not an endorsement, not a statement that retrieval is permitted, and not a statement that the instrument is in force, current, or within LIRA's initial scope.

## 5. Verification and storage decision tree

```
Is the publisher the official authority (or an official gazette/portal)?
├─ No  → not a source. It may be recorded as an unofficial consolidation reference, never authoritative.
└─ Yes → record terms.
        Does the terms record permit automated retrieval?
        ├─ No/Unclear → manual, human-initiated import only; record the human action and the URL; no scheduler.
        └─ Yes → enable scheduled monitoring with the permitted method (API/feed first).
                 Does the terms record permit full-text storage?
                 ├─ No → store citation + permitted excerpt + link. Do not store the full text.
                 └─ Yes → store full text with fingerprint, retrieval timestamp, source version.
                          Does it permit reproduction to tenants?
                          ├─ No → show citation + link only; no inline text.
                          └─ Yes → store and display with attribution and as-of date.
```

## 6. Verification layers (content, not source)

| Layer | Meaning | Evidence required |
|---|---|---|
| 1. Source captured | Retrieved from a registered source | source id, URL, retrieved-at, source version string, SHA-256, retrieval actor |
| 2. Text verified | Stored text independently compared with the source | comparison record, actor, date, differences (if any) |
| 3. Legally reviewed | Qualified reviewer checked structure, extraction and interpretation | reviewer id + credential + jurisdiction, decision, rationale, reviewed version + fingerprint, date |
| Terminal | Superseded | superseding version id |

AI-extracted obligations stay `EXTRACTED_UNREVIEWED` until Layers 2 and 3 complete. Every surface that shows them labels them. The Copilot may not cite below-Layer-3 content as settled law.

## 7. Monitoring policy and etiquette

1. Prefer APIs and feeds; otherwise honour `robots.txt`, published rate limits and any stated crawl policy.
2. Identify the client honestly (contactable user agent) where the source permits.
3. Cache with conditional requests (ETag/Last-Modified) to minimise load.
4. Never bypass authentication, paywalls, CAPTCHAs or access controls.
5. On a terms change, set `status = CHANGED_SINCE_REVIEW`, suspend automated retrieval until re-reviewed, and notify the content owner.
6. A retrieval failure after N attempts marks the source `DEGRADED` and notifies the content owner; repeated failure marks `STALE` and surfaces in coverage disclosure.

## 8. What gets displayed when storage is not permitted

| Surface | `LINK_ONLY` | `EXCERPT_ONLY` | `PERMITTED` |
|---|---|---|---|
| Library record | citation, title, source link, as-of date | citation + permitted excerpt + link | full text + attribution |
| Obligation record | citation + plain-language SKANDA summary (labelled) + link | same + excerpt | same + full text |
| Copilot answer | citation + link; no quotation | short permitted quote with attribution | quote with attribution |
| Export | citation + link | citation + excerpt | citation + text |

Plain-language explanations are SKANDA-authored, versioned, labelled "plain-language summary, not the legal text", and require legal review before being shown as reviewed.

## 9. Open items for the decision authority

| ID | Item | Blocks |
|---|---|---|
| S-1 | Confirm official-sources-only for Wave 1 (D-8) | Enabling any monitoring |
| S-2 | Confirm who reviews terms records (content administrator vs counsel) | Promoting a source from `NEEDS_VERIFICATION` |
| S-3 | Approve the official-domain allowlist governance (who may add a domain) | Registering any source |
| S-4 | Licensing position for standards bodies (ISO/IEC text) — currently no licence record exists | Displaying any ISO/IEC text beyond identifiers and SKANDA-authored summaries |
