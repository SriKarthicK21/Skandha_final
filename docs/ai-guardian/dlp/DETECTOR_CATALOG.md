# SKANDA ENTERPRISE AI GUARDIAN – DETECTOR CATALOG
## Comprehensive Inventory of Deterministic DLP Detectors, Checksum Rules, Context Indicators, and Review Status

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 1, WS-3, 3)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`
- **Content Authority Notice:** All detectors cataloged herein are executor-authored designs and carry status `UNREVIEWED`. No rule is marked as reviewed or approved by corporate legal or compliance. Rules marked `NOT_VERIFIED` are disabled by default.

---

## 1. Detector Registry Metadata Structure

Each detector in the isomorphic engine implements a standardized declarative interface:

```typescript
export interface DetectorDefinition {
  id: string;                    // Unique identifier (e.g., 'fin_payment_card')
  version: string;               // Semantic version (e.g., '1.0.0')
  category: 'financial' | 'credentials' | 'pii' | 'ip_code' | 'confidentiality' | 'tenant';
  tier: 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED';
  authoritativeSource: string;   // ISO, RFC, or official regulatory specification
  hasChecksum: boolean;          // True if mathematical check-digit algorithm exists
  checksumAlgorithm?: string;    // 'LUHN' | 'MOD97' | 'VERHOEFF' | 'DAMM' | 'ISO7064'
  baseConfidence: number;        // Integer 0-100
  pattern: RegExp;               // Safe, non-backtracking regular expression
  positiveContextKeywords: string[]; // Proximity terms within +/- 50 characters
  negativeContextKeywords: string[]; // Suppression terms (e.g., 'sample', 'test')
  verificationStatus: 'VERIFIED' | 'NOT_VERIFIED'; // NOT_VERIFIED = disabled by default
  contentReviewStatus: 'UNREVIEWED';
  limitations: string;           // Documented edge cases and false-positive boundaries
}
```

---

## 2. Financial Detectors (`fin_*`)

### 2.1 Payment Card Numbers (`fin_payment_card`)
- **ID / Version:** `fin_payment_card` / `1.0.0`
- **Category / Tier:** `financial` / `RESTRICTED`
- **Authoritative Source:** ISO/IEC 7812-1:2017 (Identification cards — Identification of issuers)
- **Pattern:** `\b(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|2(?:2[2-9][0-9]{2}|[3-6][0-9]{3}|7[01][0-9]{2}|720[0-9])[0-9]{10}|3[47][0-9]{13}|3(?:0[0-5]|[68][0-9])[0-9]{11}|6(?:011|5[0-9]{2})[0-9]{12})\b`
- **Algorithmic Checksum:** **Luhn Algorithm (Mod 10)**. Strictly evaluated; numbers failing Luhn are rejected.
- **Positive Context:** `card`, `credit`, `debit`, `visa`, `mastercard`, `amex`, `cvv`, `cvc`, `exp`, `expiry`, `billing`
- **Negative Context:** `sample`, `example`, `test`, `dummy`, `specimen`, `0000`, `1111`
- **Verification Status:** `VERIFIED`
- **Content Review Status:** `UNREVIEWED`
- **Limitations:** Does not distinguish between test card numbers (which pass Luhn) and live issued cards without BIN lookup (external network lookups are prohibited).

### 2.2 International Bank Account Number (`fin_iban`)
- **ID / Version:** `fin_iban` / `1.0.0`
- **Category / Tier:** `financial` / `RESTRICTED`
- **Authoritative Source:** ISO 13616-1:2020 (Financial services — International bank account number)
- **Pattern:** `\b[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}\b`
- **Algorithmic Checksum:** **ISO 7064 Mod 97-10**. Reorders country code and check digits to end, converts letters ($A=10 \dots Z=35$), computes $N \pmod{97} == 1$.
- **Positive Context:** `iban`, `bank`, `account`, `wire`, `swift`, `bic`, `transfer`, `routing`
- **Negative Context:** `sample`, `example`, `specimen`, `test`
- **Verification Status:** `VERIFIED`
- **Content Review Status:** `UNREVIEWED`
- **Limitations:** Length vary by country (e.g., DE: 22, FR: 27, UK: 22, SG: N/A). Country length lookup table must match prefix.

### 2.3 General Bank Account & Routing Numbers (`fin_bank_account`)
- **ID / Version:** `fin_bank_account` / `1.0.0`
- **Category / Tier:** `financial` / `CONFIDENTIAL`
- **Authoritative Source:** National Banking Standards (US ABA, UK Sort Code, Indian IFSC)
- **Pattern:** `\b[0-9]{8,17}\b` (requires nearby context)
- **Algorithmic Checksum:** None (Arbitrary length depending on jurisdiction).
- **Positive Context:** `account number`, `acct no`, `sort code`, `routing number`, `aba`, `ifsc`, `bank account`
- **Negative Context:** `order`, `tracking`, `invoice`, `phone`, `tel`, `serial`, `ref`
- **Verification Status:** `VERIFIED` (Requires positive context; capped at $C_{\text{cap}}=65$)
- **Content Review Status:** `UNREVIEWED`
- **Limitations:** High false-positive potential without context. Will never trigger `BLOCK` alone.

---

## 3. Credentials & Secrets Detectors (`cred_*`)

### 3.1 Asymmetric Private Keys (`cred_private_key`)
- **ID / Version:** `cred_private_key` / `1.0.0`
- **Category / Tier:** `credentials` / `RESTRICTED`
- **Authoritative Source:** RFC 7468 (Textual Encodings of PKIX, PKCS, and CMS Content)
- **Pattern:** `-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----[\s\S]+?-----END (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----`
- **Algorithmic Checksum:** Structural PEM boundary validation & base64 integrity.
- **Positive Context:** `key`, `ssh`, `tls`, `ssl`, `certificate`, `pem`
- **Negative Context:** `dummy`, `example`, `public key`, `cert`
- **Verification Status:** `VERIFIED`
- **Content Review Status:** `UNREVIEWED`
- **Limitations:** None; standard high-confidence pattern. Base confidence: 99.

### 3.2 Cloud Provider API Keys (`cred_cloud_token`)
- **ID / Version:** `cred_cloud_token` / `1.0.0`
- **Category / Tier:** `credentials` / `RESTRICTED`
- **Authoritative Source:** Vendor Token Specifications (AWS, GitHub, Slack, OpenAI, GCP)
- **Sub-Patterns:**
  - AWS Access Key: `\bAKIA[0-9A-Z]{16}\b`
  - GitHub Personal Access Token: `\bgh[pousr]_[A-Za-z0-9_]{36,255}\b`
  - Slack Bot Token: `\bxoxb-[0-9]{11,13}-[0-9]{11,13}-[A-Za-z0-9]{24}\b`
  - OpenAI Secret Key: `\bsk-[A-Za-z0-9_-]{32,64}\b`
- **Algorithmic Checksum:** Vendor-specific prefixes and exact entropy length bounds.
- **Positive Context:** `token`, `secret`, `api`, `auth`, `bearer`, `key`
- **Negative Context:** `example`, `placeholder`, `YOUR_KEY_HERE`
- **Verification Status:** `VERIFIED`
- **Content Review Status:** `UNREVIEWED`
- **Limitations:** Rapid evolution of vendor key prefixes requires regular schema updates.

### 3.3 Database Connection Strings (`cred_conn_string`)
- **ID / Version:** `cred_conn_string` / `1.0.0`
- **Category / Tier:** `credentials` / `RESTRICTED`
- **Authoritative Source:** URI Scheme Specifications (RFC 3986)
- **Pattern:** `\b(?:mongodb(?:\+srv)?|postgres(?:ql)?|mysql|redis):\/\/[^\s:]+:[^\s@]+@[^\s\/:]+`
- **Algorithmic Checksum:** Structural URI components (scheme, user, password, host).
- **Positive Context:** `database`, `db_url`, `connection`, `datasource`
- **Negative Context:** `localhost`, `example.com`, `user:password`
- **Verification Status:** `VERIFIED`
- **Content Review Status:** `UNREVIEWED`
- **Limitations:** Catches passwords embedded in URIs; sanitized URIs without passwords are not flagged.

---

## 4. Personally Identifiable Information Detectors (`pii_*`)

### 4.1 RFC 5322 Email Addresses (`pii_email`)
- **ID / Version:** `pii_email` / `1.0.0`
- **Category / Tier:** `pii` / `INTERNAL`
- **Authoritative Source:** RFC 5322 (Internet Message Format)
- **Pattern:** `\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b`
- **Algorithmic Checksum:** Valid TLD format verification.
- **Positive Context:** `email`, `contact`, `mail`, `recipient`, `user`
- **Negative Context:** `example.com`, `test.com`, `domain.com`, `sample.com`
- **Verification Status:** `VERIFIED`
- **Content Review Status:** `UNREVIEWED`
- **Limitations:** Extremely ubiquitous; default enterprise policy classifies as `INTERNAL` and monitors rather than blocks.

### 4.2 International Phone Numbers (`pii_phone_intl`)
- **ID / Version:** `pii_phone_intl` / `1.0.0`
- **Category / Tier:** `pii` / `INTERNAL`
- **Authoritative Source:** ITU-T E.164 (The international public telecommunication numbering plan)
- **Pattern:** `\b(?:\+\d{1,3}[- ]?)?\(?\d{2,4}\)?[- ]?\d{3,4}[- ]?\d{3,4}\b`
- **Algorithmic Checksum:** Country code prefix validation and length check ($7 \dots 15$ digits).
- **Positive Context:** `phone`, `call`, `mobile`, `cell`, `tel`, `fax`, `contact`
- **Negative Context:** `version`, `build`, `ip`, `timestamp`, `date`, `id`
- **Verification Status:** `VERIFIED` (Requires positive context)
- **Content Review Status:** `UNREVIEWED`
- **Limitations:** High false-positive rate on version strings and timestamps without proximity context.

### 4.3 Personal Names (`pii_name_contextual`)
- **ID / Version:** `pii_name_contextual` / `1.0.0`
- **Category / Tier:** `pii` / `INTERNAL`
- **Authoritative Source:** Corporate Directory / HR Schema Guidelines
- **Approach:** **Contextual cues and tenant-supplied dictionaries ONLY**.
- **Pattern:** `(?:name is|employee|candidate|mr\.|mrs\.|ms\.|dr\.)\s+([A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,}){1,2})`
- **Algorithmic Checksum:** None.
- **Verification Status:** `NOT_VERIFIED` (Disabled by default)
- **Content Review Status:** `UNREVIEWED`
- **Limitations:** **Explicit Architectural Boundary:** Bare name detection using regex or heuristics is inherently unreliable and produces intolerable false-positive rates. NER/ML is not permitted. Organizations desiring name detection must enable tenant directory matching.

---

## 5. Intellectual Property & Corporate Confidentiality (`ip_*`, `conf_*`)

### 5.1 Confidentiality Markings (`conf_markings`)
- **ID / Version:** `conf_markings` / `1.0.0`
- **Category / Tier:** `confidentiality` / `CONFIDENTIAL`
- **Authoritative Source:** Corporate Information Governance Standards
- **Pattern:** `\b(?:STRICTLY CONFIDENTIAL|COMPANY CONFIDENTIAL|RESTRICTED CIRCULATION|ATTORNEY-CLIENT PRIVILEGED|DO NOT DISTRIBUTE)\b`
- **Algorithmic Checksum:** None (Literal multi-word match).
- **Verification Status:** `VERIFIED`
- **Content Review Status:** `UNREVIEWED`
- **Limitations:** May trigger on discussions about confidentiality policies.

### 5.2 Proprietary Source Code & Architecture Markers (`ip_source_markers`)
- **ID / Version:** `ip_source_markers` / `1.0.0`
- **Category / Tier:** `ip_code` / `CONFIDENTIAL`
- **Authoritative Source:** Software Supply Chain Security Guidelines
- **Pattern:** `\b(?:git@github\.com:[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+|npm\.internal\.company\.com|internal-artifactory)\b`
- **Algorithmic Checksum:** None.
- **Positive Context:** `repository`, `repo`, `package`, `build`, `deploy`
- **Negative Context:** `public`, `open-source`, `github.com/facebook`, `github.com/google`
- **Verification Status:** `VERIFIED`
- **Content Review Status:** `UNREVIEWED`
- **Limitations:** Requires tenant customization to include organization-specific git orgs and artifact registries.
