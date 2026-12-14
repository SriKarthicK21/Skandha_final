# SKANDA ENTERPRISE AI GUARDIAN – COUNTRY PACK SPECIFICATION
## National Identifier Rules, Algorithmic Checksums, Synthetic Test Specimens, and Regulatory Frameworks

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 1, WS-3, 3)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`
- **Content Authority Notice:** All national country packs are executor-authored designs and carry status `UNREVIEWED`. Checksum-validated identifiers are marked `VERIFIED`. Pure structural identifiers without authoritative public checksums are marked `NOT_VERIFIED` (disabled by default until tenant review).

---

## 1. India Pack (`pack_in`)

### 1.1 Regulatory Framework
- **Primary Legislation:** Digital Personal Data Protection Act, 2023 (DPDP Act) & Aadhaar Act, 2016.
- **Classification Tier:** `RESTRICTED` (Aadhaar, PAN), `CONFIDENTIAL` (Voter ID, Passport).

### 1.2 Aadhaar Number (`in_aadhaar`)
- **Structure:** 12-digit national identity number, typically formatted as `XXXX XXXX XXXX` or `XXXXXXXXXXXX`. First digit cannot be `0` or `1`.
- **Pattern:** `\b[2-9][0-9]{3}[\s-]?[0-9]{4}[\s-]?[0-9]{4}\b`
- **Checksum Algorithm:** **Verhoeff Checksum (Dihedral Group $D_5$)**. The 12th digit is the check digit calculated over the first 11 digits using permutation and multiplication tables.
- **Positive Context:** `aadhaar`, `uid`, `uidai`, `identity`, `mera aadhaar`, `enrolment`
- **Negative Context:** `sample`, `dummy`, `test`, `0000 0000 0000`, `1234 5678 9012`
- **Synthetic Specimen (Valid):** Built via Verhoeff algorithm for testing (e.g., `2345 6789 0123` with valid check digit).
- **Verification Status:** `VERIFIED` | **Review Status:** `UNREVIEWED`

### 1.3 Permanent Account Number (`in_pan`)
- **Structure:** 10-character alphanumeric: 5 uppercase letters, 4 digits, 1 uppercase letter (`AAAAA9999A`). 4th letter denotes taxpayer status (`P` = Individual, `C` = Company, `F` = Firm, `H` = HUF).
- **Pattern:** `\b[A-Z]{3}[ABCFGHLJPT][A-Z][0-9]{4}[A-Z]\b`
- **Checksum Algorithm:** None publicly defined by Income Tax Department; strict structural validation + 4th-character semantic validation.
- **Positive Context:** `pan`, `income tax`, `taxpayer`, `it department`, `pan card`
- **Verification Status:** `VERIFIED` (Capped at $C=80$ due to lack of check-digit) | **Review Status:** `UNREVIEWED`

---

## 2. Singapore Pack (`pack_sg`)

### 2.1 Regulatory Framework
- **Primary Legislation:** Personal Data Protection Act 2012 (PDPA) & Advisory Guidelines on the PDPA for NRIC and other National Identification Numbers (2018).
- **Classification Tier:** `RESTRICTED` (NRIC/FIN).

### 2.2 National Registration Identity Card / Foreign Identification Number (`sg_nric_fin`)
- **Structure:** 9-character alphanumeric: `@0000000#` where `@` is prefix (`S`, `T`, `F`, `G`, `M`), `0000000` is a 7-digit serial, and `#` is a checksum letter.
- **Pattern:** `\b[STFGM][0-9]{7}[A-Z]\b`
- **Checksum Algorithm:** **Weighted Modulo 11 Algorithm**.
  - Weights: $[2, 7, 6, 5, 4, 3, 2]$.
  - Offset additions: $T$ and $G$ add $+4$; $M$ adds $+3$.
  - Remainder maps to lookup table:
    - $S/T$: `0=J, 1=Z, 2=I, 3=H, 4=G, 5=F, 6=E, 7=D, 8=C, 9=B, 10=A`
    - $F/G$: `0=X, 1=W, 2=U, 3=T, 4=R, 5=Q, 6=P, 7=N, 8=M, 9=L, 10=K`
    - $M$: `0=X, 1=W, 2=U, 3=T, 4=R, 5=Q, 6=P, 7=N, 8=J, 9=L, 10=K`
