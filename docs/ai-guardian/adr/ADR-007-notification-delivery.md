# ADR-007 — Notification delivery

| Field | Value |
|---|---|
| Status | **Proposed** — provider deliberately **not** selected |
| Date | 2026-11-13 |
| Decision owner | KarthicK |
| Implements | G-14 (finding) |
| Affects | Gate 3d |

## Context

Coaching, escalation and incident alerts need to reach people. Nothing in the platform can send a message today:

- Email (nodemailer, SMTP client, SES/SendGrid/Postmark SDK): **Not found in repository**.
- Chat webhooks (`hooks.slack.com`, Teams, Google Chat): **Not found in repository** (the only Slack references are mitigation text in BrandGuard content, not delivery code).
- Push/browser notifications: not found.
- What exists is in-app UI only: `src/components/common/ToastContainer.tsx` (transient toasts), plus the notification-permission constants (e.g. `ciso.incident.read`, `server/rbac/permissions.ts:56`).

So a delivery mechanism has to be chosen. Standing Rule 11 says stop and ask before adding a new external dependency, and the Gate 3d brief says the provider is per ADR-007 — i.e. this ADR must name one to be actionable, but it may not spend the owner's approval on its own. This ADR therefore records the **design** and the **options with licences**, and explicitly leaves the provider as an open decision (O-6).

## Options

| Option | What it is | Dependency | Licence | Pros | Cons |
|---|---|---|---|---|---|
| (a) **SMTP via `nodemailer`** | Point at any SMTP relay the customer already operates | `nodemailer` | MIT | No vendor lock-in; tenant can supply their own relay; single small dependency; works on-premise | Deliverability/reputation is the customer's problem; needs per-tenant SMTP config (a credential to protect) |
| (b) Transactional email API (SES / SendGrid / Postmark / Resend) | HTTPS API | Provider SDK or plain `fetch` | Apache-2.0 (SES SDK) / MIT (others) | Managed deliverability, bounce handling, templates | New vendor, new data-processing agreement, per-message cost, content leaves the platform |
| (c) In-app only | Notification rows + UI badge | none | — | Zero external dependency; zero content egress | Nobody is alerted when they are not in the app; insufficient for incident escalation |
| (d) Chat webhook (Slack/Teams) | Tenant-supplied webhook URL | none (plain `fetch`) | — | Fast to adopt; where security teams already work | Another credential to store; message content leaves the tenant boundary; vendor-specific payloads |

## Decision

1. **Architecture (decided now):** a minimal notification service with two channels — **in-app** (always available, no dependency) and **email** (provider pending). Messages carry **labels and links only**: classification label, rule name, entity id, a deep link, and counts. Never a matched value, never a redacted snippet, never prompt text.
2. **Tenant-scoped templates** in the database; no global template that could leak another tenant's wording.
3. **Opt-in per tenant** (`aig_feature_flags.notificationsEnabled`, default `false`). Delivery status (`PENDING`, `SENT`, `FAILED`, `SUPPRESSED`) is recorded per message with the provider response code, so "sent" is never assumed.
4. **Provider (not decided here):** option **(a) SMTP via `nodemailer` (MIT)** is the recommendation, because it needs no new vendor relationship, lets the tenant use a relay they already trust, and keeps content inside infrastructure the tenant controls. **No dependency will be added until the owner approves it (O-6).** If option (b) is preferred, the same interface is used and only the adapter changes.
5. Notifications never gate enforcement. A failed notification is logged and retried by the job runner (ADR-006); it never changes a decision, and it never blocks an inline call.
6. No notification is sent to an employee about their own coaching event unless the tenant has enabled coaching notifications — and any such message contains the label and the remedy, never the content.

## Consequences

- Positive: in-app works immediately with no dependency; email is a contained adapter behind an interface; content egress is bounded by design.
- Negative: Gate 3d's email channel is blocked on O-6; without approval, only in-app ships and that must be reported honestly rather than described as "notifications delivered".
- Neutral: a future chat channel (d) is a fourth adapter, not a redesign.

## New dependencies

| Dependency | Licence | Justification | Status |
|---|---|---|---|
| `nodemailer` | MIT | SMTP delivery to a tenant-supplied relay; no vendor account; widely used; small surface | **Proposed — awaiting approval (O-6)** |
| *(alternative)* AWS SES SDK `@aws-sdk/client-sesv2` | Apache-2.0 | Only if option (b) is chosen | Not proposed |

## Verification

Gate 3d delivery tests: template rendering with labels only; opt-out suppresses; failure recorded as `FAILED` with a retry; a content-leak test asserting no matched value can appear in a rendered message (`PRIV-04` extended to notifications).
