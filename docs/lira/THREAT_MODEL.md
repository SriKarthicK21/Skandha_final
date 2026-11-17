# LIRA — Threat Model

| Field | Value |
|---|---|
| Document | LIRA-0 deliverable: threat model |
| Version / date | 1.0 · 2026-11-17 |
| Method | STRIDE per trust boundary. Each threat has a mitigation design and a test ID that must exist in the phase's test plan before the mitigating feature is called complete. |
| Impact scale | **Critical** = cross-tenant exposure of legal material, privilege destruction, fabricated legal authority presented as verified, or approval forgery. **High** = wrong legal determination, unverifiable provenance, audit defeatability. **Medium** = availability/misleading coverage. **Low** = cosmetic/self-limiting. |
| Likelihood | Stated **after** the mitigation is implemented. "High until built" marks a threat whose mitigation does not exist yet. |

## 1. Assets

| Asset | Why an attacker wants it | Where it lives |
|---|---|---|
| Tenant legal documents and matter files | Commercially sensitive, possibly privileged | `lira_legal_documents` / object storage |
| Legal opinions and draft positions | Reveal strategy and exposure | `lira_legal_opinions` |
| Applicability determinations | Reveal regulatory posture and entity classifications | `cm_applicability_decisions`, `lira_legal_assessments` |
| Legal risk register | Reveals weaknesses and penalties exposure | `risks` + `lira_legal_risk_profile` |
| Reviewer credentials and approvals | Forging review defeats the entire control model | `lira_reviewer_credentials`, `lira_legal_reviews` |
| Copilot conversations | May contain privileged facts and strategy | `lira_copilot_conversations` |
| Source registry and terms | Poisoning it poisons every answer | `lira_regulatory_sources`, `lira_source_terms` |
| Global library text/versions | Authority of the product | `cm_requirements`, `lira_*_profile` |
| Audit chain and AI interaction records | Hiding the above | `platform_audit_ledger`, `ai_interactions` |

## 2. Trust boundaries

```
TB-1  Browser / API client ──▶ API (token, tenant)
TB-2  Content administrator ──▶ global library write path
TB-3  Tenant user ──▶ tenant legal data (matter + classification gate)
TB-4  Retrieval ──▶ model context (global KB + tenant documents)
TB-5  Model output ──▶ user (citation, quote, claim validation)
TB-6  External source ──▶ quarantine (untrusted content)
TB-7  Uploaded document ──▶ parsing sandbox
TB-8  Reviewer / approver ──▶ review state machine
TB-9  Export / break-glass ──▶ outside the tenant
TB-10 Audit write path
TB-11 Shared evidence vault reuse (custody primitives)
```

## 3. Threats

### TB-1 Client → API

| ID | S | Threat | L | I | Mitigation | Test |
|---|---|---|---|---|---|---|
| L-T01 | Spoofing | Caller supplies a tenant id in body/query/header to read another tenant's matter | Medium | Critical | Tenant from verified token only; mismatch guard on every mutation; no default tenant anywhere in LIRA code | `L-SEC-01` |
| L-T02 | Elevation | Viewer calls a legal-review decision endpoint | Medium | High | Permission per endpoint (`legal.review.decide`), deny by default; role/credential check in service, not only middleware | `L-SEC-02` |
| L-T03 | Information disclosure | Enumeration of another tenant's records via differing 403/404 or error text | Medium | High | 404 for foreign objects; uniform error envelope with correlation id; no record existence leak | `L-SEC-03` |
| L-T04 | Tampering | Stale client overwrites a newer review decision | Medium | High | Optimistic concurrency (`row_version`) + idempotency key; conflict returns 409 with current state | `L-SEC-04` |

### TB-2 Content administrator → global library