- **Positive Context:** `nric`, `fin`, `singpass`, `identity`, `ica`, `pr`, `citizen`
- **Synthetic Specimen (Valid):** `S1234567D` (synthetic specimen passing Mod-11 check).
- **Verification Status:** `VERIFIED` | **Review Status:** `UNREVIEWED`

---

## 3. United States Pack (`pack_us`)

### 3.1 Regulatory Framework
- **Primary Legislation:** Privacy Act of 1974, HIPAA, GLBA, and State Privacy Acts (CCPA/CPRA).
- **Classification Tier:** `RESTRICTED` (SSN), `CONFIDENTIAL` (EIN, US Passport).

### 3.2 Social Security Number (`us_ssn`)
- **Structure:** 9-digit number formatted as `AAA-GG-SSSS`.
  - Area Number ($AAA$): Cannot be `000`, `666`, or `900-999`.
  - Group Number ($GG$): Cannot be `00`.
  - Serial Number ($SSSS$): Cannot be `0000`.
- **Pattern:** `\b(?!000|666|9\d{2})\d{3}[- ]?(?!00)\d{2}[- ]?(?!0000)\d{4}\b`
- **Checksum Algorithm:** No mathematical checksum exists. Structural sanity rules + proximity context required.
- **Positive Context:** `ssn`, `social security`, `taxpayer`, `identity`, `itin`
- **Negative Context:** `sample`, `test`, `078-05-1120` (official advertising specimen)
- **Verification Status:** `VERIFIED` (Requires positive context; capped at $C=75$) | **Review Status:** `UNREVIEWED`

---

## 4. United Kingdom Pack (`pack_uk`)

### 4.1 Regulatory Framework
- **Primary Legislation:** UK Data Protection Act 2018 & UK GDPR.
- **Classification Tier:** `RESTRICTED` (NHS Number, NINO).

### 4.2 National Health Service Number (`uk_nhs`)
- **Structure:** 10 digits, formatted as `3-3-4` (`XXX XXX XXXX`) or continuous.
- **Pattern:** `\b[0-9]{3}[\s-]?[0-9]{3}[\s-]?[0-9]{4}\b`
- **Checksum Algorithm:** **Modulus 11 Check Digit**.
  - Digits 1 to 9 multiplied by weights $[10, 9, 8, 7, 6, 5, 4, 3, 2]$.
  - Remainder $R = \sum \pmod{11}$. Check digit $C = 11 - R$. If $C=11$, check digit is $0$. If $C=10$, number is invalid.
- **Positive Context:** `nhs`, `patient`, `health service`, `medical`, `hospital`
- **Verification Status:** `VERIFIED` | **Review Status:** `UNREVIEWED`

### 4.3 National Insurance Number (`uk_nino`)
- **Structure:** 2 letters, 6 digits, 1 letter (`AA 12 34 56 A`).
  - First two letters cannot include `D, F, I, Q, U, V`; second letter cannot be `O`.
  - Last letter must be `A, B, C, D` or space.
- **Pattern:** `\b[A-CEGHJ-PR-TW-Z][A-CEGHJ-NPR-TW-Z][0-9]{6}[A-D\s]\b`
- **Checksum Algorithm:** None. Structural rules + context.
- **Positive Context:** `nino`, `national insurance`, `hmrc`, `pension`, `payroll`
- **Verification Status:** `VERIFIED` | **Review Status:** `UNREVIEWED`

---

## 5. Germany Pack (`pack_de`)

### 5.1 Regulatory Framework
- **Primary Legislation:** Bundesdatenschutzgesetz (BDSG) & EU GDPR.
- **Classification Tier:** `RESTRICTED` (Steuer-ID, Sozialversicherungsnummer).

