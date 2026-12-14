# SKANDA-LANDING-SSG-004 — Human Evidence Capture Kit (`AR-01`)

| Control Field | Value |
|---|---|
| **Execution ID** | `SKANDA-LANDING-SSG-004` (`directive v2.0`, Gate 1 §3.5) |
| **Version** | `1.0` |
| **Date & Time (IST)** | `2026-12-02T14:35:00+05:30` |
| **Status** | **`READY_FOR_HUMAN_EXECUTION`** |
| **Evidence References** | `docs/landing/ssg-004/evidence/human/` (target folder created and empty) |
| **Reviewer Status** | `N/A (Operational Kit for Human Capturer + AR-01 Reviewer)` |
| **Outstanding Dependencies** | Human capturer execution (`PE-1`, `PE-2`, or `PE-3`) |
| **What This Adds Over SSG-003** | Replaces generic requests in SSG-003 with an operational SOP covering `PE-1` (`iso.org`), `PE-2` (`OBP`), and `PE-3` (licensed metadata page), strict naming rules, cross-platform SHA-256 CLI commands, licence-safety rules, and a copy-paste attestation form. |

> **Label Legend:** **`[FACT]`** Governance rule / exact directory path | **`[RECOMMENDATION]`** Operational capture workflow.

---

## 1. Strict Licence & Evidence Handling Notice (`[FACT]`)

- **Do NOT upload, copy, store, or circulate full licensed ISO standard text, clauses, tables, or PDFs into this repository.**
- For **`PE-3`** (licensed copy), capture **ONLY the cover/title/publication metadata page** showing Reference, Official Title, Edition, and Publication Date.
- **Do NOT alter, crop, re-encode, or "correct" captured HTML/screenshots.** Raw captured files must match their SHA-256 digests verbatim.

---

## 2. File Naming & Storage Target (`[FACT]`)

- **Target Directory:** `docs/landing/ssg-004/evidence/human/`
- **Required File Naming Format:**
  `ISO26585_<PE-n>_<YYYYMMDD-HHMM-IST>_<initials>.<ext>`
  - *Example (`PE-1` HTML + Screenshot):*
    - `docs/landing/ssg-004/evidence/human/ISO26585_PE-1_20261202-1510-IST_KJ.html`
    - `docs/landing/ssg-004/evidence/human/ISO26585_PE-1_20261202-1510-IST_KJ.png`
  - *Example (`PE-3` Licensed Cover Metadata Screenshot):*
    - `docs/landing/ssg-004/evidence/human/ISO26585_PE-3_20261202-1510-IST_KJ.png`

---

## 3. Step-by-Step Capture Procedures (`[RECOMMENDATION]`)

### Path `PE-1` — Official ISO Catalogue Record (`https://www.iso.org/standard/93532.html`)
1. Open Chrome or Edge interactively in a logged-in human browser session (complete any interactive anti-bot check normally in your browser — never script bypasses).
2. Navigate to `https://www.iso.org/standard/93532.html` (`ctrl+F5` hard refresh).
3. Visually confirm the rendered page displays: Reference (`ISO/IEC 26585:2026`), Official Title (`Information technology — Cybersecurity — Secure software development framework`), Edition (`1`), Publication Date (`2026-11`), Status (`Published`), and Stage (`60.60`). *(If it displays Draft/DIS `40.xx`, still save it — Gate 1 will record `SOURCE_DISCREPANCY` and direct Option B.)*
4. Capture **both**:
   - Press `Ctrl+S` -> **Save as type: "Webpage, Complete" (`.html`)** using the exact naming convention above.
   - Capture a **full-page screenshot (`.png`)** clearly showing the browser **address bar (`https://www.iso.org/standard/93532.html`)** and desktop **system date/time**.

### Path `PE-2` — ISO Online Browsing Platform (`OBP`)
1. Navigate interactively to ISO Online Browsing Platform (`https://www.iso.org/obp`) and search for `ISO/IEC 26585:2026`.
2. Open the main metadata header / overview screen (publicly accessible metadata ONLY).
3. Capture both full HTML (if saveable) and full-page screenshot showing URL bar + system clock + Reference, Official Title, Edition, Publication Date, and Published/Stage status.

### Path `PE-3` — Licensed Copy Cover / Title Metadata Page
1. Open the organisation's legally licensed copy of ISO/IEC 26585:2026 locally.
2. Navigate **strictly to the title/copyright metadata page only** (showing Reference, Title, Edition, Publication Date).
3. Screenshot or export **only that single metadata page** (`PE-3`) and redact nothing on the metadata fields while excluding all normative clauses.

---

## 4. SHA-256 Digest Commands (`[FACT]`)

Compute the raw-byte SHA-256 hash immediately after saving each file:

- **Windows (Command Prompt):**
  ```cmd
  certutil -hashfile docs\landing\ssg-004\evidence\human\ISO26585_PE-1_<YYYYMMDD-HHMM-IST>_<initials>.png SHA256
  ```
- **Windows (PowerShell):**
  ```powershell
  Get-FileHash .\docs\landing\ssg-004\evidence\human\ISO26585_PE-1_<YYYYMMDD-HHMM-IST>_<initials>.png -Algorithm SHA256
  ```
- **macOS:**
  ```bash
  shasum -a 256 docs/landing/ssg-004/evidence/human/ISO26585_PE-1_<YYYYMMDD-HHMM-IST>_<initials>.png
  ```
- **Linux:**
  ```bash
  sha256sum docs/landing/ssg-004/evidence/human/ISO26585_PE-1_<YYYYMMDD-HHMM-IST>_<initials>.png
  ```

---

## 5. Human Capturer Attestation Template (Submit with Files)

Save as `docs/landing/ssg-004/evidence/human/ISO26585_ATTESTATION_<YYYYMMDD-HHMM-IST>_<initials>.md` or paste into your approval response:

```text
AR-01 SOURCE CAPTURE ATTESTATION
Primary Evidence Type:           PE-1 / PE-2 / PE-3
Capturer Name:                   ______________________
Capturer Role:                   ______________________
Capture Date & Time (IST):       ______________________   (must be >= 2026-11-05)
Source URL / Document Ref:       ______________________
Browser & OS (or Viewer):        ______________________
HTML File Path & SHA-256:        ______________________
Screenshot File Path & SHA-256:  ______________________
Observed Reference / Edition:    ______________________
Observed Title (verbatim):       ______________________
Observed Pub Date / Stage/Status:______________________

Attestation Statement:
"I confirm that I personally captured the files listed above directly from the source
stated without proxies, edits, cropping of metadata, or reproduction of licensed
normative standard content, and that the SHA-256 hashes were computed immediately
after capture."
Signature / Initials:            ______________________
```
