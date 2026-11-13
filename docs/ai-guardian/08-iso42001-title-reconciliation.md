# 08 — ISO 42001 Control Title Reconciliation (G-05)

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Gate | 3a — assessment only. **No title was changed.** |
| Sources compared | `server/iso42001Routes.ts` (`AUTHENTIC_ANNEX_A_CONTROLS`), `src/data/iso42001MasterData.ts` (`MASTER_ISO42001_CONTROLS`), `src/data/iso42001ExtendedMasterData.ts` (`FULL_ISO42001_SOA_CONTROLS`) |
| Result | **38 / 38 / 38 control entries** (38 unique codes in each source) · **24 codes with differing titles** |
| Status vocabulary | Every conflicting row is **Requires GRC review**. Nothing here is authoritative until a GRC reviewer confirms it (Standing Rule 9 / R6). |

## 1. Method

The three lists were parsed mechanically from source (control code + title field) and compared case-insensitively.
The comparison is re-run by `tests/ai-guardian/iso42001-title-consistency.test.ts`, which fails when a **new**
difference appears. Fixing a difference is allowed; the test reports it as a stale allow-list entry rather than a failure.

## 2. What the comparison shows

- All three sources contain the same **38** circuit codes (A.2–A.10); no code is missing from any source.
- `src/data/iso42001MasterData.ts` and `src/data/iso42001ExtendedMasterData.ts` **agree with each other on every code**.
- The divergence is between the **server list** and the two client master-data files. The pattern of differences
  (A.7.3 "Data quality" vs "Acquisition of data", A.8.2/A.8.3/A.8.4 each one title ahead) is consistent with the
  server list being **offset by one row** in several domains rather than 24 independent naming choices. That hypothesis
  must be checked by a GRC reviewer against the published standard; it is **not** asserted here.

## 3. Every differing code

