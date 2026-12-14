import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { useGRC } from '../../context/GRCContext';
import { UserRole } from '../../types';
import { useToast } from '../common/ToastContainer';
import { SkandaGRCopilotIcon } from '../ai/SkandaGRCopilotIcon';
import { FontReadabilityMenu } from './FontReadabilityMenu';
import { LanguageSelector } from '../language/LanguageSelector';
import { GlobalEntitySwitcher } from './GlobalEntitySwitcher';
const UnifiedAuditBinderModal = React.lazy(() => import('../compliance/UnifiedAuditBinderModal').then(m => ({ default: m.UnifiedAuditBinderModal })));
import { safeConfirm } from '../../utils/safeConfirm';
import { CountryFlag } from '../common/CountryFlag';
import {
  Shield,
  ShieldCheck,
  Building2,
  ChevronDown,
  CheckCircle2,
  Search,
  Bell,
  Menu,
  LogOut,
  Presentation,
  FolderArchive,
  Globe,
  SlidersHorizontal,
  Plus,
  Bot,
  Lock,
  Compass,
  UserCheck,
  Check,
  ExternalLink,
  Activity,
  Layers,
  Sparkles,
  HelpCircle,
  Sun,
  Moon,
  Keyboard,
  User,
  Settings
} from 'lucide-react';
import { AddOrganizationModal } from '../organization/AddOrganizationModal';
import { useEnterpriseRealTime } from '../../services/telemetry/enterpriseRealTimeService';
import { EnterpriseRealTimeHUDDrawer } from '../telemetry/EnterpriseRealTimeHUDDrawer';

