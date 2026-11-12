// ============================================================================
// SKANDA ENTERPRISE GRC: AUTHORITATIVE CYBERSECURITY & REGULATORY GLOSSARY
// Path: src/i18n/glossaryRegistry.ts
//
// Governed glossary ensuring accurate terminology across Tamil, Hindi,
// Chinese, Malay and Filipino while preserving all immutable ISO standards,
// Annex A controls, and compliance statutory identifiers.
// ============================================================================

import { GrcGlossaryTerm } from '../types/i18n';

export const GRC_GLOSSARY_REGISTRY: GrcGlossaryTerm[] = [
  // ─── 1. Core Frameworks & Standards (Strictly Immutable Identifiers) ────────
  {
    key: 'iso_27001_title',
    standardIdentifier: 'ISO/IEC 27001:2022',
    category: 'COMPLIANCE',
    en: 'ISO/IEC 27001:2022 — Information Security Management Systems (ISMS)',
    ta: 'ISO/IEC 27001:2022 — தகவல் பாதுகாப்பு மேலாண்மை அமைப்பு (ISMS)',
    hi: 'ISO/IEC 27001:2022 — सूचना सुरक्षा प्रबंधन प्रणाली (ISMS)',
    zh: 'ISO/IEC 27001:2022 — 信息安全管理系统 (ISMS)',
    ms: 'ISO/IEC 27001:2022 — Sistem Pengurusan Keselamatan Maklumat (ISMS)',
    fil: 'ISO/IEC 27001:2022 — Sistema ng Pamamahala sa Seguridad ng Impormasyon (ISMS)',
    definition: 'International standard specifying requirements for establishing, implementing, maintaining and continually improving an information security management system.',
    isImmutableStandardId: true
  },
  {
    key: 'iso_42001_title',
    standardIdentifier: 'ISO/IEC 42001:2023',
    category: 'AI_GOVERNANCE',
    en: 'ISO/IEC 42001:2023 — Artificial Intelligence Management System (AIMS)',
    ta: 'ISO/IEC 42001:2023 — செயற்கை நுண்ணறிவு மேலாண்மை அமைப்பு (AIMS)',
    hi: 'ISO/IEC 42001:2023 — कृत्रिम बुद्धिमत्ता प्रबंधन प्रणाली (AIMS)',
    zh: 'ISO/IEC 42001:2023 — 人工智能管理体系 (AIMS)',
    ms: 'ISO/IEC 42001:2023 — Sistem Pengurusan Kecerdasan Buatan (AIMS)',
    fil: 'ISO/IEC 42001:2023 — Sistema ng Pamamahala sa Artipisyal na Katalinuhan (AIMS)',
    definition: 'International standard specifying requirements for establishing, implementing, maintaining and continually improving an Artificial Intelligence Management System.',
    isImmutableStandardId: true
  },
  {
    key: 'iso_27701_title',
    standardIdentifier: 'ISO/IEC 27701:2019',
    category: 'PRIVACY',
    en: 'ISO/IEC 27701:2019 — Privacy Information Management System (PIMS)',
    ta: 'ISO/IEC 27701:2019 — தனியுரிமை தகவல் மேலாண்மை அமைப்பு (PIMS)',
    hi: 'ISO/IEC 27701:2019 — गोपनीयता सूचना प्रबंधन प्रणाली (PIMS)',
    zh: 'ISO/IEC 27701:2019 — 隐私信息管理体系 (PIMS)',
    ms: 'ISO/IEC 27701:2019 — Sistem Pengurusan Maklumat Privasi (PIMS)',
    fil: 'ISO/IEC 27701:2019 — Sistema ng Pamamahala sa Impormasyon ng Pagkapribado (PIMS)',
    definition: 'Standard extending ISO/IEC 27001 and ISO/IEC 27002 for privacy management within an organization.',
    isImmutableStandardId: true
  },
  {
    key: 'mas_trm_title',
    standardIdentifier: 'MAS TRM 2021',
    category: 'COMPLIANCE',
    en: 'MAS Technology Risk Management Guidelines (2021)',
    ta: 'MAS தொழில்நுட்ப இடர் மேலாண்மை வழிகாட்டுதல்கள் (2021)',
    hi: 'MAS प्रौद्योगिकी जोखिम प्रबंधन दिशानिर्देश (2021)',
    zh: 'MAS 技术风险管理指南 (2021)',
    ms: 'Garis Panduan Pengurusan Risiko Teknologi MAS (2021)',
    fil: 'Mga Alituntunin sa Pamamahala ng Panganib sa Teknolohiya ng MAS (2021)',
    definition: 'Monetary Authority of Singapore regulatory guidelines for technology risk management in financial institutions.',
    isImmutableStandardId: true
  },
  {
    key: 'dpdp_act_title',
    standardIdentifier: 'DPDP Act 2023',
    category: 'PRIVACY',
    en: 'Digital Personal Data Protection Act, 2023 (India)',
    ta: 'டிஜிட்டல் தனிநபர் தரவு பாதுகாப்புச் சட்டம், 2023 (இந்தியா)',
    hi: 'डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 (भारत)',
    zh: '数字个人数据保护法，2023 (印度)',
    ms: 'Akta Perlindungan Data Peribadi Digital, 2023 (India)',
    fil: 'Batas sa Proteksyon ng Digital na Personal na Datos, 2023 (India)',
    definition: 'Statutory framework enacted by the Parliament of India for processing digital personal data.',
    isImmutableStandardId: true
  },

  // ─── 2. GRC Operational Artefacts ───────────────────────────────────────────
  {
    key: 'soa_term',
    standardIdentifier: 'Statement of Applicability (SoA)',
    category: 'COMPLIANCE',
    en: 'Statement of Applicability (SoA)',
    ta: 'பயன்பாட்டு அறிக்கை (Statement of Applicability - SoA)',
    hi: 'प्रयोज्यता का विवरण (Statement of Applicability - SoA)',
    zh: '适用性声明 (Statement of Applicability - SoA)',
    ms: 'Penyata Kebolehlaksanaan (Statement of Applicability - SoA)',
    fil: 'Pahayag ng Kakayahang Magamit (Statement of Applicability - SoA)',
    definition: 'Mandatory ISO 27001 document detailing selected Annex A controls and justifications for inclusion or exclusion.',
    isImmutableStandardId: true
  },
  {
    key: 'rtp_term',
    standardIdentifier: 'Risk Treatment Plan (RTP)',
    category: 'RISK',
    en: 'Risk Treatment Plan (RTP)',
    ta: 'இடர் சிகிச்சைத் திட்டம் (Risk Treatment Plan - RTP)',
    hi: 'जोखिम उपचार योजना (Risk Treatment Plan - RTP)',
    zh: '风险处置计划 (Risk Treatment Plan - RTP)',
    ms: 'Pelan Rawatan Risiko (Risk Treatment Plan - RTP)',
    fil: 'Plano sa Paggamot ng Panganib (Risk Treatment Plan - RTP)',
    definition: 'Structured document outlining controls, mitigating actions, owners, and timelines for addressing identified risks.',
    isImmutableStandardId: true
  },
  {
    key: 'capa_term',
    standardIdentifier: 'Corrective and Preventive Action (CAPA)',
    category: 'AUDIT',
    en: 'Corrective and Preventive Action (CAPA)',
    ta: 'திருத்த மற்றும் தடுப்பு நடவடிக்கை (CAPA)',
    hi: 'सुधारात्मक और निवारक कार्रवाई (CAPA)',
    zh: '纠正与预防措施 (CAPA)',
    ms: 'Tindakan Pembetulan dan Pencegahan (CAPA)',
    fil: 'Pagwawasto at Pag-iwas na Aksyon (CAPA)',
    definition: 'Systematic remediation procedures implemented to eliminate the cause of non-conformities and prevent recurrence.',
    isImmutableStandardId: true
  },
  {
    key: 'ropa_term',
    standardIdentifier: 'Record of Processing Activities (ROPA)',
    category: 'PRIVACY',
    en: 'Record of Processing Activities (ROPA)',
    ta: 'செயலாக்க நடவடிக்கைகளின் பதிவு (ROPA)',
    hi: 'प्रसंस्करण गतिविधियों का रिकॉर्ड (ROPA)',
    zh: '处理活动记录 (ROPA)',
    ms: 'Rekod Aktiviti Pemprosesan (ROPA)',
    fil: 'Talaan ng mga Aktibidad sa Pagproseso (ROPA)',
    definition: 'Comprehensive log of data processing purposes, data categories, and recipients maintained by data fiduciaries.',
    isImmutableStandardId: true
  },
  {
    key: 'sod_term',
    standardIdentifier: 'Segregation of Duties (SoD)',
    category: 'GOVERNANCE',
    en: 'Segregation of Duties (SoD)',
    ta: 'கடமைகளைப் பிரித்தல் (Segregation of Duties - SoD)',
    hi: 'कर्तव्यों का पृथक्करण (Segregation of Duties - SoD)',
    zh: '职责分离 (Segregation of Duties - SoD)',
    ms: 'Pengasingan Tugas (Segregation of Duties - SoD)',
    fil: 'Paghihiwalay ng mga Tungkulin (Segregation of Duties - SoD)',
    definition: 'Internal control principle requiring that no single individual has complete authority over critical transactions.',
    isImmutableStandardId: true
  },

  // ─── 3. Annex A & Clause Identifiers (Strictly Preserved) ───────────────────
  {
    key: 'annex_a_5_15',
    standardIdentifier: 'Annex A.5.15',
    category: 'COMPLIANCE',
    en: 'Annex A.5.15 — Access Control',
    ta: 'Annex A.5.15 — அணுகல் கட்டுப்பாடு (Access Control)',
    hi: 'Annex A.5.15 — अभिगम नियंत्रण (Access Control)',
    zh: 'Annex A.5.15 — 访问控制 (Access Control)',
    ms: 'Annex A.5.15 — Kawalan Akses (Access Control)',
    fil: 'Annex A.5.15 — Pagkontrol sa Pag-access (Access Control)',
    definition: 'ISO 27001:2022 control specifying rules to control physical and logical access to information and associated assets.',
    isImmutableStandardId: true
  },
  {
    key: 'annex_a_8_24',
    standardIdentifier: 'Annex A.8.24',
    category: 'COMPLIANCE',
    en: 'Annex A.8.24 — Use of Cryptography',
    ta: 'Annex A.8.24 — குறியாக்கவியல் பயன்பாடு (Use of Cryptography)',
    hi: 'Annex A.8.24 — क्रिप्टोग्राफी का उपयोग (Use of Cryptography)',
    zh: 'Annex A.8.24 — 密码学的使用 (Use of Cryptography)',
    ms: 'Annex A.8.24 — Penggunaan Kriptografi (Use of Cryptography)',
    fil: 'Annex A.8.24 — Paggamit ng Cryptography (Use of Cryptography)',
    definition: 'ISO 27001:2022 control for protecting confidentiality, authenticity, and integrity of information using cryptographic controls.',
    isImmutableStandardId: true
  },

  // ─── 4. Cybersecurity Operational Concepts ──────────────────────────────────
  {
    key: 'threat_intelligence',
    category: 'RISK',
    en: 'Threat Intelligence',
    ta: 'அச்சுறுத்தல் நுண்ணறிவு (Threat Intelligence)',
    hi: 'खतरा आसूचना (Threat Intelligence)',
    zh: '威胁情报 (Threat Intelligence)',
    ms: 'Perisikan Ancaman (Threat Intelligence)',
    fil: 'Katalinuhan sa Banta (Threat Intelligence)',
    definition: 'Evidence-based knowledge about threats, actors, intent, and mechanisms used to inform decisions regarding security response.',
    isImmutableStandardId: false
  },
  {
    key: 'continuous_compliance',
    category: 'COMPLIANCE',
    en: 'Continuous Compliance Monitoring (CCM)',
    ta: 'தொடர்ச்சியான இணக்கக் கண்காணிப்பு (CCM)',
    hi: 'निरंतर अनुपालन निगरानी (CCM)',
    zh: '持续合规监控 (CCM)',
    ms: 'Pemantauan Pematuhan Berterusan (CCM)',
    fil: 'Patuloy na Pagsubaybay sa Pagsunod (CCM)',
    definition: 'Automated telemetry ingestion that continuously validates controls against compliance baselines.',
    isImmutableStandardId: false
  },
  {
    key: 'zero_trust',
    category: 'GOVERNANCE',
    en: 'Zero Trust Architecture',
    ta: 'ஜீரோ டிரஸ்ட் கட்டமைப்பு (Zero Trust Architecture)',
    hi: 'शून्य विश्वास वास्तुकला (Zero Trust Architecture)',
    zh: '零信任架构 (Zero Trust Architecture)',
    ms: 'Seni Bina Sifar Kepercayaan (Zero Trust Architecture)',
    fil: 'Zero Trust na Arkitektura',
    definition: 'Security model that requires all users and devices to be authenticated, authorized, and continuously validated before granting access.',
    isImmutableStandardId: false
  }
];

export function getGlossaryTerm(key: string): GrcGlossaryTerm | undefined {
  return GRC_GLOSSARY_REGISTRY.find(t => t.key === key || t.standardIdentifier === key);
}

export function searchGlossary(query: string): GrcGlossaryTerm[] {
  const q = (query || '').toLowerCase().trim();
  if (!q) return GRC_GLOSSARY_REGISTRY;
  return GRC_GLOSSARY_REGISTRY.filter(t =>
    t.key.toLowerCase().includes(q) ||
    (t.standardIdentifier && t.standardIdentifier.toLowerCase().includes(q)) ||
    t.en.toLowerCase().includes(q) ||
    t.ta.toLowerCase().includes(q) ||
    t.hi.toLowerCase().includes(q) ||
    t.zh.toLowerCase().includes(q) ||
    t.ms.toLowerCase().includes(q) ||
    t.fil.toLowerCase().includes(q)
  );
}
