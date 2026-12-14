# SKANDA ENTERPRISE AI GUARDIAN
# AIG-DLP-0.1 GOVERNING DIRECTIVE

**Document ID:** AIG-DLP-0.1-GOV-001  
**Program:** Skanda AI Guardian | Enterprise AI DLP & Shadow AI Governance  
**Parent Phase:** AIG-DLP-0 | **Execution Phase:** AIG-DLP-0.1  
**Directive Status: ESTABLISHED**  
**Creation Date (UTC):** 2026-11-18T14:20:00Z  

---

### 1. Authority & Provenance Note
- **Directive Authority:** AIG-DLP-0.1-EXEC-RECOVERY-001
- **Provenance:** Supplied by the user in-session; identity not independently verifiable. That is a recorded limitation, not a stop condition.
- **Reference to Persisted Directive:** `docs/ai-guardian/aig-dlp-0.1/AIG_DLP_0_1_EXEC_RECOVERY_DIRECTIVE.md`
- **Persisted Directive Checksum (SHA-256):** `007b1efa9201cee3e90df143ff686773cb6513f7747e05216919d9c9d3c72269` (Size: 26,284 bytes)
- **Precedence Rule:** If this document and the persisted directive ever conflict, the persisted directive governs, and the conflict is logged as an erratum.

---

### 2. Governing Rules

1. **AIG-DLP-0.1 Re-Verification Stage:** AIG-DLP-0.1 is the re-verification stage following AIG-DLP-0. Invocations A to D are authorized by this directive, run sequentially, and each produces its own evidence-backed deliverable.
2. **Evidence Reuse & Verification Base:** Reuse AIG-DLP-0 evidence where it is still valid. Re-verify against current source, tests and database evidence, and record the commit it was verified at (`eaa2b34d3d93b146103a89ae620033d7f239e9f8`).
3. **Strict Non-Interference with Product & Data:** No product code changes. No database migrations or mutations. No live vendor connections, customer telemetry or employee data. No monitoring or enforcement activation, key rotation, or deployment.
4. **Zero Unverified Pass:** An unverified control is never PASS. An unverified finding stays open.
5. **Phase Scope Restriction:** AIG-DLP-0.1E stays reserved and AIG-DLP-1 stays unauthorized.
6. **Git Preservation:** All existing Git changes are preserved, with no destructive Git commands (no `git reset`, `git clean`, `git checkout`, `git restore` on unowned files, `git stash`, or force-push).
7. **Identifier Immutability:** Original identifiers are preserved (FIND-001..015, PRQ-01..18, DEC-01..14, EVD-001..030), and new ones never reuse old numbers. New findings: FIND-016 onward; new errata: ERR-001 onward; new evidence: EVD-031 onward; new test gaps: TGAP-001 onward.
8. **Scope of Independence:** "Independent" has a limited meaning here. This stage re-verifies the AIG-DLP-0 work in a fresh session against evidence. It is not assurance from a separate party. Every deliverable states so, and the completion report states that a named human reviewer's sign-off is a separate gate that this stage cannot perform.
9. **Zero False Clearance Claims:** No document produced here claims production readiness, compliance or security clearance.
