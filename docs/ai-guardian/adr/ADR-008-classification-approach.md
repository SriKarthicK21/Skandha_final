# ADR-008 — Classification approach

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposed** |
| Decision owner | KarthicK |
| Implements | Gate 3e §2; strengthens Standing Rules 5 and 10 |
| Affects | `05-data-model.md` §3.5–§3.6; `07-test-plan.md` §3; Gate 3e |

## Context

AI Guardian must decide whether a prompt contains secrets, PII or customer data **within a 150 ms budget**, without storing the content, and without shipping tenant data to a model provider by default.

Nothing exists to build on: a search of `server/`, `src/services` and `src/utils` for redaction, Luhn/Verhoeff checksums, entropy scoring, provider key formats and PII patterns returned **"Not found in repository"**. The only adjacent capability is document auto-tagging by Gemini (`src/services/dpdpAutoTagService.ts:189-232` → `/api/ai/dpdp-auto-tag`), which is post-hoc document classification, not inline detection, and it sends content to a model.

Two facts shape the decision:

1. **Latency.** `POST /decisions` must answer in p95 < 150 ms (`06-api-contracts.md` §3.3). A network round trip to a model does not fit in that budget with any reliability.
2. **Privacy.** An LLM classifier means prompt content leaves the platform on every call. That is a material change in data processing and cannot be a silent default.

## Options

### (a) Deterministic detectors only

Pros: microsecond-to-millisecond latency; fully explainable; reproducible; no content egress; testable with a labelled corpus; no third-party dependency.

Cons: misses semantic/novel patterns ("our biggest client's revenue figures" has no regex); needs per-region national-ID knowledge; dictionary and EDM quality depends on tenant input.

### (b) LLM classifier first (or only)

Pros: handles semantics; low authoring effort.

Cons: blows the latency budget; sends content to a provider on every request; non-deterministic, so a decision is hard to defend to an auditor; vulnerable to prompt injection (threat T-16); cannot be the basis of a "confirmed" enforcement claim in a 150 ms path. Rejected as the primary mechanism.

### (c) Hybrid: deterministic inline, optional LLM advisory — **chosen**

Pros: fast, explainable decisions inline; semantics available where a tenant explicitly wants it; injection cannot lower a deterministic verdict because the LLM is advisory only.

Cons: two code paths to maintain; the advisory path needs its own privacy controls and approval.

## Decision

1. **Deterministic detectors are the primary and authoritative mechanism**, evaluated inline:
   - **Secrets:** provider key formats (AWS, GCP, Azure, GitHub, Stripe, OpenAI-style, JWT, PEM private-key blocks) plus Shannon-entropy scoring for high-entropy tokens that match no known prefix.
   - **PII:** email, phone, and national identifiers relevant to the tenant's configured region, **with checksum validation where the format defines one** (Luhn for payment cards, Verhoeff for Aadhaar-style ids, the NRIC checksum) — a checksum failure is recorded as `CHECKSUM_FAILED`, never as a match.
   - **Customer dictionaries:** per-tenant terms, stored only as `sha256(tenant_salt ‖ term)`; the term itself is never stored (see `05-data-model.md` §3.5 note).
   - **Exact data match:** per-tenant salted hashes of known sensitive values; matching is hash equality against that tenant's salt only.
2. **Output is minimised:** labels, confidence, match counts, detector id/version, and a `redacted_snippet` of at most 160 characters. **The raw matched value is never returned, stored or logged** (threats T-04, T-12).
3. **Normalisation before detection:** NFKC, zero-width stripping, and at most one level of base64 decoding when the policy allows it; every applied step is recorded in `normalisation_applied` so a "no match" is auditable as *checked* (T-13).
4. **An LLM classifier is optional, per tenant, default OFF.** When enabled it:
   - runs **asynchronously** on the stored minimised event, never in the inline path;
   - may only **raise** the recorded risk, never lower or override a deterministic match;
   - runs with a fixed system prompt, no tools, and **no tenant context** — no policy text, no other events, no cross-tenant content;
   - is **never trained or fine-tuned on tenant data**, and results are not used to build a shared model;
   - records model name, prompt version and verdict provenance (`ADVISORY_LLM`) on the event;
   - requires `ai_guardian.capture.manage` and an explicit per-tenant acknowledgement of the data-processing implication before it can be switched on.
5. **Corpus and measurement:** a labelled synthetic corpus with measured per-family precision/recall (`07-test-plan.md` §3). Targets are **proposed, not claimed** (O-7). Obfuscated-input results are reported separately and never folded into the headline figure.

## Consequences

- Positive: inline decisions are explainable and fast; no content leaves the platform by default; an auditor can be shown exactly which detector and version produced a label.
- Negative: semantic-only leaks are not caught until a customer dictionary or EDM set covers them — this limitation must be stated on the coverage screen, not hidden.
- Neutral: the LLM path is additive; disabling it changes nothing about inline behaviour.

## New dependencies

**None for the deterministic engine** (Node `crypto` only). The optional advisory classifier uses the existing AI gateway (`server.ts:537-640`) and therefore no new dependency; it does add a data-processing decision per tenant, which is why it is default-OFF and approval-gated.

## Verification

`07-test-plan.md` ACC-01…ACC-10, PRIV-01/PRIV-05, PERF-01/PERF-05, SEC-08.
