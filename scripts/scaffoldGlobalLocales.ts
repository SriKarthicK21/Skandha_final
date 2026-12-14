import fs from 'fs';
import path from 'path';

const ROOT_DIR = process.cwd();
const LOCALES_DIR = path.join(ROOT_DIR, 'src', 'locales');

const ALL_LOCALES = [
  'en-IN',
  'ta-IN',
  'hi-IN',
  'en-US',
  'en-GB',
  'de-DE',
  'en-PH',
  'fil-PH',
  'en-SG',
  'zh-SG',
  'ms-SG',
  'ta-SG',
  'ja-JP',
  'en-NG',
  'ha-NG',
  'yo-NG',
  'ig-NG'
] as const;

const NAMESPACES = [
  'common',
  'auth',
  'navigation',
  'dashboard',
  'governance',
  'risk',
  'compliance',
  'audit',
  'policies',
  'evidence',
  'assets',
  'vendors',
  'privacy',
  'aiGovernance',
  'sod',
  'settings',
  'notifications',
  'validation',
  'reports'
] as const;

// Read base English (en-IN) as reference template
const baseEnIN: Record<string, any> = {};
for (const ns of NAMESPACES) {
  const filePath = path.join(LOCALES_DIR, 'en-IN', `${ns}.json`);
  if (fs.existsSync(filePath)) {
    baseEnIN[ns] = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } else {
    baseEnIN[ns] = {};
  }
}

