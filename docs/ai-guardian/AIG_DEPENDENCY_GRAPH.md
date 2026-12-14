# SKANDA AI GUARDIAN — Program Dependency Graph & Scheduling Matrix

| Metadata Field | Value |
|---|---|
| Program | SKANDA AI GUARDIAN: Enterprise AI DLP & Governance (v2) |
| Document ID | `SKD-AIG-DEP-001` |
| Governing Directive | `docs/ai-guardian/AIG_GUARDIAN_MASTER_EXECUTION_DIRECTIVE.md` (Section 4.2) |
| Author | Principal Enterprise Systems Architect, Application Security Architect |
| Status | **AUTHORITATIVE PHASE SCHEDULING & ARTIFACT DEPENDENCY TOPOLOGY** |

---

## 1. Visual Dependency Graph (Mermaid)

```mermaid
flowchart TD
    subgraph G01["Phase 0.1: Governance, Recovery & Validation"]
        A["AIG-DLP-0.1A<br/>Deliverable Validation"] --> B["AIG-DLP-0.1B<br/>Security Revalidation"]
        B --> C["AIG-DLP-0.1C<br/>Prerequisite Audit"]
        C --> D["AIG-DLP-0.1D<br/>Test & TS Reconciliation"]
        D --> E["AIG-DLP-0.1E<br/>Implementation Readiness"]
    end

    subgraph G1["Phase 1: Security Foundation & Activation Lock"]
        P1["AIG-DLP-1: Security Foundation<br/>- Synthetic containment & provenance<br/>- Trusted tenant identity<br/>- KeyProvider port & envelope crypto<br/>- Payload privacy & zero raw payload<br/>- Persistence & cache isolation<br/>- Database foundation & RLS<br/>- Activation Lock (LOCKED default)"]
    end

    subgraph G2["Phase 2: Sensitive Data Detection Engine"]
        P2["AIG-DLP-2: Detection Engine<br/>- In-memory deterministic detectors<br/>- Luhn/Mod-97/Verhoeff checksums<br/>- Regex & ReDoS protection<br/>- Unicode normalization & masking<br/>- Finding output & zero raw values<br/>- Gated AI evaluation hook"]
    end

    subgraph G3["Phase 3: Policy Evaluation & Enforcement"]
        P3["AIG-DLP-3: Policy Engine & PDP<br/>- Capability registry core<br/>- Declarative policy schemas<br/>- Tri-state PDP (Allow/Block/NotEval)<br/>- Most-restrictive-wins conflict rules<br/>- Enforcement state machine<br/>- Dry-run & simulation"]
    end

    subgraph G4["Phase 4: Incident & Investigation Management"]
        P4["AIG-DLP-4: Incidents & Privacy<br/>- Reuse platform incident & risk<br/>- Privacy unmasking & dual-auth<br/>- Pseudonymous employee identity<br/>- Audit trail & evidence hub links<br/>- Minimum aggregation group size"]
    end

    subgraph G5["Phase 5: Enterprise Integrations & Connectors"]
        P5["AIG-DLP-5: Integration Framework<br/>- Vendor-agnostic connector port<br/>- Microsoft 365, Purview, Entra<br/>- OpenAI/Anthropic/Google audit<br/>- Netskope/Zscaler/Trellix feeds<br/>- Signed webhooks & replay guard<br/>- Customer gateway design"]
    end

    subgraph G6["Phase 6: Enterprise User Experience"]
        P6["AIG-DLP-6: UI Workspaces<br/>- 12 brief workspaces<br/>- Honest empty & unmonitored states<br/>- Blind spot disclosure<br/>- Provenance badges<br/>- WCAG 2.2 AA accessibility"]
    end

    subgraph G7["Phase 7: Hardening & Release Validation"]
        P7["AIG-DLP-7: Hardening & Certification<br/>- STRIDE & OWASP Top 10 for LLM<br/>- Performance benchmarking (p95)<br/>- Reliability & fault injection<br/>- Observability & structured metrics<br/>- CI/CD DevSecOps gates"]
    end

    E -->|Readiness Gate Cleared| P1
    P1 -->|Key Management, Payload Privacy, Provenance| P2
    P1 -->|KeyProvider, Secret Store| P5
    P2 -->|Detection Findings, Rule Identifiers| P3
    P2 -->|Detection Events| P4
    P3 -->|Policy Verdicts, Enforcement Actions| P4
    P3 -->|Registry Core Integration| P5
    P2 & P3 & P4 & P5 -->|APIs, DTOs, Event Feeds| P6
    P1 & P2 & P3 & P4 & P5 & P6 -->|Full Platform Integration| P7
```

