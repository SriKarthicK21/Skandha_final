# 08 — Screen-by-Screen UX Specification

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Scope | Screens needed for Phases 2–10; existing screens are re-skinned, not rebuilt, where doc 15 says "keep/regroup" |
| Design system | Defined in Phase 2; constraints in §5 |

## 1. Global patterns

| Pattern | Specification |
|---|---|
| Shell | Left nav (10 destinations, mode/role filtered), top bar (search, Copilot, notifications, user/mode switch), content area with page header (title, plain-language subtitle, primary action). |
| Page header | Title (plain language) · one-line "what this is" · technical reference chip (e.g. "ISO/IEC 27001:2022 · 6.1.2") · primary action. |
| Status vocabulary | Not started · In progress · Awaiting review · Changes requested · Approved · Blocked (with reason) · Overdue · Expired. Colour is never the only signal (icon + text). |
| AI content | Labelled "AI draft — needs review" with sources; cannot be approved by the user who generated it if SoD applies. |
| Empty states | Explain what will appear, why it matters, and the one action to start. Never show sample numbers. |
| Loading | Skeletons matching final layout; no spinners longer than 300 ms without skeleton. |
| Errors | Plain language + correlation ID + retry; permission errors say who can grant access. |
| Accessibility | WCAG 2.2 AA: contrast ≥ 4.5:1 text, focus visible, target size ≥ 24×24 px, keyboard operable, no motion required to understand state. |

## 2. Screen catalogue

### S-01 Registration
| Item | Spec |
|---|---|
| Purpose | Create tenant and first admin securely |
| Persona | P1 |
| Data | Org name, work email, password, country (data-residency hint), consent |
| Actions | Create account; verify email; enrol MFA |
| Empty/Loading/Error | Inline validation; "email already registered" without account enumeration (generic message + email) |
| Copy | "Create your SKANDA workspace. You can invite your team in the next step." |
| Backend | **New** `POST /api/v2/registrations` (doc 10) |

### S-02 Welcome
| Purpose | Introduce SKANDA before any GRC screen |
|---|---|
| Copy (verbatim) | "Welcome to SKANDA. Whether you're implementing your first compliance framework or managing an established GRC programme, we'll guide you through every step." |
| Actions | Continue |

### S-03 Choose your experience
| Item | Spec |
|---|---|
| Purpose | Recommend Mode A/B/C |
| Data | 3 questions (prior framework experience, GRC team, current certification) |
| Actions | Accept recommendation / choose another; "You can change this anytime in Settings." |
| Rules | Mode affects layout and guidance only; never permissions |

### S-04 Team & departments
| Purpose | Invite users, create departments, assign Department Heads |
|---|---|
| Data | Suggested departments (draft), roles with plain explanations |
| Actions | Invite, assign, skip for now |
| Empty | "No one invited yet. Compliance work is shared — invite at least one colleague who knows your IT." |

### S-05 Organisation discovery
| Item | Spec |
|---|---|
| Purpose | Capture organisation, technology, operations, security maturity |
| Persona | P3 (primary), P4 (delegated sections) |
| Data | Sectioned questionnaire; progress per section; autosave |
| Actions | Answer, "I'm not sure", delegate, save & exit |
| "I'm not sure" | Side panel: why we ask · examples for your industry · ask Copilot · delegate |
| Error | Autosave failure banner with retry; answers never lost locally while retrying |

### S-06 Recommendations review
| Purpose | Approve/reject drafted departments, processes, frameworks, risks, first activities |
|---|---|
| Data | Each item: suggestion, reason ("Because you said you process customer personal data…"), confidence, source answers |
| Actions | Accept, edit, reject, approve all accepted (authorised role only) |
| Rule | Nothing becomes part of the compliance record until approved |