// Translations for Auth namespace across key languages
const AUTH_TRANSLATIONS: Record<string, any> = {
  'en-IN': {
    title: 'Sign In to SKANDA',
    subtitle: "Enter your credentials to access your organization's sovereign workspace.",
    corporateEmail: 'Corporate Work Email',
    emailPlaceholder: 'name@organization.security',
    password: 'Password',
    passwordPlaceholder: 'Enter password',
    forgotPassword: 'Forgot password?',
    rememberDevice: 'Remember this device',
    trustedSession: '30-Day Trusted Session',
    signInButton: 'Sign In to SKANDA',
    signingIn: 'Authenticating...',
    loginMethods: {
      passwordMfa: 'Password + MFA',
      enterpriseSso: 'Enterprise SSO',
      passkey: 'FIDO2 Passkey'
    },
    passkeyPrompt: 'Authenticate using your hardware security key, Touch ID, or Windows Hello.',
    ssoPrompt: "Sign in through your organization's SAML 2.0 or OIDC Identity Provider.",
    ssoButton: 'Continue with Enterprise SSO',
    passkeyButton: 'Authenticate with FIDO2 Passkey',
    errors: {
      authFailed: 'Unable to authenticate with the supplied credentials.',
      rateLimited: 'Too many failed attempts. Account locked for security.',
      emailRequired: 'Corporate email is required.',
      passwordRequired: 'Password is required.'
    },
    badges: {
      sovereignGateway: 'SOVEREIGN GATEWAY',
      fipsStandard: 'FIPS 140-3 COMPLIANT',
      singleTenant: 'Single-Tenant Sovereign Realm',
      tlsVersion: 'TLS 1.3',
      evaluationSandbox: 'Evaluation Sandbox'
    }
  },
  'de-DE': {
    title: 'Bei SKANDA anmelden',
    subtitle: 'Geben Sie Ihre Anmeldedaten ein, um auf den geschützten Arbeitsbereich zuzugreifen.',
    corporateEmail: 'Geschäftliche E-Mail-Adresse',
    emailPlaceholder: 'name@unternehmen.security',
    password: 'Passwort',
    passwordPlaceholder: 'Passwort eingeben',
    forgotPassword: 'Passwort vergessen?',
    rememberDevice: 'Dieses Gerät merken',
    trustedSession: '30 Tage vertrauenswürdige Sitzung',
    signInButton: 'Bei SKANDA anmelden',
    signingIn: 'Wird authentifiziert...',
    loginMethods: {
      passwordMfa: 'Passwort + MFA',
      enterpriseSso: 'Unternehmens-SSO',
      passkey: 'FIDO2 Passkey'
    },
    passkeyPrompt: 'Mit Hardwareschlüssel, Touch ID oder Windows Hello anmelden.',
    ssoPrompt: 'Über den SAML 2.0- oder OIDC-Identitätsanbieter Ihres Unternehmens anmelden.',
    ssoButton: 'Mit Unternehmens-SSO fortfahren',
    passkeyButton: 'Mit FIDO2-Passkey authentifizieren',
    errors: {
      authFailed: 'Authentifizierung mit den angegebenen Anmeldedaten fehlgeschlagen.',
      rateLimited: 'Zu viele Fehlversuche. Konto aus Sicherheitsgründen gesperrt.',
      emailRequired: 'Geschäftliche E-Mail ist erforderlich.',
      passwordRequired: 'Passwort ist erforderlich.'
    },
    badges: {
      sovereignGateway: 'SOVEREIGN GATEWAY',
      fipsStandard: 'FIPS 140-3 KONFORM',
      singleTenant: 'Single-Tenant-Souveräner Bereich',
      tlsVersion: 'TLS 1.3',
      evaluationSandbox: 'Evaluierungs-Sandbox'
    }
  },
  'ja-JP': {
    title: 'SKANDAにサインイン',
    subtitle: '組織のソブリンワークスペースにアクセスするための認証情報を入力してください。',
    corporateEmail: '企業の業務用メールアドレス',
    emailPlaceholder: 'name@organization.security',
    password: 'パスワード',
    passwordPlaceholder: 'パスワードを入力',
    forgotPassword: 'パスワードをお忘れですか？',
    rememberDevice: 'このデバイスを記憶する',
    trustedSession: '30日間の信頼されたセッション',
    signInButton: 'SKANDAにサインイン',
    signingIn: '認証中...',
    loginMethods: {
      passwordMfa: 'パスワード + MFA',
      enterpriseSso: '企業向けSSO',
      passkey: 'FIDO2 パスキー'
    },
    passkeyPrompt: 'ハードウェアセキュリティキー、Touch ID、またはWindows Helloで認証します。',
    ssoPrompt: '組織のSAML 2.0またはOIDC IDプロバイダーを通じてサインインします。',
    ssoButton: '企業向けSSOで続行',
    passkeyButton: 'FIDO2 パスキーで認証',
    errors: {
      authFailed: '指定された認証情報で認証できませんでした。',
      rateLimited: '試行回数が多すぎます。セキュリティのためアカウントがロックされました。',
      emailRequired: '業務用メールアドレスが必要です。',
      passwordRequired: 'パスワードが必要です。'
    },
    badges: {
      sovereignGateway: 'ソブリンゲートウェイ',
      fipsStandard: 'FIPS 140-3 準拠',
      singleTenant: 'シングルテナント・ソブリン領域',
      tlsVersion: 'TLS 1.3',
      evaluationSandbox: '評価用サンドボックス'
    }
  },
  'ta-IN': {
    title: 'SKANDA இல் உள்நுழையவும்',
    subtitle: 'உங்கள் நிறுவனத்தின் இறையாண்மை பணிப்பகுதியை அணுக உங்கள் நற்சான்றிதழ்களை உள்ளிடவும்.',
    corporateEmail: 'நிறுவன பணி மின்னஞ்சல்',
    emailPlaceholder: 'name@organization.security',
    password: 'கடவுச்சொல்',
    passwordPlaceholder: 'கடவுச்சொல்லை உள்ளிடவும்',
    forgotPassword: 'கடவுச்சொல்லை மறந்துவிட்டீர்களா?',
    rememberDevice: 'இந்த சாதனத்தை நினைவில் கொள்க',
    trustedSession: '30-நாள் நம்பகமான அமர்வு',
    signInButton: 'SKANDA இல் உள்நுழையவும்',
    signingIn: 'அங்கீகரிக்கிறது...',
    loginMethods: {
      passwordMfa: 'கடவுச்சொல் + MFA',
      enterpriseSso: 'நிறுவன SSO',
      passkey: 'FIDO2 பாஸ்கீ'
    },
    passkeyPrompt: 'பாதுகாப்பு விசை, Touch ID அல்லது Windows Hello மூலம் உள்நுழையவும்.',
    ssoPrompt: 'உங்கள் நிறுவனத்தின் SAML 2.0 அல்லது OIDC அடையாள வழங்குநர் மூலம் உள்நுழையவும்.',
    ssoButton: 'நிறுவன SSO உடன் தொடரவும்',
    passkeyButton: 'FIDO2 பாஸ்கீ மூலம் அங்கீகரிக்கவும்',
    errors: {
      authFailed: 'வழங்கப்பட்ட சான்றுகளுடன் உள்நுழைய முடியவில்லை.',
      rateLimited: 'பல தோல்வியுற்ற முயற்சிகள். கணக்கு முடக்கப்பட்டுள்ளது.',
      emailRequired: 'பணி மின்னஞ்சல் தேவை.',
      passwordRequired: 'கடவுச்சொல் தேவை.'
    },
    badges: {
      sovereignGateway: 'இறையாண்மை நுழைவாயில்',
      fipsStandard: 'FIPS 140-3 இணக்கம்',
      singleTenant: 'தனி-குத்தகைதாரர் இறையாண்மை மண்டலம்',
      tlsVersion: 'TLS 1.3',
      evaluationSandbox: 'மதிப்பீட்டு மணல்தொட்டி'
    }
  },
  'hi-IN': {
    title: 'SKANDA में साइन इन करें',
    subtitle: 'अपने संगठन के सॉवरेन कार्यक्षेत्र तक पहुँचने के लिए अपने क्रेडेंशियल दर्ज करें।',
    corporateEmail: 'कॉर्पोरेट कार्य ईमेल',
    emailPlaceholder: 'name@organization.security',
    password: 'पासवर्ड',
    passwordPlaceholder: 'पासवर्ड दर्ज करें',
    forgotPassword: 'पासवर्ड भूल गए?',
    rememberDevice: 'इस उपकरण को याद रखें',
    trustedSession: '30-दिवसीय विश्वसनीय सत्र',
    signInButton: 'SKANDA में साइन इन करें',
    signingIn: 'प्रमाणीकरण हो रहा है...',
    loginMethods: {
      passwordMfa: 'पासवर्ड + MFA',
      enterpriseSso: 'एंटरप्राइज SSO',
      passkey: 'FIDO2 पासकी'
    },
    passkeyPrompt: 'हार्डवेयर सुरक्षा कुंजी, Touch ID या Windows Hello के साथ प्रमाणित करें।',
    ssoPrompt: 'अपने संगठन के SAML 2.0 या OIDC पहचान प्रदाता के माध्यम से साइन इन करें।',
    ssoButton: 'एंटरप्राइज SSO के साथ जारी रखें',
    passkeyButton: 'FIDO2 पासकी से प्रमाणित करें',
    errors: {
      authFailed: 'प्रदान किए गए क्रेडेंशियल के साथ प्रमाणित करने में असमर्थ।',
      rateLimited: 'बहुत सारे असफल प्रयास। सुरक्षा के लिए खाता लॉक कर दिया गया है।',
      emailRequired: 'कॉर्पोरेट ईमेल आवश्यक है।',
      passwordRequired: 'पासवर्ड आवश्यक है।'
    },
    badges: {
      sovereignGateway: 'सॉवरेन गेटवे',
      fipsStandard: 'FIPS 140-3 अनुपालन',
      singleTenant: 'एकल-किरायेदार सॉवरेन क्षेत्र',
      tlsVersion: 'TLS 1.3',
      evaluationSandbox: 'मूल्यांकन सैंडबॉक्स'
    }
  },
  'fil-PH': {
    title: 'Mag-sign In sa SKANDA',
    subtitle: 'Ilagay ang iyong mga kredensyal upang ma-access ang sovereign workspace ng iyong organisasyon.',
    corporateEmail: 'Pang-korporasyong Email sa Trabaho',
    emailPlaceholder: 'pangalan@organisasyon.security',
    password: 'Password',
    passwordPlaceholder: 'Ilagay ang password',
    forgotPassword: 'Nakalimutan ang password?',
    rememberDevice: 'Tandaan ang device na ito',
    trustedSession: '30-Araw na Pinagkakatiwalaang Sesyon',
    signInButton: 'Mag-sign In sa SKANDA',
    signingIn: 'Nagsasagawa ng pagpapatunay...',
    loginMethods: {
      passwordMfa: 'Password + MFA',
      enterpriseSso: 'Pang-negosyong SSO',
      passkey: 'FIDO2 Passkey'
    },
    passkeyPrompt: 'Magpatunay gamit ang hardware security key, Touch ID, o Windows Hello.',
    ssoPrompt: 'Mag-sign in sa pamamagitan ng SAML 2.0 o OIDC Identity Provider ng iyong organisasyon.',
    ssoButton: 'Magpatuloy sa Enterprise SSO',
    passkeyButton: 'Magpatunay gamit ang FIDO2 Passkey',
    errors: {
      authFailed: 'Hindi ma-authenticate gamit ang ibinigay na mga kredensyal.',
      rateLimited: 'Masyadong maraming nabigong pagsubok. Naka-lock ang account para sa seguridad.',
      emailRequired: 'Kailangan ang corporate email.',
      passwordRequired: 'Kailangan ang password.'
    },
    badges: {
      sovereignGateway: 'SOVEREIGN GATEWAY',
      fipsStandard: 'FIPS 140-3 COMPLIANT',
      singleTenant: 'Single-Tenant Sovereign Realm',
      tlsVersion: 'TLS 1.3',
      evaluationSandbox: 'Sandbox ng Pagsusuri'
    }
  }
};