---

## 2. Phase-by-Phase Dependency & Scheduling Matrix

| Phase ID | Name | Direct Dependencies | Gating Prerequisites | Key Deliverables & Gates |
|---|---|---|---|---|
| **AIG-DLP-0.1A** | Deliverable Validation | Manifest of AIG-DLP-0 | None | Verification of 18 documents, workbook error scan, cross-reference consistency |
| **AIG-DLP-0.1B** | Security Revalidation | 0.1A | None | Re-verification of P0/P1 findings (FIND-001..015), Azure Key Vault candidate design |
| **AIG-DLP-0.1C** | Prerequisite Audit | 0.1B | None | Re-evaluation of PRQ-01..18 against running code and offline plans |
| **AIG-DLP-0.1D** | Test & TS Reconciliation | 0.1C | None | Execution of 8 test suites, TS diagnostic baseline reconciliation (163 errors / 203 lines), TGAP-001..006 |
| **AIG-DLP-0.1E** | Implementation Readiness | 0.1A, 0.1B, 0.1C, 0.1D | None | Consolidation of P0/P1 findings, prerequisite status, decision classification, isolation boundaries |
| **AIG-DLP-1** | Security Foundation | 0.1B, 0.1C, 0.1E | PRQ-01, 02, 03, 04, 07, 12, 14, 15, 16, 17 | Synthetic containment, trusted tenant identity, KeyProvider port, payload privacy canary, activation lock |
| **AIG-DLP-2** | Detection Engine | Phase 1 (provenance, payload privacy, crypto) | PRQ-05, 06, 08, 11 | In-memory deterministic detectors (Luhn, Mod-97, Verhoeff, EDM), regex limits, masked findings |
| **AIG-DLP-3** | Policy & Enforcement | Phase 2, Capability Registry Core | PRQ-09, 10, AIG-D08 | Capability registry schema, declarative policy engine, tri-state PDP, enforcement state machine |
| **AIG-DLP-4** | Incidents & Investigation | Phase 2, Phase 3, Existing Incident/Risk/Evidence modules | AIG-D03, AIG-D11, AIG-D14 | Incident workflow reuse, pseudonymisation engine, dual-authorization unmasking, minimum aggregation |
| **AIG-DLP-5** | Enterprise Integrations | Phase 1 (crypto), Phase 3 (registry) | AIG-D05, AIG-D10 | Vendor-agnostic connector framework, signed webhooks, Microsoft 365/Purview/Defender contract tests |
| **AIG-DLP-6** | Enterprise UI Experience | APIs from Phase 2 through Phase 5 | AIG-D09 | 12 workspaces, honest empty states, blind spot indicators, WCAG 2.2 AA accessibility |
| **AIG-DLP-7** | Hardening & Release Gate | All Phases (1 through 6) | Full synthetic corpus | OWASP hardening, repeatable p95 benchmark, fault injection, observability, final release report |

---

## 3. Scheduling & Prioritization Rules

1. **Security Remediation Priority:** In accordance with Section 4.2, verified security remediations (FIND-001, FIND-002, FIND-004, FIND-005) whose dependencies are satisfied are never deferred behind feature enhancements.
2. **Sequential Phase Closure:** Each phase executes all 12 procedure steps (§4.5), generates its formal phase report, updates state files, and closes its gate before the next eligible phase may initiate.
3. **Activation Lock Invariant:** All delivered features ship in an inert, fail-closed state (`LOCKED` default), requiring external executive and compliance evidence before live activation.