### S-07 What are you trying to achieve?
| Purpose | Objective-led framework selection |
|---|---|
| Data | Objective cards (Information Security, Privacy, AI Governance, Cybersecurity, Regulatory, Business Continuity, IT Governance/Risk) → frameworks with type badge: **Certifiable** (ISO/IEC 27001, 27701, 42001, 22301), **Attestation** (SOC 2), **Regulation** (GDPR, DPDP Act, HIPAA), **Industry standard** (PCI DSS), **Framework/guidance** (NIST CSF, CIS Controls, COBIT, ISO 31000) |
| Actions | Select; view overlap with already-selected; confirm applicability (scope + regulatory context questions) |
| Rule | Regulations show "Applicability depends on your legal obligations — confirm with your advisor." |

### S-08 Roadmap
| Item | Spec |
|---|---|
| Purpose | Show the dependency-aware plan |
| Views | Timeline (default Mode A), dependency graph (Mode B), table (bulk edit) |
| Data per activity | See §3 schema |
| Actions | Assign owner, set date, open activity, request override (B/C, permission-gated, reason required) |
| Blocked state | "Waiting for: Risk treatment plan (owner: Priya, due 12 Dec)" |

### S-09 Home (personal dashboard)
| Question | Component |
|---|---|
| Where do we stand? | Per-framework progress bars (approved ÷ applicable activities) with "How calculated" link |
| What's done? | Recently approved items |
| What needs attention? | Overdue, blocked, expiring evidence, critical risks above appetite |
| Who needs to act? | Pending approvals grouped by person (managers) / "Waiting on you" (individuals) |
| What should we do next? | One **Next recommended action** card |
| Rules | Actions above analytics; ≤ 1 chart above the fold; no hard-coded or random values |

### S-10 Activity workspace (8-step)
| Step | UI |
|---|---|
| 1 What is this? | Plain-language explanation (≤ 80 words) |
| 2 Why does it matter? | Business + compliance significance; technical reference chip |
| 3 What do I need to do? | Checklist of actions |
| 4 How can SKANDA help? | Copilot actions (draft, explain, pre-fill), templates |
| 5 What information is required? | Structured inputs (forms) |
| 6 What evidence is expected? | Evidence types, accepted formats, examples, size limits |
| 7 Review and approve | Reviewer assignment; comments; approve / request changes (SoD enforced) |
| 8 Completion | Status changes only when completion criteria and approvals are satisfied server-side |

### S-11 Risk assessment & treatment
| Purpose | Guided assessment per process/asset; register; treatment |
|---|---|
| Mode A | Wizard: process → what could go wrong → how likely → how bad → what will we do |
| Mode B | Register grid, bulk edit, methodology settings |
| Rules | Residual ≤ inherent enforced; above-appetite acceptance requires CISO/Top Management approval |

### S-12 Statement of Applicability
| Purpose | Include/exclude each control with justification and link to risk treatment |
|---|---|
| Gate | Locked until risk treatment plan is approved (override per §3) |
| Actions | Justify, request exclusion approval (dual custody), freeze baseline, compare versions |

### S-13 Policies & documents
| Purpose | Draft, review, approve, publish, acknowledge |
|---|---|
| Rules | AI draft label; author ≠ approver; publication requires approval; acknowledgement tracking |

### S-14 Evidence
| Tabs | Requests · My uploads · Review queue · Expiring · History |
|---|---|
| Upload flow | Select request → upload → server scan → pending review → approved/rejected |
| Rule | "Uploaded" is never displayed as "compliant" |

### S-15 Internal audit · S-16 Findings & CAPA · S-17 Management review · S-18 Certification readiness
| Screen | Key rule |
|---|---|
| S-15 | Auditor independence check (auditor ≠ owner of audited area) |
| S-16 | Finding → CAPA → RCA → action → effectiveness verification |
| S-17 | Inputs auto-assembled from live data (ISO/IEC 27001:2022 9.3.2); decisions recorded as outputs (9.3.3) |
| S-18 | Objective checklist with links; the only "ready" statement is a human decision record |