// German common & navigation translations
const DE_COMMON = {
  appName: 'SKANDA',
  tagline: 'Unternehmensweite globale GRC-Plattform',
  actions: {
    save: 'Änderungen speichern',
    cancel: 'Abbrechen',
    delete: 'Löschen',
    edit: 'Bearbeiten',
    view: 'Details anzeigen',
    create: 'Neu erstellen',
    submit: 'Zur Überprüfung einreichen',
    approve: 'Genehmigen',
    reject: 'Ablehnen',
    download: 'Herunterladen',
    export: 'Exportieren',
    import: 'Importieren',
    filter: 'Filtern',
    clearFilter: 'Filter löschen',
    search: 'Suchen',
    searchPlaceholder: 'Kontrollen, Risiken, Nachweise, Richtlinien suchen...',
    confirm: 'Bestätigen',
    back: 'Zurück',
    next: 'Weiter',
    refresh: 'Aktualisieren',
    close: 'Schließen',
    copy: 'Kopieren',
    copied: 'In die Zwischenablage kopiert',
    print: 'Drucken',
    generate: 'Generieren',
    verify: 'Verifizieren',
    assign: 'Zuweisen',
    viewAuditTrail: 'Audit-Trail anzeigen',
    learnMore: 'Mehr erfahren'
  },
  status: {
    active: 'Aktiv',
    inactive: 'Inaktiv',
    pending: 'Ausstehend',
    inReview: 'In Überprüfung',
    approved: 'Genehmigt',
    rejected: 'Abgelehnt',
    draft: 'Entwurf',
    completed: 'Abgeschlossen',
    overdue: 'Überfällig',
    high: 'Hoch',
    medium: 'Mittel',
    low: 'Niedrig',
    critical: 'Kritisch',
    compliant: 'Konform',
    nonCompliant: 'Nicht konform',
    partiallyCompliant: 'Teilweise konform',
    inapplicable: 'Nicht anwendbar',
    verified: 'Verifiziert'
  },
  labels: {
    status: 'Status',
    priority: 'Priorität',
    owner: 'Eigentümer',
    assignee: 'Zugewiesen an',
    department: 'Abteilung',
    dueDate: 'Fälligkeitsdatum',
    createdDate: 'Erstellungsdatum',
    updatedDate: 'Aktualisierungsdatum',
    lastUpdated: 'Zuletzt aktualisiert',
    version: 'Version',
    organization: 'Organisation',
    tenant: 'Mandant',
    role: 'Rolle',
    user: 'Benutzer',
    category: 'Kategorie',
    framework: 'Framework',
    currency: 'Währung',
    timezone: 'Zeitzone',
    language: 'Sprache',
    country: 'Land',
    locale: 'Gebietsschema',
    score: 'Punktzahl',
    progress: 'Fortschritt',
    details: 'Details',
    overview: 'Übersicht'
  },
  feedback: {
    loading: 'Daten werden geladen...',
    saving: 'Änderungen werden gespeichert...',
    success: 'Vorgang erfolgreich abgeschlossen.',
    error: 'Ein Fehler ist aufgetreten. Bitte versuchen Sie es erneut.',
    warning: 'Warnung',
    noData: 'Keine Datensätze gefunden.',
    emptyState: 'Keine Elemente entsprechen Ihren Kriterien.'
  },
  dialogs: {
    confirmTitle: 'Sind Sie sicher?',
    confirmMessage: 'Diese Aktion kann nicht rückgängig gemacht werden.',
    unsavedChanges: 'Sie haben ungespeicherte Änderungen. Möchten Sie diese verwerfen?'
  }
};