| ID | S | Threat | L | I | Mitigation | Test |
|---|---|---|---|---|---|---|
| L-T05 | Elevation | Tenant administrator writes to the global library (poisoning every tenant's law) | Medium | Critical | Global write path requires platform content role **and** permission; separate DB write role; RLS-exempt only for the content role; audited | `L-SEC-05` |
| L-T06 | Tampering | Editing an ACTIVE framework version in place, changing law without a version | Medium | Critical | `cm_requirements` freeze trigger on ACTIVE version; publish creates a new version; no UPDATE path for published text | `L-SEC-06` |
| L-T07 | Repudiation | Content change with no attributable actor or source | Low | High | Every global write records actor, source id, fingerprint, verification layer and audit event | `L-PROV-01` |

### TB-3 Tenant user → tenant legal data (matter boundary)

| ID | S | Threat | L | I | Mitigation | Test |
|---|---|---|---|---|---|---|
| L-T08 | Elevation | Tenant admin reads a privileged matter they are not a member of | High until built | Critical | Matter membership required; tenant admin has no implicit access; break-glass is separate, time-boxed, reasoned and audited | `L-SEC-07` |
| L-T09 | Information disclosure | Ordinary user lists documents across matters | Medium | Critical | Repository methods require `MatterContext`; list queries filtered by membership inside the query | `L-SEC-08` |
| L-T10 | Information disclosure | Classification downgrade allows a privileged document into a general export | Low | Critical | Classification changes are audited and require legal-confidential permission; export re-checks classification at read time | `L-SEC-09` |
| L-T11 | Spoofing | External counsel keeps access after the engagement ends | Medium | High | Time-boxed membership with expiry enforced server-side; expiry job + audit; access list visible to tenant | `L-SEC-10` |
| L-T12 | Elevation | Break-glass used without justification or review | Medium | High | Reason, ticket reference, duration cap, notification to tenant legal owner, mandatory post-hoc review; surfaced in audit trail | `L-SEC-11` |

### TB-4 Retrieval → model context

| ID | S | Threat | L | I | Mitigation | Test |
|---|---|---|---|---|---|---|
| L-T13 | Information disclosure | RAG returns tenant B's document chunk to tenant A | Medium | Critical | Tenant-scoped namespace/partition; predicate applied **inside** retrieval query; post-filtering prohibited as primary control; canary suite | `L-RAG-01` |
| L-T14 | Information disclosure | Shared regulatory namespace accidentally contains tenant content | Low | Critical | Separate indexes/tables and write roles; ingestion into global namespace requires the content role; static + runtime check | `L-RAG-02` |
| L-T15 | Tampering | Prompt injection inside a retrieved regulatory page or uploaded document steers the model | High | High | Retrieved text wrapped as provenance-tagged untrusted data; system policy forbids following embedded instructions; no tools; output validation; injection corpus | `L-RAG-03` |
| L-T16 | Information disclosure | Privileged document sent to an external model without opt-in | Medium | Critical | Classification gate blocks `ATTORNEY_CLIENT_PRIVILEGED` unless tenant opt-in + recorded legal sign-off; block is enforced server-side and audited | `L-RAG-04` |
| L-T17 | Information disclosure | Cross-tenant answer via cached response | Low | Critical | Cache key = tenant + permission hash + filter set + source versions, or no cache for tenant-context answers | `L-RAG-05` |
| L-T18 | Information disclosure | PII or privileged facts over-retained in prompts/logs | Medium | High | PII minimisation before prompt; no prompt text in application logs; encrypted conversation storage; retention class | `L-PRIV-01` |

### TB-5 Model output → user

| ID | S | Threat | L | I | Mitigation | Test |
|---|---|---|---|---|---|---|
| L-T19 | Tampering (fabrication) | Model invents a section, obligation, URL, date or penalty | High | Critical | Citation resolver must find stored provision; model URLs rejected; quote exact-match; prohibited-claim validator; refusal path | `L-AI-01` |
| L-T20 | Tampering (fabrication) | Model paraphrases stored text as a direct quotation | Medium | High | Quote spans compared after normalisation against stored text; mismatch rejects the answer | `L-AI-02` |
| L-T21 | Repudiation | Answer with no authoritative source presented as analysed | Medium | High | Fixed refusal string when no authoritative source; answer metadata shows retrieval support | `L-AI-03` |
| L-T22 | Elevation | Model output treated as an approval or a determination | Low | Critical | No write-capable tools; AI actor cannot transition review states; AI output stored as proposal only | `L-AI-04` |
| L-T23 | Information disclosure | Unreviewed or quarantined change used silently in an answer | Medium | High | Retrieval excludes `DETECTED_UNREVIEWED`; below-Layer-3 content flagged in the answer; pending changes shown separately | `L-AI-05` |
| L-T24 | Spoofing | Confidence shown as model self-rating, misleading users | Medium | Medium | Confidence band computed server-side from retrieval/verification/review support; model confidence discarded | `L-AI-06` |
| L-T25 | Tampering | Jurisdiction ambiguity resolved silently to the wrong law | Medium | High | Clarifying question when jurisdiction missing/ambiguous; answer states jurisdiction and instrument | `L-AI-07` |

### TB-6 External source → quarantine

| ID | S | Threat | L | I | Mitigation | Test |
|---|---|---|---|---|---|---|
| L-T26 | Tampering | Compromised or spoofed source injects false law | Medium | Critical | Registered source + official-domain allowlist + TLS + fingerprint + human verification before promotion; quarantine by default | `L-SRC-01` |
| L-T27 | Tampering | Silent update of an approved record by a monitoring run | Medium | Critical | Monitoring writes only to quarantine; promotion requires review; approved versions immutable | `L-SRC-02` |
| L-T28 | Denial | Terms-violating scraping triggers blocking or legal exposure | Medium | High | Retrieval method must be permitted in the terms register; no bypass of access controls; robots/rate limits honoured | `L-SRC-03` |
| L-T29 | Repudiation | Source health failure hidden, coverage overstated | Medium | Medium | Source health recorded per run; stale/degraded shown in coverage disclosure; owner notification | `L-SRC-04` |

### TB-7 Uploaded document → parsing sandbox

| ID | S | Threat | L | I | Mitigation | Test |
|---|---|---|---|---|---|---|
| L-T30 | Elevation | Malicious PDF/office file executes in the server process | Medium | Critical | Sandboxed parsing, no macro/active content, size/page caps, archive-bomb protection, parser allowlist, no shell | `L-DOC-01` |
| L-T31 | Denial | Decompression bomb or pathological file exhausts resources | Medium | High | Hard caps before parse, timeouts, memory limits, queue isolation | `L-DOC-02` |
| L-T32 | Tampering | Malware in an upload reaches other users | Medium | High | Real malware scanning (not EICAR-only), quarantine store, no download before clean | `L-DOC-03` |
| L-T33 | Information disclosure | Document content leaked through logs, error messages or filenames | Medium | High | No content logging; generic errors; filename sanitised; classification-aware storage keys | `L-DOC-04` |
| L-T34 | Tampering | OCR/extraction error treated as an authoritative clause | High | High | OCR confidence per block, low-confidence flag, human review mandatory, findings labelled observations | `L-DOC-05` |
| L-T35 | Repudiation | Original document altered or lost after upload | Low | Critical | Immutable versions with fingerprint; originals preserved; no rewrite path; crypto-erase requires authorisation | `L-DOC-06` |

### TB-8 Reviewer / approver → review state machine

| ID | S | Threat | L | I | Mitigation | Test |
|---|---|---|---|---|---|---|
| L-T36 | Repudiation | Author approves their own legal record | Medium | Critical | `reviewer ≠ author`; `approver ≠ reviewer`; enforced in service and DB constraint | `L-REV-01` |
| L-T37 | Spoofing | Unqualified user completes a legal review where qualification is required | Medium | Critical | Credential record with jurisdiction, verification state, expiry; tenant policy gates completion; record states capacity | `L-REV-02` |
| L-T38 | Elevation | AI actor or system process approves | Low | Critical | Actor type check; only `HUMAN` actor with permission may approve; AI/system transitions limited to non-decision states | `L-REV-03` |
| L-T39 | Tampering | Editing a published review record | Low | High | Published records immutable; changes create a new version; audit trail | `L-REV-04` |
| L-T40 | Repudiation | Decision without rationale or supporting references | Medium | High | Rationale mandatory; schema + service validation; approval record fields complete | `L-REV-05` |

### TB-9 Export / break-glass → outside

| ID | S | Threat | L | I | Mitigation | Test |
|---|---|---|---|---|---|---|
| L-T41 | Information disclosure | Export contains privileged content outside approved scope | Medium | High | Export permission + scope, classification filter, watermark (tenant/actor/time), audit with digest | `L-SEC-12` |
| L-T42 | Information disclosure | Public link to an export bypasses auth | Low | High | No public links; authenticated, audited fetch with tenant + matter check | `L-SEC-13` |
| L-T43 | Repudiation | Exported evidence disputed later | Low | Medium | Content fingerprint recorded; described as fingerprint, never signature | `L-SEC-14` |

### TB-10 Audit write path

| ID | S | Threat | L | I | Mitigation | Test |
|---|---|---|---|---|---|---|
| L-T44 | Tampering | Tenant scoped query reads another tenant's audit rows | Low | Critical | Tenant-scoped ledger read; RLS where available; no global list endpoint | `L-AUD-01` |
| L-T45 | Repudiation | Audit truncated or trigger disabled | Medium | High | Runtime role cannot TRUNCATE/disable; append-only triggers; chain verification; anchoring when available | `L-AUD-02` |
| L-T46 | Repudiation | AI interaction cannot be reconstructed | Medium | High | Interaction record with source versions, model, prompt version, hashes, human outcome | `L-AUD-03` |

### TB-11 Shared evidence vault reuse

| ID | S | Threat | L | I | Mitigation | Test |
|---|---|---|---|---|---|---|
| L-T47 | Tampering | Legal document stored under another tenant's vault path | Low | Critical | Tenant id from context; path validation (existing pattern) + storage-key derived server-side, never client-supplied | `L-SEC-15` |
| L-T48 | Information disclosure | Signed URL reused across tenants or never expires | Medium | High | Signature bound to tenant + object + expiry; short TTL; no literal fallback secret | `L-SEC-16` |

## 4. Threats specific to legal-content integrity (non-STRIDE rows)

| ID | Threat | Impact | Control | Test |
|---|---|---|---|---|
| L-INT-01 | Missing information yields "Not Applicable" | A tenant is wrongly told a law does not apply | Tri-state engine; unknown → `PENDING_ASSESSMENT`; property-based test over fact subsets | `L-APP-01` |
| L-INT-02 | One commencement date applied to all provisions | Wrong deadlines drive wrong obligations | Provision-level commencement rows, `Needs verification` default, no computed date without verification | `L-INT-02` |
| L-INT-03 | Guidance stored/displayed as legislation | False legal obligation | Authority class required; guidance produces expectations only; UI shows class | `L-INT-03` |
| L-INT-04 | Penalty figure from model output | Fabricated exposure | Penalty fields only from legally reviewed library records; validator rejects numeric penalty claims without citation | `L-INT-04` |
| L-INT-05 | Model or prompt change silently alters an approved record | Approved legal position drifts | Approved records immutable and version-pinned; re-run creates a new version | `L-INT-05` |
| L-INT-06 | Translation displayed as authoritative text | Wrong reading of law | `authoritative_language` flag; translations labelled and linked | `L-INT-06` |
| L-INT-07 | Unofficial consolidation treated as official | Stale/incorrect text | Source class vs consolidation class; authority class displayed | `L-INT-07` |
| L-INT-08 | Coverage implied where no source is monitored | False assurance | Coverage disclosure with monitored/stale/unmonitored states | `L-INT-08` |
| L-INT-09 | Ubiquitous-language privilege claim | Tenant believes software created privilege | UI warning that privilege is a legal status; no "privileged" badge without tenant designation | `L-INT-09` |

## 5. Attack-surface summary by phase

| Phase | New surfaces | Highest-risk threats |
|---|---|---|
| LIRA-1 | Global library writes, source registry, review workflow | L-T05, L-T06, L-T26, L-T36, L-T37 |
| LIRA-2 | Applicability rules, determinations, risk proposals | L-INT-01, L-T08, L-T09 |
| LIRA-3 | Retrieval, model calls, conversations | L-T13…L-T25, L-T46 |
| LIRA-4 | Upload, parsing, OCR, findings, keys | L-T30…L-T35, L-T47, L-T48 |
| LIRA-5 | Monitoring, change quarantine, notifications | L-T26…L-T29, L-T27 |
| LIRA-6 | Mappings, dashboards, exports | L-T41, L-T42, mapping-write bypass |
| LIRA-7 | Verification of all of the above | All |

## 6. Residual risks that cannot be fully mitigated

| Risk | Why | How it is disclosed |
|---|---|---|
| Privilege is a legal determination | Software can classify but not create privilege | UI warning; tenant designation only; counsel guidance |
| Model may still produce plausible wrong statements | Probabilistic system | Mandatory citations to stored text, exact-quote rule, refusal path, human review, golden-set gate |
| Source publisher can change content silently | External control | Fingerprinting, cross-version diff, human verification, source health |
| Insider with legitimate matter access can misuse it | Authorised access | Audit, purpose recording, access-log review, least privilege |
| Audit not externally anchored | Platform limitation (PG-5) | Explicit "append-only by application design" wording |