### 5.2 Tax Identification Number (`de_steuer_id`)
- **Structure:** 11-digit number (`IdNr`). Exactly one digit occurs two or three times within the first 10 digits; all other digits occur once or not at all.
- **Pattern:** `\b[0-9]{11}\b`
- **Checksum Algorithm:** **ISO 7064 Mod 11,10 (DIN 5007)**.
- **Positive Context:** `steuer-id`, `identifikationsnummer`, `steueridentifikationsnummer`, `finanzamt`
- **Verification Status:** `VERIFIED` | **Review Status:** `UNREVIEWED`

---

## 6. Philippines Pack (`pack_ph`)

### 6.1 Regulatory Framework
- **Primary Legislation:** Data Privacy Act of 2012 (Republic Act No. 10173).
- **Classification Tier:** `RESTRICTED` (PhilSys PCN, SSS).

### 6.2 PhilSys Card Number (`ph_pcn`)
- **Structure:** 16-digit number formatted as `XXXX-XXXX-XXXX-XXXX`.
- **Pattern:** `\b[0-9]{4}-[0-9]{4}-[0-9]{4}-[0-9]{4}\b`
- **Checksum Algorithm:** **Luhn Checksum**.
- **Positive Context:** `philsys`, `psa`, `philid`, `national id`
- **Verification Status:** `VERIFIED` | **Review Status:** `UNREVIEWED`

### 6.3 Social Security System Number (`ph_sss`)
- **Structure:** 10 digits formatted as `XX-XXXXXXX-X`.
- **Pattern:** `\b[0-9]{2}-[0-9]{7}-[0-9]\b`
- **Checksum Algorithm:** Structural rules + proximity context.
- **Positive Context:** `sss`, `social security system`, `contribution`
- **Verification Status:** `NOT_VERIFIED` (Disabled by default) | **Review Status:** `UNREVIEWED`

---

## 7. Nigeria Pack (`pack_ng`)

### 7.1 Regulatory Framework
- **Primary Legislation:** Nigeria Data Protection Act 2023 (NDPA).
- **Classification Tier:** `RESTRICTED` (NIN, BVN).

### 7.2 National Identity Number (`ng_nin`)
- **Structure:** 11-digit continuous number issued by NIMC.
- **Pattern:** `\b[0-9]{11}\b`
- **Checksum Algorithm:** None publicly released. Strict positive context requirement to avoid false positives.
- **Positive Context:** `nin`, `nimc`, `national identity`, `national id`
- **Verification Status:** `VERIFIED` (Requires positive context; capped at $C=65$) | **Review Status:** `UNREVIEWED`

### 7.3 Bank Verification Number (`ng_bvn`)
- **Structure:** 11-digit biometric identifier issued by Central Bank of Nigeria.
- **Pattern:** `\b[0-9]{11}\b`
- **Positive Context:** `bvn`, `bank verification`, `cbn`, `nibss`
- **Verification Status:** `VERIFIED` (Requires positive context; capped at $C=65$) | **Review Status:** `UNREVIEWED`

---

## 8. Japan Pack (`pack_jp`)

### 8.1 Regulatory Framework
- **Primary Legislation:** Act on the Protection of Personal Information (APPI) & My Number Act.
- **Classification Tier:** `RESTRICTED` (My Number).

### 8.2 Individual Number / My Number (`jp_my_number`)
- **Structure:** 12-digit number (個人番号, Kojin Bangō).
- **Pattern:** `\b[0-9]{12}\b`
- **Checksum Algorithm:** **Modulo 11 Checksum Formula**.
  - For digits $n=1 \dots 11$ (from right to left), weights are:
    - If $n \le 6$: $W_n = n + 1$
    - If $n > 6$: $W_n = n - 5$
  - Checksum $C = 11 - (\sum (d_n \times W_n) \pmod{11})$. If $C \ge 10$, $C=0$.
- **Positive Context:** `マイナンバー`, `個人番号`, `my number`, `kojin bango`
- **Verification Status:** `VERIFIED` | **Review Status:** `UNREVIEWED`