const DE_NAV = {
  sections: {
    dashboard: 'Dashboard',
    myWork: 'Meine Arbeit',
    governance: 'Governance',
    compliance: 'Compliance',
    risk: 'Risikomanagement',
    controlsEvidence: 'Kontrollen & Nachweise',
    auditAssurance: 'Audit & Prüfung',
    assetsThirdParties: 'Assets & Dritte',
    reportsIntelligence: 'Berichte & Einblicke',
    settings: 'Einstellungen & Sicherheit',
    trustCenter: 'Kunden-Trust-Center'
  },
  modules: {
    commandCenter: 'Kommandozentrale',
    executiveOverview: 'Vorstandsübersicht',
    boardRiskAppetite: 'Vorstandsrisikobereitschaft',
    boardRiskDeck: 'Vorstands-Risikobericht',
    nextBestAction: 'Nächste empfohlene Maßnahme',
    guidedJourney: 'Implementierungsleitfaden',
    myWork: 'Meine Aufgaben',
    tasks: 'Zugewiesene Aufgaben & Meilensteine',
    remediationQueue: 'Behebungswarteschlange',
    evidenceQueue: 'Nachweis-Upload-Warteschlange',
    policySignoffs: 'Dokumentenfreigaben',
    orgScope: 'Organisation & Geltungsbereich',
    departments: 'Abteilungen & Einheiten',
    organizationalDiscovery: 'Organisatorische Erfassung',
    policyGovernance: 'Richtlinien-Governance',
    policies: 'Richtlinien & SOPs',
    managementReview: 'Managementbewertung',
    stakeholderObligations: 'Stakeholder-Verpflichtungen',
    complianceCockpit: 'Compliance-Cockpit',
    frameworks: 'Compliance-Frameworks',
    iso27001: 'ISO/IEC 27001:2022',
    masTrm: 'MAS TRM Richtlinien',
    iso42001: 'ISO/IEC 42001 KI (AIMS)',
    iso27701: 'ISO/IEC 27701 Datenschutz (PIMS)',
    dpdp: 'DPDP-Gesetz 2023',
    gapAssessment: 'Lückenanalyse',
    soa: 'Erklärung zur Anwendbarkeit (SoA)',
    crosswalk: 'Framework-Abgleich (Crosswalk)',
    riskWorkspace: 'Risiko-Arbeitsbereich',
    riskRegister: 'Risikoregister',
    riskHeatmap: 'Risiko-Heatmap',
    riskTreatmentSimulator: 'Risikobehandlungs-Simulator',
    controlLibrary: 'Kontrollbibliothek',
    controlTesting: 'Kontrollprüfung',
    evidenceCentre: 'Nachweiszentrum',
    evidenceUpload: 'Nachweis hochladen',
    continuousEvidence: 'Kontinuierliche Cloud-Telemetrie',
    auditAssurance: 'Audit & Zusicherung',
    internalAudit: 'Internes Audit',
    auditorPortal: 'Auditor Clean Room',
    findingsCapa: 'Feststellungen & CAPA',
    remediationDesk: 'Behebungsdesk',
    auditSampling: 'ISO 19011 Stichproben-Engine',
    assets: 'Asset-Inventar',
    vendors: 'Lieferantenrisiko (TPRM)'
  }
};