### S-19 Copilot panel
| Item | Spec |
|---|---|
| Context | Current page, selected record, user permissions |
| Output | Answer + sources (record links, clause refs) + suggested actions (only those the user may perform) |
| Rules | Clearly marked AI; "Report a problem"; no action executed without explicit user confirmation |

### S-20 Administration
| Areas | Users & roles, departments & access, SSO/SCIM, subscription & usage, workflows/SLAs, audit ledger, data retention, support |
|---|---|

## 3. Roadmap activity model (reference sequence for ISO/IEC 27001:2022)

Every activity carries: description, business purpose, plain-language explanation, technical reference, prerequisites, owner, due date, required inputs, required evidence, approval requirements, completion criteria, status.

| # | Activity | Technical reference (ISO/IEC 27001:2022) | Prerequisites | Typical approver | Completion criteria |
|---|---|---|---|---|---|
| 1 | Understand your organisation | 4.1 | Discovery approved | GRC Manager | Internal/external issues documented & approved |
| 2 | Define ISMS scope | 4.3 | 1 | Top Management | Scope statement approved |
| 3 | Establish context (interested parties) | 4.2 | 1 | GRC Manager | Interested parties & requirements approved |
| 4 | Identify departments & processes | 4.3 (scope boundaries), 5.3 (roles) | 2 | Dept Heads + GRC Manager | All in-scope departments confirmed |
| 5 | Risk assessment | 6.1.2, 8.2 | 3, 4, methodology approved | GRC Manager | All in-scope processes assessed |
| 6 | Risk treatment plans | 6.1.3, 8.3 | 5 | Risk owners; CISO for acceptance | Treatment plan approved |
| 7 | Statement of Applicability | 6.1.3 d) | 6 | CISO (+ dual custody for exclusions) | Baseline frozen |
| 8 | Policies & procedures | 5.2, 7.5; Annex A 5.1 | 7 (control set known) | Top Management (policy) / owners | Required documents published |
| 9 | Implement controls | 8.1; Annex A per SoA | 7, 8 | Control owners | Implementation attested |
| 10 | Collect evidence | 7.5 (documented information) | 9 | Independent reviewer | Required evidence approved & current |
| 11 | Internal audit | 9.2 | 10 (sufficient operation period) | Audit lead | Audit report approved |
| 12 | Address nonconformities | 10.2 | 11 | Owners; verifier | Major NCs closed / plans approved |
| 13 | Management review | 9.3 | 11 | Top Management | Minutes approved |
| 14 | Certification readiness evaluation | — (not a clause; organisational decision) | 12, 13 | Top Management | Decision recorded |

Clause mapping above is standard for ISO/IEC 27001:2022 but **must be confirmed by the lead implementer reviewing content** before release (operating rule 4). Additional activities (6.2 objectives, 6.3 planning of changes, 7.2 competence, 7.3 awareness, 7.4 communication, 9.1 monitoring) are generated as parallel activities, not in the critical path above.

## 4. Copy guidelines

| Do | Don't |
|---|---|
| "Decide which security controls apply to you" | "Complete SoA" |
| "3 pieces of evidence are waiting for your review" | "Evidence queue: 3" |
| "Approved by Priya on 12 Dec" | "Status: APPROVED" |
| Explain acronyms on first use per page | Assume ISO knowledge |
| "Calculated from 42 approved of 93 applicable controls" | "96.4% compliant" without basis |

## 5. Design-system constraints for Phase 2

1. Typography: one sans family (Inter is already bundled via `@fontsource/inter`), 4-step type scale for body; tabular numerals for metrics.
2. Tokens: colour, spacing (4-pt), radius, elevation defined once; light and dark themes from the same tokens; contrast verified automatically.
3. Components: Button, Input, Select, Table (server pagination), Status badge, Progress, Card (sparingly), Drawer, Modal, Stepper, Empty state, Banner, Toast, Copilot panel, Activity workspace layout.
4. Motion: ≤ 200 ms, respects `prefers-reduced-motion`; no decorative animation on data.
5. Remove `canvas-confetti` and random-jitter visuals from compliance surfaces (credibility).
