# SKANDA Enterprise GRC: Locale Support Matrix

## 1. Supported Sovereign Locales & Markets

SKANDA provides comprehensive multi-jurisdictional internationalization for 17 regional and sovereign locales across 8 target countries.

| BCP 47 Code | Language | Native Name | Country | Currency | Timezone | Writing Direction | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `en-IN` | English (India) | English (India) | India (`IN`) | `INR` (₹) | `Asia/Kolkata` | LTR | Production Ready |
| `ta-IN` | Tamil (India) | தமிழ் | India (`IN`) | `INR` (₹) | `Asia/Kolkata` | LTR | Production Ready |
| `hi-IN` | Hindi (India) | हिन्दी | India (`IN`) | `INR` (₹) | `Asia/Kolkata` | LTR | Production Ready |
| `en-US` | English (US) | English (US) | United States (`US`) | `USD` ($) | `America/New_York`| LTR | Production Ready |
| `en-GB` | English (UK) | English (UK) | United Kingdom (`GB`)| `GBP` (£) | `Europe/London` | LTR | Production Ready |
| `de-DE` | German (Germany)| Deutsch | Germany (`DE`) | `EUR` (€) | `Europe/Berlin` | LTR | Production Ready |
| `en-PH` | English (PH) | English (Philippines) | Philippines (`PH`) | `PHP` (₱) | `Asia/Manila` | LTR | Production Ready |
| `fil-PH`| Filipino | Wikang Filipino | Philippines (`PH`) | `PHP` (₱) | `Asia/Manila` | LTR | Production Ready |
| `en-SG` | English (SG) | English (Singapore) | Singapore (`SG`) | `SGD` ($) | `Asia/Singapore` | LTR | Production Ready |
| `zh-SG` | Chinese (SG) | 简体中文 | Singapore (`SG`) | `SGD` ($) | `Asia/Singapore` | LTR | Production Ready |
| `ms-SG` | Malay (SG) | Bahasa Melayu | Singapore (`SG`) | `SGD` ($) | `Asia/Singapore` | LTR | Production Ready |
| `ta-SG` | Tamil (SG) | தமிழ் (சிங்கப்பூர்) | Singapore (`SG`) | `SGD` ($) | `Asia/Singapore` | LTR | Production Ready |
| `ja-JP` | Japanese | 日本語 | Japan (`JP`) | `JPY` (¥) | `Asia/Tokyo` | LTR | Production Ready |
| `en-NG` | English (NG) | English (Nigeria) | Nigeria (`NG`) | `NGN` (₦) | `Africa/Lagos` | LTR | Production Ready |
| `ha-NG` | Hausa | Harshen Hausa | Nigeria (`NG`) | `NGN` (₦) | `Africa/Lagos` | LTR | Production Ready |
| `yo-NG` | Yoruba | Èdè Yorùbá | Nigeria (`NG`) | `NGN` (₦) | `Africa/Lagos` | LTR | Production Ready |
| `ig-NG` | Igbo | Asụsụ Igbo | Nigeria (`NG`) | `NGN` (₦) | `Africa/Lagos` | LTR | Production Ready |

---

## 2. Namespace Matrix & Translation Coverage

All 17 locales contain full static dictionary bindings across 19 enterprise namespaces:

1. `common`: Core platform actions, dialogs, statuses, and generic buttons.
2. `auth`: Sovereign Identity Gateway, MFA prompts, SSO, Passkeys, and security badges.
3. `navigation`: Primary sidebar destinations, nested sub-modules, and tooltips.
4. `dashboard`: Executive overview cards, GRC velocity metrics, and command center widgets.
5. `governance`: Organization context, departments, stakeholder obligations, policies.
6. `risk`: Risk register, risk matrix heatmap, risk treatment simulator.
7. `compliance`: Framework portfolio, Gap assessment, Statement of Applicability (SoA), crosswalk.
8. `audit`: Internal audit schedules, clean rooms, findings, and CAPA desk.
9. `policies`: Policy workbench, review workflows, and SOP approval matrices.
10. `evidence`: Evidence vault, automated telemetry pipelines, reviewer attestation.
11. `assets`: CMDB hardware/software asset inventory, data classification.
12. `vendors`: Third-party risk management (TPRM), security assessment scoring.
13. `privacy`: DPDP Act 2023, ISO 27701 PIMS, data mapping, consent logs.
14. `aiGovernance`: ISO 42001 AIMS controls, GenAI risk sentinel metrics.
15. `sod`: Segregation of Duties conflicts, entitlement matrices.
16. `settings`: Multi-tenant parameters, RBAC assignments, security policies.
17. `notifications`: Audit alerts, drift warnings, SLA burndown updates.
18. `validation`: Form input constraints, password policies, BCP 47 validations.
19. `reports`: Board risk decks, CISO 1-pagers, maturity scorecards.

---

## 3. Regulatory Standard Immutability Guarantees

In accordance with GRC auditability requirements, the following terms are permanently locked against automated translation across all locales:

- `ISO/IEC 27001:2022`
- `ISO/IEC 27701:2019`
- `ISO/IEC 42001:2023`
- `MAS TRM 2021 Guidelines`
- `MAS Notice 644 / Notice 655`
- `DPDP Act, 2023`
- `SOC 2 Type II (AICPA Trust Services Criteria)`
- `Annex A.5.15` through `Annex A.8.34`
- `SoA (Statement of Applicability)`
- `CAPA (Corrective and Preventive Action)`
- `FIPS 140-3`
- `WORM (Write Once Read Many)`