// Japanese common & navigation
const JA_COMMON = {
  appName: 'SKANDA',
  tagline: 'エンタープライズ・グローバルGRCプラットフォーム',
  actions: {
    save: '変更を保存',
    cancel: 'キャンセル',
    delete: '削除',
    edit: '編集',
    view: '詳細を表示',
    create: '新規作成',
    submit: 'レビューに提出',
    approve: '承認',
    reject: '却下',
    download: 'ダウンロード',
    export: 'エクスポート',
    import: 'インポート',
    filter: 'フィルター',
    clearFilter: 'フィルターをクリア',
    search: '検索',
    searchPlaceholder: '管理策、リスク、証跡、ポリシーを検索...',
    confirm: '確認',
    back: '戻る',
    next: '次へ',
    refresh: '更新',
    close: '閉じる',
    copy: 'コピー',
    copied: 'クリップボードにコピーしました',
    print: '印刷',
    generate: '生成',
    verify: '検証',
    assign: '割り当て',
    viewAuditTrail: '監査証跡を表示',
    learnMore: '詳細を見る'
  },
  status: {
    active: '有効',
    inactive: '無効',
    pending: '保留中',
    inReview: 'レビュー中',
    approved: '承認済み',
    rejected: '却下済み',
    draft: '下書き',
    completed: '完了',
    overdue: '期限超過',
    high: '高',
    medium: '中',
    low: '低',
    critical: '重大',
    compliant: '準拠',
    nonCompliant: '非準拠',
    partiallyCompliant: '一部準拠',
    inapplicable: '対象外',
    verified: '検証済み'
  },
  labels: {
    status: 'ステータス',
    priority: '優先度',
    owner: 'オーナー',
    assignee: '担当者',
    department: '部門',
    dueDate: '期日',
    createdDate: '作成日',
    updatedDate: '更新日',
    lastUpdated: '最終更新',
    version: 'バージョン',
    organization: '組織',
    tenant: 'テナント',
    role: 'ロール',
    user: 'ユーザー',
    category: 'カテゴリ',
    framework: 'フレームワーク',
    currency: '通貨',
    timezone: 'タイムゾーン',
    language: '言語',
    country: '国',
    locale: 'ロケール',
    score: 'スコア',
    progress: '進捗状況',
    details: '詳細',
    overview: '概要'
  },
  feedback: {
    loading: 'データを読み込み中...',
    saving: '変更を保存中...',
    success: '操作が正常に完了しました。',
    error: 'エラーが発生しました。もう一度お試しください。',
    warning: '警告',
    noData: 'レコードが見つかりません。',
    emptyState: '条件に一致する項目はありません。'
  },
  dialogs: {
    confirmTitle: 'よろしいですか？',
    confirmMessage: 'この操作は取り消せません。',
    unsavedChanges: '未保存の変更があります。破棄しますか？'
  }
};