| controlCode | server/iso42001Routes.ts | src/data/iso42001MasterData.ts | src/data/iso42001ExtendedMasterData.ts | Status |
|---|---|---|---|---|
| `A.4.2` | "AI system resources" (server/iso42001Routes.ts:169) | "Resource documentation" (src/data/iso42001MasterData.ts:384) | "Resource documentation" (src/data/iso42001ExtendedMasterData.ts:239) | Requires GRC review |
| `A.4.5` | "Computing and communications resources" (server/iso42001Routes.ts:172) | "System and computing resources" (src/data/iso42001MasterData.ts:432) | "System and computing resources" (src/data/iso42001ExtendedMasterData.ts:305) | Requires GRC review |
| `A.5.2` | "Baseline AI system impact assessment" (server/iso42001Routes.ts:176) | "AI system impact assessment process" (src/data/iso42001MasterData.ts:464) | "AI system impact assessment process" (src/data/iso42001ExtendedMasterData.ts:349) | Requires GRC review |
| `A.5.3` | "AI system impact assessment guidance" (server/iso42001Routes.ts:177) | "Documentation of AI system impact assessments" (src/data/iso42001MasterData.ts:480) | "Documentation of AI system impact assessments" (src/data/iso42001ExtendedMasterData.ts:371) | Requires GRC review |
| `A.6.1.2` | "AI system requirements" (server/iso42001Routes.ts:182) | "AI system life cycle operational guidance" (src/data/iso42001MasterData.ts:528) | "AI system life cycle operational guidance" (src/data/iso42001ExtendedMasterData.ts:437) | Requires GRC review |
| `A.6.1.3` | "Specification of AI system requirements" (server/iso42001Routes.ts:183) | "AI system life cycle processes" (src/data/iso42001MasterData.ts:544) | "AI system life cycle processes" (src/data/iso42001ExtendedMasterData.ts:459) | Requires GRC review |
| `A.6.2.2` | "AI system design" (server/iso42001Routes.ts:184) | "AI system requirements and specification" (src/data/iso42001MasterData.ts:560) | "AI system requirements and specification" (src/data/iso42001ExtendedMasterData.ts:481) | Requires GRC review |
| `A.6.2.3` | "AI system development" (server/iso42001Routes.ts:185) | "Documentation of AI system design and development" (src/data/iso42001MasterData.ts:576) | "Documentation of AI system design and development" (src/data/iso42001ExtendedMasterData.ts:503) | Requires GRC review |
| `A.6.2.4` | "Verification and validation" (server/iso42001Routes.ts:186) | "AI system verification and validation" (src/data/iso42001MasterData.ts:592) | "AI system verification and validation" (src/data/iso42001ExtendedMasterData.ts:525) | Requires GRC review |
| `A.6.2.7` | "Technical documentation of AI systems" (server/iso42001Routes.ts:189) | "AI system technical documentation" (src/data/iso42001MasterData.ts:640) | "AI system technical documentation" (src/data/iso42001ExtendedMasterData.ts:591) | Requires GRC review |
| `A.6.2.8` | "AI system recording" (server/iso42001Routes.ts:190) | "AI system recording of event logs" (src/data/iso42001MasterData.ts:656) | "AI system recording of event logs" (src/data/iso42001ExtendedMasterData.ts:613) | Requires GRC review |
| `A.7.2` | "Data for training of AI systems" (server/iso42001Routes.ts:193) | "Data for development and enhancement of AI system" (src/data/iso42001MasterData.ts:672) | "Data for development and enhancement of AI system" (src/data/iso42001ExtendedMasterData.ts:635) | Requires GRC review |
| `A.7.3` | "Data quality for AI systems" (server/iso42001Routes.ts:194) | "Acquisition of data" (src/data/iso42001MasterData.ts:688) | "Acquisition of data" (src/data/iso42001ExtendedMasterData.ts:657) | Requires GRC review |
| `A.7.4` | "Data provenance" (server/iso42001Routes.ts:195) | "Quality of data for AI systems" (src/data/iso42001MasterData.ts:704) | "Quality of data for AI systems" (src/data/iso42001ExtendedMasterData.ts:679) | Requires GRC review |
| `A.7.5` | "Data preparation" (server/iso42001Routes.ts:196) | "Data provenance" (src/data/iso42001MasterData.ts:720) | "Data provenance" (src/data/iso42001ExtendedMasterData.ts:701) | Requires GRC review |
| `A.7.6` | "Data governance" (server/iso42001Routes.ts:197) | "Data preparation" (src/data/iso42001MasterData.ts:736) | "Data preparation" (src/data/iso42001ExtendedMasterData.ts:723) | Requires GRC review |
| `A.8.2` | "External reporting of information" (server/iso42001Routes.ts:200) | "System documentation and information for users" (src/data/iso42001MasterData.ts:752) | "System documentation and information for users" (src/data/iso42001ExtendedMasterData.ts:745) | Requires GRC review |
| `A.8.3` | "Communication of incidents" (server/iso42001Routes.ts:201) | "External reporting" (src/data/iso42001MasterData.ts:768) | "External reporting" (src/data/iso42001ExtendedMasterData.ts:767) | Requires GRC review |
| `A.8.4` | "Interested party reporting" (server/iso42001Routes.ts:202) | "Communication of incidents" (src/data/iso42001MasterData.ts:784) | "Communication of incidents" (src/data/iso42001ExtendedMasterData.ts:789) | Requires GRC review |
| `A.8.5` | "Communication to interested parties" (server/iso42001Routes.ts:203) | "Information for interested parties" (src/data/iso42001MasterData.ts:800) | "Information for interested parties" (src/data/iso42001ExtendedMasterData.ts:811) | Requires GRC review |
| `A.9.4` | "Processes for human oversight of AI systems" (server/iso42001Routes.ts:208) | "Intended use of the AI system" (src/data/iso42001MasterData.ts:848) | "Intended use of the AI system" (src/data/iso42001ExtendedMasterData.ts:877) | Requires GRC review |
| `A.10.2` | "Suppliers of AI systems" (server/iso42001Routes.ts:211) | "Allocating responsibilities" (src/data/iso42001MasterData.ts:864) | "Allocating responsibilities" (src/data/iso42001ExtendedMasterData.ts:899) | Requires GRC review |
| `A.10.3` | "Customers of AI systems" (server/iso42001Routes.ts:212) | "Suppliers" (src/data/iso42001MasterData.ts:880) | "Suppliers" (src/data/iso42001ExtendedMasterData.ts:921) | Requires GRC review |
| `A.10.4` | "Third-party interested parties" (server/iso42001Routes.ts:213) | "Customers" (src/data/iso42001MasterData.ts:896) | "Customers" (src/data/iso42001ExtendedMasterData.ts:943) | Requires GRC review |

## 4. What was deliberately not done

- **No title was edited in any file** (Gate 3a instruction; Standing Rules 9 and 13).
- No control code was added, removed or renumbered.
- No mapping, SoA record or assessment row references these titles by value, so nothing is silently inconsistent in stored data;
  the risk is presentational and audit-facing — an auditor comparing the tenant's SoA against the standard would see a
  different title from the one shown on screen.

## 5. Resolution path (proposed, not implemented)

1. A GRC reviewer confirms the official ISO/IEC 42001:2023 Annex A titles.
2. The client master data becomes the single source (it is the one already used by `UnifiedControlLibrary` consumers).
3. The server list is regenerated from that source rather than hand-maintained, removing the possibility of drift.
4. The allow-list in `tests/ai-guardian/iso42001-title-consistency.test.ts` is emptied as each code is reconciled.

## 6. Open item

| ID | Item | Owner |
|---|---|---|
| O-8 | GRC review of the 24 differing titles and confirmation of the official wording | KarthicK / GRC reviewer |
