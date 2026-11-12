// ============================================================================
// SKANDA ENTERPRISE GRC: COMPILATION & GENERATION OF ALL 18 NAMESPACES
// FOR ALL 9 REGIONAL LOCALES
// Path: scripts/compile-complete-locales.ts
// ============================================================================

import fs from 'fs';
import path from 'path';

const LOCALES = [
  'en-IN',
  'ta-IN',
  'hi-IN',
  'en-SG',
  'zh-SG',
  'ms-SG',
  'ta-SG',
  'en-PH',
  'fil-PH'
];

// Helper to write JSON file safely
function writeLocaleNamespace(locale: string, ns: string, data: any) {
  const dir = path.resolve(process.cwd(), `src/locales/${locale}`);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const filePath = path.join(dir, `${ns}.json`);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. COMMON NAMESPACE (Common UI, Actions, Status, Filters, Dialogs)
// ─────────────────────────────────────────────────────────────────────────────

const common_en = {
  appName: "SKANDA",
  tagline: "Enterprise Global GRC Platform",
  actions: {
    save: "Save Changes",
    cancel: "Cancel",
    delete: "Delete",
    edit: "Edit",
    view: "View Details",
    create: "Create New",
    submit: "Submit for Review",
    approve: "Approve",
    reject: "Reject",
    download: "Download",
    export: "Export",
    import: "Import",
    filter: "Filter",
    clearFilter: "Clear Filters",
    search: "Search",
    searchPlaceholder: "Search controls, risks, evidence, policies...",
    confirm: "Confirm",
    back: "Back",
    next: "Next",
    refresh: "Refresh",
    close: "Close",
    copy: "Copy",
    copied: "Copied to clipboard",
    print: "Print",
    generate: "Generate",
    verify: "Verify",
    assign: "Assign",
    viewAuditTrail: "View Audit Trail",
    learnMore: "Learn More"
  },
  status: {
    active: "Active",
    inactive: "Inactive",
    pending: "Pending",
    inReview: "In Review",
    approved: "Approved",
    rejected: "Rejected",
    draft: "Draft",
    completed: "Completed",
    overdue: "Overdue",
    high: "High",
    medium: "Medium",
    low: "Low",
    critical: "Critical",
    compliant: "Compliant",
    nonCompliant: "Non-Compliant",
    partiallyCompliant: "Partially Compliant",
    inapplicable: "Inapplicable",
    verified: "Verified"
  },
  labels: {
    status: "Status",
    priority: "Priority",
    owner: "Owner",
    assignee: "Assignee",
    department: "Department",
    dueDate: "Due Date",
    createdDate: "Created Date",
    updatedDate: "Updated Date",
    lastUpdated: "Last Updated",
    version: "Version",
    organization: "Organization",
    tenant: "Tenant",
    role: "Role",
    user: "User",
    category: "Category",
    framework: "Framework",
    currency: "Currency",
    timezone: "Time Zone",
    language: "Language",
    country: "Country",
    locale: "Locale",
    score: "Score",
    progress: "Progress",
    details: "Details",
    overview: "Overview"
  },
  feedback: {
    loading: "Loading data...",
    saving: "Saving changes...",
    success: "Operation completed successfully.",
    error: "An error occurred. Please try again.",
    warning: "Warning",
    noData: "No records found.",
    emptyState: "No items match your criteria."
  },
  dialogs: {
    confirmTitle: "Are you sure?",
    confirmMessage: "This action cannot be undone.",
    unsavedChanges: "You have unsaved changes. Do you want to discard them?"
  }
};

const common_ta = {
  appName: "SKANDA",
  tagline: "நிறுவன உலகளாவிய ஜி.ஆர்.சி தளம்",
  actions: {
    save: "மாற்றங்களைச் சேமிக்கவும்",
    cancel: "ரத்து செய்",
    delete: "நீக்கு",
    edit: "திருத்து",
    view: "விவரங்களைக் காண்க",
    create: "புதிதாக உருவாக்கு",
    submit: "மதிப்பாய்வுக்கு சமர்ப்பிக்கவும்",
    approve: "அங்கீகரி",
    reject: "நிராகரி",
    download: "பதிவிறக்கு",
    export: "ஏற்றுமதி செய்",
    import: "இறக்குமதி செய்",
    filter: "வடிகட்டு",
    clearFilter: "வடிகட்டிகளை அழி",
    search: "தேடு",
    searchPlaceholder: "கட்டுப்பாடுகள், இடர்கள், சான்றுகள், கொள்கைகளைத் தேடுங்கள்...",
    confirm: "உறுதிப்படுத்து",
    back: "பின்செல்",
    next: "அடுத்து",
    refresh: "புதுப்பி",
    close: "மூடு",
    copy: "நகலெடு",
    copied: "கிளிப்போர்டில் நகலெடுக்கப்பட்டது",
    print: "அச்சிடு",
    generate: "உருவாக்கு",
    verify: "சரிபார்",
    assign: "ஒதுக்கு",
    viewAuditTrail: "தணிக்கை வரலாற்றைக் காண்க",
    learnMore: "மேலும் அறிக"
  },
  status: {
    active: "செயலில் உள்ளது",
    inactive: "செயலற்றது",
    pending: "நிலுவையில் உள்ளது",
    inReview: "மதிப்பாய்வில் உள்ளது",
    approved: "அங்கீகரிக்கப்பட்டது",
    rejected: "நிராகரிக்கப்பட்டது",
    draft: "வரைவு",
    completed: "முடிவடைந்தது",
    overdue: "காலாவதியானது",
    high: "உயர்",
    medium: "நடுத்தர",
    low: "குறைந்த",
    critical: "முக்கியமானது",
    compliant: "இணக்கமானது",
    nonCompliant: "இணக்கமற்றது",
    partiallyCompliant: "பகுதி இணக்கமானது",
    inapplicable: "பொருந்தாது",
    verified: "சரிபார்க்கப்பட்டது"
  },
  labels: {
    status: "நிலை",
    priority: "முன்னுரிமை",
    owner: "உரிமையாளர்",
    assignee: "ஒதுக்கப்பட்டவர்",
    department: "துறை",
    dueDate: "கடைசி தேதி",
    createdDate: "உருவாக்கப்பட்ட தேதி",
    updatedDate: "புதுப்பிக்கப்பட்ட தேதி",
    lastUpdated: "கடைசியாக புதுப்பிக்கப்பட்டது",
    version: "பதிப்பு",
    organization: "நிறுவனம்",
    tenant: "குத்தகைதாரர்",
    role: "பங்கு",
    user: "பயனர்",
    category: "வகை",
    framework: "கட்டமைப்பு",
    currency: "நாணயம்",
    timezone: "நேர மண்டலம்",
    language: "மொழி",
    country: "நாடு",
    locale: "பிராந்தியம்",
    score: "மதிப்பெண்",
    progress: "முன்னேற்றம்",
    details: "விவரங்கள்",
    overview: "கண்ணோட்டம்"
  },
  feedback: {
    loading: "தரவு ஏற்றப்படுகிறது...",
    saving: "மாற்றங்கள் சேமிக்கப்படுகின்றன...",
    success: "செயல்பாடு வெற்றிகரமாக முடிந்தது.",
    error: "பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.",
    warning: "எச்சரிக்கை",
    noData: "பதிவுகள் எதுவும் கிடைக்கவில்லை.",
    emptyState: "உங்கள் அளவுகோல்களுடன் எந்த உருப்படியும் பொருந்தவில்லை."
  },
  dialogs: {
    confirmTitle: "நிச்சயமாகவா?",
    confirmMessage: "இந்த செயலை மீட்டெடுக்க முடியாது.",
    unsavedChanges: "சேமிக்கப்படாத மாற்றங்கள் உள்ளன. அவற்றை நிராகரிக்க விரும்புகிறீர்களா?"
  }
};

const common_hi = {
  appName: "SKANDA",
  tagline: "एंटरप्राइज ग्लोबल जीआरसी प्लेटफॉर्म",
  actions: {
    save: "बदलाव सहेजें",
    cancel: "रद्द करें",
    delete: "हटाएं",
    edit: "संपादित करें",
    view: "विवरण देखें",
    create: "नया बनाएं",
    submit: "समीक्षा के लिए भेजें",
    approve: "स्वीकृत करें",
    reject: "अस्वीकार करें",
    download: "डाउनलोड करें",
    export: "निर्यात करें",
    import: "आयात करें",
    filter: "फ़िल्टर",
    clearFilter: "फ़िल्टर साफ़ करें",
    search: "खोजें",
    searchPlaceholder: "नियंत्रण, जोखिम, साक्ष्य, नीतियां खोजें...",
    confirm: "पुष्टि करें",
    back: "वापस",
    next: "आगे",
    refresh: "ताज़ा करें",
    close: "बंद करें",
    copy: "कॉपी करें",
    copied: "क्लिपबोर्ड पर कॉपी किया गया",
    print: "प्रिंट करें",
    generate: "उत्पन्न करें",
    verify: "सत्यापित करें",
    assign: "आवंटित करें",
    viewAuditTrail: "ऑडिट ट्रेल देखें",
    learnMore: "अधिक जानें"
  },
  status: {
    active: "सक्रिय",
    inactive: "निष्क्रिय",
    pending: "लंबित",
    inReview: "समीक्षाधीन",
    approved: "स्वीकृत",
    rejected: "अस्वीकृत",
    draft: "प्रारूप",
    completed: "पूर्ण",
    overdue: "अतिदेय",
    high: "उच्च",
    medium: "मध्यम",
    low: "निम्न",
    critical: "गंभीर",
    compliant: "अनुपालन",
    nonCompliant: "गैर-अनुपालन",
    partiallyCompliant: "आंशिक अनुपालन",
    inapplicable: "लागू नहीं",
    verified: "सत्यापित"
  },
  labels: {
    status: "स्थिति",
    priority: "प्राथमिकता",
    owner: "मालिक",
    assignee: "सौंपा गया",
    department: "विभाग",
    dueDate: "नियत तारीख",
    createdDate: "निर्माण तिथि",
    updatedDate: "अद्यतन तिथि",
    lastUpdated: "अंतिम अद्यतन",
    version: "संस्करण",
    organization: "संगठन",
    tenant: "किरायेदार (Tenant)",
    role: "भूमिका",
    user: "उपयोगकर्ता",
    category: "श्रेणी",
    framework: "ढांचा (Framework)",
    currency: "मुद्रा",
    timezone: "समय क्षेत्र",
    language: "भाषा",
    country: "देश",
    locale: "लोकेल",
    score: "स्कोर",
    progress: "प्रगति",
    details: "विवरण",
    overview: "अवलोकन"
  },
  feedback: {
    loading: "डेटा लोड हो रहा है...",
    saving: "बदलाव सहेजे जा रहे हैं...",
    success: "ऑपरेशन सफलतापूर्वक पूरा हुआ।",
    error: "त्रुटि हुई। कृपया पुनः प्रयास करें।",
    warning: "चेतावनी",
    noData: "कोई रिकॉर्ड नहीं मिला।",
    emptyState: "आपके मापदंड से मेल खाने वाला कोई आइटम नहीं मिला।"
  },
  dialogs: {
    confirmTitle: "क्या आप सुनिश्चित हैं?",
    confirmMessage: "यह कार्रवाई पूर्ववत नहीं की जा सकती।",
    unsavedChanges: "आपके पास बिना सहेजे गए बदलाव हैं। क्या आप उन्हें छोड़ना चाहते हैं?"
  }
};

const common_zh = {
  appName: "SKANDA",
  tagline: "企业全球 GRC 平台",
  actions: {
    save: "保存更改",
    cancel: "取消",
    delete: "删除",
    edit: "编辑",
    view: "查看详情",
    create: "新建",
    submit: "提交审查",
    approve: "批准",
    reject: "拒绝",
    download: "下载",
    export: "导出",
    import: "导入",
    filter: "筛选",
    clearFilter: "清除筛选",
    search: "搜索",
    searchPlaceholder: "搜索控制措施、风险、证据、政策...",
    confirm: "确认",
    back: "返回",
    next: "下一步",
    refresh: "刷新",
    close: "关闭",
    copy: "复制",
    copied: "已复制到剪贴板",
    print: "打印",
    generate: "生成",
    verify: "验证",
    assign: "指派",
    viewAuditTrail: "查看审计追踪",
    learnMore: "了解更多"
  },
  status: {
    active: "有效",
    inactive: "停用",
    pending: "待处理",
    inReview: "审核中",
    approved: "已批准",
    rejected: "已拒绝",
    draft: "草稿",
    completed: "已完成",
    overdue: "已逾期",
    high: "高",
    medium: "中",
    low: "低",
    critical: "严重",
    compliant: "合规",
    nonCompliant: "不合规",
    partiallyCompliant: "部分合规",
    inapplicable: "不适用",
    verified: "已验证"
  },
  labels: {
    status: "状态",
    priority: "优先级",
    owner: "负责人",
    assignee: "受指派人",
    department: "部门",
    dueDate: "截止日期",
    createdDate: "创建日期",
    updatedDate: "更新日期",
    lastUpdated: "最后更新",
    version: "版本",
    organization: "组织",
    tenant: "租户",
    role: "角色",
    user: "用户",
    category: "类别",
    framework: "框架",
    currency: "货币",
    timezone: "时区",
    language: "语言",
    country: "国家",
    locale: "区域设置",
    score: "得分",
    progress: "进度",
    details: "详情",
    overview: "概览"
  },
  feedback: {
    loading: "数据加载中...",
    saving: "正在保存更改...",
    success: "操作成功完成。",
    error: "发生错误，请重试。",
    warning: "警告",
    noData: "未找到记录。",
    emptyState: "没有符合条件的项目。"
  },
  dialogs: {
    confirmTitle: "您确定吗？",
    confirmMessage: "此操作无法撤销。",
    unsavedChanges: "您有未保存的更改。确定要放弃吗？"
  }
};

const common_ms = {
  appName: "SKANDA",
  tagline: "Platform GRC Global Perusahaan",
  actions: {
    save: "Simpan Perubahan",
    cancel: "Batal",
    delete: "Padam",
    edit: "Sunting",
    view: "Lihat Butiran",
    create: "Cipta Baharu",
    submit: "Hantar untuk Semakan",
    approve: "Luluskan",
    reject: "Tolak",
    download: "Muat Turun",
    export: "Eksport",
    import: "Import",
    filter: "Tapis",
    clearFilter: "Kosongkan Penapis",
    search: "Cari",
    searchPlaceholder: "Cari kawalan, risiko, bukti, dasar...",
    confirm: "Sahkan",
    back: "Kembali",
    next: "Seterusnya",
    refresh: "Segarkan",
    close: "Tutup",
    copy: "Salin",
    copied: "Disalin ke papan keratan",
    print: "Cetak",
    generate: "Jana",
    verify: "Sahkan",
    assign: "Tugaskan",
    viewAuditTrail: "Lihat Jejak Audit",
    learnMore: "Ketahui Lebih Lanjut"
  },
  status: {
    active: "Aktif",
    inactive: "Tidak Aktif",
    pending: "Belum Selesai",
    inReview: "Dalam Semakan",
    approved: "Diluluskan",
    rejected: "Ditolak",
    draft: "Draf",
    completed: "Selesai",
    overdue: "Tertunggak",
    high: "Tinggi",
    medium: "Sederhana",
    low: "Rendah",
    critical: "Kritikal",
    compliant: "Mematuhi",
    nonCompliant: "Tidak Mematuhi",
    partiallyCompliant: "Mematuhi Sebahagian",
    inapplicable: "Tidak Berkenaan",
    verified: "Disahkan"
  },
  labels: {
    status: "Status",
    priority: "Keutamaan",
    owner: "Pemilik",
    assignee: "Penerima Tugas",
    department: "Jabatan",
    dueDate: "Tarikh Akhir",
    createdDate: "Tarikh Dicipta",
    updatedDate: "Tarikh Dikemas Kini",
    lastUpdated: "Terakhir Dikemas Kini",
    version: "Versi",
    organization: "Organisasi",
    tenant: "Penyewa (Tenant)",
    role: "Peranan",
    user: "Pengguna",
    category: "Kategori",
    framework: "Rangka Kerja",
    currency: "Mata Wang",
    timezone: "Zon Masa",
    language: "Bahasa",
    country: "Negara",
    locale: "Lokaliti",
    score: "Skor",
    progress: "Kemajuan",
    details: "Butiran",
    overview: "Gambaran Keseluruhan"
  },
  feedback: {
    loading: "Memuatkan data...",
    saving: "Menyimpan perubahan...",
    success: "Operasi berjaya diselesaikan.",
    error: "Ralat berlaku. Sila cuba lagi.",
    warning: "Amaran",
    noData: "Tiada rekod ditemui.",
    emptyState: "Tiada item yang sepadan dengan kriteria anda."
  },
  dialogs: {
    confirmTitle: "Adakah anda pasti?",
    confirmMessage: "Tindakan ini tidak boleh dibatalkan.",
    unsavedChanges: "Anda mempunyai perubahan yang belum disimpan. Adakah anda mahu membuangnya?"
  }
};

const common_fil = {
  appName: "SKANDA",
  tagline: "Pang-enterprise na Pandaigdigang GRC Platform",
  actions: {
    save: "I-save ang mga Pagbabago",
    cancel: "Kanselahin",
    delete: "Tanggalin",
    edit: "I-edit",
    view: "Tingnan ang Detalye",
    create: "Gumawa ng Bago",
    submit: "Isumite para sa Pagsusuri",
    approve: "Aprubahan",
    reject: "Tanggihan",
    download: "I-download",
    export: "I-export",
    import: "I-import",
    filter: "Salain",
    clearFilter: "Alisin ang Filter",
    search: "Maghanap",
    searchPlaceholder: "Maghanap ng kontrol, panganib, ebidensya, patakaran...",
    confirm: "Kumpirmahin",
    back: "Bumalik",
    next: "Susunod",
    refresh: "I-refresh",
    close: "Isara",
    copy: "Kopyahin",
    copied: "Nakopya sa clipboard",
    print: "I-print",
    generate: "Bumuo",
    verify: "I-verify",
    assign: "Italaga",
    viewAuditTrail: "Tingnan ang Audit Trail",
    learnMore: "Matuto Nang Higit Pa"
  },
  status: {
    active: "Aktibo",
    inactive: "Hindi Aktibo",
    pending: "Nakabinbin",
    inReview: "Sinusuri",
    approved: "Naaprubahan",
    rejected: "Tinanggihan",
    draft: "Burador",
    completed: "Nakumpleto",
    overdue: "Lampas sa Takdang Araw",
    high: "Mataas",
    medium: "Katamtaman",
    low: "Mababa",
    critical: "Kritikal",
    compliant: "Sumusunod",
    nonCompliant: "Hindi Sumusunod",
    partiallyCompliant: "Bahagyang Sumusunod",
    inapplicable: "Hindi Naaangkop",
    verified: "Na-verify"
  },
  labels: {
    status: "Katayuan",
    priority: "Priyoridad",
    owner: "May-ari",
    assignee: "Itinalaga",
    department: "Kagawaran",
    dueDate: "Takdang Petsa",
    createdDate: "Petsa ng Pagkakagawa",
    updatedDate: "Petsa ng Pagka-update",
    lastUpdated: "Huling Na-update",
    version: "Bersyon",
    organization: "Organisasyon",
    tenant: "Nangungupahan (Tenant)",
    role: "Gampanin",
    user: "Gumagamit",
    category: "Kategorya",
    framework: "Balangkas",
    currency: "Pera",
    timezone: "Time Zone",
    language: "Wika",
    country: "Bansa",
    locale: "Lokal",
    score: "Puntos",
    progress: "Progreso",
    details: "Mga Detalye",
    overview: "Pangkalahatang-ideya"
  },
  feedback: {
    loading: "Naglo-load ng data...",
    saving: "Inililigtas ang mga pagbabago...",
    success: "Matagumpay na natapos ang operasyon.",
    error: "May naganap na error. Pakisubukang muli.",
    warning: "Babala",
    noData: "Walang nakitang tala.",
    emptyState: "Walang mga item na tumutugma sa iyong pamantayan."
  },
  dialogs: {
    confirmTitle: "Sigurado ka ba?",
    confirmMessage: "Hindi na maibabalik ang gawaing ito.",
    unsavedChanges: "Mayroon kang mga hindi nai-save na pagbabago. Nais mo bang itapon ang mga ito?"
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. NAVIGATION NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────

const navigation_en = {
  sections: {
    dashboard: "Dashboard",
    myWork: "My Work",
    governance: "Governance",
    compliance: "Compliance",
    risk: "Risk Management",
    controlsEvidence: "Controls & Evidence",
    auditAssurance: "Audit & Assurance",
    assetsThirdParties: "Assets & Third Parties",
    reportsIntelligence: "Reports & Insights",
    settings: "Settings & Security",
    trustCenter: "Customer Trust Center"
  },
  modules: {
    commandCenter: "Command Centre",
    executiveOverview: "Executive Overview",
    boardRiskAppetite: "Board Risk Appetite",
    boardRiskDeck: "Board Risk Deck",
    nextBestAction: "Next Best Action",
    guidedJourney: "Implementation Journey",
    myWork: "My Work",
    tasks: "Assigned Tasks & Milestones",
    remediationQueue: "Remediation Queue",
    evidenceQueue: "Evidence Upload Queue",
    policySignoffs: "Document Sign-offs",
    orgScope: "Organization & Scope",
    departments: "Departments & Units",
    organizationalDiscovery: "Organizational Discovery",
    policyGovernance: "Policy Governance",
    policies: "Policies & SOPs",
    managementReview: "Management Review",
    stakeholderObligations: "Stakeholder Obligations",
    complianceCockpit: "Compliance Cockpit",
    frameworks: "Compliance Frameworks",
    iso27001: "ISO/IEC 27001:2022",
    masTrm: "MAS TRM Guidelines",
    iso42001: "ISO/IEC 42001 AI (AIMS)",
    iso27701: "ISO/IEC 27701 Privacy (PIMS)",
    dpdp: "DPDP Act, 2023",
    gapAssessment: "Gap Assessment",
    soa: "Statement of Applicability (SoA)",
    crosswalk: "Cross-Framework Crosswalk",
    riskWorkspace: "Risk Workspace",
    riskRegister: "Risk Register",
    riskHeatmap: "Risk Heatmap",
    riskTreatmentSimulator: "Risk Treatment Simulator",
    controlLibrary: "Control Library",
    controlTesting: "Control Testing",
    evidenceCentre: "Evidence Centre",
    evidenceUpload: "Evidence Upload",
    continuousEvidence: "Continuous Cloud Telemetry",
    auditAssurance: "Audit Assurance",
    internalAudit: "Internal Audit",
    auditorPortal: "Auditor Clean Room",
    findingsCapa: "Findings & CAPA",
    remediationDesk: "Remediation Desk",
    auditSampling: "ISO 19011 Sampling Engine",
    assets: "Asset Inventory",
    vendors: "Vendor Risk (TPRM)",
    dataAssets: "Data & Information Assets",
    reports: "Reports & Analytics",
    cisoOnePager: "CISO Executive 1-Pager",
    maturityScorecard: "Compliance Maturity Scorecard",
    threatIntel: "Threat Intelligence Hub",
    brandGuard: "BrandGuard Defense Hub",
    skandaIntelligence: "Skanda Intelligence (AI)",
    settings: "Platform Settings",
    usersRbac: "Users & Roles (RBAC)",
    workflows: "Approval Workflows",
    integrations: "Integrations & Connectors",
    auditTrail: "WORM Cryptographic Ledger",
    saasHub: "SaaS Hub & Subscription",
    superAdmin: "Super Admin Console",
    translationAdmin: "Translation & Localization"
  }
};

const navigation_ta = {
  sections: {
    dashboard: "டாஷ்போர்டு",
    myWork: "எனது பணிகள்",
    governance: "ஆளுகை (Governance)",
    compliance: "இணக்கம் (Compliance)",
    risk: "இடர் மேலாண்மை (Risk)",
    controlsEvidence: "கட்டுப்பாடுகள் & சான்றுகள்",
    auditAssurance: "தணிக்கை & உத்தரவாதம்",
    assetsThirdParties: "சொத்துகள் & மூன்றாம் தரப்புகள்",
    reportsIntelligence: "அறிக்கைகள் & நுண்ணறிவு",
    settings: "அமைப்புகள் & பாதுகாப்பு",
    trustCenter: "நம்பகத்தன்மை மையம்"
  },
  modules: {
    commandCenter: "கட்டளை மையம் (Command Centre)",
    executiveOverview: "நிர்வாகக் கண்ணோட்டம்",
    boardRiskAppetite: "வாரிய இடர் விருப்பம்",
    boardRiskDeck: "வாரிய இடர் அறிக்கை",
    nextBestAction: "அடுத்த சிறந்த செயல்",
    guidedJourney: "செயல்படுத்தல் பயணம்",
    myWork: "எனது பணிகள்",
    tasks: "ஒதுக்கப்பட்ட பணிகள் & மைல்கற்கள்",
    remediationQueue: "சரிசெய்தல் வரிசை",
    evidenceQueue: "சான்று பதிவேற்ற வரிசை",
    policySignoffs: "கொள்கை கையொப்பங்கள்",
    orgScope: "நிறுவனம் & எல்லை (Scope)",
    departments: "துறைகள் & பிரிவுகள்",
    organizationalDiscovery: "நிறுவனக் கண்டுபிடிப்பு",
    policyGovernance: "கொள்கை ஆளுகை",
    policies: "கொள்கைகள் & SOP",
    managementReview: "நிர்வாக மதிப்பாய்வு (Management Review)",
    stakeholderObligations: "பங்குதாரர் கடமைகள்",
    complianceCockpit: "இணக்க காக்பிட்",
    frameworks: "இணக்க கட்டமைப்புகள்",
    iso27001: "ISO/IEC 27001:2022",
    masTrm: "MAS TRM வழிகாட்டுதல்கள்",
    iso42001: "ISO/IEC 42001 AI (AIMS)",
    iso27701: "ISO/IEC 27701 தனியுரிமை (PIMS)",
    dpdp: "DPDP சட்டம், 2023",
    gapAssessment: "இடைவெளி மதிப்பீடு (Gap Assessment)",
    soa: "பயன்பாட்டு அறிக்கை (SoA)",
    crosswalk: "கட்டமைப்பு குறுக்குவழி",
    riskWorkspace: "இடர் பணியிடம்",
    riskRegister: "இடர் பதிவேடு (Risk Register)",
    riskHeatmap: "இடர் வெப்ப வரைபடம் (Heatmap)",
    riskTreatmentSimulator: "இடர் சிகிச்சை உருவகப்படுத்துதல்",
    controlLibrary: "கட்டுப்பாட்டு நூலகம்",
    controlTesting: "கட்டுப்பாட்டு சோதனை",
    evidenceCentre: "சான்று மையம்",
    evidenceUpload: "சான்று பதிவேற்றம்",
    continuousEvidence: "தொடர்ச்சியான கிளவுட் டெலிமெட்ரி",
    auditAssurance: "தணிக்கை உத்தரவாதம்",
    internalAudit: "உள் தணிக்கை (Internal Audit)",
    auditorPortal: "தணிக்கையாளர் தூய அறை (Clean Room)",
    findingsCapa: "கண்டுபிடிப்புகள் & CAPA",
    remediationDesk: "சரிசெய்தல் மையம்",
    auditSampling: "ISO 19011 மாதிரி இயந்திரம்",
    assets: "சொத்து பட்டியல் (Asset Inventory)",
    vendors: "விற்பனையாளர் இடர் (TPRM)",
    dataAssets: "தரவு & தகவல் சொத்துக்கள்",
    reports: "அறிக்கைகள் & பகுப்பாய்வு",
    cisoOnePager: "CISO நிர்வாக சுருக்கம்",
    maturityScorecard: "இணக்க முதிர்வு மதிப்பெண் அட்டை",
    threatIntel: "அச்சுறுத்தல் நுண்ணறிவு மையம்",
    brandGuard: "BrandGuard பாதுகாப்பு மையம்",
    skandaIntelligence: "ஸ்கந்தா நுண்ணறிவு (AI)",
    settings: "தள அமைப்புகள்",
    usersRbac: "பயனர்கள் & பாத்திரங்கள் (RBAC)",
    workflows: "ஒப்புதல் பணிப்பாய்வுகள்",
    integrations: "இணைப்பிகள் & ஒருங்கிணைப்புகள்",
    auditTrail: "WORM குறியாக்க லெட்ஜர்",
    saasHub: "SaaS சந்தா மையம்",
    superAdmin: "சூப்பர் அட்மின் கன்சோல்",
    translationAdmin: "மொழிபெயர்ப்பு & உள்ளூர்மயமாக்கல்"
  }
};

const navigation_hi = {
  sections: {
    dashboard: "डैशबोर्ड",
    myWork: "मेरा कार्य",
    governance: "शासन (Governance)",
    compliance: "अनुपालन (Compliance)",
    risk: "जोखिम प्रबंधन (Risk)",
    controlsEvidence: "नियंत्रण और साक्ष्य",
    auditAssurance: "ऑडिट और आश्वासन",
    assetsThirdParties: "संपत्तियां और तृतीय पक्ष",
    reportsIntelligence: "रिपोर्ट और अंतर्दृष्टि",
    settings: "सेटिंग्स और सुरक्षा",
    trustCenter: "विश्वास केंद्र (Trust Center)"
  },
  modules: {
    commandCenter: "कमांड सेंटर (Command Centre)",
    executiveOverview: "कार्यकारी अवलोकन",
    boardRiskAppetite: "बोर्ड जोखिम क्षमता",
    boardRiskDeck: "बोर्ड जोखिम प्रस्तुति",
    nextBestAction: "अगली सर्वोत्तम कार्रवाई",
    guidedJourney: "कार्यान्वयन यात्रा",
    myWork: "मेरा कार्य",
    tasks: "सौंपे गए कार्य और मील के पत्थर",
    remediationQueue: "निवारण कतार",
    evidenceQueue: "साक्ष्य अपलोड कतार",
    policySignoffs: "दस्तावेज़ हस्ताक्षर",
    orgScope: "संगठन और दायरा (Scope)",
    departments: "विभाग और इकाइयां",
    organizationalDiscovery: "संगठनात्मक खोज",
    policyGovernance: "नीति शासन",
    policies: "नीतियां और एसओपी (SOPs)",
    managementReview: "प्रबंधन समीक्षा (Management Review)",
    stakeholderObligations: "हितधारक दायित्व",
    complianceCockpit: "अनुपालन कॉकपिट",
    frameworks: "अनुपालन ढांचे",
    iso27001: "ISO/IEC 27001:2022",
    masTrm: "MAS TRM दिशानिर्देश",
    iso42001: "ISO/IEC 42001 AI (AIMS)",
    iso27701: "ISO/IEC 27701 गोपनीयता (PIMS)",
    dpdp: "DPDP अधिनियम, 2023",
    gapAssessment: "अंतराल मूल्यांकन (Gap Assessment)",
    soa: "प्रयोज्यता का विवरण (SoA)",
    crosswalk: "क्रॉस-फ्रेमवर्क क्रॉसवाक",
    riskWorkspace: "जोखिम कार्यक्षेत्र",
    riskRegister: "जोखिम रजिस्टर (Risk Register)",
    riskHeatmap: "जोखिम हीटमैप (Heatmap)",
    riskTreatmentSimulator: "जोखिम उपचार सिम्युलेटर",
    controlLibrary: "नियंत्रण पुस्तकालय",
    controlTesting: "नियंत्रण परीक्षण",
    evidenceCentre: "साक्ष्य केंद्र",
    evidenceUpload: "साक्ष्य अपलोड",
    continuousEvidence: "निरंतर क्लाउड टेलीमेट्री",
    auditAssurance: "ऑडिट आश्वासन",
    internalAudit: "आंतरिक ऑडिट (Internal Audit)",
    auditorPortal: "ऑडिटर क्लीन रूम (Clean Room)",
    findingsCapa: "निष्कर्ष और सीएपीए (CAPA)",
    remediationDesk: "निवारण डेस्क",
    auditSampling: "ISO 19011 नमूनाकरण इंजन",
    assets: "संपत्ति सूची (Asset Inventory)",
    vendors: "विक्रेता जोखिम (TPRM)",
    dataAssets: "डेटा और सूचना संपत्तियां",
    reports: "रिपोर्ट और विश्लेषण",
    cisoOnePager: "CISO कार्यकारी सारांश",
    maturityScorecard: "अनुपालन परिपक्वता स्कोरकार्ड",
    threatIntel: "खतरा आसूचना केंद्र",
    brandGuard: "BrandGuard सुरक्षा केंद्र",
    skandaIntelligence: "स्कंद इंटेलिजेंस (AI)",
    settings: "प्लेटफ़ॉर्म सेटिंग्स",
    usersRbac: "उपयोगकर्ता और भूमिकाएं (RBAC)",
    workflows: "स्वीकृति वर्कफ़्लो",
    integrations: "कनेक्टर्स और एकीकरण",
    auditTrail: "WORM क्रिप्टोग्राफ़िक लेज़र",
    saasHub: "SaaS सदस्यता केंद्र",
    superAdmin: "सुपर एडमिन कंसोल",
    translationAdmin: "अनुवाद और स्थानीयकरण"
  }
};

const navigation_zh = {
  sections: {
    dashboard: "仪表板",
    myWork: "我的工作",
    governance: "治理 (Governance)",
    compliance: "合规 (Compliance)",
    risk: "风险管理 (Risk)",
    controlsEvidence: "控制与证据",
    auditAssurance: "审计与鉴证",
    assetsThirdParties: "资产与第三方",
    reportsIntelligence: "报告与洞察",
    settings: "设置与安全",
    trustCenter: "客户信任中心"
  },
  modules: {
    commandCenter: "指挥中心 (Command Centre)",
    executiveOverview: "高管概览",
    boardRiskAppetite: "董事会风险偏好",
    boardRiskDeck: "董事会风险报告",
    nextBestAction: "下一步最佳行动",
    guidedJourney: "实施路径",
    myWork: "我的工作",
    tasks: "分配的任务与里程碑",
    remediationQueue: "整改队列",
    evidenceQueue: "证据上传队列",
    policySignoffs: "文档签署",
    orgScope: "组织与范围 (Scope)",
    departments: "部门与业务单元",
    organizationalDiscovery: "组织发现",
    policyGovernance: "政策治理",
    policies: "政策与 SOP",
    managementReview: "管理评审 (Management Review)",
    stakeholderObligations: "利益相关方合规义务",
    complianceCockpit: "合规驾驶舱",
    frameworks: "合规框架",
    iso27001: "ISO/IEC 27001:2022",
    masTrm: "MAS TRM 监管指南",
    iso42001: "ISO/IEC 42001 AI (AIMS)",
    iso27701: "ISO/IEC 27701 隐私 (PIMS)",
    dpdp: "DPDP 法案，2023",
    gapAssessment: "差距评估 (Gap Assessment)",
    soa: "适用性声明 (SoA)",
    crosswalk: "跨框架对照表",
    riskWorkspace: "风险工作区",
    riskRegister: "风险登记册 (Risk Register)",
    riskHeatmap: "风险热力图 (Heatmap)",
    riskTreatmentSimulator: "风险处置模拟器",
    controlLibrary: "控制措施库",
    controlTesting: "控制测试",
    evidenceCentre: "证据中心",
    evidenceUpload: "证据上传",
    continuousEvidence: "持续云遥测",
    auditAssurance: "审计鉴证",
    internalAudit: "内部审计 (Internal Audit)",
    auditorPortal: "审计员洁净室 (Clean Room)",
    findingsCapa: "审计发现与 CAPA",
    remediationDesk: "整改工作台",
    auditSampling: "ISO 19011 统计抽样引擎",
    assets: "资产清单 (Asset Inventory)",
    vendors: "供应商风险 (TPRM)",
    dataAssets: "数据与信息资产",
    reports: "报告与分析",
    cisoOnePager: "CISO 执行摘要",
    maturityScorecard: "合规成熟度计分卡",
    threatIntel: "威胁情报中心",
    brandGuard: "BrandGuard 防护中心",
    skandaIntelligence: "Skanda 智能 (AI)",
    settings: "平台设置",
    usersRbac: "用户与角色 (RBAC)",
    workflows: "审批工作流",
    integrations: "集成与连接器",
    auditTrail: "WORM 加密账本",
    saasHub: "SaaS 订阅中心",
    superAdmin: "超级管理员控制台",
    translationAdmin: "翻译与本地化管理"
  }
};

const navigation_ms = {
  sections: {
    dashboard: "Papan Pemuka",
    myWork: "Tugasan Saya",
    governance: "Tadbir Urus (Governance)",
    compliance: "Pematuhan (Compliance)",
    risk: "Pengurusan Risiko (Risk)",
    controlsEvidence: "Kawalan & Bukti",
    auditAssurance: "Audit & Jaminan",
    assetsThirdParties: "Aset & Pihak Ketiga",
    reportsIntelligence: "Laporan & Wawasan",
    settings: "Tetapan & Keselamatan",
    trustCenter: "Pusat Amanah Pelanggan"
  },
  modules: {
    commandCenter: "Pusat Perintah (Command Centre)",
    executiveOverview: "Gambaran Eksekutif",
    boardRiskAppetite: "Selera Risiko Lembaga Pengarah",
    boardRiskDeck: "Laporan Risiko Lembaga Pengarah",
    nextBestAction: "Tindakan Terbaik Seterusnya",
    guidedJourney: "Laluan Pelaksanaan",
    myWork: "Tugasan Saya",
    tasks: "Tugasan & Pencapaian Ditugaskan",
    remediationQueue: "Barisan Pemulihan",
    evidenceQueue: "Barisan Muat Naik Bukti",
    policySignoffs: "Tandatangan Dokumen",
    orgScope: "Organisasi & Skop (Scope)",
    departments: "Jabatan & Unit",
    organizationalDiscovery: "Penemuan Organisasi",
    policyGovernance: "Tadbir Urus Dasar",
    policies: "Dasar & SOP",
    managementReview: "Kajian Pengurusan (Management Review)",
    stakeholderObligations: "Kewajipan Pihak Berkepentingan",
    complianceCockpit: "Kokpit Pematuhan",
    frameworks: "Rangka Kerja Pematuhan",
    iso27001: "ISO/IEC 27001:2022",
    masTrm: "Garis Panduan MAS TRM",
    iso42001: "ISO/IEC 42001 AI (AIMS)",
    iso27701: "ISO/IEC 27701 Privasi (PIMS)",
    dpdp: "Akta DPDP, 2023",
    gapAssessment: "Penilaian Jurang (Gap Assessment)",
    soa: "Penyata Kebolehlaksanaan (SoA)",
    crosswalk: "Penjajaran Rentas Rangka Kerja",
    riskWorkspace: "Ruang Kerja Risiko",
    riskRegister: "Daftar Risiko (Risk Register)",
    riskHeatmap: "Peta Haba Risiko (Heatmap)",
    riskTreatmentSimulator: "Simulator Rawatan Risiko",
    controlLibrary: "Perpustakaan Kawalan",
    controlTesting: "Ujian Kawalan",
    evidenceCentre: "Pusat Bukti",
    evidenceUpload: "Muat Naik Bukti",
    continuousEvidence: "Telemetri Awan Berterusan",
    auditAssurance: "Jaminan Audit",
    internalAudit: "Audit Dalaman (Internal Audit)",
    auditorPortal: "Bilik Bersih Juruaudit (Clean Room)",
    findingsCapa: "Penemuan & CAPA",
    remediationDesk: "Meja Pemulihan",
    auditSampling: "Enjin Pensampelan ISO 19011",
    assets: "Inventori Aset (Asset Inventory)",
    vendors: "Risiko Vendor (TPRM)",
    dataAssets: "Aset Data & Maklumat",
    reports: "Laporan & Analisis",
    cisoOnePager: "Ringkasan Eksekutif CISO",
    maturityScorecard: "Kad Skor Kematangan Pematuhan",
    threatIntel: "Pusat Perisikan Ancaman",
    brandGuard: "Pusat Pertahanan BrandGuard",
    skandaIntelligence: "Skanda Intelligence (AI)",
    settings: "Tetapan Platform",
    usersRbac: "Pengguna & Peranan (RBAC)",
    workflows: "Aliran Kerja Kelulusan",
    integrations: "Penyambung & Integrasi",
    auditTrail: "Lejar Kriptografi WORM",
    saasHub: "Pusat Langganan SaaS",
    superAdmin: "Konsol Super Admin",
    translationAdmin: "Pengurusan Terjemahan & Penyetempatan"
  }
};

const navigation_fil = {
  sections: {
    dashboard: "Dashboard",
    myWork: "Aking Trabaho",
    governance: "Pamamahala (Governance)",
    compliance: "Pagsunod (Compliance)",
    risk: "Pamamahala ng Panganib (Risk)",
    controlsEvidence: "Mga Kontrol at Ebidensya",
    auditAssurance: "Audit at Pagtitiyak",
    assetsThirdParties: "Mga Asset at Ikatlong Partido",
    reportsIntelligence: "Mga Ulat at Kaalaman",
    settings: "Mga Setting at Seguridad",
    trustCenter: "Sentro ng Tiwala ng Kliyente"
  },
  modules: {
    commandCenter: "Sentro ng Utos (Command Centre)",
    executiveOverview: "Pangkalahatang Pananaw ng Ehekutibo",
    boardRiskAppetite: "Gana sa Panganib ng Lupon",
    boardRiskDeck: "Ulat ng Panganib para sa Lupon",
    nextBestAction: "Susunod na Pinakamahusay na Aksyon",
    guidedJourney: "Gabay sa Pagpapatupad",
    myWork: "Aking Trabaho",
    tasks: "Mga Nakatalagang Gawain at Milestone",
    remediationQueue: "Pila ng Pagwawasto",
    evidenceQueue: "Pila ng Pag-upload ng Ebidensya",
    policySignoffs: "Paglagda sa Dokumento",
    orgScope: "Organisasyon at Saklaw (Scope)",
    departments: "Mga Kagawaran at Yunit",
    organizationalDiscovery: "Pagtuklas ng Organisasyon",
    policyGovernance: "Pamamahala ng Patakaran",
    policies: "Mga Patakaran at SOP",
    managementReview: "Pagsusuri ng Pamamahala (Management Review)",
    stakeholderObligations: "Mga Obligasyon ng Stakeholder",
    complianceCockpit: "Sabungan ng Pagsunod",
    frameworks: "Mga Balangkas ng Pagsunod",
    iso27001: "ISO/IEC 27001:2022",
    masTrm: "Mga Alituntunin ng MAS TRM",
    iso42001: "ISO/IEC 42001 AI (AIMS)",
    iso27701: "ISO/IEC 27701 Privacy (PIMS)",
    dpdp: "Batas ng DPDP, 2023",
    gapAssessment: "Pagtatasa ng Puwang (Gap Assessment)",
    soa: "Pahayag ng Kakayahang Magamit (SoA)",
    crosswalk: "Cross-Framework Crosswalk",
    riskWorkspace: "Lugar ng Trabaho sa Panganib",
    riskRegister: "Rehistro ng Panganib (Risk Register)",
    riskHeatmap: "Heatmap ng Panganib",
    riskTreatmentSimulator: "Simulator sa Paggamot ng Panganib",
    controlLibrary: "Aklatan ng Kontrol",
    controlTesting: "Pagsubok ng Kontrol",
    evidenceCentre: "Sentro ng Ebidensya",
    evidenceUpload: "Pag-upload ng Ebidensya",
    continuousEvidence: "Patuloy na Cloud Telemetry",
    auditAssurance: "Pagtitiyak sa Audit",
    internalAudit: "Panloob na Audit (Internal Audit)",
    auditorPortal: "Malinis na Silid ng Auditor (Clean Room)",
    findingsCapa: "Mga Natuklasan at CAPA",
    remediationDesk: "Desk ng Pagwawasto",
    auditSampling: "ISO 19011 Sampling Engine",
    assets: "Imbentaryo ng Asset (Asset Inventory)",
    vendors: "Panganib sa Vendor (TPRM)",
    dataAssets: "Mga Asset ng Datos at Impormasyon",
    reports: "Mga Ulat at Pagsusuri",
    cisoOnePager: "Executive 1-Pager ng CISO",
    maturityScorecard: "Scorecard ng Kapanahunan sa Pagsunod",
    threatIntel: "Sentro ng Katalinuhan sa Banta",
    brandGuard: "Sentro ng Depensa ng BrandGuard",
    skandaIntelligence: "Skanda Intelligence (AI)",
    settings: "Mga Setting ng Platform",
    usersRbac: "Mga Gumagamit at Gampanin (RBAC)",
    workflows: "Workflows ng Pag-apruba",
    integrations: "Mga Konektor at Integrasyon",
    auditTrail: "WORM Cryptographic Ledger",
    saasHub: "Sentro ng Subskripsyon ng SaaS",
    superAdmin: "Console ng Super Admin",
    translationAdmin: "Pamamahala ng Pagsasalin at Lokalisasyon"
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. DASHBOARD NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────

const dashboard_en = {
  title: "SKANDA Command Center",
  subtitle: "Real-time enterprise governance, continuous risk quantification, and multi-framework audit assurance.",
  metrics: {
    overallReadiness: "Overall Audit Readiness",
    activeRisks: "Active Identified Risks",
    criticalFindings: "Open Critical Findings",
    controlsImplemented: "Controls Implemented",
    evidenceHealth: "Evidence Freshness Health",
    vendorRiskScore: "Vendor Risk Exposure",
    cloudTelemetryDrift: "Zero Telemetry Drift"
  },
  sections: {
    postureOverview: "Enterprise Compliance Posture",
    frameworkProgress: "Framework Implementation Progress",
    urgentActions: "Immediate Action Items",
    telemetryStream: "Live Telemetry & Cloud Security Events",
    recentAudits: "Scheduled Audit Milestones"
  },
  actions: {
    launchAuditBinder: "Generate Audit Pack (ZIP)",
    runReadinessScan: "Run ISO Readiness Verifier",
    openCopilot: "Ask Skanda AI Copilot",
    viewTrustCenter: "View Customer Trust Center"
  }
};

const dashboard_ta = {
  title: "ஸ்கந்தா கட்டளை மையம்",
  subtitle: "நிகழ்நேர நிறுவன ஆளுகை, தொடர்ச்சியான இடர் மதிப்பீடு மற்றும் பல கட்டமைப்பு தணிக்கை உத்தரவாதம்.",
  metrics: {
    overallReadiness: "ஒட்டுமொத்த தணிக்கை தயார்நிலை",
    activeRisks: "செயலில் உள்ள இடர்கள்",
    criticalFindings: "திறந்த நிலையில் உள்ள முக்கியமான குறைபாடுகள்",
    controlsImplemented: "செயல்படுத்தப்பட்ட கட்டுப்பாடுகள்",
    evidenceHealth: "சான்றுகளின் புத்துணர்ச்சி நிலை",
    vendorRiskScore: "விற்பனையாளர் இடர் வெளிப்பாடு",
    cloudTelemetryDrift: "பூஜ்ஜிய டெலிமெட்ரி விலகல்"
  },
  sections: {
    postureOverview: "நிறுவன இணக்க நிலை",
    frameworkProgress: "கட்டமைப்பு செயல்படுத்தல் முன்னேற்றம்",
    urgentActions: "உடனடி நடவடிக்கை உருப்படிகள்",
    telemetryStream: "நேரடி கிளவுட் பாதுகாப்பு நிகழ்வுகள்",
    recentAudits: "திட்டமிடப்பட்ட தணிக்கை மைல்கற்கள்"
  },
  actions: {
    launchAuditBinder: "தணிக்கை தொகுப்பு உருவாக்கம் (ZIP)",
    runReadinessScan: "ISO தயார்நிலை சரிபார்ப்பை இயக்கு",
    openCopilot: "ஸ்கந்தா AI வழிகாட்டியை கேள்",
    viewTrustCenter: "வாடிக்கையாளர் நம்பிக்கை மையத்தைக் காண்க"
  }
};

const dashboard_hi = {
  title: "स्कंद कमांड सेंटर",
  subtitle: "वास्तविक समय उद्यम शासन, निरंतर जोखिम मात्राकरण और बहु-ढांचा ऑडिट आश्वासन।",
  metrics: {
    overallReadiness: "समग्र ऑडिट तत्परता",
    activeRisks: "सक्रिय पहचाने गए जोखिम",
    criticalFindings: "खुले गंभीर निष्कर्ष",
    controlsImplemented: "लागू किए गए नियंत्रण",
    evidenceHealth: "साक्ष्य ताजगी स्वास्थ्य",
    vendorRiskScore: "विक्रेता जोखिम जोखिम",
    cloudTelemetryDrift: "शून्य टेलीमेट्री विचलन"
  },
  sections: {
    postureOverview: "उद्यम अनुपालन स्थिति",
    frameworkProgress: "ढांचा कार्यान्वयन प्रगति",
    urgentActions: "तत्काल कार्रवाई योग्य मदें",
    telemetryStream: "लाइव टेलीमेट्री और क्लाउड सुरक्षा घटनाएं",
    recentAudits: "निर्धारित ऑडिट मील के पत्थर"
  },
  actions: {
    launchAuditBinder: "ऑडिट पैक उत्पन्न करें (ZIP)",
    runReadinessScan: "आईएसओ तत्परता सत्यापनकर्ता चलाएं",
    openCopilot: "स्कंद एआई कोपायलट से पूछें",
    viewTrustCenter: "ग्राहक विश्वास केंद्र देखें"
  }
};

const dashboard_zh = {
  title: "SKANDA 指挥中心",
  subtitle: "实时企业治理、持续风险量化与多框架审计鉴证。",
  metrics: {
    overallReadiness: "整体审计就绪度",
    activeRisks: "已识别的活跃风险",
    criticalFindings: "未闭环的重大发现",
    controlsImplemented: "已实施控制措施",
    evidenceHealth: "证据新鲜度健康状况",
    vendorRiskScore: "供应商风险敞口",
    cloudTelemetryDrift: "零遥测配置漂移"
  },
  sections: {
    postureOverview: "企业合规态势",
    frameworkProgress: "合规框架实施进度",
    urgentActions: "紧急行动项",
    telemetryStream: "实时云安全事件流",
    recentAudits: "已排期的审计里程碑"
  },
  actions: {
    launchAuditBinder: "生成审计资料包 (ZIP)",
    runReadinessScan: "运行 ISO 就绪度验证器",
    openCopilot: "咨询 Skanda AI 副驾驶",
    viewTrustCenter: "查看客户信任中心"
  }
};

const dashboard_ms = {
  title: "Pusat Perintah SKANDA",
  subtitle: "Tadbir urus perusahaan masa nyata, kuantifikasi risiko berterusan, dan jaminan audit pelbagai rangka kerja.",
  metrics: {
    overallReadiness: "Kesediaan Audit Keseluruhan",
    activeRisks: "Risiko Aktif Dikenal Pasti",
    criticalFindings: "Penemuan Kritikal Terbuka",
    controlsImplemented: "Kawalan Dilaksanakan",
    evidenceHealth: "Kesihatan Kesegaran Bukti",
    vendorRiskScore: "Pendedahan Risiko Vendor",
    cloudTelemetryDrift: "Sifar Hanyutan Telemetri"
  },
  sections: {
    postureOverview: "Postur Pematuhan Perusahaan",
    frameworkProgress: "Kemajuan Pelaksanaan Rangka Kerja",
    urgentActions: "Tindakan Segera",
    telemetryStream: "Acara Keselamatan Awan & Telemetri Langsung",
    recentAudits: "Pencapaian Audit Berjadual"
  },
  actions: {
    launchAuditBinder: "Jana Pek Audit (ZIP)",
    runReadinessScan: "Jalankan Pengesah Kesediaan ISO",
    openCopilot: "Tanya Skanda AI Copilot",
    viewTrustCenter: "Lihat Pusat Amanah Pelanggan"
  }
};

const dashboard_fil = {
  title: "SKANDA Sentro ng Utos",
  subtitle: "Real-time na pamamahala ng enterprise, patuloy na pagsusuri ng panganib, at katiyakan sa audit ng iba't ibang balangkas.",
  metrics: {
    overallReadiness: "Pangkalahatang Kahandaan sa Audit",
    activeRisks: "Mga Aktibong Panganib",
    criticalFindings: "Mga Bukas na Kritikal na Natuklasan",
    controlsImplemented: "Mga Naipatupad na Kontrol",
    evidenceHealth: "Kalusugan ng Ebidensya",
    vendorRiskScore: "Panganib sa Vendor",
    cloudTelemetryDrift: "Zero Telemetry Drift"
  },
  sections: {
    postureOverview: "Katayuan ng Pagsunod ng Enterprise",
    frameworkProgress: "Progreso ng Pagpapatupad ng Balangkas",
    urgentActions: "Mga Agarang Aksyon",
    telemetryStream: "Live Telemetry at Kaganapan sa Cloud Security",
    recentAudits: "Nakatakdang Milestone sa Audit"
  },
  actions: {
    launchAuditBinder: "Bumuo ng Audit Pack (ZIP)",
    runReadinessScan: "Patakbuhin ang Tagapatunay ng Kahandaan sa ISO",
    openCopilot: "Magtanong sa Skanda AI Copilot",
    viewTrustCenter: "Tingnan ang Sentro ng Tiwala ng Kliyente"
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. GOVERNANCE NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────

const governance_en = {
  title: "Enterprise Governance",
  subtitle: "Establish organizational scope, departmental accountability, regulatory obligations, and policy lifecycles.",
  scope: {
    title: "Organization & ISMS Scope",
    statementLabel: "Boundary & Scope Statement",
    interestedParties: "Stakeholders & Statutory Obligations",
    exclusions: "Justified Exclusions"
  },
  departments: {
    title: "Business Departments & Units",
    addDepartment: "Add Department",
    owner: "Department Owner",
    headcount: "Headcount",
    inScope: "In ISO Scope"
  },
  managementReview: {
    title: "Management Review (Clause 9.3)",
    scheduleMeeting: "Schedule Review Meeting",
    status: "Review Status",
    actionItems: "Decisions & Action Items"
  }
};

const governance_ta = {
  title: "நிறுவன ஆளுகை",
  subtitle: "நிறுவன எல்லை, துறை சார்ந்த பொறுப்புக்கூறல், ஒழுங்குமுறை கடமைகள் மற்றும் கொள்கை சுழற்சிகளை நிறுவுதல்.",
  scope: {
    title: "நிறுவனம் & ISMS எல்லை (Scope)",
    statementLabel: "எல்லை & நோக்க அறிக்கை",
    interestedParties: "பங்குதாரர்கள் & சட்டப்பூர்வ கடமைகள்",
    exclusions: "நியாயமான விலக்குகள்"
  },
  departments: {
    title: "வணிகத் துறைகள் & பிரிவுகள்",
    addDepartment: "துறையைச் சேர்",
    owner: "துறை உரிமையாளர்",
    headcount: "பணியாளர் எண்ணிக்கை",
    inScope: "ISO எல்லையில் உள்ளது"
  },
  managementReview: {
    title: "நிர்வாக மதிப்பாய்வு (விதி 9.3)",
    scheduleMeeting: "மதிப்பாய்வுக் கூட்டத்தை திட்டமிடு",
    status: "மதிப்பாய்வு நிலை",
    actionItems: "முடிவுகள் & நடவடிக்கை உருப்படிகள்"
  }
};

const governance_hi = {
  title: "उद्यम शासन",
  subtitle: "संगठनात्मक दायरा, विभागीय जवाबदेही, नियामक दायित्व और नीति जीवन चक्र स्थापित करें।",
  scope: {
    title: "संगठन और आईएसएमएस दायरा (Scope)",
    statementLabel: "सीमा और दायरा विवरण",
    interestedParties: "हितधारक और वैधानिक दायित्व",
    exclusions: "उचित बहिष्करण"
  },
  departments: {
    title: "व्यावसायिक विभाग और इकाइयां",
    addDepartment: "विभाग जोड़ें",
    owner: "विभागाध्यक्ष",
    headcount: "कर्मचारी संख्या",
    inScope: "आईएसओ दायरे में"
  },
  managementReview: {
    title: "प्रबंधन समीक्षा (खंड 9.3)",
    scheduleMeeting: "समीक्षा बैठक निर्धारित करें",
    status: "समीक्षा स्थिति",
    actionItems: "निर्णय और कार्य बिंदु"
  }
};

const governance_zh = {
  title: "企业治理",
  subtitle: "确立组织范围、部门职责、法定监管义务与政策生命周期。",
  scope: {
    title: "组织与 ISMS 范围",
    statementLabel: "边界与范围声明",
    interestedParties: "相关方与法定要求",
    exclusions: "合理的排除项说明"
  },
  departments: {
    title: "业务部门与单元",
    addDepartment: "添加部门",
    owner: "部门负责人",
    headcount: "编制人数",
    inScope: "纳入 ISO 范围"
  },
  managementReview: {
    title: "管理评审 (第 9.3 条款)",
    scheduleMeeting: "安排评审会议",
    status: "评审状态",
    actionItems: "决议与行动项"
  }
};

const governance_ms = {
  title: "Tadbir Urus Perusahaan",
  subtitle: "Menetapkan skop organisasi, akauntabiliti jabatan, kewajipan kawal selia, dan kitaran hayat dasar.",
  scope: {
    title: "Organisasi & Skop ISMS",
    statementLabel: "Pernyataan Sempadan & Skop",
    interestedParties: "Pihak Berkepentingan & Kewajipan Statutori",
    exclusions: "Pengecualian Wajar"
  },
  departments: {
    title: "Jabatan & Unit Perniagaan",
    addDepartment: "Tambah Jabatan",
    owner: "Ketua Jabatan",
    headcount: "Bilangan Pekerja",
    inScope: "Dalam Skop ISO"
  },
  managementReview: {
    title: "Kajian Pengurusan (Klausa 9.3)",
    scheduleMeeting: "Jadualkan Mesyuarat Kajian",
    status: "Status Kajian",
    actionItems: "Keputusan & Tindakan"
  }
};

const governance_fil = {
  title: "Pamamahala ng Enterprise",
  subtitle: "Itatag ang saklaw ng organisasyon, pananagutan ng kagawaran, mga obligasyon sa batas, at lifecycle ng patakaran.",
  scope: {
    title: "Organisasyon at Saklaw ng ISMS",
    statementLabel: "Pahayag ng Hangganan at Saklaw",
    interestedParties: "Mga Stakeholder at Statutory Obligations",
    exclusions: "Makatarungang Pagtanggi"
  },
  departments: {
    title: "Mga Kagawaran at Yunit ng Negosyo",
    addDepartment: "Magdagdag ng Kagawaran",
    owner: "May-ari ng Kagawaran",
    headcount: "Bilang ng Empleyado",
    inScope: "Nasa Saklaw ng ISO"
  },
  managementReview: {
    title: "Pagsusuri ng Pamamahala (Klausula 9.3)",
    scheduleMeeting: "Magtakda ng Pulong sa Pagsusuri",
    status: "Katayuan ng Pagsusuri",
    actionItems: "Mga Desisyon at Gawain"
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 5. RISK NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────

const risk_en = {
  title: "Enterprise Risk Management",
  subtitle: "Quantify, score, and remediate cybersecurity, operational, and AI compliance risks across all business assets.",
  register: {
    title: "Risk Register",
    riskId: "Risk ID",
    threat: "Identified Threat / Vulnerability",
    asset: "Affected Asset",
    inherentRisk: "Inherent Risk Score",
    residualRisk: "Residual Risk Score",
    treatment: "Treatment Strategy",
    treatmentPlan: "Risk Treatment Plan (RTP)",
    owner: "Risk Owner"
  },
  heatmap: {
    title: "5x5 Risk Matrix & Heatmap",
    likelihood: "Likelihood (1-5)",
    impact: "Impact / Severity (1-5)",
    criticalZone: "High & Critical Risk Threshold"
  },
  simulator: {
    title: "Risk Treatment Simulator",
    simulate: "Simulate Compensating Controls",
    projectedReduction: "Projected Risk Reduction"
  }
};

const risk_ta = {
  title: "நிறுவன இடர் மேலாண்மை",
  subtitle: "அனைத்து வணிக சொத்துகளிலும் சைபர் பாதுகாப்பு, செயல்பாட்டு மற்றும் AI இணக்க இடர்களை அளவிடுதல், மதிப்பிடுதல் மற்றும் தீர்த்தல்.",
  register: {
    title: "இடர் பதிவேடு (Risk Register)",
    riskId: "இடர் எண் (Risk ID)",
    threat: "கண்டறியப்பட்ட அச்சுறுத்தல் / பாதிப்பு",
    asset: "பாதிக்கப்பட்ட சொத்து",
    inherentRisk: "உள்ளார்ந்த இடர் மதிப்பெண்",
    residualRisk: "எஞ்சிய இடர் மதிப்பெண்",
    treatment: "சிகிச்சை உத்தி",
    treatmentPlan: "இடர் சிகிச்சைத் திட்டம் (RTP)",
    owner: "இடர் உரிமையாளர்"
  },
  heatmap: {
    title: "5x5 இடர் மேட்ரிக்ஸ் & வெப்ப வரைபடம்",
    likelihood: "நிகழ்தகவு (1-5)",
    impact: "தாக்கம் / தீவிரம் (1-5)",
    criticalZone: "உயர் & தீவிர இடர் வரம்பு"
  },
  simulator: {
    title: "இடர் சிகிச்சை உருவகப்படுத்துதல்",
    simulate: "ஈடுசெய்யும் கட்டுப்பாடுகளை உருவகப்படுத்து",
    projectedReduction: "எதிர்பார்க்கப்படும் இடர் குறைப்பு"
  }
};

const risk_hi = {
  title: "उद्यम जोखिम प्रबंधन",
  subtitle: "सभी व्यावसायिक संपत्तियों में साइबर सुरक्षा, परिचालन और एआई अनुपालन जोखिमों को मापें, स्कोर करें और उनका समाधान करें।",
  register: {
    title: "जोखिम रजिस्टर (Risk Register)",
    riskId: "जोखिम आईडी",
    threat: "पहचाना गया खतरा / भेद्यता",
    asset: "प्रभावित संपत्ति",
    inherentRisk: "अंतर्निहित जोखिम स्कोर",
    residualRisk: "अवशिष्ट जोखिम स्कोर",
    treatment: "उपचार रणनीति",
    treatmentPlan: "जोखिम उपचार योजना (RTP)",
    owner: "जोखिम स्वामी"
  },
  heatmap: {
    title: "5x5 जोखिम मैट्रिक्स और हीटमैप",
    likelihood: "संभावना (1-5)",
    impact: "प्रभाव / गंभीरता (1-5)",
    criticalZone: "उच्च और गंभीर जोखिम सीमा"
  },
  simulator: {
    title: "जोखिम उपचार सिम्युलेटर",
    simulate: "प्रतिपूरक नियंत्रणों का अनुकरण करें",
    projectedReduction: "अनुमानित जोखिम में कमी"
  }
};

const risk_zh = {
  title: "企业风险管理",
  subtitle: "对跨业务资产的网络安全、运营及人工智能合规风险进行量化、评分与处置。",
  register: {
    title: "风险登记册 (Risk Register)",
    riskId: "风险编号 (Risk ID)",
    threat: "识别出的威胁与脆弱性",
    asset: "受影响资产",
    inherentRisk: "固有风险评分",
    residualRisk: "残余风险评分",
    treatment: "处置策略",
    treatmentPlan: "风险处置计划 (RTP)",
    owner: "风险责任人"
  },
  heatmap: {
    title: "5x5 风险矩阵与热力图",
    likelihood: "发生可能性 (1-5)",
    impact: "影响严重程度 (1-5)",
    criticalZone: "高危与严重风险阈值"
  },
  simulator: {
    title: "风险处置模拟器",
    simulate: "模拟补偿性控制措施",
    projectedReduction: "预计风险下降幅度"
  }
};

const risk_ms = {
  title: "Pengurusan Risiko Perusahaan",
  subtitle: "Mengukur, menjaring, dan memulihkan risiko keselamatan siber, operasi, dan pematuhan AI merentasi semua aset perniagaan.",
  register: {
    title: "Daftar Risiko (Risk Register)",
    riskId: "ID Risiko",
    threat: "Ancaman / Kerentanan Dikenal Pasti",
    asset: "Aset Terjejas",
    inherentRisk: "Skor Risiko Inheren",
    residualRisk: "Skor Risiko Baki",
    treatment: "Strategi Rawatan",
    treatmentPlan: "Pelan Rawatan Risiko (RTP)",
    owner: "Pemilik Risiko"
  },
  heatmap: {
    title: "Matriks & Peta Haba Risiko 5x5",
    likelihood: "Kebarangkalian (1-5)",
    impact: "Impak / Keparahan (1-5)",
    criticalZone: "Ambang Risiko Tinggi & Kritikal"
  },
  simulator: {
    title: "Simulator Rawatan Risiko",
    simulate: "Simulasi Kawalan Pampasan",
    projectedReduction: "Unjuran Pengurangan Risiko"
  }
};

const risk_fil = {
  title: "Pamamahala ng Panganib sa Enterprise",
  subtitle: "Suriin, bigyan ng puntos, at lunasan ang mga panganib sa cybersecurity, operasyon, at pagsunod sa AI.",
  register: {
    title: "Rehistro ng Panganib (Risk Register)",
    riskId: "ID ng Panganib",
    threat: "Natukoy na Banta o Kahinaan",
    asset: "Apektadong Asset",
    inherentRisk: "Inherent Risk Score",
    residualRisk: "Residual Risk Score",
    treatment: "Estratehiya sa Paggamot",
    treatmentPlan: "Plano sa Paggamot ng Panganib (RTP)",
    owner: "May-ari ng Panganib"
  },
  heatmap: {
    title: "5x5 Risk Matrix at Heatmap",
    likelihood: "Posibilidad (1-5)",
    impact: "Epekto / Lala (1-5)",
    criticalZone: "Mataas at Kritikal na Antas"
  },
  simulator: {
    title: "Simulator sa Paggamot ng Panganib",
    simulate: "Gayahin ang mga Compensating Control",
    projectedReduction: "Inaasahang Pagbawas sa Panganib"
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 6. COMPLIANCE NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────

const compliance_en = {
  title: "Compliance Management & Frameworks",
  subtitle: "Continuously map, enforce, and substantiate compliance with ISO, MAS TRM, DPDP, and NIST baselines.",
  soa: {
    title: "Statement of Applicability (SoA)",
    controlId: "Control ID",
    controlName: "Control Name",
    status: "Applicability Status",
    justification: "Legal & Technical Justification",
    evidenceLinked: "Linked Evidence Artifacts",
    lockBaseline: "Lock SoA Cryptographic Baseline"
  },
  frameworks: {
    iso27001: "ISO/IEC 27001:2022 (ISMS)",
    iso42001: "ISO/IEC 42001:2023 (AIMS)",
    iso27701: "ISO/IEC 27701:2019 (PIMS)",
    masTrm: "MAS Technology Risk Management (2021)",
    dpdp: "Digital Personal Data Protection Act, 2023",
    activeFrameworks: "Active Subscribed Frameworks",
    complianceRate: "Maturity & Implementation Rate"
  }
};

const compliance_ta = {
  title: "இணக்க மேலாண்மை & கட்டமைப்புகள்",
  subtitle: "ISO, MAS TRM, DPDP மற்றும் NIST அடிப்படைகளுடன் இணக்கத்தை தொடர்ந்து வரைபடம் வரைதல் மற்றும் உறுதிப்படுத்துதல்.",
  soa: {
    title: "பயன்பாட்டு அறிக்கை (Statement of Applicability - SoA)",
    controlId: "கட்டுப்பாட்டு எண் (Control ID)",
    controlName: "கட்டுப்பாட்டு பெயர்",
    status: "பயன்பாட்டு நிலை",
    justification: "சட்ட மற்றும் தொழில்நுட்ப நியாயம்",
    evidenceLinked: "இணைக்கப்பட்ட சான்றுகள்",
    lockBaseline: "SoA குறியாக்க அடிப்படையை பூட்டு"
  },
  frameworks: {
    iso27001: "ISO/IEC 27001:2022 (ISMS)",
    iso42001: "ISO/IEC 42001:2023 (AIMS)",
    iso27701: "ISO/IEC 27701:2019 (PIMS)",
    masTrm: "MAS தொழில்நுட்ப இடர் மேலாண்மை (2021)",
    dpdp: "டிஜிட்டல் தனிநபர் தரவு பாதுகாப்புச் சட்டம், 2023",
    activeFrameworks: "செயலில் உள்ள கட்டமைப்புகள்",
    complianceRate: "இணக்க முதிர்வு விகிதம்"
  }
};

const compliance_hi = {
  title: "अनुपालन प्रबंधन और रूपरेखा",
  subtitle: "आईएसओ, एमएएस टीआरएम, डीपीडीपी और एनआईएसटी बेसलाइन के अनुपालन को लगातार मैप और प्रमाणित करें।",
  soa: {
    title: "प्रयोज्यता का विवरण (Statement of Applicability - SoA)",
    controlId: "नियंत्रण आईडी",
    controlName: "नियंत्रण का नाम",
    status: "प्रयोज्यता स्थिति",
    justification: "कानूनी और तकनीकी औचित्य",
    evidenceLinked: "संबद्ध साक्ष्य कलाकृतियां",
    lockBaseline: "SoA क्रिप्टोग्राफ़िक बेसलाइन लॉक करें"
  },
  frameworks: {
    iso27001: "ISO/IEC 27001:2022 (ISMS)",
    iso42001: "ISO/IEC 42001:2023 (AIMS)",
    iso27701: "ISO/IEC 27701:2019 (PIMS)",
    masTrm: "MAS प्रौद्योगिकी जोखिम प्रबंधन (2021)",
    dpdp: "डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023",
    activeFrameworks: "सक्रिय रूपरेखाएं",
    complianceRate: "परिपक्वता दर"
  }
};

const compliance_zh = {
  title: "合规管理与标准框架",
  subtitle: "持续映射、执行并证实对 ISO、MAS TRM、DPDP 和 NIST 基线的合规性。",
  soa: {
    title: "适用性声明 (Statement of Applicability - SoA)",
    controlId: "控制措施编号 (Control ID)",
    controlName: "控制措施名称",
    status: "适用性状态",
    justification: "法律与技术合规理由",
    evidenceLinked: "关联的审计证据链",
    lockBaseline: "锁定 SoA 加密基线"
  },
  frameworks: {
    iso27001: "ISO/IEC 27001:2022 (ISMS)",
    iso42001: "ISO/IEC 42001:2023 (AIMS)",
    iso27701: "ISO/IEC 27701:2019 (PIMS)",
    masTrm: "MAS 技术风险管理指南 (2021)",
    dpdp: "数字个人数据保护法，2023",
    activeFrameworks: "已启用的合规框架",
    complianceRate: "合规落地成熟度"
  }
};

const compliance_ms = {
  title: "Pengurusan Pematuhan & Rangka Kerja",
  subtitle: "Memeta, melaksana, dan membuktikan pematuhan secara berterusan dengan garis dasar ISO, MAS TRM, DPDP, dan NIST.",
  soa: {
    title: "Penyata Kebolehlaksanaan (SoA)",
    controlId: "ID Kawalan",
    controlName: "Nama Kawalan",
    status: "Status Kebolehlaksanaan",
    justification: "Justifikasi Undang-undang & Teknikal",
    evidenceLinked: "Artifak Bukti Terpaut",
    lockBaseline: "Kunci Garis Dasar Kriptografi SoA"
  },
  frameworks: {
    iso27001: "ISO/IEC 27001:2022 (ISMS)",
    iso42001: "ISO/IEC 42001:2023 (AIMS)",
    iso27701: "ISO/IEC 27701:2019 (PIMS)",
    masTrm: "Pengurusan Risiko Teknologi MAS (2021)",
    dpdp: "Akta Perlindungan Data Peribadi Digital, 2023",
    activeFrameworks: "Rangka Kerja Aktif",
    complianceRate: "Kadar Kematangan Pematuhan"
  }
};

const compliance_fil = {
  title: "Pamamahala sa Pagsunod at mga Balangkas",
  subtitle: "Patuloy na i-map at patunayan ang pagsunod sa ISO, MAS TRM, DPDP, at mga baseline ng NIST.",
  soa: {
    title: "Pahayag ng Kakayahang Magamit (SoA)",
    controlId: "ID ng Kontrol",
    controlName: "Pangalan ng Kontrol",
    status: "Katayuan ng Kakayahang Magamit",
    justification: "Legal at Teknikal na Katwiran",
    evidenceLinked: "Naka-link na Ebidensya",
    lockBaseline: "I-lock ang Baseline ng SoA"
  },
  frameworks: {
    iso27001: "ISO/IEC 27001:2022 (ISMS)",
    iso42001: "ISO/IEC 42001:2023 (AIMS)",
    iso27701: "ISO/IEC 27701:2019 (PIMS)",
    masTrm: "Pamamahala ng Panganib sa Teknolohiya ng MAS (2021)",
    dpdp: "Batas sa Proteksyon ng Digital na Personal na Datos, 2023",
    activeFrameworks: "Mga Aktibong Balangkas",
    complianceRate: "Antas ng Kapanahunan sa Pagsunod"
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 7. AUDIT NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────

const audit_en = {
  title: "Audit & Assurance",
  subtitle: "Independent internal audit campaigns, auditor clean room, statistical sampling, and CAPA remediation.",
  internalAudit: {
    title: "Internal Audit Program",
    planName: "Audit Engagement Plan",
    leadAuditor: "Lead Auditor",
    schedule: "Audit Scope & Dates",
    samplingSize: "ISO 19011 Statistical Sampling Size"
  },
  capa: {
    title: "Corrective and Preventive Action (CAPA)",
    findingId: "Finding ID",
    clause: "Standard Clause / Control",
    nonConformity: "Non-Conformity Type (Major/Minor/OFI)",
    rootCause: "Root Cause Analysis (5-Whys)",
    remediationAction: "Remediation Action Plan",
    verification: "Auditor Sign-off & Verification"
  },
  cleanRoom: {
    title: "Auditor Clean Room",
    subtitle: "Secure, isolated access portal for external certification bodies and accreditation auditors."
  }
};

const audit_ta = {
  title: "தணிக்கை & உத்தரவாதம்",
  subtitle: "சுயாதீன உள் தணிக்கைத் திட்டங்கள், தூய அறை (Clean Room), புள்ளியியல் மாதிரி மற்றும் CAPA சரிசெய்தல்.",
  internalAudit: {
    title: "உள் தணிக்கைத் திட்டம் (Internal Audit)",
    planName: "தணிக்கைத் திட்ட அறிக்கை",
    leadAuditor: "தலைமைத் தணிக்கையாளர்",
    schedule: "தணிக்கை எல்லை & தேதிகள்",
    samplingSize: "ISO 19011 மாதிரி அளவு"
  },
  capa: {
    title: "திருத்த மற்றும் தடுப்பு நடவடிக்கை (CAPA)",
    findingId: "கண்டுபிடிப்பு எண் (Finding ID)",
    clause: "நிலையான விதி / கட்டுப்பாடு",
    nonConformity: "இணக்கமின்மை வகை (Major/Minor/OFI)",
    rootCause: "மூலக் காரண பகுப்பாய்வு (5-Whys)",
    remediationAction: "சரிசெய்தல் செயல் திட்டம்",
    verification: "தணிக்கையாளர் சரிபார்ப்பு & கையொப்பம்"
  },
  cleanRoom: {
    title: "தணிக்கையாளர் தூய அறை (Auditor Clean Room)",
    subtitle: "வெளிப்புற சான்றிதழ் அமைப்புகளுக்கான பாதுகாப்பான, தனிமைப்படுத்தப்பட்ட அணுகல் போர்டல்."
  }
};

const audit_hi = {
  title: "ऑडिट और आश्वासन",
  subtitle: "स्वतंत्र आंतरिक ऑडिट कार्यक्रम, ऑडिटर क्लीन रूम, सांख्यिकीय नमूनाकरण और सीएपीए (CAPA) निवारण।",
  internalAudit: {
    title: "आंतरिक ऑडिट कार्यक्रम",
    planName: "ऑडिट सहभागिता योजना",
    leadAuditor: "प्रमुख ऑडिटर",
    schedule: "ऑडिट दायरा और तिथियां",
    samplingSize: "ISO 19011 सांख्यिकीय नमूना आकार"
  },
  capa: {
    title: "सुधारात्मक और निवारक कार्रवाई (CAPA)",
    findingId: "निष्कर्ष आईडी",
    clause: "मानक खंड / नियंत्रण",
    nonConformity: "गैर-अनुरूपता प्रकार (Major/Minor/OFI)",
    rootCause: "मूल कारण विश्लेषण (5-Whys)",
    remediationAction: "निवारण कार्य योजना",
    verification: "ऑडिटर हस्ताक्षर और सत्यापन"
  },
  cleanRoom: {
    title: "ऑडिटर क्लीन रूम (Auditor Clean Room)",
    subtitle: "बाहरी प्रमाणन निकायों के लिए सुरक्षित और पृथक पहुंच पोर्टल।"
  }
};

const audit_zh = {
  title: "审计与鉴证",
  subtitle: "独立的内部审计计划、审计员洁净室、统计抽样以及 CAPA 整改措施。",
  internalAudit: {
    title: "内部审计计划 (Internal Audit)",
    planName: "审计项目计划书",
    leadAuditor: "主任审计员",
    schedule: "审计范围与排期",
    samplingSize: "ISO 19011 统计抽样样本量"
  },
  capa: {
    title: "纠正与预防措施 (CAPA)",
    findingId: "发现项编号 (Finding ID)",
    clause: "标准条款与控制措施",
    nonConformity: "不符合项类型 (重大/轻微/改进机会)",
    rootCause: "根因分析 (5-Whys)",
    remediationAction: "整改纠正措施计划",
    verification: "审计员签批与验证闭环"
  },
  cleanRoom: {
    title: "审计员洁净室 (Auditor Clean Room)",
    subtitle: "专为外部认证机构和主审员打造的安全独立查账门户。"
  }
};

const audit_ms = {
  title: "Audit & Jaminan",
  subtitle: "Kempen audit dalaman bebas, bilik bersih juruaudit, pensampelan statistik, dan pemulihan CAPA.",
  internalAudit: {
    title: "Program Audit Dalaman",
    planName: "Pelan Penglibatan Audit",
    leadAuditor: "Ketua Juruaudit",
    schedule: "Skop & Tarikh Audit",
    samplingSize: "Saiz Pensampelan Statistik ISO 19011"
  },
  capa: {
    title: "Tindakan Pembetulan & Pencegahan (CAPA)",
    findingId: "ID Penemuan",
    clause: "Klausa Piawai / Kawalan",
    nonConformity: "Jenis Ketidakpatuhan (Major/Minor/OFI)",
    rootCause: "Analisis Punca Utama (5-Whys)",
    remediationAction: "Pelan Tindakan Pemulihan",
    verification: "Pengesahan & Tandatangan Juruaudit"
  },
  cleanRoom: {
    title: "Bilik Bersih Juruaudit (Clean Room)",
    subtitle: "Portal akses selamat dan terpencil untuk badan pensijilan luaran."
  }
};

const audit_fil = {
  title: "Audit at Pagtitiyak",
  subtitle: "Malayang internal audit, malinis na silid ng auditor, statistical sampling, at remediation ng CAPA.",
  internalAudit: {
    title: "Programa ng Panloob na Audit",
    planName: "Plano ng Audit",
    leadAuditor: "Punong Auditor",
    schedule: "Saklaw at Petsa ng Audit",
    samplingSize: "Laki ng Sample ayon sa ISO 19011"
  },
  capa: {
    title: "Pagwawasto at Pag-iwas na Aksyon (CAPA)",
    findingId: "ID ng Natuklasan",
    clause: "Klausula ng Pamantayan / Kontrol",
    nonConformity: "Uri ng Hindi Pagsunod (Major/Minor/OFI)",
    rootCause: "Pagsusuri ng Root Cause (5-Whys)",
    remediationAction: "Plano ng Aksyon sa Pagwawasto",
    verification: "Paglagda at Pagpapatunay ng Auditor"
  },
  cleanRoom: {
    title: "Malinis na Silid ng Auditor (Clean Room)",
    subtitle: "Ligtas at hiwalay na portal para sa mga panlabas na certification body."
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 8. POLICIES NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────

const policies_en = {
  title: "Policies & Standard Operating Procedures",
  generateWithAi: "Generate Policy with AI",
  lifecycle: "Policy Approval Lifecycle",
  signoff: "Employee Digital Signature & MoU",
  table: {
    policyName: "Policy Title & Code",
    version: "Version",
    owner: "Policy Owner",
    approvedDate: "Approved Date",
    reviewPeriod: "Review Period (Annual)",
    complianceFramework: "Framework Alignment"
  },
  status: {
    draft: "Draft",
    inReview: "In Review",
    approved: "Approved",
    published: "Published & Enforced",
    deprecated: "Archived"
  }
};

const policies_ta = {
  title: "கொள்கைகள் & நிலையான செயல்பாட்டு நடைமுறைகள் (SOPs)",
  generateWithAi: "AI மூலம் கொள்கையை உருவாக்கு",
  lifecycle: "கொள்கை ஒப்புதல் சுழற்சி",
  signoff: "பணியாளர் டிஜிட்டல் கையொப்பம் & MoU",
  table: {
    policyName: "கொள்கை தலைப்பு & குறியீடு",
    version: "பதிப்பு",
    owner: "கொள்கை உரிமையாளர்",
    approvedDate: "அங்கீகரிக்கப்பட்ட தேதி",
    reviewPeriod: "மதிப்பாய்வு காலம் (வருடாந்திரம்)",
    complianceFramework: "கட்டமைப்பு சீரமைப்பு"
  },
  status: {
    draft: "வரைவு",
    inReview: "மதிப்பாய்வில்",
    approved: "அங்கீகரிக்கப்பட்டது",
    published: "வெளியிடப்பட்டது & நடைமுறையில் உள்ளது",
    deprecated: "காப்பகப்படுத்தப்பட்டது"
  }
};

const policies_hi = {
  title: "नीतियां और मानक संचालन प्रक्रियाएं (SOPs)",
  generateWithAi: "एआई के साथ नीति उत्पन्न करें",
  lifecycle: "नीति अनुमोदन जीवन चक्र",
  signoff: "कर्मचारी डिजिटल हस्ताक्षर और समझौता ज्ञापन (MoU)",
  table: {
    policyName: "नीति शीर्षक और कोड",
    version: "संस्करण",
    owner: "नीति स्वामी",
    approvedDate: "अनुमोदन तिथि",
    reviewPeriod: "समीक्षा अवधि (वार्षिक)",
    complianceFramework: "ढांचा संरेखण"
  },
  status: {
    draft: "प्रारूप",
    inReview: "समीक्षाधीन",
    approved: "स्वीकृत",
    published: "प्रकाशित और लागू",
    deprecated: "संग्रहीत"
  }
};

const policies_zh = {
  title: "信息安全方针与标准作业程序 (SOPs)",
  generateWithAi: "使用 AI 自动生成方针政策",
  lifecycle: "政策评审与签批生命周期",
  signoff: "员工电子签名与合规承诺书 (MoU)",
  table: {
    policyName: "方针名称与编号",
    version: "版本号",
    owner: "方针负责人",
    approvedDate: "签批生效日期",
    reviewPeriod: "评审周期 (每年)",
    complianceFramework: "对齐标准框架"
  },
  status: {
    draft: "草稿",
    inReview: "送审中",
    approved: "已获批准",
    published: "正式发布并执行",
    deprecated: "已归档废止"
  }
};

const policies_ms = {
  title: "Dasar & Prosedur Operasi Standard (SOP)",
  generateWithAi: "Jana Dasar Menggunakan AI",
  lifecycle: "Kitaran Hayat Kelulusan Dasar",
  signoff: "Tandatangan Digital Pekerja & MoU",
  table: {
    policyName: "Tajuk Dasar & Kod",
    version: "Versi",
    owner: "Pemilik Dasar",
    approvedDate: "Tarikh Diluluskan",
    reviewPeriod: "Tempoh Semakan (Tahunan)",
    complianceFramework: "Penjajaran Rangka Kerja"
  },
  status: {
    draft: "Draf",
    inReview: "Dalam Semakan",
    approved: "Diluluskan",
    published: "Diterbitkan & Dikuatkuasakan",
    deprecated: "Diarkibkan"
  }
};

const policies_fil = {
  title: "Mga Patakaran at Karaniwang Pamamaraan sa Pagpapatakbo (SOPs)",
  generateWithAi: "Bumuo ng Patakaran gamit ang AI",
  lifecycle: "Lifecycle ng Pag-apruba ng Patakaran",
  signoff: "Digital na Lagda ng Empleyado at MoU",
  table: {
    policyName: "Pamagat ng Patakaran at Kodigo",
    version: "Bersyon",
    owner: "May-ari ng Patakaran",
    approvedDate: "Petsa ng Pag-apruba",
    reviewPeriod: "Panahon ng Pagsusuri (Taunan)",
    complianceFramework: "Pagkakatugma sa Balangkas"
  },
  status: {
    draft: "Burador",
    inReview: "Sinusuri",
    approved: "Naaprubahan",
    published: "Nai-publish at Ipinatupad",
    deprecated: "Naka-archive"
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 9. EVIDENCE NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────

const evidence_en = {
  title: "Evidence Centre & Vault",
  uploadEvidence: "Upload Verifiable Evidence",
  cryptoSeal: "SHA-256 Cryptographic Timestamp Seal",
  freshness: "Evidence Freshness Lifecycle",
  table: {
    evidenceId: "Evidence ID",
    title: "Artefact Description",
    controlMapping: "Mapped Controls",
    source: "Collection Method (Automated / Manual)",
    verifiedBy: "Verified By Lead Auditor",
    status: "Verification Status",
    sha256: "SHA-256 Digest"
  }
};

const evidence_ta = {
  title: "சான்று மையம் & பெட்டகம் (Vault)",
  uploadEvidence: "சரிபார்க்கக்கூடிய சான்றைப் பதிவேற்று",
  cryptoSeal: "SHA-256 குறியாக்க நேர முத்திரை முத்திரை",
  freshness: "சான்றின் புத்துணர்ச்சி சுழற்சி",
  table: {
    evidenceId: "சான்று எண் (Evidence ID)",
    title: "சான்று விளக்கம்",
    controlMapping: "பொருந்திய கட்டுப்பாடுகள்",
    source: "சேகரிப்பு முறை (தானியங்கி / கையேடு)",
    verifiedBy: "சரிபார்த்த தணிக்கையாளர்",
    status: "சரிபார்ப்பு நிலை",
    sha256: "SHA-256 முத்திரை"
  }
};

const evidence_hi = {
  title: "साक्ष्य केंद्र और तिजोरी (Vault)",
  uploadEvidence: "सत्यापन योग्य साक्ष्य अपलोड करें",
  cryptoSeal: "SHA-256 क्रिप्टोग्राफ़िक टाइमस्टैम्प सील",
  freshness: "साक्ष्य ताजगी जीवन चक्र",
  table: {
    evidenceId: "साक्ष्य आईडी",
    title: "साक्ष्य विवरण",
    controlMapping: "मैप किए गए नियंत्रण",
    source: "संग्रह विधि (स्वचालित / मैनुअल)",
    verifiedBy: "सत्यापितकर्ता लीड ऑडिटर",
    status: "सत्यापन स्थिति",
    sha256: "SHA-256 डाइजेस्ट"
  }
};

const evidence_zh = {
  title: "合规证据中心与加密保管库",
  uploadEvidence: "上传可验证的合规证据",
  cryptoSeal: "SHA-256 密码学时间戳防篡改数字印章",
  freshness: "证据有效周期与新鲜度监管",
  table: {
    evidenceId: "证据编号 (Evidence ID)",
    title: "证据材料描述",
    controlMapping: "关联的合规控制措施",
    source: "采集来源 (自动云遥测 / 人工上传)",
    verifiedBy: "主任审计员核验确认",
    status: "核验状态",
    sha256: "SHA-256 摘要哈希值"
  }
};

const evidence_ms = {
  title: "Pusat Bukti & Kebal (Vault)",
  uploadEvidence: "Muat Naik Bukti Boleh Disahkan",
  cryptoSeal: "Meterai Cap Masa Kriptografi SHA-256",
  freshness: "Kitaran Hayat Kesegaran Bukti",
  table: {
    evidenceId: "ID Bukti",
    title: "Penerangan Artifak",
    controlMapping: "Kawalan Dipetakan",
    source: "Kaedah Pengumpulan (Automatik / Manual)",
    verifiedBy: "Disahkan Oleh Ketua Juruaudit",
    status: "Status Pengesahan",
    sha256: "Capaian SHA-256"
  }
};

const evidence_fil = {
  title: "Sentro ng Ebidensya at Vault",
  uploadEvidence: "Mag-upload ng Mapapatunayang Ebidensya",
  cryptoSeal: "Tatak ng SHA-256 Cryptographic Timestamp",
  freshness: "Lifecycle ng Kasariwaan ng Ebidensya",
  table: {
    evidenceId: "ID ng Ebidensya",
    title: "Paglalarawan ng Ebidensya",
    controlMapping: "Mga Naka-map na Kontrol",
    source: "Paraan ng Pagkolekta (Awtomatiko / Manwal)",
    verifiedBy: "Napatunayan ng Punong Auditor",
    status: "Katayuan ng Pagpapatunay",
    sha256: "SHA-256 Digest"
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 10. ASSETS NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────

const assets_en = {
  title: "Asset & Information Inventory",
  assetName: "Asset Name & Asset ID",
  classification: "Data Classification (Confidential / Restricted / Public)",
  cia: "CIA Triad Impact Rating",
  table: {
    assetId: "Asset ID",
    name: "Asset Title",
    type: "Asset Type (Hardware / Software / Cloud / Data)",
    owner: "Asset Custodian",
    confidentiality: "Confidentiality (C)",
    integrity: "Integrity (I)",
    availability: "Availability (A)",
    backupStatus: "Backup & Redundancy Posture"
  }
};

const assets_ta = {
  title: "சொத்து மற்றும் தகவல் பட்டியல் (Asset Inventory)",
  assetName: "சொத்து பெயர் மற்றும் எண்",
  classification: "தரவு வகைப்பாடு (ரகசியம் / கட்டுப்படுத்தப்பட்டது / பொது)",
  cia: "CIA முக்கூட்டு தாக்க மதிப்பீடு",
  table: {
    assetId: "சொத்து எண் (Asset ID)",
    name: "சொத்து தலைப்பு",
    type: "சொத்து வகை (வன்பொருள் / மென்பொருள் / கிளவுட் / தரவு)",
    owner: "சொத்து பராமரிப்பாளர்",
    confidentiality: "ரகசியத்தன்மை (C)",
    integrity: "ஒருமைப்பாடு (I)",
    availability: "கிடைக்கும் தன்மை (A)",
    backupStatus: "காப்புப்பிரதி நிலை"
  }
};

const assets_hi = {
  title: "संपत्ति और सूचना सूची (Asset Inventory)",
  assetName: "संपत्ति का नाम और आईडी",
  classification: "डेटा वर्गीकरण (गोपनीय / प्रतिबंधित / सार्वजनिक)",
  cia: "सीआईए ट्राइएड्स प्रभाव रेटिंग",
  table: {
    assetId: "संपत्ति आईडी",
    name: "संपत्ति का शीर्षक",
    type: "संपत्ति प्रकार (हार्डवेयर / सॉफ्टवेयर / क्लाउड / डेटा)",
    owner: "संपत्ति संरक्षक",
    confidentiality: "गोपनीयता (C)",
    integrity: "अखंडता (I)",
    availability: "उपलब्धता (A)",
    backupStatus: "बैकअप और अतिरेक स्थिति"
  }
};

const assets_zh = {
  title: "资产与信息清单管理",
  assetName: "资产名称与唯一编号",
  classification: "数据安全定级 (机密 / 受限 / 内部 / 公开)",
  cia: "CIA 三要素影响度评级",
  table: {
    assetId: "资产编号 (Asset ID)",
    name: "资产名称",
    type: "资产类别 (硬件 / 软件 / 云基础设施 / 数据资产)",
    owner: "资产归属责任人",
    confidentiality: "机密性 (C)",
    integrity: "完整性 (I)",
    availability: "可用性 (A)",
    backupStatus: "备份与容灾就绪度"
  }
};

const assets_ms = {
  title: "Inventori Aset & Maklumat",
  assetName: "Nama Aset & ID Aset",
  classification: "Klasifikasi Data (Sulit / Terhad / Awam)",
  cia: "Penilaian Impak Triad CIA",
  table: {
    assetId: "ID Aset",
    name: "Tajuk Aset",
    type: "Jenis Aset (Perkakasan / Perisian / Awan / Data)",
    owner: "Penjaga Aset",
    confidentiality: "Kerahsiaan (C)",
    integrity: "Integriti (I)",
    availability: "Ketersediaan (A)",
    backupStatus: "Postur Sandaran & Lebihan"
  }
};

const assets_fil = {
  title: "Imbentaryo ng Asset at Impormasyon",
  assetName: "Pangalan at ID ng Asset",
  classification: "Klasipikasyon ng Datos (Kumpidensyal / Limitado / Publiko)",
  cia: "Antas ng Epekto sa CIA Triad",
  table: {
    assetId: "ID ng Asset",
    name: "Pamagat ng Asset",
    type: "Uri ng Asset (Hardware / Software / Cloud / Datos)",
    owner: "Tagapangalaga ng Asset",
    confidentiality: "Pagiging Kumpidensyal (C)",
    integrity: "Integridad (I)",
    availability: "Pagkakaroon (A)",
    backupStatus: "Katayuan ng Backup"
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 11. VENDORS NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────

const vendors_en = {
  title: "Third-Party Risk Management (TPRM)",
  vendorName: "Vendor / Supplier Name",
  tier: "Criticality Tier",
  soc2Status: "SOC 2 / ISO 27001 Certification Status",
  table: {
    vendorId: "Vendor ID",
    name: "Organization / Provider",
    services: "Services Provided",
    tier: "Risk Tier (Tier 1 - Critical to Tier 4 - Low)",
    soc2: "SOC 2 Type II",
    iso27001: "ISO 27001 Certified",
    nextReviewDate: "Next Security Audit Due",
    dpaSigned: "Data Protection Agreement Signed"
  }
};

const vendors_ta = {
  title: "மூன்றாம் தரப்பு இடர் மேலாண்மை (TPRM)",
  vendorName: "விற்பனையாளர் / சப்ளையர் பெயர்",
  tier: "முக்கியத்துவ அடுக்கு",
  soc2Status: "SOC 2 / ISO 27001 சான்றிதழ் நிலை",
  table: {
    vendorId: "விற்பனையாளர் எண் (Vendor ID)",
    name: "நிறுவனம் / வழங்குநர்",
    services: "வழங்கப்படும் சேவைகள்",
    tier: "இடர் அடுக்கு (Tier 1 முதல் Tier 4 வரை)",
    soc2: "SOC 2 Type II சான்றிதழ்",
    iso27001: "ISO 27001 சான்றளிக்கப்பட்டது",
    nextReviewDate: "அடுத்த பாதுகாப்பு தணிக்கை தேதி",
    dpaSigned: "தரவு பாதுகாப்பு ஒப்பந்தம் கையெழுத்திடப்பட்டது"
  }
};

const vendors_hi = {
  title: "तृतीय-पक्ष जोखिम प्रबंधन (TPRM)",
  vendorName: "विक्रेता / आपूर्तिकर्ता का नाम",
  tier: "गंभीरता स्तर",
  soc2Status: "SOC 2 / ISO 27001 प्रमाणन स्थिति",
  table: {
    vendorId: "विक्रेता आईडी",
    name: "संगठन / प्रदाता",
    services: "प्रदान की जाने वाली सेवाएं",
    tier: "जोखिम स्तर (Tier 1 - गंभीर से Tier 4 - निम्न)",
    soc2: "SOC 2 Type II",
    iso27001: "ISO 27001 प्रमाणित",
    nextReviewDate: "अगली सुरक्षा ऑडिट नियत तिथि",
    dpaSigned: "डेटा सुरक्षा समझौते पर हस्ताक्षर"
  }
};

const vendors_zh = {
  title: "第三方供应商风险管理 (TPRM)",
  vendorName: "供应商与外包合作方名称",
  tier: "关键度分级",
  soc2Status: "SOC 2 / ISO 27001 安全认证资质",
  table: {
    vendorId: "供应商编号 (Vendor ID)",
    name: "机构或服务商名称",
    services: "交付服务与软件系统",
    tier: "风险评级 (1级-极核心 至 4级-低风险)",
    soc2: "SOC 2 Type II 鉴证报告",
    iso27001: "ISO 27001 认证在保",
    nextReviewDate: "下期安全复审截止日",
    dpaSigned: "已签署数据保护协议 (DPA)"
  }
};

const vendors_ms = {
  title: "Pengurusan Risiko Pihak Ketiga (TPRM)",
  vendorName: "Nama Vendor / Pembekal",
  tier: "Tahap Kritikal",
  soc2Status: "Status Pensijilan SOC 2 / ISO 27001",
  table: {
    vendorId: "ID Vendor",
    name: "Organisasi / Penyedia",
    services: "Perkhidmatan Disediakan",
    tier: "Tahap Risiko (Tahap 1 - Kritikal hingga Tahap 4 - Rendah)",
    soc2: "SOC 2 Type II",
    iso27001: "Disahkan ISO 27001",
    nextReviewDate: "Audit Keselamatan Seterusnya",
    dpaSigned: "Perjanjian Perlindungan Data Ditandatangani"
  }
};

const vendors_fil = {
  title: "Pamamahala ng Panganib sa Ikatlong Partido (TPRM)",
  vendorName: "Pangalan ng Vendor / Tagapagtustos",
  tier: "Antas ng Kritikalidad",
  soc2Status: "Katayuan ng Sertipikasyon sa SOC 2 / ISO 27001",
  table: {
    vendorId: "ID ng Vendor",
    name: "Organisasyon / Tagabigay",
    services: "Mga Serbisyo",
    tier: "Antas ng Panganib (Tier 1 hanggang Tier 4)",
    soc2: "SOC 2 Type II",
    iso27001: "ISO 27001 Certified",
    nextReviewDate: "Susunod na Security Audit",
    dpaSigned: "Nilagdaang Kasunduan sa Proteksyon ng Datos"
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 12. PRIVACY NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────

const privacy_en = {
  title: "Privacy & Data Protection Management",
  dpdp: "Digital Personal Data Protection Act (DPDP Act 2023)",
  ropa: "Record of Processing Activities (ROPA)",
  consent: "Data Principal Consent Management",
  table: {
    activityId: "Processing Activity ID",
    purpose: "Purpose of Processing",
    categories: "Categories of Personal Data",
    dataPrincipals: "Data Principals (Employees / Consumers)",
    retention: "Retention Schedule",
    crossBorderTransfer: "Cross-Border Transfer Safeguards",
    grievanceOfficer: "Data Protection Officer (DPO)"
  }
};

const privacy_ta = {
  title: "தனியுரிமை மற்றும் தரவு பாதுகாப்பு மேலாண்மை",
  dpdp: "டிஜிட்டல் தனிநபர் தரவு பாதுகாப்புச் சட்டம், 2023 (DPDP Act)",
  ropa: "செயலாக்க நடவடிக்கைகளின் பதிவு (ROPA)",
  consent: "தரவு முதன்மையாளர் ஒப்புதல் மேலாண்மை",
  table: {
    activityId: "செயல்பாட்டு எண்",
    purpose: "செயலாக்கத்தின் நோக்கம்",
    categories: "தனிநபர் தரவு வகைகள்",
    dataPrincipals: "தரவு முதன்மையாளர்கள் (பணியாளர்கள் / நுகர்வோர்)",
    retention: "தரவு தக்கவைப்பு அட்டவணை",
    crossBorderTransfer: "எல்லை தாண்டிய பரிமாற்ற பாதுகாப்புகள்",
    grievanceOfficer: "தரவு பாதுகாப்பு அதிகாரி (DPO)"
  }
};

const privacy_hi = {
  title: "गोपनीयता और डेटा सुरक्षा प्रबंधन",
  dpdp: "डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 (DPDP Act)",
  ropa: "प्रसंस्करण गतिविधियों का रिकॉर्ड (ROPA)",
  consent: "डेटा स्वामी सहमति प्रबंधन",
  table: {
    activityId: "प्रसंस्करण गतिविधि आईडी",
    purpose: "प्रसंस्करण का उद्देश्य",
    categories: "व्यक्तिगत डेटा की श्रेणियां",
    dataPrincipals: "डेटा स्वामी (कर्मचारी / उपभोक्ता)",
    retention: "डेटा प्रतिधारण अनुसूची",
    crossBorderTransfer: "सीमा पार स्थानांतरण सुरक्षा उपाय",
    grievanceOfficer: "डेटा संरक्षण अधिकारी (DPO)"
  }
};

const privacy_zh = {
  title: "隐私与数据合规管理 (PIMS)",
  dpdp: "数字个人数据保护法 (DPDP Act 2023 / 个人隐私条例)",
  ropa: "个人数据处理活动记录 (ROPA)",
  consent: "数据主体知情同意管理",
  table: {
    activityId: "处理活动编号",
    purpose: "业务处理目的",
    categories: "个人数据类型与敏感级",
    dataPrincipals: "数据主体类别 (员工 / 终端用户)",
    retention: "数据保留与销毁周期",
    crossBorderTransfer: "数据跨境流动合规保障",
    grievanceOfficer: "数据保护官 (DPO)"
  }
};

const privacy_ms = {
  title: "Pengurusan Privasi & Perlindungan Data",
  dpdp: "Akta Perlindungan Data Peribadi Digital (DPDP 2023)",
  ropa: "Rekod Aktiviti Pemprosesan (ROPA)",
  consent: "Pengurusan Keizinan Prinsipal Data",
  table: {
    activityId: "ID Aktiviti Pemprosesan",
    purpose: "Tujuan Pemprosesan",
    categories: "Kategori Data Peribadi",
    dataPrincipals: "Prinsipal Data (Pekerja / Pengguna)",
    retention: "Jadual Pengekalan Data",
    crossBorderTransfer: "Perlindungan Pemindahan Rentas Sempadan",
    grievanceOfficer: "Pegawai Perlindungan Data (DPO)"
  }
};

const privacy_fil = {
  title: "Pamamahala sa Pagkapribado at Proteksyon ng Datos",
  dpdp: "Batas sa Proteksyon ng Digital na Personal na Datos (DPDP 2023 / RA 10173)",
  ropa: "Talaan ng mga Aktibidad sa Pagproseso (ROPA)",
  consent: "Pamamahala sa Pahintulot ng May-ari ng Datos",
  table: {
    activityId: "ID ng Aktibidad sa Pagproseso",
    purpose: "Layunin ng Pagproseso",
    categories: "Mga Kategorya ng Personal na Datos",
    dataPrincipals: "Mga Data Principal (Empleyado / Konsyumer)",
    retention: "Iskedyul ng Pagpapanatili",
    crossBorderTransfer: "Proteksyon sa Paglilipat sa Ibang Bansa",
    grievanceOfficer: "Data Protection Officer (DPO)"
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 13. AI GOVERNANCE NAMESPACE (ISO/IEC 42001:2023)
// ─────────────────────────────────────────────────────────────────────────────

const aiGovernance_en = {
  title: "AI Governance (ISO/IEC 42001:2023)",
  modelInventory: "AI System & Model Registry",
  riskAssessment: "Algorithmic Risk Assessment",
  transparency: "Model Transparency & Bias Verification",
  table: {
    modelId: "Model ID",
    name: "AI System Title",
    provider: "Underlying LLM / Model Architecture",
    useCase: "Business Intent & Automation Scope",
    riskTier: "AI Risk Level (High / Medium / Low)",
    biasEvaluated: "Algorithmic Fairness Evaluated",
    humanInTheLoop: "Human-in-the-Loop Safeguard",
    status: "Governance Approval Status"
  }
};

const aiGovernance_ta = {
  title: "செயற்கை நுண்ணறிவு ஆளுகை (ISO/IEC 42001:2023)",
  modelInventory: "AI கணினி மற்றும் மாதிரி பதிவேடு",
  riskAssessment: "அல்காரிதமிக் இடர் மதிப்பீடு",
  transparency: "மாதிரி வெளிப்படைத்தன்மை & ஒருதலைப்பட்ச சரிபார்ப்பு",
  table: {
    modelId: "மாதிரி எண் (Model ID)",
    name: "AI கணினி தலைப்பு",
    provider: "அடிப்படை மாதிரி கட்டமைப்பு",
    useCase: "வணிக நோக்கம் மற்றும் பயன்பாட்டு எல்லை",
    riskTier: "AI இடர் நிலை (உயர் / நடுத்தர / குறைந்த)",
    biasEvaluated: "சார்புநிலை மதிப்பீடு செய்யப்பட்டது",
    humanInTheLoop: "மனித மேற்பார்வை பாதுகாப்பு",
    status: "ஆளுகை ஒப்புதல் நிலை"
  }
};

const aiGovernance_hi = {
  title: "एआई शासन (ISO/IEC 42001:2023)",
  modelInventory: "एआई सिस्टम और मॉडल रजिस्ट्री",
  riskAssessment: "एल्गोरिदमिक जोखिम मूल्यांकन",
  transparency: "मॉडल पारदर्शिता और पूर्वाग्रह सत्यापन",
  table: {
    modelId: "मॉडल आईडी",
    name: "एआई सिस्टम का शीर्षक",
    provider: "अंतर्निहित मॉडल आर्किटेक्चर",
    useCase: "व्यावसायिक उपयोग का मामला",
    riskTier: "एआई जोखिम स्तर (उच्च / मध्यम / निम्न)",
    biasEvaluated: "पूर्वाग्रह मूल्यांकन किया गया",
    humanInTheLoop: "मानव-इन-द-लूप सुरक्षा उपाय",
    status: "शासन अनुमोदन स्थिति"
  }
};

const aiGovernance_zh = {
  title: "人工智能管理体系治理 (ISO/IEC 42001:2023 AIMS)",
  modelInventory: "AI 系统与大语言模型注册表",
  riskAssessment: "算法伦理与风险全面评估",
  transparency: "模型透明度、可解释性与防偏见验证",
  table: {
    modelId: "模型编号 (Model ID)",
    name: "AI 系统名称",
    provider: "基础大模型技术底座与供应商",
    useCase: "业务场景与自主决策范围",
    riskTier: "AI 风险等级 (高风险 / 中等 / 低危)",
    biasEvaluated: "算法偏见与公平性已核验",
    humanInTheLoop: "人在回路 (HITL) 强介入安全机制",
    status: "AI 伦理委员会签批状态"
  }
};

const aiGovernance_ms = {
  title: "Tadbir Urus AI (ISO/IEC 42001:2023)",
  modelInventory: "Sistem AI & Registri Model",
  riskAssessment: "Penilaian Risiko Algoritma",
  transparency: "Ketelusan Model & Pengesahan Berat Sebelah",
  table: {
    modelId: "ID Model",
    name: "Tajuk Sistem AI",
    provider: "Seni Bina Model Asas",
    useCase: "Niat Perniagaan & Skop Automasi",
    riskTier: "Tahap Risiko AI (Tinggi / Sederhana / Rendah)",
    biasEvaluated: "Keadilan Algoritma Dinilai",
    humanInTheLoop: "Kawalan Manusia dalam Gelung (HITL)",
    status: "Status Kelulusan Tadbir Urus"
  }
};

const aiGovernance_fil = {
  title: "Pamamahala sa AI (ISO/IEC 42001:2023)",
  modelInventory: "Rehistro ng Sistema at Modelo ng AI",
  riskAssessment: "Pagtatasa sa Panganib ng Algoritmo",
  transparency: "Kalinawan ng Modelo at Pagsusuri sa Pagkiling",
  table: {
    modelId: "ID ng Modelo",
    name: "Pamagat ng Sistema ng AI",
    provider: "Arkitektura ng Modelo",
    useCase: "Layunin sa Negosyo",
    riskTier: "Antas ng Panganib sa AI (Mataas / Katamtaman / Mababa)",
    biasEvaluated: "Sinuri ang Pagkamakatarungan",
    humanInTheLoop: "Human-in-the-Loop na Proteksyon",
    status: "Katayuan ng Pag-apruba"
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 14. SOD NAMESPACE (Segregation of Duties)
// ─────────────────────────────────────────────────────────────────────────────

const sod_en = {
  title: "Segregation of Duties (SoD)",
  matrix: "Conflicting Entitlements Matrix",
  toxicCombinations: "Identified Toxic Role Combinations",
  compensatingControls: "Compensating Control Sign-off",
  table: {
    ruleId: "Rule ID",
    roleA: "Entitlement / Role A",
    roleB: "Conflicting Entitlement / Role B",
    severity: "Conflict Severity (Critical / High)",
    violationsCount: "Active Violations",
    status: "Resolution Status",
    mitigation: "Documented Compensating Control"
  }
};

const sod_ta = {
  title: "கடமைகளைப் பிரித்தல் (Segregation of Duties - SoD)",
  matrix: "முரண்பட்ட உரிமைகள் மேட்ரிக்ஸ்",
  toxicCombinations: "கண்டறியப்பட்ட முரண்பட்ட பாத்திர சேர்க்கைகள்",
  compensatingControls: "ஈடுசெய்யும் கட்டுப்பாட்டு கையொப்பம்",
  table: {
    ruleId: "விதி எண் (Rule ID)",
    roleA: "பங்கு A",
    roleB: "முரண்பட்ட பங்கு B",
    severity: "முரண்பாடு தீவிரம்",
    violationsCount: "செயலில் உள்ள மீறல்கள்",
    status: "தீர்வு நிலை",
    mitigation: "ஆவணப்படுத்தப்பட்ட ஈடுசெய்யும் கட்டுப்பாடு"
  }
};

const sod_hi = {
  title: "कर्तव्यों का पृथक्करण (Segregation of Duties - SoD)",
  matrix: "विरोधी अधिकार मैट्रिक्स",
  toxicCombinations: "पहचाने गए विषाक्त भूमिका संयोजन",
  compensatingControls: "प्रतिपूरक नियंत्रण हस्ताक्षर",
  table: {
    ruleId: "नियम आईडी",
    roleA: "भूमिका ए",
    roleB: "विरोधी भूमिका बी",
    severity: "संघर्ष गंभीरता",
    violationsCount: "सक्रिय उल्लंघन",
    status: "समाधान स्थिति",
    mitigation: "प्रलेखित प्रतिपूरक नियंत्रण"
  }
};

const sod_zh = {
  title: "职责分离与权限冲突防范 (SoD)",
  matrix: "互斥权限与岗位冲突矩阵",
  toxicCombinations: "识别出的高危毒性角色组合",
  compensatingControls: "补偿性控制措施签署与核准",
  table: {
    ruleId: "规则编号 (Rule ID)",
    roleA: "第一受限权限或岗位 A",
    roleB: "互斥权限或岗位 B",
    severity: "冲突风险等级 (严重 / 极高)",
    violationsCount: "当前违规账号数",
    status: "处理状态",
    mitigation: "备案的有效补偿性控制"
  }
};

const sod_ms = {
  title: "Pengasingan Tugas (SoD)",
  matrix: "Matriks Kelayakan Bercanggah",
  toxicCombinations: "Gabungan Peranan Berisiko Dikenal Pasti",
  compensatingControls: "Tandatangan Kawalan Pampasan",
  table: {
    ruleId: "ID Peraturan",
    roleA: "Kelayakan / Peranan A",
    roleB: "Kelayakan Bercanggah / Peranan B",
    severity: "Keparahan Konflik",
    violationsCount: "Pelanggaran Aktif",
    status: "Status Penyelesaian",
    mitigation: "Kawalan Pampasan Didokumenkan"
  }
};

const sod_fil = {
  title: "Paghihiwalay ng mga Tungkulin (SoD)",
  matrix: "Matrix ng Magkasalungat na Karapatan",
  toxicCombinations: "Mga Natukoy na Mapanganib na Kombinasyon ng Gampanin",
  compensatingControls: "Pag-apruba sa Compensating Control",
  table: {
    ruleId: "ID ng Panuntunan",
    roleA: "Gampanin A",
    roleB: "Magkasalungat na Gampanin B",
    severity: "Lala ng Salungatan",
    violationsCount: "Mga Paglabag",
    status: "Katayuan ng Solusyon",
    mitigation: "Nakadokumentong Compensating Control"
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 15. SETTINGS NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────

const settings_en = {
  title: "Platform Settings & Administration",
  subtitle: "Configure organization preferences, RBAC authorizations, cryptographic audit ledgers, and regional localization.",
  tabs: {
    saas: "Subscription & SaaS Hub",
    users: "Users & Roles (RBAC)",
    workflows: "Approval Workflows",
    integrations: "Integrations & Connectors",
    auditTrail: "WORM Cryptographic Ledger",
    superAdmin: "Super Admin Console",
    localization: "Language & Regional Localization"
  },
  localization: {
    title: "Regional Localization & Preferences",
    subtitle: "Customize your personal language, display currency, and timezone independently of tenant settings.",
    tenantSection: "Organization Default Regional Settings",
    userSection: "Personal User Preferences",
    countryLabel: "Operating Country",
    languageLabel: "Preferred Display Language",
    currencyLabel: "Display Currency",
    timezoneLabel: "Operating Time Zone",
    saveSuccess: "Regional settings updated successfully."
  }
};

const settings_ta = {
  title: "தள அமைப்புகள் & நிர்வாகம்",
  subtitle: "நிறுவன விருப்பத்தேர்வுகள், RBAC அனுமதிகள், குறியாக்க தணிக்கை லெட்ஜர்கள் மற்றும் உள்ளூர்மயமாக்கலை உள்ளமைக்கவும்.",
  tabs: {
    saas: "SaaS சந்தா மையம்",
    users: "பயனர்கள் & பாத்திரங்கள் (RBAC)",
    workflows: "ஒப்புதல் பணிப்பாய்வுகள்",
    integrations: "இணைப்பிகள் & ஒருங்கிணைப்புகள்",
    auditTrail: "WORM குறியாக்க லெட்ஜர்",
    superAdmin: "சூப்பர் அட்மின் கன்சோல்",
    localization: "மொழி & பிராந்திய உள்ளூர்மயமாக்கல்"
  },
  localization: {
    title: "பிராந்திய உள்ளூர்மயமாக்கல் & விருப்பத்தேர்வுகள்",
    subtitle: "நிறுவன அமைப்புகளிலிருந்து சுயாதீனமாக உங்கள் தனிப்பட்ட மொழி, நாணயம் மற்றும் நேர மண்டலத்தை தேர்வு செய்யவும்.",
    tenantSection: "நிறுவன இயல்புநிலை அமைப்புகள்",
    userSection: "தனிப்பட்ட பயனர் விருப்பங்கள்",
    countryLabel: "செயல்படும் நாடு",
    languageLabel: "விருப்பமான காட்சி மொழி",
    currencyLabel: "காட்சி நாணயம்",
    timezoneLabel: "நேர மண்டலம்",
    saveSuccess: "பிராந்திய அமைப்புகள் வெற்றிகரமாக சேமிக்கப்பட்டன."
  }
};

const settings_hi = {
  title: "प्लेटफ़ॉर्म सेटिंग्स और प्रशासन",
  subtitle: "संगठन प्राथमिकताओं, आरबीएसी अनुमतियों, क्रिप्टोग्राफिक ऑडिट बहीखातों और क्षेत्रीय स्थानीयकरण को कॉन्फ़िगर करें।",
  tabs: {
    saas: "सास सदस्यता केंद्र",
    users: "उपयोगकर्ता और भूमिकाएं (RBAC)",
    workflows: "स्वीकृति कार्यप्रवाह",
    integrations: "कनेक्टर्स और एकीकरण",
    auditTrail: "WORM क्रिप्टोग्राफिक लेजर",
    superAdmin: "सुपर एडमिन कंसोल",
    localization: "भाषा और क्षेत्रीय स्थानीयकरण"
  },
  localization: {
    title: "क्षेत्रीय स्थानीयकरण और प्राथमिकताएं",
    subtitle: "किरायेदार सेटिंग्स से स्वतंत्र रूप से अपनी व्यक्तिगत भाषा, मुद्रा और समय क्षेत्र को अनुकूलित करें।",
    tenantSection: "संगठन डिफ़ॉल्ट क्षेत्रीय सेटिंग्स",
    userSection: "व्यक्तिगत उपयोगकर्ता प्राथमिकताएं",
    countryLabel: "परिचालन देश",
    languageLabel: "पसंदीदा प्रदर्शन भाषा",
    currencyLabel: "प्रदर्शन मुद्रा",
    timezoneLabel: "परिचालन समय क्षेत्र",
    saveSuccess: "क्षेत्रीय सेटिंग्स सफलतापूर्वक अद्यतन की गईं।"
  }
};

const settings_zh = {
  title: "平台设置与系统治理",
  subtitle: "配置多租户组织偏好、RBAC 角色权限、WORM 防篡改加密账本以及区域多语言。",
  tabs: {
    saas: "SaaS 订阅与用量中心",
    users: "用户与角色权限 (RBAC)",
    workflows: "多级审批工作流",
    integrations: "云遥测集成连接器",
    auditTrail: "WORM 存证加密账本",
    superAdmin: "超级管理员控制台",
    localization: "语言与区域本地化设置"
  },
  localization: {
    title: "区域本地化与语言偏好",
    subtitle: "独立于组织默认设置，自由定制您的个人界面语言、结算货币与所在时区。",
    tenantSection: "组织/租户法定基线配置",
    userSection: "个人使用偏好设定",
    countryLabel: "法定经营所在国/地区",
    languageLabel: "界面首选语言",
    currencyLabel: "数据呈现币种",
    timezoneLabel: "工作时区",
    saveSuccess: "区域本地化偏好配置已成功生效并持久化。"
  }
};

const settings_ms = {
  title: "Tetapan Platform & Pentadbiran",
  subtitle: "Konfigurasi keutamaan organisasi, kebenaran RBAC, lejar audit kriptografi, dan penyetempatan serantau.",
  tabs: {
    saas: "Pusat Langganan SaaS",
    users: "Pengguna & Peranan (RBAC)",
    workflows: "Aliran Kerja Kelulusan",
    integrations: "Penyambung & Integrasi",
    auditTrail: "Lejar Kriptografi WORM",
    superAdmin: "Konsol Super Admin",
    localization: "Bahasa & Penyetempatan Serantau"
  },
  localization: {
    title: "Penyetempatan & Keutamaan Serantau",
    subtitle: "Sesuaikan bahasa peribadi, mata wang paparan, dan zon masa secara bebas daripada tetapan penyewa.",
    tenantSection: "Tetapan Lalai Serantau Organisasi",
    userSection: "Keutamaan Pengguna Peribadi",
    countryLabel: "Negara Operasi",
    languageLabel: "Bahasa Paparan Pilihan",
    currencyLabel: "Mata Wang Paparan",
    timezoneLabel: "Zon Masa Operasi",
    saveSuccess: "Tetapan serantau berjaya dikemas kini."
  }
};

const settings_fil = {
  title: "Mga Setting at Pamamahala ng Platform",
  subtitle: "I-configure ang mga kagustuhan ng organisasyon, pahintulot ng RBAC, cryptographic audit ledger, at regional localization.",
  tabs: {
    saas: "Sentro ng Subskripsyon ng SaaS",
    users: "Mga Gumagamit at Gampanin (RBAC)",
    workflows: "Mga Workflow ng Pag-apruba",
    integrations: "Mga Konektor at Integrasyon",
    auditTrail: "WORM Cryptographic Ledger",
    superAdmin: "Console ng Super Admin",
    localization: "Wika at Rehiyonal na Lokalisasyon"
  },
  localization: {
    title: "Mga Kagustuhan sa Rehiyonal na Lokalisasyon",
    subtitle: "I-customize ang iyong wika, pera, at time zone nang hiwalay sa mga setting ng organisasyon.",
    tenantSection: "Mga Default na Setting ng Organisasyon",
    userSection: "Mga Personal na Kagustuhan ng Gumagamit",
    countryLabel: "Bansa ng Operasyon",
    languageLabel: "Pangunahing Wika",
    currencyLabel: "Pera para sa Pagpapakita",
    timezoneLabel: "Time Zone",
    saveSuccess: "Matagumpay na na-update ang mga setting."
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 16. NOTIFICATIONS NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────

const notifications_en = {
  title: "Compliance Alerts & Notification Center",
  allAlerts: "All Notifications",
  unread: "Unread Alerts",
  markAllRead: "Mark All as Read",
  categories: {
    evidenceOverdue: "Evidence Submission Overdue",
    auditDeadline: "Upcoming External Audit Milestone",
    riskEscalation: "Risk Score Exceeded Risk Appetite Threshold",
    policyReview: "Policy Annual Review Required",
    accessReview: "Quarterly User Entitlement Review Due"
  }
};

const notifications_ta = {
  title: "இணக்க எச்சரிக்கைகள் & அறிவிப்பு மையம்",
  allAlerts: "அனைத்து அறிவிப்புகள்",
  unread: "படிக்காத எச்சரிக்கைகள்",
  markAllRead: "அனைத்தையும் படித்ததாகக் குறி",
  categories: {
    evidenceOverdue: "சான்று சமர்ப்பிப்பதற்கான காலக்கெடு முடிந்தது",
    auditDeadline: "வரவிருக்கும் வெளிப்புற தணிக்கை மைல்கல்",
    riskEscalation: "இடர் மதிப்பெண் வரம்பைத் தாண்டியது",
    policyReview: "கொள்கை வருடாந்திர மதிப்பாய்வு தேவை",
    accessReview: "காலாண்டு பயனர் அணுகல் மதிப்பாய்வு செய்யப்பட வேண்டும்"
  }
};

const notifications_hi = {
  title: "अनुपालन अलर्ट और सूचना केंद्र",
  allAlerts: "सभी सूचनाएं",
  unread: "अपठित अलर्ट",
  markAllRead: "सभी को पढ़ा हुआ चिह्नित करें",
  categories: {
    evidenceOverdue: "साक्ष्य प्रस्तुत करने की समय सीमा समाप्त",
    auditDeadline: "आगामी बाहरी ऑडिट मील का पत्थर",
    riskEscalation: "जोखिम स्कोर स्वीकार्य सीमा से अधिक",
    policyReview: "नीति की वार्षिक समीक्षा आवश्यक",
    accessReview: "त्रैमासिक उपयोगकर्ता अधिकार समीक्षा देय"
  }
};

const notifications_zh = {
  title: "合规预警与即时通知中心",
  allAlerts: "全部系统消息",
  unread: "未读预警",
  markAllRead: "全部标记为已读",
  categories: {
    evidenceOverdue: "审计佐证证据已严重超期",
    auditDeadline: "外审机构现场核验里程碑临近",
    riskEscalation: "单项风险评分突破董事会风险容忍偏好阈值",
    policyReview: "安全方针制度例行年度审阅到期",
    accessReview: "特权账号季度权限复核窗口开启"
  }
};

const notifications_ms = {
  title: "Pusat Makluman & Pemberitahuan Pematuhan",
  allAlerts: "Semua Pemberitahuan",
  unread: "Makluman Belum Dibaca",
  markAllRead: "Tandai Semua sebagai Telah Dibaca",
  categories: {
    evidenceOverdue: "Penyerahan Bukti Tertunggak",
    auditDeadline: "Pencapaian Audit Luaran Akan Datang",
    riskEscalation: "Skor Risiko Melebihi Ambang Selera Risiko",
    policyReview: "Semakan Tahunan Dasar Diperlukan",
    accessReview: "Semakan Hak Pengguna Suku Tahunan Perlu Dilakukan"
  }
};

const notifications_fil = {
  title: "Sentro ng mga Alerto at Abiso sa Pagsunod",
  allAlerts: "Lahat ng Abiso",
  unread: "Hindi pa Nababasang Alerto",
  markAllRead: "Markahan ang Lahat bilang Nabasa",
  categories: {
    evidenceOverdue: "Lampas na ang Takdang Araw ng Pagsumite ng Ebidensya",
    auditDeadline: "Paparating na Panlabas na Audit",
    riskEscalation: "Lumagpas ang Puntos ng Panganib sa Limitasyon",
    policyReview: "Kailangan ang Taunang Pagsusuri ng Patakaran",
    accessReview: "Kailangan ang Pagsusuri ng Karapatan ng Gumagamit"
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// 17. VALIDATION NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────

const validation_en = {
  required: "This field is mandatory.",
  invalidEmail: "Please provide a valid corporate email address.",
  invalidDate: "Please enter a valid calendar date format.",
  minLength: "Entry is below the minimum character length required.",
  maxLength: "Entry exceeds the maximum character threshold.",
  numericOnly: "Only numerical digits are permitted.",
  invalidUrl: "Please specify a valid secure URL protocol (https://)."
};

const validation_ta = {
  required: "இந்த புலம் கட்டாயமானது.",
  invalidEmail: "சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்.",
  invalidDate: "சரியான தேதி வடிவத்தைக் குறிப்பிடவும்.",
  minLength: "உள்ளீடு குறைந்தபட்ச எழுத்து நீளத்தை விடக் குறைவாக உள்ளது.",
  maxLength: "உள்ளீடு அதிகபட்ச எழுத்து வரம்பை மீறுகிறது.",
  numericOnly: "எண்கள் மட்டுமே அனுமதிக்கப்படுகின்றன.",
  invalidUrl: "சரியான பாதுகாப்பான URL ஐக் குறிப்பிடவும் (https://)."
};

const validation_hi = {
  required: "यह फ़ील्ड अनिवार्य है।",
  invalidEmail: "कृपया एक वैध ईमेल पता दर्ज करें।",
  invalidDate: "कृपया एक वैध कैलेंडर दिनांक प्रारूप निर्दिष्ट करें।",
  minLength: "प्रविष्टि न्यूनतम आवश्यक वर्ण लंबाई से कम है।",
  maxLength: "प्रविष्टि अधिकतम वर्ण सीमा से अधिक है।",
  numericOnly: "केवल संख्यात्मक अंकों की अनुमति है।",
  invalidUrl: "कृपया एक वैध सुरक्षित URL निर्दिष्ट करें (https://)।"
};

const validation_zh = {
  required: "此项为必填字段，不可为空。",
  invalidEmail: "请输入符合企业规范的有效电子邮件地址。",
  invalidDate: "请输入合规的标准日期格式。",
  minLength: "输入的字符长度未达到系统规定的最低限制。",
  maxLength: "输入字符已超出系统允许的最大阈值限制。",
  numericOnly: "此字段仅允许填入有效数字。",
  invalidUrl: "请提供采用安全传输协议的有效网址链接 (以 https:// 开头)。"
};

const validation_ms = {
  required: "Ruangan ini adalah wajib diisi.",
  invalidEmail: "Sila berikan alamat e-mel korporat yang sah.",
  invalidDate: "Sila masukkan format tarikh kalendar yang sah.",
  minLength: "Kemasukan adalah di bawah panjang aksara minimum yang diperlukan.",
  maxLength: "Kemasukan melebihi ambang aksara maksimum.",
  numericOnly: "Hanya digit berangka dibenarkan.",
  invalidUrl: "Sila nyatakan protokol URL selamat yang sah (https://)."
};

const validation_fil = {
  required: "Kinakailangan ang field na ito.",
  invalidEmail: "Mangyaring magbigay ng wastong email address.",
  invalidDate: "Mangyaring maglagay ng wastong petsa.",
  minLength: "Mas maikli ang entry kaysa sa kinakailangang haba.",
  maxLength: "Lumagpas ang entry sa pinapayagang haba.",
  numericOnly: "Mga numero lamang ang pinapayagan.",
  invalidUrl: "Mangyaring maglagay ng wastong URL (https://)."
};

// ─────────────────────────────────────────────────────────────────────────────
// 18. REPORTS NAMESPACE
// ─────────────────────────────────────────────────────────────────────────────

const reports_en = {
  title: "Reports & Intelligence Hub",
  subtitle: "Executive summaries, board decks, compliance maturity scorecards, and audit dossiers.",
  exportPdf: "Export Executive 1-Pager (PDF)",
  exportPptx: "Download Board Pitch Deck (PPTX)",
  exportZip: "Consolidated Audit Dossier (ZIP)",
  scorecard: {
    title: "Compliance Maturity Scorecard",
    maturityLevel: "Enterprise GRC Maturity Level",
    domainsScored: "Assessed Framework Domains",
    readinessTrend: "Month-over-Month Readiness Trajectory"
  }
};

const reports_ta = {
  title: "அறிக்கைகள் & நுண்ணறிவு மையம்",
  subtitle: "நிர்வாகச் சுருக்கங்கள், வாரிய அறிக்கைகள், இணக்க முதிர்வு மதிப்பெண் அட்டைகள் மற்றும் தணிக்கைக் கோப்புகள்.",
  exportPdf: "நிர்வாக சுருக்கத்தை ஏற்றுமதி செய் (PDF)",
  exportPptx: "வாரிய அறிக்கையைப் பதிவிறக்கு (PPTX)",
  exportZip: "ஒருங்கிணைந்த தணிக்கைக் கோப்பு (ZIP)",
  scorecard: {
    title: "இணக்க முதிர்வு மதிப்பெண் அட்டை",
    maturityLevel: "நிறுவன GRC முதிர்வு நிலை",
    domainsScored: "மதிப்பிடப்பட்ட கட்டமைப்புக் களங்கள்",
    readinessTrend: "மாதாந்திர தயார்நிலை போக்கு"
  }
};

const reports_hi = {
  title: "रिपोर्ट और इंटेलिजेंस हब",
  subtitle: "कार्यकारी सारांश, बोर्ड डेक, अनुपालन परिपक्वता स्कोरकार्ड और ऑडिट डोजियर।",
  exportPdf: "कार्यकारी सारांश निर्यात करें (PDF)",
  exportPptx: "बोर्ड पिच डेक डाउनलोड करें (PPTX)",
  exportZip: "समेकित ऑडिट डोजियर (ZIP)",
  scorecard: {
    title: "अनुपालन परिपक्वता स्कोरकार्ड",
    maturityLevel: "उद्यम जीआरसी परिपक्वता स्तर",
    domainsScored: "मूल्यांकन किए गए ढांचा डोमेन",
    readinessTrend: "माह-दर-माह तत्परता प्रक्षेपवक्र"
  }
};

const reports_zh = {
  title: "高管报告与合规情报中心",
  subtitle: "董事会汇报演示文稿、CISO 单页执行纪要、合规成熟度计分卡以及一键归档审计包。",
  exportPdf: "导出 CISO 单页高管纪要 (PDF)",
  exportPptx: "下载董事会汇报演示文稿 (PPTX)",
  exportZip: "下载一键全量审计证据包 (ZIP)",
  scorecard: {
    title: "企业合规成熟度计分卡",
    maturityLevel: "综合 GRC 管理成熟度层级",
    domainsScored: "已审计评估的合规控制域",
    readinessTrend: "就绪度月度演进趋势"
  }
};

const reports_ms = {
  title: "Hab Laporan & Perisikan",
  subtitle: "Ringkasan eksekutif, dek lembaga pengarah, kad skor kematangan pematuhan, dan dosier audit.",
  exportPdf: "Eksport Ringkasan Eksekutif (PDF)",
  exportPptx: "Muat Turun Dek Lembaga Pengarah (PPTX)",
  exportZip: "Dosier Audit Disatukan (ZIP)",
  scorecard: {
    title: "Kad Skor Kematangan Pematuhan",
    maturityLevel: "Tahap Kematangan GRC Perusahaan",
    domainsScored: "Domain Rangka Kerja Dinilai",
    readinessTrend: "Trajektori Kesediaan Bulanan"
  }
};

const reports_fil = {
  title: "Sentro ng mga Ulat at Kaalaman",
  subtitle: "Mga buod para sa ehekutibo, board deck, scorecard sa kapanahunan, at mga dossier sa audit.",
  exportPdf: "I-export ang Buod ng Ehekutibo (PDF)",
  exportPptx: "I-download ang Board Pitch Deck (PPTX)",
  exportZip: "Pinagsama-samang Audit Dossier (ZIP)",
  scorecard: {
    title: "Scorecard ng Kapanahunan sa Pagsunod",
    maturityLevel: "Antas ng Kapanahunan sa GRC",
    domainsScored: "Mga Nasuring Domain ng Balangkas",
    readinessTrend: "Buwanang Takbo ng Kahandaan"
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// COMPILATION DICTIONARY MAPS
// ─────────────────────────────────────────────────────────────────────────────

const MASTER_DICTIONARIES: Record<string, Record<string, any>> = {
  'en-IN': {
    common: common_en,
    navigation: navigation_en,
    dashboard: dashboard_en,
    governance: governance_en,
    risk: risk_en,
    compliance: compliance_en,
    audit: audit_en,
    policies: policies_en,
    evidence: evidence_en,
    assets: assets_en,
    vendors: vendors_en,
    privacy: privacy_en,
    aiGovernance: aiGovernance_en,
    sod: sod_en,
    settings: settings_en,
    notifications: notifications_en,
    validation: validation_en,
    reports: reports_en
  },
  'ta-IN': {
    common: common_ta,
    navigation: navigation_ta,
    dashboard: dashboard_ta,
    governance: governance_ta,
    risk: risk_ta,
    compliance: compliance_ta,
    audit: audit_ta,
    policies: policies_ta,
    evidence: evidence_ta,
    assets: assets_ta,
    vendors: vendors_ta,
    privacy: privacy_ta,
    aiGovernance: aiGovernance_ta,
    sod: sod_ta,
    settings: settings_ta,
    notifications: notifications_ta,
    validation: validation_ta,
    reports: reports_ta
  },
  'hi-IN': {
    common: common_hi,
    navigation: navigation_hi,
    dashboard: dashboard_hi,
    governance: governance_hi,
    risk: risk_hi,
    compliance: compliance_hi,
    audit: audit_hi,
    policies: policies_hi,
    evidence: evidence_hi,
    assets: assets_hi,
    vendors: vendors_hi,
    privacy: privacy_hi,
    aiGovernance: aiGovernance_hi,
    sod: sod_hi,
    settings: settings_hi,
    notifications: notifications_hi,
    validation: validation_hi,
    reports: reports_hi
  },
  'zh-SG': {
    common: common_zh,
    navigation: navigation_zh,
    dashboard: dashboard_zh,
    governance: governance_zh,
    risk: risk_zh,
    compliance: compliance_zh,
    audit: audit_zh,
    policies: policies_zh,
    evidence: evidence_zh,
    assets: assets_zh,
    vendors: vendors_zh,
    privacy: privacy_zh,
    aiGovernance: aiGovernance_zh,
    sod: sod_zh,
    settings: settings_zh,
    notifications: notifications_zh,
    validation: validation_zh,
    reports: reports_zh
  },
  'ms-SG': {
    common: common_ms,
    navigation: navigation_ms,
    dashboard: dashboard_ms,
    governance: governance_ms,
    risk: risk_ms,
    compliance: compliance_ms,
    audit: audit_ms,
    policies: policies_ms,
    evidence: evidence_ms,
    assets: assets_ms,
    vendors: vendors_ms,
    privacy: privacy_ms,
    aiGovernance: aiGovernance_ms,
    sod: sod_ms,
    settings: settings_ms,
    notifications: notifications_ms,
    validation: validation_ms,
    reports: reports_ms
  },
  'fil-PH': {
    common: common_fil,
    navigation: navigation_fil,
    dashboard: dashboard_fil,
    governance: governance_fil,
    risk: risk_fil,
    compliance: compliance_fil,
    audit: audit_fil,
    policies: policies_fil,
    evidence: evidence_fil,
    assets: assets_fil,
    vendors: vendors_fil,
    privacy: privacy_fil,
    aiGovernance: aiGovernance_fil,
    sod: sod_fil,
    settings: settings_fil,
    notifications: notifications_fil,
    validation: validation_fil,
    reports: reports_fil
  }
};

// Regional inheritance:
// en-SG inherits from en-IN (with Singapore SGD default currency)
MASTER_DICTIONARIES['en-SG'] = JSON.parse(JSON.stringify(MASTER_DICTIONARIES['en-IN']));
MASTER_DICTIONARIES['en-SG'].settings.localization.currencyLabel = "Display Currency (SGD S$)";

// en-PH inherits from en-IN (with Philippines PHP default currency)
MASTER_DICTIONARIES['en-PH'] = JSON.parse(JSON.stringify(MASTER_DICTIONARIES['en-IN']));
MASTER_DICTIONARIES['en-PH'].settings.localization.currencyLabel = "Display Currency (PHP ₱)";

// ta-SG inherits from ta-IN
MASTER_DICTIONARIES['ta-SG'] = JSON.parse(JSON.stringify(MASTER_DICTIONARIES['ta-IN']));
MASTER_DICTIONARIES['ta-SG'].settings.localization.currencyLabel = "காட்சி நாணயம் (SGD S$)";

console.log('Writing comprehensive translation files for all 9 locales across all 18 namespaces...\n');

let totalFilesWritten = 0;

for (const [locale, namespaces] of Object.entries(MASTER_DICTIONARIES)) {
  for (const [ns, data] of Object.entries(namespaces)) {
    writeLocaleNamespace(locale, ns, data);
    totalFilesWritten++;
  }
}

console.log(`Successfully compiled and written ${totalFilesWritten} translation files across 9 locales!`);