const JA_NAV = {
  sections: {
    dashboard: 'ダッシュボード',
    myWork: 'マイワーク',
    governance: 'ガバナンス',
    compliance: 'コンプライアンス',
    risk: 'リスク管理',
    controlsEvidence: '管理策と証跡',
    auditAssurance: '監査とアシュアランス',
    assetsThirdParties: '資産とサードパーティ',
    reportsIntelligence: 'レポートとインサイト',
    settings: '設定とセキュリティ',
    trustCenter: 'カスタマートラストセンター'
  },
  modules: {
    commandCenter: 'コマンドセンター',
    executiveOverview: '役員概要',
    boardRiskAppetite: '取締役会リスク許容度',
    boardRiskDeck: '役員リスク資料',
    nextBestAction: '次の推奨アクション',
    guidedJourney: '導入ジャーニー',
    myWork: 'マイタスク',
    tasks: '割り当てられたタスクとマイルストーン',
    remediationQueue: '是正措置キュー',
    evidenceQueue: '証跡アップロードキュー',
    policySignoffs: '文書承認サインオフ',
    orgScope: '組織と適用範囲',
    departments: '部門とユニット',
    organizationalDiscovery: '組織ディスカバリー',
    policyGovernance: 'ポリシーガバナンス',
    policies: 'ポリシーとSOP',
    managementReview: 'マネジメントレビュー',
    stakeholderObligations: 'ステークホルダーの義務',
    complianceCockpit: 'コンプライアンスコックピット',
    frameworks: 'コンプライアンスフレームワーク',
    iso27001: 'ISO/IEC 27001:2022',
    masTrm: 'MAS TRM ガイドライン',
    iso42001: 'ISO/IEC 42001 AI (AIMS)',
    iso27701: 'ISO/IEC 27701 プライバシー (PIMS)',
    dpdp: 'DPDP法 2023',
    gapAssessment: 'ギャップ評価',
    soa: '適用宣言書 (SoA)',
    crosswalk: 'フレームワーク照合 (Crosswalk)',
    riskWorkspace: 'リスクワークスペース',
    riskRegister: 'リスク台帳',
    riskHeatmap: 'リスクヒートマップ',
    riskTreatmentSimulator: 'リスク対応シミュレーター',
    controlLibrary: '管理策ライブラリ',
    controlTesting: '管理策テスト',
    evidenceCentre: '証跡センター',
    evidenceUpload: '証跡アップロード',
    continuousEvidence: '継続的クラウドテレメトリ',
    auditAssurance: '監査アシュアランス',
    internalAudit: '内部監査',
    auditorPortal: '監査人クリーンルーム',
    findingsCapa: '指摘事項とCAPA',
    remediationDesk: '是正デスク',
    auditSampling: 'ISO 19011 サンプリングエンジン',
    assets: '資産インベントリ',
    vendors: 'ベンダーリスク (TPRM)'
  }
};

