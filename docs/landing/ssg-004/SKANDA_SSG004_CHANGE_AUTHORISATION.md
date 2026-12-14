# SKANDA-LANDING-SSG-004 — Gate 5 Change Authorisation Package

| Control Field | Value |
|---|---|
| **Execution ID** | `SKANDA-LANDING-SSG-004` (`directive v2.0`, Mode: `READ-ONLY / DOCUMENTATION ONLY`) |
| **Version** | `1.0` |
| **Date & Time (IST)** | `2026-12-02T14:36:30+05:30` |
| **Status** | **`AWAITING_AUTHORISATION`** *(All blocks unsigned and set to default `NO`; agent never completes human fields)* |
| **Evidence References** | `evidence/g0_baseline_summary.json`, `patches/PATCH-A1.patch`, `patches/PATCH-A2.patch`, `patches/PATCH-B1.patch`, `patches/PATCH-BA1.patch` |
| **Reviewer Status** | `PENDING` |
| **Outstanding Dependencies** | Completed Gate 1 (`AR-01`), Gate 3 (`APP-MKT-01`, `APP-LND-01`), and signed authorisation block below |
| **What This Adds Over SSG-003** | Provides three discrete, hash-bound authorisation blocks (`Option A [A1 or A2]`, `Option B [B1]`, `Upgrade BA [BA1]`) with explicit `NO` permission defaults, `HEAD`/preimage invalidation binding, and `VALID UNTIL` expiry guard. |

> **Label Legend:** **`[FACT]`** Bound HEAD & preimage hashes verified in G0 | **`[RECOMMENDATION]`** Select and complete ONE matching block when human approvals finish.

---

## Governance Rules (§7) (`[FACT]`)
- Every permission must be explicitly confirmed (`YES` / `NO`); none is inferred.
- Authorisation **lapses automatically** if `HEAD`, `landingContent.ts` preimage hash, or target patch SHA-256 changes, or once `VALID UNTIL` expires.
- The agent **never** fills in any human field below.

---

## Block 1 — Option A (`PATCH-A2` Recommended Option A, or `PATCH-A1` SSG-003 Legacy)

*Preconditions: Gate 1 = `SOURCE_VERIFIED` (`PE-1/2/3`) and `AR-01` + `APP-MKT-01` + `APP-LND-01` = `APPROVED`.*

```text
PROGRAMME:                         SKANDA-LANDING-SSG-004 → Mode B
SELECTED OPTION:                   A   (specify PATCH-A2 or PATCH-A1)
SOURCE VERIFICATION DECISION:      ______________________  (Gate 1 outcome + AR-01 ref)
MARKETING/LEGAL APPROVER:          ______________________  (APP-MKT-01 ref)
LANDING OWNER APPROVER:            ______________________  (APP-LND-01 ref)
PATCH PATH:                        docs/landing/ssg-004/patches/PATCH-A2.patch  (or PATCH-A1.patch)
PATCH SHA-256:                     cc158f2ffe425ed5983281ee58513e7ce8a9177650de58c1654fd6df78257646  (or 73e49468a511013ddeb63118b061e2ab50aa2f8a27866305ce8a09e5fadd509f for A1)
BOUND TO HEAD:                     eaa2b34d3d93b146103a89ae620033d7f239e9f8
BOUND TO PREIMAGE HASH:            9dfb9729a9593da48d0fed93c0ad6e2b135f908fd598b20e771f0c262299bc2d
AUTHORISED SOURCE FILES:           src/components/landing/landingContent.ts
BUILD:                             NO
DIST_BACKUP:                       NO
DIST_OVERWRITE:                    NO
SERVER_RESTART:                    NO   (process identifier if YES: __________)
COMMIT:                            NO   (branch if YES: __________)
PUSH:                              NO
DEPLOY:                            NO
VALID UNTIL:                       ______________________  (IST)
AUTHORISED BY (name, role):        ______________________
AUTHORISATION TIMESTAMP (IST):     ______________________
```

---

## Block 2 — Option B (`PATCH-B1` Conservative Undated Card — Immediate Path)

*Preconditions: Accepted existence basis (`AR-01` / §4.1) and `APP-MKT-01` + `APP-LND-01` = `APPROVED`.*

```text
PROGRAMME:                         SKANDA-LANDING-SSG-004 → Mode B
SELECTED OPTION:                   B
SOURCE VERIFICATION DECISION:      ______________________  (Existence basis + AR-01 ref)
MARKETING/LEGAL APPROVER:          ______________________  (APP-MKT-01 ref)
LANDING OWNER APPROVER:            ______________________  (APP-LND-01 ref)
PATCH PATH:                        docs/landing/ssg-004/patches/PATCH-B1.patch
PATCH SHA-256:                     c29a047ac48b5f8b0db16e72e2871f182321a66b7b0c5015a03b6fdbf1a4b7a9
BOUND TO HEAD:                     eaa2b34d3d93b146103a89ae620033d7f239e9f8
BOUND TO PREIMAGE HASH:            9dfb9729a9593da48d0fed93c0ad6e2b135f908fd598b20e771f0c262299bc2d
AUTHORISED SOURCE FILES:           src/components/landing/landingContent.ts
BUILD:                             NO
DIST_BACKUP:                       NO
DIST_OVERWRITE:                    NO
SERVER_RESTART:                    NO   (process identifier if YES: __________)
COMMIT:                            NO   (branch if YES: __________)
PUSH:                              NO
DEPLOY:                            NO
VALID UNTIL:                       ______________________  (IST)
AUTHORISED BY (name, role):        ______________________
AUTHORISATION TIMESTAMP (IST):     ______________________
```

---

## Block 3 — Upgrade `B -> A` (`PATCH-BA1` Following Prior `PATCH-B1` Application)

*Preconditions: `PATCH-B1` already applied cleanly (`landingContent.ts` matches `work/option-b/landingContent.ts` SHA-256), plus `SOURCE_VERIFIED` (`PE-1/2/3`), `AR-01`, `APP-MKT-01`, and `APP-LND-01` = `APPROVED`.*

```text
PROGRAMME:                         SKANDA-LANDING-SSG-004 → Mode B
SELECTED OPTION:                   BA-upgrade
SOURCE VERIFICATION DECISION:      ______________________  (Gate 1 SOURCE_VERIFIED + AR-01 ref)
MARKETING/LEGAL APPROVER:          ______________________  (APP-MKT-01 ref)
LANDING OWNER APPROVER:            ______________________  (APP-LND-01 ref)
PATCH PATH:                        docs/landing/ssg-004/patches/PATCH-BA1.patch
PATCH SHA-256:                     2fc92cfe43f0ace50a9ae12fa8665a50af9d8a1bc75129af679740de8e773077
BOUND TO HEAD:                     eaa2b34d3d93b146103a89ae620033d7f239e9f8
BOUND TO PREIMAGE HASH:            <SHA-256 of work/option-b/landingContent.ts after PATCH-B1>
AUTHORISED SOURCE FILES:           src/components/landing/landingContent.ts
BUILD:                             NO
DIST_BACKUP:                       NO
DIST_OVERWRITE:                    NO
SERVER_RESTART:                    NO   (process identifier if YES: __________)
COMMIT:                            NO   (branch if YES: __________)
PUSH:                              NO
DEPLOY:                            NO
VALID UNTIL:                       ______________________  (IST)
AUTHORISED BY (name, role):        ______________________
AUTHORISATION TIMESTAMP (IST):     ______________________
```