interface HeaderProps {
  onOpenCommandPalette?: () => void;
  onToggleSidebar?: () => void;
  onOpenAiCopilot?: () => void;
  onOpenPresentation?: () => void;
  onOpenKeyboardShortcuts?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenCommandPalette,
  onToggleSidebar,
  onOpenAiCopilot,
  onOpenPresentation,
  onOpenKeyboardShortcuts
}) => {
  const {
    currentUser,
    currentRole,
    currentTenant,
    tenants,
    users,
    switchRole,
    switchTenant,
    resetAllData,
    activeModule,
    setActiveModule,
    findings,
    evidence,
    logout,
    theme,
    toggleTheme,
    productMode,
    setProductMode,
    activePersona,
    setActivePersona
  } = useGRC();
  const { showToast } = useToast();

  // Notifications are built from real records only (design audit D-01).
  const tenantId = currentTenant?.id;
  const inTenant = (r: { tenantId?: string }) => !tenantId || r.tenantId === tenantId;
  const tenantEvidence = (evidence || []).filter(inTenant);
  const tenantFindings = (findings || []).filter(inTenant);
  const notificationItems = [
    {
      key: 'evidence-review',
      count: tenantEvidence.filter((e) => e.status === 'Pending Review').length,
      title: (n: number) => `${n} evidence item${n === 1 ? '' : 's'} waiting for review`,
      detail: 'A reviewer must approve evidence before it counts.',
      module: 'evidence_centre',
      tone: 'amber' as const,
    },
    {
      key: 'evidence-expired',
      count: tenantEvidence.filter((e) => e.status === 'Expired').length,
      title: (n: number) => `${n} evidence item${n === 1 ? '' : 's'} expired`,
      detail: 'Upload a fresh copy so the control stays covered.',
      module: 'evidence_centre',
      tone: 'rose' as const,
    },
    {
      key: 'findings-open',
      count: tenantFindings.filter((f) => f.status !== 'Closed Verified').length,
      title: (n: number) => `${n} audit problem${n === 1 ? '' : 's'} still open`,
      detail: 'Each one needs a fix and a check that the fix worked.',
      module: 'findings_capa',
      tone: 'rose' as const,
    },
  ].filter((i) => i.count > 0);
  const notificationTotal = notificationItems.reduce((sum, i) => sum + i.count, 0);

  // Dedicated Theme Toggle Handler for Header (WCAG 2.2 AA Keyboard & View Transitions)
  const handleHeaderThemeToggle = (e?: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>) => {
    let coords: { x: number; y: number } | undefined;
    if (e && 'clientX' in e && e.clientX > 0 && e.clientY > 0) {
      coords = { x: e.clientX, y: e.clientY };
    } else if (e && e.currentTarget && typeof e.currentTarget.getBoundingClientRect === 'function') {
      const rect = e.currentTarget.getBoundingClientRect();
      coords = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    } else if (typeof document !== 'undefined') {
      const btn = document.getElementById('header-theme-toggle-btn');
      if (btn) {
        const rect = btn.getBoundingClientRect();
        coords = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      }
    }

    // Enhance theme toggle by wrapping theme change logic in document.startViewTransition
    const changeTheme = () => {
      toggleTheme(coords);
    };

    if (
      typeof document !== 'undefined' &&
      'startViewTransition' in document &&
      typeof (document as any).startViewTransition === 'function'
    ) {
      try {
        (document as any).startViewTransition(() => {
          changeTheme();
        });
      } catch {
        changeTheme();
      }
    } else {
      changeTheme();
    }

    showToast({
      title: theme === 'midnight' ? 'Theme: High-Contrast Light' : 'Theme: Midnight Dark',
      message: 'Visual theme toggled with smooth View Transition.',
      type: 'info'
    });
  };

  const handleHeaderThemeKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ' || e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      handleHeaderThemeToggle(e);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (theme !== 'midnight') {
        handleHeaderThemeToggle(e);
      }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (theme !== 'light') {
        handleHeaderThemeToggle(e);
      }
    }
  };

  const handleHeaderThemeKeyUp = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault();
    }
  };

  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const [tenantDropdownOpen, setTenantDropdownOpen] = useState(false);
  const [lensDropdownOpen, setLensDropdownOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [helpMenuOpen, setHelpMenuOpen] = useState(false);
  const [tenantSearchQuery, setTenantSearchQuery] = useState('');
  const [showAuditBinderModal, setShowAuditBinderModal] = useState(false);
  const [showDemoTenants, setShowDemoTenants] = useState(false);
  const [showAddOrgModal, setShowAddOrgModal] = useState(false);
  const [showRealTimeHUD, setShowRealTimeHUD] = useState(false);

  const { stats } = useEnterpriseRealTime();

  const headerRef = useRef<HTMLElement>(null);

  // Close dropdowns on click outside or Escape key
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setTenantDropdownOpen(false);
        setRoleDropdownOpen(false);
        setLensDropdownOpen(false);
        setShowNotifications(false);
        setHelpMenuOpen(false);
      }
    };
    const handleEscapeKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (tenantDropdownOpen || roleDropdownOpen || lensDropdownOpen || showNotifications || helpMenuOpen)) {
        e.stopPropagation();
        setTenantDropdownOpen(false);
        setRoleDropdownOpen(false);
        setLensDropdownOpen(false);
        setShowNotifications(false);
        setHelpMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscapeKey, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscapeKey, true);
    };
  }, [tenantDropdownOpen, roleDropdownOpen, lensDropdownOpen, showNotifications, helpMenuOpen]);

  const openFindingsCount = findings.filter(f => f.tenantId === currentTenant?.id && f.status !== 'Closed Verified').length;
  const pendingEvidenceCount = evidence.filter(e => e.tenantId === currentTenant?.id && e.status === 'Pending Review').length;

  const availableTenants = tenants.filter(t => showDemoTenants ? true : !t.isDemo);
  const filteredTenants = availableTenants.filter(t =>
    t.name.toLowerCase().includes(tenantSearchQuery.toLowerCase()) ||
    t.industryType.toLowerCase().includes(tenantSearchQuery.toLowerCase())
  );

  const personaLabels: Record<string, string> = {
    EXECUTIVE_CISO: 'CISO Lens',
    GRC_LEAD: 'GRC Lead',
    CONTRIBUTOR: 'Contributor',
    AUDITOR: 'Auditor Clean Room'
  };

  const isLight = theme === 'light';

  const getWorkspaceTitle = (mod: string) => {
    const map: Record<string, string> = {
      command_center: 'Command Center',
      executive_view: 'Executive Overview',
      guided_journey: 'Implementation Journey',
      my_work: 'My Work',
      tasks: 'Tasks & Milestones',
      governance: 'Governance',
      org_scope: 'Organization & Scope',
      departments: 'Departments & Units',
      policies: 'Policies & Standards',
      compliance: 'Compliance',
      frameworks: 'Compliance Frameworks',
      iso27001: 'ISO 27001:2022',
      mas_trm: 'MAS TRM Guidelines',
      iso42001: 'ISO 42001 AI',
      dpdp: 'DPDP Act',
      gap_assessment: 'Gap Assessment',
      risk: 'Risk Management',
      risk_assessment: 'Risk Register',
      risk_map: 'Risk Heatmap',
      controls_evidence: 'Controls & Evidence',
      control_library: 'Control Library',
      evidence_centre: 'Evidence Centre',
      evidence_upload: 'Evidence Upload',
      audit: 'Audit & Assurance',
      internal_audit: 'Internal Audit',
      auditor_portal: 'Auditor Clean Room',
      findings_capa: 'Findings & Non-Conformities',
      remediation_desk: 'Remediation Desk',
      assets_third_parties: 'Assets & Third Parties',
      assets: 'Asset Inventory',
      vendors: 'Vendor Risk (TPRM)',
      reports_insights: 'Reports & Insights',
      trust_center: 'Customer Trust Center',
      customer_trust_center: 'Customer Trust Center',
      trust: 'Customer Trust Center',
      ciso_executive_summary: 'CISO 1-Pager',
      compliance_heatmap: 'Compliance Heatmap',
      skanda_intelligence: 'Skanda Intelligence',
      brandguard: 'BrandGuard Hub',
      settings: 'Settings & Security',
      settings_users: 'Users & Permissions'
    };
    return map[mod] || 'Command Center';
  };

  const currentUserName = currentUser?.name || 'Arjun Mehta';
  const currentUserEmail = currentUser?.email || 'arjun.mehta@skanda.security';
  const currentUserInitials = currentUserName
    .split(' ')
    .filter(Boolean)
    .map(n => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'AM';

  const getRoleDisplayName = (r: string) => {
    switch (r) {
      case 'SUPER_ADMIN':
      case 'SUPER_ADMINISTRATOR':
        return 'Super Admin / CTO';
      case 'COMPANY_ADMIN':
      case 'CISO':
        return 'Chief InfoSec Officer';
      case 'PLATFORM_AUDITOR':
      case 'EXTERNAL_AUDITOR':
        return 'Lead External Auditor';
      case 'INTERNAL_AUDITOR':
        return 'Lead Internal Auditor';
      case 'DEPARTMENT_CONTRIBUTOR':
      case 'EMPLOYEE':
        return 'Security Contributor';
      case 'EXECUTIVE_VIEWER':
        return 'Executive Board Member';
      default:
        return r.replace(/_/g, ' ');
    }
  };

  const currentRoleDisplayName = getRoleDisplayName(currentRole);

  const rbacPersonaOptions: Array<{
    role: UserRole;
    label: string;
    badge: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      role: 'COMPANY_ADMIN',
      label: 'CISO Admin',
      badge: 'Tenant Admin',
      desc: 'Governance, Policy Signoff & SoA Baseline',
      icon: ShieldCheck
    },
    {
      role: 'PLATFORM_AUDITOR',
      label: 'Lead Auditor',
      badge: 'Independent',
      desc: 'External Clean Room & SoA Verification',
      icon: CheckCircle2
    },
    {
      role: 'INTERNAL_AUDITOR',
      label: 'Internal Auditor',
      badge: 'Assurance',
      desc: '3 Lines of Defense & Control Testing',
      icon: UserCheck
    },
    {
      role: 'DEPARTMENT_CONTRIBUTOR',
      label: 'Contributor',
      badge: 'Operations',
      desc: 'Control Remediation & Evidence Ingestion',
      icon: Activity
    },
    {
      role: 'EXECUTIVE_VIEWER',
      label: 'Executive Board',
      badge: 'C-Suite',
      desc: 'Board Risk Posture & Executive 1-Pager',
      icon: Sparkles
    }
  ];

  return (
    <header
      ref={headerRef}
      id="app-top-header"
      className={`app-header relative shrink-0 z-50 h-[54px] w-full border-b backdrop-blur-md select-none transition-colors duration-200 ${
        isLight
          ? 'bg-white/95 border-slate-200 text-slate-900 shadow-xs'
          : 'bg-[#0f172a]/95 border-slate-800 text-slate-100 shadow-xs'
      }`}
    >
      <div className="w-full max-w-full px-2 sm:px-3 lg:px-4 h-full flex items-center justify-between gap-2 overflow-visible">
        
        {/* ==================================================================== */}
        {/* 1. LEFT ZONE: Brand Logo & Real-Time CCM Indicator                   */}
        {/* ==================================================================== */}
        <div className="flex items-center space-x-2 sm:space-x-2.5 shrink-0">
          {onToggleSidebar && (
            <button
              id="header-sidebar-toggle-btn"
              type="button"
              onClick={onToggleSidebar}
              className={`p-1.5 rounded-lg transition shrink-0 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer ${
                isLight
                  ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
              title="Toggle Navigation Sidebar (Alt+S)"
              aria-label="Toggle Navigation Sidebar"
            >
              <Menu className="w-4.5 h-4.5" />
            </button>
          )}

          {/* Logo & Brand Name */}
          <button
            type="button"
            onClick={() => setActiveModule('command_center')}
            className="flex items-center space-x-2 cursor-pointer focus:outline-none group text-left select-none"
            title="Go to Home"
          >
            <span className="sr-only sm:hidden">SKANDA home</span>
            <div className="w-7.5 h-7.5 rounded-lg bg-gradient-to-tr from-[#0F2747] to-[#1E3A8A] dark:from-[#1E3A8A] dark:to-[#2563EB] flex items-center justify-center shadow-md shadow-blue-900/20 shrink-0 transition-transform group-hover:scale-105">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div className="hidden sm:flex flex-col">
              <span className="font-extrabold tracking-tight text-sm leading-tight uppercase font-sans">
                SKANDA
              </span>
              <span className={`text-xs font-mono font-bold tracking-widest uppercase ${
                isLight ? 'text-slate-500' : 'text-slate-400'
              }`}>
                Enterprise GRC
              </span>
            </div>
          </button>

          {/* Current Workspace Breadcrumb (Displayed in secondary Consultant Guidance bar; kept hidden here to prevent header squashing) */}
          <div className="hidden items-center space-x-1.5 pl-2 border-l border-slate-200 dark:border-slate-800 min-w-0">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[130px] xl:max-w-[180px]">
              {getWorkspaceTitle(activeModule)}
            </span>
          </div>

          {/* High-End Enterprise SaaS Subscription & Region Pill */}
          <button
            onClick={() => setActiveModule('saas_hub' as any)}
            className={`hidden items-center space-x-1.5 px-2 py-1 h-7.5 rounded-lg border text-xs font-bold transition focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer ${
              isLight
                ? 'bg-gradient-to-r from-indigo-50 to-purple-50 text-indigo-900 border-indigo-300 hover:border-indigo-400'
                : 'bg-gradient-to-r from-indigo-950/80 to-purple-950/80 text-indigo-300 border-indigo-500/40 hover:border-indigo-400'
            }`}
            title="Enterprise SaaS Plan: APEX GLOBAL · Click to manage subscriptions, usage meters & regional residency"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span className="font-extrabold uppercase tracking-wider text-xs">APEX GLOBAL</span>
            <span className="text-xs font-mono opacity-80 flex items-center space-x-1">
              <CountryFlag countryCode="SG" className="w-3.5 h-2.5 inline-block" />
              <span>AWS · 99.99%</span>
            </span>
          </button>
        </div>

        {/* ==================================================================== */}
        {/* 2. CENTER ZONE: Command Palette Search                               */}
        {/* ==================================================================== */}
        <div className="flex items-center space-x-2 flex-1 min-w-[96px] sm:min-w-[160px] max-w-sm lg:max-w-md mx-1 sm:mx-3 shrink">
          {/* Global Search Bar */}
          <button
            id="header-global-search-btn"
            data-tour="header-search"
            type="button"
            onClick={onOpenCommandPalette}
            className={`flex items-center justify-between h-8 w-full min-w-0 px-2.5 sm:px-3 rounded-lg border text-xs transition cursor-pointer overflow-hidden focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
              isLight
                ? 'bg-slate-50 hover:bg-white border-slate-300 text-slate-700 hover:border-slate-400'
                : 'bg-slate-900 hover:bg-slate-800/80 border-slate-700/80 text-slate-300 hover:border-slate-600'
            }`}
          >
            <div className="flex items-center space-x-1.5 min-w-0 overflow-hidden pr-2">
              <Search className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <span className="truncate font-medium text-xs">
                <span className="hidden md:inline">Search controls, risks, evidence, policies...</span>
                <span className="md:hidden">Search SKANDA...</span>
              </span>
            </div>
            <kbd className={`shrink-0 inline-flex items-center px-1.5 py-0.5 text-xs font-mono rounded font-semibold ${
              isLight
                ? 'bg-white text-slate-500 border border-slate-300'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}>
              ⌘K
            </kbd>
          </button>
        </div>

        {/* ==================================================================== */}
        {/* 3. RIGHT ZONE: Organization Switcher, Audit Pack CTA, Utilities & AM */}
        {/* ==================================================================== */}
        <div className="flex items-center space-x-1 sm:space-x-1.5 shrink-0">
          
          {/* Organization / Tenant Switcher */}
          <div className="relative shrink-0">
            <button
              id="header-org-selector-btn"
              type="button"
              onClick={() => {
                setTenantDropdownOpen(!tenantDropdownOpen);
                setRoleDropdownOpen(false);
                setShowNotifications(false);
              }}
              title={currentTenant ? `${currentTenant.name} (${currentTenant.industryType})` : 'SKANDA Global Operations Ltd'}
              aria-label={`Organisation: ${currentTenant?.name || 'SKANDA Global'}. Switch organisation`}
              className={`flex items-center space-x-1.5 px-2 sm:px-2.5 py-1 h-8 rounded-lg border text-xs font-semibold transition max-w-[110px] sm:max-w-[140px] xl:max-w-[160px] min-w-0 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer ${
                isLight
                  ? 'bg-white hover:bg-slate-50 text-slate-900 border-slate-300'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-100 border-slate-700'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <span className="truncate text-xs font-semibold hidden xl:inline">
                {currentTenant ? currentTenant.name.replace(' Operations Ltd', '').replace(' Solutions Ltd', '').replace(' Global Holdings Ltd', '') : 'SKANDA Global'}
              </span>
              <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
            </button>

            {/* Tenant Selection Dropdown */}
            <AnimatePresence>
              {tenantDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className={`absolute right-0 mt-2 w-80 max-h-[85vh] flex flex-col rounded-2xl border shadow-2xl py-1 z-50 overflow-hidden ${
                    isLight ? 'bg-white border-slate-200 text-slate-900 shadow-slate-900/15' : 'bg-slate-900 border-slate-700 text-white shadow-black/60'
                  }`}
                >
                <div className="p-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <input
                    type="text"
                    placeholder="Search organization..."
                    value={tenantSearchQuery}
                    onChange={e => setTenantSearchQuery(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setTenantDropdownOpen(false);
                      setShowAddOrgModal(true);
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shrink-0 flex items-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New</span>
                  </button>
                </div>

                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredTenants.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-400">
                      No organizations found
                    </div>
                  ) : (
                    filteredTenants.map(t => {
                      const hasDuplicateName = filteredTenants.some(other => other.id !== t.id && other.name === t.name);
                      return (
                      <button
                        key={t.id}
                        onClick={() => {
                          switchTenant(t.id);
                          setTenantDropdownOpen(false);
                          showToast({ title: `Switched to ${t.name}`, type: 'success' });
                        }}
                        className={`w-full text-left px-3.5 py-2.5 text-xs transition flex items-center justify-between cursor-pointer ${
                          t.id === currentTenant?.id
                            ? 'bg-indigo-50 dark:bg-indigo-950/60 font-bold text-indigo-600 dark:text-indigo-400'
                            : isLight
                            ? 'hover:bg-slate-50 text-slate-800'
                            : 'hover:bg-slate-800 text-slate-200'
                        }`}
                      >
                        <div className="flex flex-col min-w-0 pr-2">
                          <span className="truncate font-semibold" title={`${t.name} (${t.id})`}>
                            {t.name}
                          </span>
                          <span className="text-xs text-slate-400 truncate">
                            {hasDuplicateName ? `#${t.id.replace(/^tenant_/, '')} · ${t.industryType}` : t.industryType}
                          </span>
                        </div>
                        <span className="text-xs font-mono font-bold text-indigo-500 shrink-0">
                          {t.readinessScore || 85}%
                        </span>
                      </button>
                      );
                    })
                  )}
                </div>

                <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400">
                  <button
                    type="button"
                    onClick={() => {
                      setTenantDropdownOpen(false);
                      setShowAddOrgModal(true);
                    }}
                    className="font-semibold text-indigo-500 hover:underline cursor-pointer"
                  >
                    + Register Organization
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDemoTenants(prev => !prev)}
                    className="underline text-xs cursor-pointer"
                  >
                    {showDemoTenants ? 'Hide Demo Orgs' : 'Show Demo Orgs'}
                  </button>
                </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Primary Action CTA: Consolidated Audit Binder Package (ZIP) */}
          <button
            id="header-audit-binder-btn"
            type="button"
            onClick={() => setShowAuditBinderModal(true)}
            className="hidden 2xl:inline-flex items-center space-x-1.5 px-2.5 py-1 h-8 rounded-lg font-bold text-xs text-white bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 transition shadow-xs hover:shadow-indigo-500/20 cursor-pointer shrink-0 whitespace-nowrap"
            title="Generate One-Click Consolidated Audit Binder (ZIP Evidence Dossier)"
          >
            <FolderArchive className="w-3.5 h-3.5 text-white shrink-0" />
            <span>Audit Pack</span>
            <span className="text-xs font-mono px-1 py-0.2 rounded bg-white/20 text-white font-bold shrink-0">
              ZIP
            </span>
          </button>

          {/* AI Copilot Quick Launch */}
          <button
            id="header-ai-copilot-btn"
            data-tour="header-copilot"
            type="button"
            onClick={() => {
              if (onOpenAiCopilot) onOpenAiCopilot();
              window.dispatchEvent(new CustomEvent('open-skanda-copilot'));
            }}
            className={`p-1.5 h-8 w-8 rounded-lg border flex items-center justify-center relative transition cursor-pointer shrink-0 ${
              isLight
                ? 'text-slate-700 hover:bg-slate-100 border-slate-300'
                : 'text-slate-200 hover:bg-slate-800 border-slate-700'
            }`}
            title="Open Skanda GRC AI Copilot (⌘J)"
            aria-label="Open Skanda GRC AI Copilot"
          >
            <div className="relative">
              <SkandaGRCopilotIcon size={16} status="online" animate={false} />
              <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400 ring-1 ring-white dark:ring-slate-900" />
            </div>
          </button>

          {/* Executive Pitch Deck (Accessible via Help menu and Alt+P) */}
          <button
            id="header-pitch-deck-btn"
            type="button"
            onClick={() => {
              if (onOpenPresentation) onOpenPresentation();
              else window.dispatchEvent(new CustomEvent('open-skanda-presentation'));
            }}
            className={`hidden p-1.5 h-8 w-8 rounded-lg border items-center justify-center transition cursor-pointer shrink-0 ${
              isLight
                ? 'text-slate-700 hover:bg-slate-100 border-slate-300'
                : 'text-slate-200 hover:bg-slate-800 border-slate-700'
            }`}
            title="Executive Presentation & Client Pitch Deck (PPTX / PDF)"
          >
            <Presentation className="w-3.5 h-3.5 text-indigo-500" />
          </button>

          {/* Notification Bell */}
          <div className="relative shrink-0">
            <button
              id="header-notifications-btn"
              type="button"
              onClick={() => {
                setShowNotifications(!showNotifications);
                setTenantDropdownOpen(false);
                setRoleDropdownOpen(false);
              }}
              className={`p-1.5 h-8 w-8 rounded-lg border relative flex items-center justify-center transition cursor-pointer ${
                isLight
                  ? 'text-slate-700 hover:bg-slate-100 border-slate-300'
                  : 'text-slate-200 hover:bg-slate-800 border-slate-700'
              }`}
              title="Notifications"
              aria-label={notificationTotal > 0 ? `Notifications: ${notificationTotal} need attention` : 'Notifications: nothing needs attention'}
            >
              <Bell className="w-3.5 h-3.5" />
              {notificationTotal > 0 && (
                <span aria-hidden="true" className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-xs font-bold leading-[18px] text-center ring-1 ring-white dark:ring-slate-900">
                  {notificationTotal > 99 ? '99+' : notificationTotal}
                </span>
              )}
            </button>

            {/* Notifications Dropdown Panel */}
            <AnimatePresence>
              {showNotifications && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className={`absolute right-0 mt-2 w-80 max-h-[85vh] overflow-y-auto scrollbar-thin rounded-2xl shadow-2xl p-3.5 z-50 border ${
                    isLight ? 'bg-white border-slate-200 text-slate-900 shadow-slate-900/15' : 'bg-slate-900 border-slate-700 text-white shadow-black/60'
                  }`}
                >
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800 mb-2.5">
                    <span className="text-sm font-semibold">Notifications</span>
                  </div>
                  {notificationItems.length === 0 ? (
                    <p className="text-sm text-slate-700 dark:text-slate-300 py-4 text-center">Nothing needs your attention right now.</p>
                  ) : (
                    <ul className="space-y-2">
                      {notificationItems.map((item) => (
                        <li key={item.key}>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveModule(item.module);
                              setShowNotifications(false);
                            }}
                            className={`w-full text-left p-3 rounded-lg border transition cursor-pointer ${
                              item.tone === 'rose'
                                ? 'bg-rose-50 border-rose-200 hover:bg-rose-100 dark:bg-rose-950/30 dark:border-rose-900'
                                : 'bg-amber-50 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/30 dark:border-amber-900'
                            }`}
                          >
                            <span className="block text-sm font-semibold text-slate-900 dark:text-white">{item.title(item.count)}</span>
                            <span className="block text-xs text-slate-700 dark:text-slate-300 mt-0.5">{item.detail}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Customer Trust Center Button (Accessible via Help menu and Sidebar) */}
          <button
            id="header-trust-center-btn"
            type="button"
            onClick={(e) => {
              if (e.shiftKey || e.altKey) {
                setActiveModule('trust_center');
              } else {
                window.dispatchEvent(new CustomEvent('open-skanda-trust-center'));
              }
            }}
            className={`hidden items-center space-x-1.5 px-2.5 py-1 h-8 rounded-lg border text-xs font-semibold transition cursor-pointer shrink-0 ${
              activeModule === 'trust_center'
                ? isLight
                  ? 'text-blue-700 bg-blue-100 border-blue-400 ring-2 ring-blue-500/30'
                  : 'text-blue-300 bg-blue-950/80 border-blue-600 ring-2 ring-blue-500/30'
                : isLight
                ? 'text-emerald-700 bg-emerald-50/70 hover:bg-emerald-100 border-emerald-300'
                : 'text-emerald-300 bg-emerald-950/40 hover:bg-emerald-900/50 border-emerald-700/50'
            }`}
            title="Customer Trust Center: Security, DPDP & ISO Compliance Posture (Shift+Click for Full Portal)"
            aria-label="Customer Trust Center"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span className="text-xs font-bold">Trust Center</span>
          </button>

          {/* Keyboard Shortcuts Trigger Button (Accessible via ?, Cmd+/, and Help menu) */}
          <button
            id="header-keyboard-shortcuts-btn"
            data-testid="header-keyboard-shortcuts-btn"
            type="button"
            onClick={() => {
              if (onOpenKeyboardShortcuts) {
                onOpenKeyboardShortcuts();
              } else {
                window.dispatchEvent(new CustomEvent('open-keyboard-shortcuts'));
              }
            }}
            className={`hidden p-1.5 h-8 w-8 rounded-lg border items-center justify-center transition cursor-pointer shrink-0 ${
              isLight
                ? 'text-slate-700 hover:bg-slate-100 border-slate-300'
                : 'text-slate-200 hover:bg-slate-800 border-slate-700'
            }`}
            title="Keyboard Shortcuts (? or ⌘/)"
            aria-label="Keyboard Shortcuts (? or Cmd+/)"
          >
            <Keyboard className="w-3.5 h-3.5 text-slate-500 hover:text-slate-900 dark:hover:text-white" />
          </button>

          {/* Global Header Help & Navigation Aids Menu */}
          <div className="relative shrink-0">
            <button
              id="header-help-guide-btn"
              data-tour="header-help"
              data-testid="header-help-menu-btn"
              type="button"
              onClick={() => {
                setHelpMenuOpen(prev => !prev);
                setRoleDropdownOpen(false);
                setTenantDropdownOpen(false);
                setShowNotifications(false);
              }}
              className={`p-1.5 h-8 w-8 rounded-lg border flex items-center justify-center transition cursor-pointer select-none focus:outline-none focus:ring-2 focus:ring-indigo-500/50 ${
                helpMenuOpen
                  ? isLight
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-300 ring-2 ring-indigo-500/20'
                    : 'bg-indigo-950/80 text-indigo-300 border-indigo-700 ring-2 ring-indigo-500/20'
                  : isLight
                  ? 'text-slate-700 hover:bg-slate-100 border-slate-300'
                  : 'text-slate-200 hover:bg-slate-800 border-slate-700'
              }`}
              title="Help, Navigation Aids & Keyboard Shortcuts"
              aria-label="Help, Navigation Aids & Keyboard Shortcuts"
              aria-haspopup="menu"
              aria-expanded={helpMenuOpen}
            >
              <HelpCircle className="w-3.5 h-3.5 text-slate-500 hover:text-slate-900 dark:hover:text-white" />
            </button>

            {/* Global Header Help Menu Dropdown */}
            <AnimatePresence>
              {helpMenuOpen && (
                <motion.div
                  id="header-help-menu-dropdown"
                  data-testid="header-help-menu-dropdown"
                  role="menu"
                  aria-orientation="vertical"
                  aria-labelledby="header-help-guide-btn"
                  initial={{ opacity: 0, scale: 0.95, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className={`absolute right-0 mt-2 w-72 rounded-2xl border shadow-2xl p-2 z-50 ${
                    isLight ? 'bg-white border-slate-200 text-slate-900 shadow-slate-900/15' : 'bg-slate-900 border-slate-700 text-white shadow-black/60'
                  }`}
                >
                <div className="px-2.5 py-1.5 border-b border-slate-100 dark:border-slate-800 mb-1">
                  <div className="text-xs font-mono uppercase font-bold tracking-wider text-slate-400">
                    Help & Navigation Aids
                  </div>
                </div>

                {/* Keyboard Shortcuts Entry */}
                <button
                  id="header-help-menu-shortcuts-item"
                  data-testid="header-help-shortcuts-item"
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setHelpMenuOpen(false);
                    if (onOpenKeyboardShortcuts) {
                      onOpenKeyboardShortcuts();
                    } else {
                      window.dispatchEvent(new CustomEvent('open-keyboard-shortcuts'));
                    }
                  }}
                  className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition cursor-pointer group ${
                    isLight
                      ? 'hover:bg-indigo-50/80 text-slate-800 hover:text-indigo-950'
                      : 'hover:bg-indigo-950/50 text-slate-200 hover:text-white'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                    <div className={`p-1.5 rounded-lg border ${
                      isLight ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-indigo-950 border-indigo-800 text-indigo-400'
                    }`}>
                      <Keyboard className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-tight flex items-center gap-1.5">
                        <span>Keyboard Shortcuts</span>
                      </div>
                      <div className="text-xs text-slate-400 truncate mt-0.5">
                        View hotkeys & accessibility aids
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1 shrink-0">
                    <kbd className={`px-1.5 py-0.5 rounded border text-xs font-mono font-semibold ${
                      isLight ? 'bg-slate-100 border-slate-300 text-slate-700' : 'bg-slate-800 border-slate-700 text-slate-300'
                    }`}>
                      ?
                    </kbd>
                  </div>
                </button>

                {/* Platform Tour & Welcome Guide */}
                <button
                  id="header-help-menu-welcome-guide-item"
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setHelpMenuOpen(false);
                    window.dispatchEvent(new CustomEvent('open-skanda-welcome-guide'));
                  }}
                  className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition cursor-pointer group ${
                    isLight
                      ? 'hover:bg-slate-100 text-slate-800'
                      : 'hover:bg-slate-800 text-slate-200'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                    <div className={`p-1.5 rounded-lg border ${
                      isLight ? 'bg-amber-50 border-amber-200 text-amber-600' : 'bg-amber-950 border-amber-800 text-amber-400'
                    }`}>
                      <Compass className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-tight">
                        Welcome Guide & Tour
                      </div>
                      <div className="text-xs text-slate-400 truncate mt-0.5">
                        Interactive GRC platform tour
                      </div>
                    </div>
                  </div>
                </button>

                {/* Executive Presentation Deck */}
                <button
                  id="header-help-menu-presentation-item"
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setHelpMenuOpen(false);
                    if (onOpenPresentation) {
                      onOpenPresentation();
                    } else {
                      window.dispatchEvent(new CustomEvent('open-skanda-presentation'));
                    }
                  }}
                  className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition cursor-pointer group ${
                    isLight
                      ? 'hover:bg-slate-100 text-slate-800'
                      : 'hover:bg-slate-800 text-slate-200'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                    <div className={`p-1.5 rounded-lg border ${
                      isLight ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-blue-950 border-blue-800 text-blue-400'
                    }`}>
                      <Presentation className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-tight">
                        Executive Pitch Deck
                      </div>
                      <div className="text-xs text-slate-400 truncate mt-0.5">
                        Board-level compliance slides
                      </div>
                    </div>
                  </div>
                  <kbd className={`px-1.5 py-0.5 rounded border text-xs font-mono font-semibold ${
                    isLight ? 'bg-slate-100 border-slate-300 text-slate-700' : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}>
                    Alt+P
                  </kbd>
                </button>

                {/* Customer Trust Center */}
                <button
                  id="header-help-menu-trust-center-item"
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setHelpMenuOpen(false);
                    window.dispatchEvent(new CustomEvent('open-skanda-trust-center'));
                  }}
                  className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition cursor-pointer group ${
                    isLight
                      ? 'hover:bg-slate-100 text-slate-800'
                      : 'hover:bg-slate-800 text-slate-200'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                    <div className={`p-1.5 rounded-lg border ${
                      isLight ? 'bg-emerald-50 border-emerald-200 text-emerald-600' : 'bg-emerald-950 border-emerald-800 text-emerald-400'
                    }`}>
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-tight">
                        Customer Trust Center
                      </div>
                      <div className="text-xs text-slate-400 truncate mt-0.5">
                        Real-time ISO & DPDP status
                      </div>
                    </div>
                  </div>
                </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Theme Toggle Button & Mode Indicator (WCAG 2.2 AA Compliant) — in the profile menu on phones */}
          <div className="shrink-0 hidden sm:flex items-center space-x-1.5">
            <button
              id="header-theme-toggle-btn"
              data-testid="header-theme-toggle-btn"
              type="button"
              onClick={handleHeaderThemeToggle}
              onKeyDown={handleHeaderThemeKeyDown}
              onKeyUp={handleHeaderThemeKeyUp}
              className={`focus-ring relative flex items-center justify-center w-8 h-8 rounded-lg border text-xs font-semibold shadow-xs group transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] cursor-pointer select-none focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900 ${
                isLight
                  ? 'bg-amber-50 hover:bg-amber-100/90 text-amber-950 border-amber-300/90 shadow-amber-900/5'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white border-slate-700 shadow-slate-950/20'
              }`}
              title={`Toggle theme (currently ${isLight ? 'Light' : 'Midnight'}). Press Space or Enter to switch.`}
              aria-label="Toggle theme"
              aria-pressed={!isLight}
            >
              {/* Inner container to hold animated icons without clipping button's visible focus ring */}
              <span className="relative flex items-center justify-center w-full h-full overflow-hidden rounded-[inherit] pointer-events-none">
                {/* Light Mode Icon Layer */}
                <span
                  className={`flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${
                    isLight
                      ? 'opacity-100 scale-100 rotate-0 translate-y-0'
                      : 'opacity-0 scale-75 -rotate-45 translate-y-2 pointer-events-none absolute'
                  }`}
                >
                  <Sun className="w-4 h-4 text-amber-600 shrink-0 group-hover:rotate-45 transition-transform duration-300" />
                </span>

                {/* Midnight Dark Mode Icon Layer */}
                <span
                  className={`flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${
                    !isLight
                      ? 'opacity-100 scale-100 rotate-0 translate-y-0'
                      : 'opacity-0 scale-75 rotate-45 -translate-y-2 pointer-events-none absolute'
                  }`}
                >
                  <Moon className="w-4 h-4 text-indigo-400 shrink-0 group-hover:-rotate-12 transition-transform duration-300" />
                </span>
              </span>
            </button>

            {/* Subtle Visual Active Theme Mode Indicator (Kept hidden to prevent horizontal crowding) */}
            <span
              id="header-active-theme-indicator"
              data-testid="header-active-theme-indicator"
              aria-hidden="true"
              className={`hidden items-center space-x-1.5 px-2 py-1 rounded-md border text-xs font-mono font-medium tracking-tight select-none transition-colors duration-200 ${
                isLight
                  ? 'bg-slate-50/90 text-slate-600 border-slate-200 shadow-2xs'
                  : 'bg-slate-900/90 text-slate-300 border-slate-800 shadow-2xs'
              }`}
              title={`Current active theme: ${isLight ? 'Light' : 'Midnight'}`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
                  isLight
                    ? 'bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.6)]'
                    : 'bg-indigo-400 shadow-[0_0_6px_rgba(129,140,248,0.6)]'
                }`}
              />
              <span className="capitalize">{isLight ? 'Light' : 'Midnight'}</span>
            </span>
          </div>

          {/* Global Premium Multilingual Language Selector (in the profile menu on smaller screens) */}
          <div className="shrink-0 hidden lg:block">
            <LanguageSelector theme={theme} />
          </div>

          {/* Font & Contrast Readability (1-Click Accessibility Trigger) */}
          <div className="shrink-0 hidden lg:flex items-center">
            <FontReadabilityMenu />
          </div>

          {/* User Profile Avatar & Role Menu */}
          <div className="relative shrink-0">
            <button
              id="header-user-profile-btn"
              data-testid="header-user-profile-btn"
              type="button"
              onClick={() => {
                setRoleDropdownOpen(prev => !prev);
                setTenantDropdownOpen(false);
                setShowNotifications(false);
                setHelpMenuOpen(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setRoleDropdownOpen(prev => !prev);
                  setTenantDropdownOpen(false);
                  setShowNotifications(false);
                  setHelpMenuOpen(false);
                }
              }}
              className={`flex items-center space-x-1.5 pl-1.5 sm:pl-2 pr-1 sm:pr-1.5 border-l h-8 cursor-pointer transition select-none focus:outline-none focus:ring-2 focus:ring-indigo-500/40 rounded-r-lg ${
                roleDropdownOpen
                  ? isLight
                    ? 'border-indigo-400 bg-indigo-50/80 text-indigo-900 ring-1 ring-indigo-500/30'
                    : 'border-indigo-500 bg-indigo-950/60 text-indigo-200 ring-1 ring-indigo-500/40'
                  : isLight
                  ? 'border-slate-300 hover:bg-slate-100/80 text-slate-800'
                  : 'border-slate-800 hover:bg-slate-800/80 text-slate-200'
              }`}
              title={`${currentUserName} • ${currentRoleDisplayName} (Click to open profile & switch personas)`}
              aria-label="User Profile, Security Posture & Role Switcher"
              aria-expanded={roleDropdownOpen}
              aria-haspopup="menu"
            >
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-600 flex items-center justify-center text-white font-extrabold text-xs ring-2 ring-indigo-500/30 shadow-xs shrink-0 tracking-tight">
                {currentUserInitials}
              </div>
              {/* User Name & Role hidden in header bar to match Image 5; full details displayed in profile drawer */}
              <div className="hidden text-left min-w-0 pr-1">
                <div className="text-xs font-bold leading-tight truncate max-w-[120px]">
                  {currentUserName}
                </div>
                <div className="text-xs text-slate-400 font-medium leading-none truncate mt-0.5 max-w-[120px]">
                  {currentRoleDisplayName}
                </div>
              </div>
              <ChevronDown
                className={`hidden sm:block w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${
                  roleDropdownOpen ? 'rotate-180 text-indigo-400' : ''
                }`}
              />
            </button>

            {/* Profile & Security Drawer */}
            <AnimatePresence>
              {roleDropdownOpen && (
                <motion.div
                  id="header-user-profile-dropdown"
                  data-testid="header-user-profile-dropdown"
                  role="menu"
                  aria-orientation="vertical"
                  aria-labelledby="header-user-profile-btn"
                  initial={{ opacity: 0, scale: 0.95, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className={`absolute right-0 top-full mt-2 w-88 max-w-[calc(100vw-2rem)] max-h-[85vh] overflow-y-auto scrollbar-thin rounded-2xl border shadow-2xl p-3.5 z-50 ${
                    isLight
                      ? 'bg-white border-slate-200 text-slate-900 shadow-slate-900/15 ring-1 ring-slate-900/5'
                      : 'bg-slate-900/98 backdrop-blur-xl border-slate-700/80 text-white shadow-black/80 ring-1 ring-white/10'
                  }`}
                >
                  {/* Header Profile Info */}
                  <div className="pb-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-600 flex items-center justify-center text-white font-extrabold text-sm ring-2 ring-indigo-500/40 shadow-sm shrink-0">
                        {currentUserInitials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold truncate flex items-center gap-1.5">
                          <span className="truncate">{currentUserName}</span>
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Active Online Session" />
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {currentUserEmail}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 font-bold shrink-0">
                      {currentRole}
                    </span>
                  </div>

                  {/* System Trust & Session Security Badges */}
                  <div className="py-2.5 border-b border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2 text-xs uppercase font-bold tracking-wider text-slate-400">
                      <span>Zero-Trust Session Posture</span>
                      <span className="text-emerald-500 font-mono lowercase">verified</span>
                    </div>
                    <div className="flex items-center space-x-2 text-xs text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-lg">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                      <span className="truncate">Hardware MFA Token Active (FIDO2 WebAuthn)</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1 text-xs text-slate-500 dark:text-slate-400 font-mono">
                      <span className="truncate">Protocol: TLS 1.3 Strict</span>
                      <span className="truncate text-right">Cluster: PROD-SG1</span>
                    </div>
                  </div>

                  {/* Switch Active Role / RBAC Persona */}
                  <div className="py-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs uppercase font-bold tracking-wider text-slate-400">
                        Switch Active RBAC Persona
                      </span>
                      <span className="text-xs font-mono text-indigo-400 font-semibold">
                        Instant Hot-Swap
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {rbacPersonaOptions.map(r => {
                        const Icon = r.icon;
                        const isSelected = currentRole === r.role || (r.role === 'COMPANY_ADMIN' && currentRole === 'SUPER_ADMIN');
                        return (
                          <button
                            key={r.role}
                            type="button"
                            onClick={() => {
                              switchRole(r.role);
                              setRoleDropdownOpen(false);
                              showToast({
                                title: `Switched persona to ${r.label}`,
                                type: 'success'
                              });
                            }}
                            className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition cursor-pointer border ${
                              isSelected
                                ? 'bg-indigo-600/15 border-indigo-500/50 text-indigo-400 dark:text-indigo-200 shadow-sm'
                                : isLight
                                ? 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                                : 'bg-slate-800/60 hover:bg-slate-800 text-slate-300 border-slate-700/60 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                              <div className={`p-1.5 rounded-lg shrink-0 ${
                                isSelected
                                  ? 'bg-indigo-600 text-white'
                                  : isLight ? 'bg-white text-slate-600 shadow-2xs' : 'bg-slate-700/80 text-slate-300'
                              }`}>
                                <Icon className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate flex items-center gap-1.5">
                                  <span>{r.label}</span>
                                  {isSelected && (
                                    <span className="text-xs font-mono uppercase px-1 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-bold">
                                      Active
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-400 truncate">
                                  {r.desc}
                                </div>
                              </div>
                            </div>
                            <span className="text-xs font-mono px-1.5 py-0.5 rounded border border-slate-700/60 text-slate-400 shrink-0">
                              {r.badge}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Active Organization Context & Switcher Link */}
                  <div className="py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center space-x-2 min-w-0">
                      <Building2 className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs text-slate-400 uppercase font-bold tracking-wider">
                          Active Organization
                        </div>
                        <div className="text-xs font-bold truncate">
                          {currentTenant?.name || 'SKANDA Global Operations'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setRoleDropdownOpen(false);
                        setTenantDropdownOpen(true);
                      }}
                      className={`text-xs font-semibold px-2 py-1 rounded-lg border transition cursor-pointer shrink-0 ${
                        isLight
                          ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                      }`}
                    >
                      Switch Org
                    </button>
                  </div>

                  {/* Fast Navigation & Executive Switching */}
                  <div className="py-2 border-b border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveModule('ciso_executive_summary');
                        setRoleDropdownOpen(false);
                      }}
                      className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer text-xs ${
                        isLight ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-slate-800 text-slate-300'
                      }`}
                    >
                      <Sparkles className="w-3 h-3 text-indigo-400 shrink-0" />
                      <span className="truncate">CISO 1-Pager</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveModule('settings');
                        setRoleDropdownOpen(false);
                      }}
                      className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer text-xs ${
                        isLight ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-slate-800 text-slate-300'
                      }`}
                    >
                      <Settings className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">Settings & Security</span>
                    </button>
                  </div>

                  {/* Keyboard Shortcuts Helper */}
                  <div className="py-2 border-b border-slate-200 dark:border-slate-800">
                    <button
                      id="header-profile-shortcuts-btn"
                      type="button"
                      onClick={() => {
                        setRoleDropdownOpen(false);
                        if (onOpenKeyboardShortcuts) {
                          onOpenKeyboardShortcuts();
                        } else {
                          window.dispatchEvent(new CustomEvent('open-keyboard-shortcuts'));
                        }
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer select-none ${
                        isLight
                          ? 'hover:bg-slate-100 text-slate-700'
                          : 'hover:bg-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        <Keyboard className="w-3.5 h-3.5 text-indigo-500" />
                        <span>Keyboard Shortcuts</span>
                      </div>
                      <kbd className={`text-xs font-mono px-1.5 py-0.5 rounded border ${
                        isLight ? 'bg-slate-100 border-slate-300 text-slate-600' : 'bg-slate-800 border-slate-700 text-slate-300'
                      }`}>
                        ?
                      </kbd>
                    </button>
                  </div>

                  {/* Display options (shown here on screens narrower than 1024px) */}
                  <div className="lg:hidden pt-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleTheme()}
                        className="sm:hidden h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                      >
                        {isLight ? 'Dark theme' : 'Light theme'}
                      </button>
                      <LanguageSelector theme={theme} />
                    </div>
                    <FontReadabilityMenu dropUp />
                  </div>

                  {/* Sign Out Action */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setRoleDropdownOpen(false);
                        showToast({ title: 'Signed out successfully', type: 'info' });
                      }}
                      className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out of Portal</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Embedded Enterprise Modals */}
      <EnterpriseRealTimeHUDDrawer
        isOpen={showRealTimeHUD}
        onClose={() => setShowRealTimeHUD(false)}
      />

      {showAuditBinderModal && (
        <React.Suspense fallback={null}>
      <UnifiedAuditBinderModal
        isOpen={showAuditBinderModal}
        onClose={() => setShowAuditBinderModal(false)}
      />
        </React.Suspense>
      )}

      {showAddOrgModal && (
        <AddOrganizationModal
          isOpen={showAddOrgModal}
          onClose={() => setShowAddOrgModal(false)}
          onOrganizationCreated={() => {
            setShowAddOrgModal(false);
            showToast({ title: 'New Organization Created Successfully', type: 'success' });
          }}
        />
      )}
    </header>
  );
};