console.log('Scaffolding dictionaries for all 17 locales...');

for (const loc of ALL_LOCALES) {
  const dir = path.join(LOCALES_DIR, loc);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  for (const ns of NAMESPACES) {
    const targetFile = path.join(dir, `${ns}.json`);
    let data: any = {};

    // Check if file already exists
    if (fs.existsSync(targetFile)) {
      data = JSON.parse(fs.readFileSync(targetFile, 'utf-8'));
    }

    // Specific overrides
    if (ns === 'auth') {
      const authMap = AUTH_TRANSLATIONS[loc] ||
        (loc.startsWith('en') ? AUTH_TRANSLATIONS['en-IN'] : null) ||
        (loc.startsWith('ta') ? AUTH_TRANSLATIONS['ta-IN'] : null) ||
        AUTH_TRANSLATIONS['en-IN'];
      data = { ...baseEnIN.auth, ...authMap, ...data };
    } else if (loc === 'de-DE' && ns === 'common') {
      data = { ...baseEnIN.common, ...DE_COMMON, ...data };
    } else if (loc === 'de-DE' && ns === 'navigation') {
      data = { ...baseEnIN.navigation, ...DE_NAV, ...data };
    } else if (loc === 'ja-JP' && ns === 'common') {
      data = { ...baseEnIN.common, ...JA_COMMON, ...data };
    } else if (loc === 'ja-JP' && ns === 'navigation') {
      data = { ...baseEnIN.navigation, ...JA_NAV, ...data };
    } else if (Object.keys(data).length === 0) {
      // Fallback to baseEnIN or target language base
      const parentLoc = loc === 'ta-SG' ? 'ta-IN' : (loc === 'en-US' || loc === 'en-GB' || loc === 'en-NG' ? 'en-IN' : null);
      if (parentLoc && fs.existsSync(path.join(LOCALES_DIR, parentLoc, `${ns}.json`))) {
        data = JSON.parse(fs.readFileSync(path.join(LOCALES_DIR, parentLoc, `${ns}.json`), 'utf-8'));
      } else {
        data = baseEnIN[ns] || {};
      }
    }

    fs.writeFileSync(targetFile, JSON.stringify(data, null, 2), 'utf-8');
  }
}

console.log('Writing bundledResources.ts for all 17 locales and 19 namespaces...');

// Generate bundledResources.ts
const imports: string[] = [];
const localeObjects: string[] = [];

for (const loc of ALL_LOCALES) {
  const safeLoc = loc.replace(/-/g, '_');
  const nsProps: string[] = [];
  for (const ns of NAMESPACES) {
    const varName = `${safeLoc}_${ns}`;
    imports.push(`import ${varName} from '../locales/${loc}/${ns}.json';`);
    nsProps.push(`    ${ns}: ${varName}`);
  }
  localeObjects.push(`  '${loc}': {\n${nsProps.join(',\n')}\n  }`);
}

const bundledContent = `// ============================================================================
// SKANDA ENTERPRISE GRC: STATICALLY BUNDLED TRANSLATION RESOURCES
// Path: src/i18n/bundledResources.ts
// Auto-generated: covers all 17 locales across all 19 namespaces
// ============================================================================

${imports.join('\n')}

export const BUNDLED_RESOURCES: Record<string, Record<string, any>> = {
${localeObjects.join(',\n')}
};

export const INITIAL_STATIC_RESOURCES = BUNDLED_RESOURCES;
export default BUNDLED_RESOURCES;
`;

fs.writeFileSync(path.join(ROOT_DIR, 'src', 'i18n', 'bundledResources.ts'), bundledContent, 'utf-8');
console.log('Successfully generated bundledResources.ts!');
