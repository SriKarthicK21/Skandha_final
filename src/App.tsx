import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GRCProvider, useGRC } from './context/GRCContext';
import { isModuleAllowed } from './utils/frameworkVisibility';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { SessionSecurityManager } from './components/security/SessionSecurityManager';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ToastProvider } from './components/common/ToastContainer';
import { GrcNavigationService, GrcNavigationOptions } from './services/grc/grcNavigationService';
import { registerGlobalShortcuts } from './utils/keyboardShortcuts';
import { LandingPage } from './components/landing/LandingPage';
import { ProductTour, hasCompletedTour, markTourCompleted } from './components/guidance/ProductTour';
import { ModuleErrorBoundary } from './components/common/ModuleErrorBoundary';
import { StateView } from './components/ui/premium/PageLayout';
import { moduleFromLocation, pathForModule, isKnownModule, SIGN_IN_PATH } from './navigation/navConfig';

// Core & Onboarding Modules
import { SlideOverDrawer } from './components/common/SlideOverDrawer';

// MAS TRM Regulatory Engine Modules
import { MASModuleInapplicableView } from './components/mas/MASModuleInapplicableView';
const FEATGenAIRiskSentinel = React.lazy(() => import('./components/mas/realtime/FEATGenAIRiskSentinel').then(m => ({ default: m.FEATGenAIRiskSentinel })));
const CrossRegulatoryHarmonizationEngine = React.lazy(() => import('./components/mas/realtime/CrossRegulatoryHarmonizationEngine').then(m => ({ default: m.CrossRegulatoryHarmonizationEngine })));
const PQCCryptoMigrationLedger = React.lazy(() => import('./components/mas/realtime/PQCCryptoMigrationLedger').then(m => ({ default: m.PQCCryptoMigrationLedger })));
const CyberCrisisWarRoomEngine = React.lazy(() => import('./components/mas/realtime/CyberCrisisWarRoomEngine').then(m => ({ default: m.CyberCrisisWarRoomEngine })));
const BoardRiskAppetiteDashboard = React.lazy(() => import('./components/mas/realtime/BoardRiskAppetiteDashboard').then(m => ({ default: m.BoardRiskAppetiteDashboard })));
const Auditor3LoDPortal = React.lazy(() => import('./components/mas/realtime/Auditor3LoDPortal').then(m => ({ default: m.Auditor3LoDPortal })));

// ISO 42001:2023 AIMS Modules

// ISO 27001:2022 ISMS Modules


// Real-Time Live Modules
const DPDPActComplianceModule = React.lazy(() => import('./components/dpdp/DPDPActComplianceModule').then(m => ({ default: m.DPDPActComplianceModule })));
import { RolePreviewBanner } from './components/layout/RolePreviewBanner';
import { AccessRestrictedView } from './components/common/AccessRestrictedView';

// Senior Lead Auditor & Chief ISO Implementer Suite

// Skanda Consolidated Intelligent Workspaces
// Code-Split Enterprise Workspaces (React.lazy dynamic chunks)
const LiveMonitoringWorkspace = React.lazy(() => import('./components/live-monitoring/LiveMonitoringWorkspace').then(m => ({ default: m.LiveMonitoringWorkspace })));
const GovernanceWorkspace = React.lazy(() => import('./components/workspaces/GovernanceWorkspace').then(m => ({ default: m.GovernanceWorkspace })));
const ComplianceWorkspace = React.lazy(() => import('./components/workspaces/ComplianceWorkspace').then(m => ({ default: m.ComplianceWorkspace })));
const RiskWorkspace = React.lazy(() => import('./components/workspaces/RiskWorkspace').then(m => ({ default: m.RiskWorkspace })));
const ControlsEvidenceWorkspace = React.lazy(() => import('./components/workspaces/ControlsEvidenceWorkspace').then(m => ({ default: m.ControlsEvidenceWorkspace })));
const AuditAssuranceWorkspace = React.lazy(() => import('./components/workspaces/AuditAssuranceWorkspace').then(m => ({ default: m.AuditAssuranceWorkspace })));
const ThirdPartyAssetsWorkspace = React.lazy(() => import('./components/workspaces/ThirdPartyAssetsWorkspace').then(m => ({ default: m.ThirdPartyAssetsWorkspace })));
const SkandaIntelligenceWorkspace = React.lazy(() => import('./components/workspaces/SkandaIntelligenceWorkspace').then(m => ({ default: m.SkandaIntelligenceWorkspace })));
const ReportsIntelligenceWorkspace = React.lazy(() => import('./components/workspaces/ReportsIntelligenceWorkspace').then(m => ({ default: m.ReportsIntelligenceWorkspace })));
const PlatformSettingsWorkspace = React.lazy(() => import('./components/workspaces/PlatformSettingsWorkspace').then(m => ({ default: m.PlatformSettingsWorkspace })));

// Phase 12 Live Cloud Telemetry & Continuous Compliance Workspaces
const IntegrationsWorkspace = React.lazy(() => import('./components/integrations/IntegrationsWorkspace').then(m => ({ default: m.IntegrationsWorkspace })));
const TelemetryExplorerWorkspace = React.lazy(() => import('./components/telemetry/TelemetryExplorerWorkspace').then(m => ({ default: m.TelemetryExplorerWorkspace })));
const ControlDriftWorkspace = React.lazy(() => import('./components/telemetry/ControlDriftWorkspace').then(m => ({ default: m.ControlDriftWorkspace })));
const ContinuousEvidenceWorkspace = React.lazy(() => import('./components/telemetry/ContinuousEvidenceWorkspace').then(m => ({ default: m.ContinuousEvidenceWorkspace })));

// Big 4 Consultant Guidance & Journey Suite
import { ConsultantGuidanceBar } from './components/guidance/ConsultantGuidanceBar';
import { GlobalFooter } from './components/layout/GlobalFooter';
import { GlobalTaskActionBar } from './components/layout/GlobalTaskActionBar';
const CommandCenterDashboard = React.lazy(() => import('./components/dashboard/CommandCenterDashboard').then(m => ({ default: m.CommandCenterDashboard })));
const CanonicalMyWorkWorkspace = React.lazy(() => import('./components/grc').then(m => ({ default: m.MyWorkWorkspace })));

// SKANDA GRC Core Interconnected Capabilities Suite

// Screens are loaded on demand so the first page stays small (design audit D-31).
const CommandPalette = React.lazy(() => import('./components/navigation/CommandPalette').then(m => ({ default: m.CommandPalette })));
const AICopilotWidget = React.lazy(() => import('./components/ai/AICopilotWidget').then(m => ({ default: m.AICopilotWidget })));
const KeyboardShortcutsDialog = React.lazy(() => import('./components/common/KeyboardShortcutsDialog').then(m => ({ default: m.KeyboardShortcutsDialog })));
const GuidedImplementationEngine = React.lazy(() => import('./components/journey/GuidedImplementationEngine').then(m => ({ default: m.GuidedImplementationEngine })));
const OnboardingWizard = React.lazy(() => import('./components/onboarding/OnboardingWizard').then(m => ({ default: m.OnboardingWizard })));
const EnterpriseOnboardingWizard = React.lazy(() => import('./components/onboarding/EnterpriseOnboardingWizard').then(m => ({ default: m.EnterpriseOnboardingWizard })));
const SuperAdminPortfolio = React.lazy(() => import('./components/modules/SuperAdminPortfolio').then(m => ({ default: m.SuperAdminPortfolio })));
const GlobalAccreditationRegistryModule = React.lazy(() => import('./components/modules/GlobalAccreditationRegistryModule').then(m => ({ default: m.GlobalAccreditationRegistryModule })));
const ZtnaCommandCenter = React.lazy(() => import('./components/ztna/ZtnaCommandCenter').then(m => ({ default: m.ZtnaCommandCenter })));
const RequirementsModule = React.lazy(() => import('./components/modules/SupportingModules').then(m => ({ default: m.RequirementsModule })));
const ImplementationModule = React.lazy(() => import('./components/modules/SupportingModules').then(m => ({ default: m.ImplementationModule })));
const LoginPage = React.lazy(() => import('./components/auth/LoginPage').then(m => ({ default: m.LoginPage })));
const ExecutivePresentationModal = React.lazy(() => import('./components/presentation/ExecutivePresentationModal').then(m => ({ default: m.ExecutivePresentationModal })));
const UnifiedAuditBinderModal = React.lazy(() => import('./components/compliance/UnifiedAuditBinderModal').then(m => ({ default: m.UnifiedAuditBinderModal })));
const MeetingSchedulerModule = React.lazy(() => import('./components/meetings/MeetingSchedulerModule').then(m => ({ default: m.MeetingSchedulerModule })));
const UserAccessManagementModule = React.lazy(() => import('./components/modules/UserAccessManagementModule').then(m => ({ default: m.UserAccessManagementModule })));
const AIPolicyGeneratorModule = React.lazy(() => import('./components/modules/AIPolicyGeneratorModule').then(m => ({ default: m.AIPolicyGeneratorModule })));
const ConsultantJourneyNavigator = React.lazy(() => import('./components/journey/ConsultantJourneyNavigator').then(m => ({ default: m.ConsultantJourneyNavigator })));
const SmartEvidenceAnalyzerModal = React.lazy(() => import('./components/evidence/SmartEvidenceAnalyzerModal').then(m => ({ default: m.SmartEvidenceAnalyzerModal })));
const SmartControlDetailModal = React.lazy(() => import('./components/compliance/SmartControlDetailModal').then(m => ({ default: m.SmartControlDetailModal })));
const MappingExplorer = React.lazy(() => import('./components/grc').then(m => ({ default: m.MappingExplorer })));
const SmartEvidenceHub = React.lazy(() => import('./components/grc').then(m => ({ default: m.SmartEvidenceHub })));
const AuditorCleanRoom = React.lazy(() => import('./components/grc').then(m => ({ default: m.AuditorCleanRoom })));
const ConfigurableRiskMatrix = React.lazy(() => import('./components/grc').then(m => ({ default: m.ConfigurableRiskMatrix })));
const NextBestActionCockpit = React.lazy(() => import('./components/grc').then(m => ({ default: m.NextBestActionCockpit })));
const Entity360Drawer = React.lazy(() => import('./components/grc').then(m => ({ default: m.Entity360Drawer })));
const GlobalCommandPalette = React.lazy(() => import('./components/grc').then(m => ({ default: m.GlobalCommandPalette })));
const ComplianceProgramCockpit = React.lazy(() => import('./components/grc').then(m => ({ default: m.ComplianceProgramCockpit })));
const ControlTestingWorkspace = React.lazy(() => import('./components/grc').then(m => ({ default: m.ControlTestingWorkspace })));
const ExceptionManagementWorkspace = React.lazy(() => import('./components/grc').then(m => ({ default: m.ExceptionManagementWorkspace })));
const OrganizationalDiscoveryWorkspace = React.lazy(() => import('./components/grc').then(m => ({ default: m.OrganizationalDiscoveryWorkspace })));
const PolicyGovernanceWorkspace = React.lazy(() => import('./components/grc').then(m => ({ default: m.PolicyGovernanceWorkspace })));
const EnterpriseTenantAdminWorkspace = React.lazy(() => import('./components/admin').then(m => ({ default: m.EnterpriseTenantAdminWorkspace })));
const CustomerSuccessCommandCentre = React.lazy(() => import('./components/admin').then(m => ({ default: m.CustomerSuccessCommandCentre })));
const PlatformOperationsCommandCentre = React.lazy(() => import('./components/admin').then(m => ({ default: m.PlatformOperationsCommandCentre })));
const CustomerAccountPortal = React.lazy(() => import('./components/admin').then(m => ({ default: m.CustomerAccountPortal })));
const CustomerSupportWorkspace = React.lazy(() => import('./components/support').then(m => ({ default: m.CustomerSupportWorkspace })));
const CustomerTrustCenterModal = React.lazy(() => import('./components/trust/CustomerTrustCenterModal').then(m => ({ default: m.CustomerTrustCenterModal })));
const CustomerTrustCenterWorkspace = React.lazy(() => import('./components/trust/CustomerTrustCenterWorkspace').then(m => ({ default: m.CustomerTrustCenterWorkspace })));
const EnterpriseSaaSHub = React.lazy(() => import('./components/saas/EnterpriseSaaSHub').then(m => ({ default: m.EnterpriseSaaSHub })));
const SecurityQuestionnaireWorkspace = React.lazy(() =>
  import('./components/questionnaire/SecurityQuestionnaireWorkspace').then(m => ({ default: m.SecurityQuestionnaireWorkspace }))
);

const MainAppLayout: React.FC = () => {
  const {
    activeModule,
    isAuthenticated,
    setActiveModule,
    canUserAccessModule,
    currentTenant,
    isSurveyComplete,
    currentRole,
    isMASModuleApplicable,
    toggleTheme,
    startNewEntityOnboarding
  } = useGRC();
  const [sidebarCollapsed, setSidebarCollapsedState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('skanda_sidebar_collapsed');
      if (saved === 'true' || saved === 'false') return saved === 'true';
    } catch { /* ignore */ }
    return typeof window !== 'undefined' ? window.innerWidth < 1280 : false;
  });
  const setSidebarCollapsed = (value: boolean | ((prev: boolean) => boolean)) => {
    setSidebarCollapsedState(prev => {
      const next = typeof value === 'function' ? (value as (p: boolean) => boolean)(prev) : value;
      try { localStorage.setItem('skanda_sidebar_collapsed', String(next)); } catch { /* ignore */ }
      return next;
    });
  };
  // Public pages shown before sign-in: the product landing page or the sign-in screen
  const [publicView, setPublicView] = useState<'landing' | 'signin'>(() =>
    typeof window !== 'undefined' && window.location.pathname.startsWith(SIGN_IN_PATH) ? 'signin' : 'landing'
  );
  const [tourOpen, setTourOpen] = useState(false);
  const [objectSearchOpen, setObjectSearchOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [keyboardShortcutsOpen, setKeyboardShortcutsOpen] = useState(false);
  const [aiCopilotOpen, setAiCopilotOpen] = useState(false);
  const [presentationModalOpen, setPresentationModalOpen] = useState(false);
  const [auditBinderModalOpen, setAuditBinderModalOpen] = useState(false);
  const [journeyModalOpen, setJourneyModalOpen] = useState(false);
  const [smartEvidenceModalOpen, setSmartEvidenceModalOpen] = useState(false);
  const [smartControlModalOpen, setSmartControlModalOpen] = useState(false);
  const [welcomeGuideOpen, setWelcomeGuideOpen] = useState(false);
  const [trustCenterOpen, setTrustCenterOpen] = useState(false);
  const [isInitialAuthResolving, setIsInitialAuthResolving] = useState(true);

  // SKANDA GRC Navigation & Context Preservation State
  const [navigationContext, setNavigationContext] = useState<GrcNavigationOptions | null>(() => {
    return GrcNavigationService.parseUrlNavigation();
  });

  // SKANDA 360° Relational Graph Drawer State
  const [entity360DrawerOpen, setEntity360DrawerOpen] = useState(false);
  const [entity360Id, setEntity360Id] = useState<string | null>(null);
  const [entity360Type, setEntity360Type] = useState<string | undefined>(undefined);

  const handleOpen360Drawer = (id: string, type?: string) => {
    setEntity360Id(id);
    setEntity360Type(type);
    setEntity360DrawerOpen(true);
  };

  // Allow a smooth resolution window on initial load for auth and permissions
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsInitialAuthResolving(false);
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  // Check completion state in GRCContext (Onboarding Survey completed)
  const isSurveyCompleted = Boolean(
    isSurveyComplete !== undefined
      ? isSurveyComplete
      : (currentTenant && (currentTenant.onboardingPhase >= 5 || currentTenant.mou?.executed))
  );

  // If the survey is incomplete, force navigation to the onboarding_survey module
  // Exception: Allow Super Admin to navigate to 'super_admin_portfolio' to maintain entities
  useEffect(() => {
    if (isAuthenticated && !isSurveyCompleted && activeModule !== 'onboarding_survey' && activeModule !== 'login') {
      if (currentRole === 'SUPER_ADMIN' && activeModule === 'super_admin_portfolio') {
        return;
      }
      setActiveModule('onboarding_survey');
    }
  }, [isAuthenticated, isSurveyCompleted, activeModule, setActiveModule, currentRole]);

  // ── Simple, predictable flow ────────────────────────────────────────────
  // Landing → Sign in / Get started → Onboarding (4 steps) → Home + tour.
  // 1) When onboarding finishes, leave the onboarding screen and go Home.
  useEffect(() => {
    if (isAuthenticated && isSurveyCompleted && activeModule === 'onboarding_survey') {
      setActiveModule('command_center');
    }
  }, [isAuthenticated, isSurveyCompleted, activeModule, setActiveModule]);

  // 2) First time on Home after onboarding: start the guided tour once.
  useEffect(() => {
    if (!isAuthenticated || !isSurveyCompleted || activeModule === 'onboarding_survey' || hasCompletedTour()) return;
    const t = window.setTimeout(() => setTourOpen(true), 700);
    return () => window.clearTimeout(t);
  }, [isAuthenticated, isSurveyCompleted, activeModule]);

  // 3) Real URLs: every screen is /app/<routeKey>; old ?module= links still work.
  useEffect(() => {
    const fromUrl = moduleFromLocation(window.location);
    if (fromUrl && isKnownModule(fromUrl) && isAuthenticated && fromUrl !== activeModule) {
      setActiveModule(fromUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !activeModule || activeModule === 'login') return;
    const target = pathForModule(activeModule);
    const current = window.location.pathname;
    const params = new URLSearchParams(window.location.search);
    const queryModule = params.get('module');
    if (current === target && !queryModule) return;
    if (queryModule && queryModule === activeModule) {
      // Keep tab / filter parameters, drop the redundant module parameter
      params.delete('module');
      const qs = params.toString();
      window.history.replaceState(window.history.state, '', target + (qs ? `?${qs}` : ''));
      return;
    }
    window.history.pushState({ module: activeModule }, '', target);
  }, [activeModule, isAuthenticated]);

  useEffect(() => {
    const onPop = () => {
      const m = moduleFromLocation(window.location);
      if (m && isAuthenticated) setActiveModule(m);
      if (!isAuthenticated) setPublicView(window.location.pathname.startsWith(SIGN_IN_PATH) ? 'signin' : 'landing');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [isAuthenticated, setActiveModule]);

  // After sign-out, do not leave an /app/... address in the browser bar
  useEffect(() => {
    if (!isAuthenticated && window.location.pathname.startsWith('/app/')) {
      window.history.replaceState({}, '', activeModule === 'login' ? SIGN_IN_PATH : '/');
    }
  }, [isAuthenticated, activeModule]);

  // 4) Tour can be replayed from the menu or Help ("open-skanda-welcome-guide" kept for older buttons)
  useEffect(() => {
    const open = () => setTourOpen(true);
    const openObjects = () => setObjectSearchOpen(true);
    window.addEventListener('skanda:start-tour', open);
    window.addEventListener('open-skanda-welcome-guide', open);
    window.addEventListener('skanda:open-object-search', openObjects);
    return () => {
      window.removeEventListener('skanda:start-tour', open);
      window.removeEventListener('open-skanda-welcome-guide', open);
      window.removeEventListener('skanda:open-object-search', openObjects);
    };
  }, []);

  // Responsive sidebar width tracking (0px on mobile drawer, 72px collapsed, 280px expanded on desktop)
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // The sidebar MUST be hidden while filling the onboarding survey form.
  // It only renders once the survey form is completed (MoU executed / Phase >= 5).
  // Super Admin can view it in the super admin console if needed.
  const showSidebar = (isSurveyCompleted || (currentRole === 'SUPER_ADMIN' && activeModule === 'super_admin_portfolio')) && activeModule !== 'onboarding_survey';
  const sidebarWidth = (!showSidebar || isMobile) ? '0px' : sidebarCollapsed ? '64px' : '240px';

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--sidebar-width', sidebarWidth);
    }
  }, [sidebarWidth]);

  // Global Keyboard Shortcuts Registration (WCAG 2.2 AA SC 2.1.1 & SC 2.1.4)
  useEffect(() => {
    const unregister = registerGlobalShortcuts([
      {
        id: 'toggle-command-palette',
        keys: ['mod', 'k'],
        formattedKeys: '⌘K / Ctrl+K',
        keyBadges: ['⌘/Ctrl', 'K'],
        description: 'Open Command Palette & Omni-Search',
        category: 'Search & Command',
        action: () => setCommandPaletteOpen((prev) => !prev)
      },
      {
        id: 'open-object-search',
        keys: ['alt', 'f'],
        formattedKeys: 'Alt+F',
        keyBadges: ['Alt/Option', 'F'],
        description: 'Search records by ID (controls, risks, programmes)',
        category: 'Search & Command',
        action: () => setObjectSearchOpen((prev) => !prev)
      },
      {
        id: 'toggle-keyboard-shortcuts',
        keys: ['?'],
        formattedKeys: '?',
        keyBadges: ['?'],
        description: 'Show Keyboard Shortcuts Dialog',
        category: 'General & Navigation',
        action: () => setKeyboardShortcutsOpen((prev) => !prev)
      },
      {
        id: 'toggle-keyboard-shortcuts-alt',
        keys: ['mod', '/'],
        formattedKeys: '⌘/ / Ctrl+/',
        keyBadges: ['⌘/Ctrl', '/'],
        description: 'Show Keyboard Shortcuts Dialog (Alternate)',
        category: 'General & Navigation',
        action: () => setKeyboardShortcutsOpen((prev) => !prev)
      },
      {
        id: 'toggle-sidebar',
        keys: ['alt', 's'],
        formattedKeys: 'Alt+S',
        keyBadges: ['Alt/Option', 'S'],
        description: 'Toggle Navigation Sidebar (Collapse / Expand)',
        category: 'General & Navigation',
        action: () => {
          if (showSidebar) {
            if (typeof window !== 'undefined' && window.innerWidth < 1024) {
              setMobileSidebarOpen((prev) => !prev);
            } else {
              setSidebarCollapsed((prev) => !prev);
            }
          }
        }
      },
      {
        id: 'toggle-theme-shortcut',
        keys: ['alt', 't'],
        formattedKeys: 'Alt+T',
        keyBadges: ['Alt/Option', 'T'],
        description: 'Toggle Theming Mode (Light / Midnight)',
        category: 'Theme & Accessibility',
        action: () => toggleTheme()
      },
      {
        id: 'toggle-ai-copilot',
        keys: ['mod', 'j'],
        formattedKeys: '⌘J / Ctrl+J',
        keyBadges: ['⌘/Ctrl', 'J'],
        description: 'Toggle Skanda AI Copilot & Real-Time Guidance',
        category: 'AI Copilot',
        action: () => {
          window.dispatchEvent(new CustomEvent('toggle-ai-copilot'));
        }
      },
      {
        id: 'toggle-ai-copilot-full',
        keys: ['mod', 'shift', 'j'],
        formattedKeys: '⌘⇧J / Ctrl+Shift+J',
        keyBadges: ['⌘/Ctrl', 'Shift', 'J'],
        description: 'Open AI Copilot in Full Screen / Expanded Mode',
        category: 'AI Copilot',
        action: () => {
          window.dispatchEvent(new CustomEvent('toggle-ai-copilot-full'));
        }
      },
      {
        id: 'nav-command-center',
        keys: ['alt', 'h'],
        formattedKeys: 'Alt+H',
        keyBadges: ['Alt/Option', 'H'],
        description: 'Navigate to Executive Command Center',
        category: 'General & Navigation',
        action: () => setActiveModule('command_center')
      },
      {
        id: 'nav-risk-register',
        keys: ['alt', 'r'],
        formattedKeys: 'Alt+R',
        keyBadges: ['Alt/Option', 'R'],
        description: 'Navigate to Dynamic Risk Register',
        category: 'Audit & Actions',
        action: () => setActiveModule('risk_assessment')
      },
      {
        id: 'nav-compliance-frameworks',
        keys: ['alt', 'c'],
        formattedKeys: 'Alt+C',
        keyBadges: ['Alt/Option', 'C'],
        description: 'Navigate to Compliance Frameworks & Controls',
        category: 'Audit & Actions',
        action: () => setActiveModule('frameworks')
      },
      {
        id: 'nav-evidence-centre',
        keys: ['alt', 'e'],
        formattedKeys: 'Alt+E',
        keyBadges: ['Alt/Option', 'E'],
        description: 'Open Evidence Centre & Document Pipeline',
        category: 'Audit & Actions',
        action: () => setActiveModule('evidence_centre')
      },
      {
        id: 'open-presentation-deck',
        keys: ['alt', 'p'],
        formattedKeys: 'Alt+P',
        keyBadges: ['Alt/Option', 'P'],
        description: 'Launch Executive Presentation & Board Pitch Deck',
        category: 'Audit & Actions',
        action: () => setPresentationModalOpen(true)
      },
      {
        id: 'dismiss-overlays',
        keys: ['escape'],
        formattedKeys: 'Esc',
        keyBadges: ['Esc'],
        description: 'Dismiss Active Dialogs, Drawers & Menus',
        category: 'General & Navigation',
        allowInInputs: true,
        action: () => {
          setKeyboardShortcutsOpen(false);
          setCommandPaletteOpen(false);
          setPresentationModalOpen(false);
          setAuditBinderModalOpen(false);
          setJourneyModalOpen(false);
          setSmartEvidenceModalOpen(false);
          setSmartControlModalOpen(false);
          setWelcomeGuideOpen(false);
          setTrustCenterOpen(false);
          setEntity360DrawerOpen(false);
        }
      }
    ]);

    const handleOpenShortcuts = () => setKeyboardShortcutsOpen(true);
    window.addEventListener('open-keyboard-shortcuts', handleOpenShortcuts);

    return () => {
      unregister();
      window.removeEventListener('open-keyboard-shortcuts', handleOpenShortcuts);
    };
  }, [showSidebar, toggleTheme, setActiveModule]);

  // Global Navigation & Modal Custom Event Listeners
  useEffect(() => {
    const handleOpenPresentation = () => {
      setPresentationModalOpen(true);
    };

    const handleGrcNavigation = (e: Event) => {
      const customEvt = e as CustomEvent<GrcNavigationOptions>;
      const navOpts = customEvt.detail;
      if (navOpts) {
        if (navOpts.entityId && (navOpts.open360 || !navOpts.module)) {
          handleOpen360Drawer(navOpts.entityId, navOpts.entityType);
        }
        if (navOpts.module) {
          if (!isSurveyCompleted && navOpts.module !== 'onboarding_survey' && navOpts.module !== 'login') {
            setActiveModule('onboarding_survey');
            return;
          }
          setNavigationContext(navOpts);
          setActiveModule(navOpts.module);
        }
      }
    };

    const handleOpen360Event = (e: Event) => {
      const customEvt = e as CustomEvent<{ id: string; type?: string }>;
      if (customEvt.detail?.id) {
        handleOpen360Drawer(customEvt.detail.id, customEvt.detail.type);
      }
    };

    const handlePopState = () => {
      const parsed = GrcNavigationService.parseUrlNavigation();
      if (parsed?.module) {
        setNavigationContext(parsed);
        setActiveModule(parsed.module);
      }
    };

    const handleNavigateModule = (e: Event) => {
      const customEvt = e as CustomEvent<{ moduleId?: string; tab?: string; framework?: string }>;
      if (customEvt.detail?.moduleId) {
        if (!isSurveyCompleted && customEvt.detail.moduleId !== 'onboarding_survey' && customEvt.detail.moduleId !== 'login') {
          setActiveModule('onboarding_survey');
          return;
        }
        setNavigationContext({
          module: customEvt.detail.moduleId,
          tab: customEvt.detail.tab,
          framework: customEvt.detail.framework
        });
        setActiveModule(customEvt.detail.moduleId);
      }
    };

    const handleOpenJourney = () => setJourneyModalOpen(true);
    const handleOpenEvidence = () => setSmartEvidenceModalOpen(true);
    const handleOpenControl = () => setSmartControlModalOpen(true);
    const handleOpenWelcomeGuide = () => setTourOpen(true);

    window.addEventListener('open-skanda-presentation', handleOpenPresentation);
    window.addEventListener('skanda:navigate-module', handleNavigateModule);
    window.addEventListener('skanda:navigate-grc', handleGrcNavigation);
    window.addEventListener('skanda:open-360-drawer', handleOpen360Event);
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('open-consultant-journey', handleOpenJourney);
    const handleOpenTrustCenter = () => setTrustCenterOpen(true);

    window.addEventListener('open-smart-evidence', handleOpenEvidence);
    window.addEventListener('open-smart-control', handleOpenControl);
    window.addEventListener('open-skanda-welcome-guide', handleOpenWelcomeGuide);
    window.addEventListener('open-skanda-trust-center', handleOpenTrustCenter);
    return () => {
      window.removeEventListener('open-skanda-presentation', handleOpenPresentation);
      window.removeEventListener('skanda:navigate-module', handleNavigateModule);
      window.removeEventListener('skanda:navigate-grc', handleGrcNavigation);
      window.removeEventListener('skanda:open-360-drawer', handleOpen360Event);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('open-consultant-journey', handleOpenJourney);
      window.removeEventListener('open-smart-evidence', handleOpenEvidence);
      window.removeEventListener('open-smart-control', handleOpenControl);
      window.removeEventListener('open-skanda-welcome-guide', handleOpenWelcomeGuide);
      window.removeEventListener('open-skanda-trust-center', handleOpenTrustCenter);
    };
  }, [isSurveyCompleted, setActiveModule]);

  // If user is locked out or has requested the login screen
  if (!isAuthenticated && publicView === 'landing' && activeModule !== 'login') {
    return (
      <LandingPage
        onGetStarted={() => {
          startNewEntityOnboarding();
          window.history.pushState({}, '', pathForModule('onboarding_survey'));
        }}
        onSignIn={() => {
          setPublicView('signin');
          window.history.pushState({}, '', SIGN_IN_PATH);
        }}
      />
    );
  }

  if (!isAuthenticated || activeModule === 'login') {
    return (
      <React.Suspense fallback={<div className="p-10"><StateView state={{ kind: 'loading', label: 'Loading sign-in…' }} /></div>}>
      <React.Suspense fallback={null}>
      <LoginPage
        onLoginSuccess={() => {
          if (activeModule === 'login') {
            setActiveModule(isSurveyCompleted ? 'command_center' : 'onboarding_survey');
          }
        }}
      />
      </React.Suspense>
      </React.Suspense>
    );
  }

  const renderModule = () => {
    // If the survey is incomplete, force navigation to onboarding_survey
    // and strictly prevent the rendering of CommandCenterDashboard or any other modules
    if (!isSurveyCompleted) {
      if (currentRole === 'SUPER_ADMIN' && activeModule === 'super_admin_portfolio') {
        return <SuperAdminPortfolio />;
      }
      return <OnboardingWizard />;
    }

    // Framework module access check: If module belongs to an unselected framework, route back to command center
    const universalModules = [
      'login', 'home', 'command_center', 'dashboard', 'dashboards', 'executive_view', 'executive',
      'my_work', 'governance', 'compliance', 'risk', 'controls_evidence', 'audit', 'audit_assurance',
      'assets_third_parties', 'third_party_assets', 'reports_insights', 'reports_intelligence',
      'skanda_intelligence', 'threat_intelligence', 'attack_surface', 'easm', 'easm_takeover', 'brandguard', 'settings',
      'business_discovery', 'org_scope', 'departments', 'processes', 'assets', 'data_information', 'data_info', 'vendors', 'vendor_risk',
      'evidence_upload', 'risk_map', 'frameworks', 'gap_assessment', 'risk_assessment', 'risk_register',
      'requirements', 'control_library', 'controls', 'implementation', 'meeting_scheduler', 'policies',
      'tasks', 'priority_actions', 'evidence_requirements', 'auditor_portal', 'audit_centre', 'audit_center',
      'audit_sampling_calculator', 'evidence_centre', 'internal_audit', 'external_audit', 'department_audit_checklists',
      'findings_capa', 'non_conformity', 'remediation_desk', 'remediation_capa', 'audit_reporting', 'readiness_cert', 'audit_readiness',
      'global_accreditation', 'accreditation_registry', 'soa_matrix', 'statement_of_applicability',
      'ciso_executive_summary', 'compliance_heatmap', 'compliance_maturity_scorecard',
      'reports_analytics', 'analytics', 'ai_insights', 'entity_lineage_graph', 'control_lineage_graph', 'live_scanner',
      'telemetry_stream', 'integrations', 'super_admin_portfolio', 'data_sources',
      'settings_users', 'standards_academy', 'onboarding_survey',
      'mas_supervisory_dossier', 'supervisory_dossier', 'mas_statistical_sampling', 'mas_audit_sampling',
      'mas_brc_reporting_deck', 'mas_brc_pack', 'board_risk_committee_deck',
      'feat_genai_sentinel', 'mas_feat_sentinel', 'shadow_ai_telemetry',
      'cross_regulatory_crosswalk', 'multi_framework_harmonizer', 'regulatory_harmonization', 'evidence_deduplication',
      'pqc_crypto_migration', 'post_quantum_crypto', 'quantum_readiness',
      'cyber_crisis_war_room', 'cyber_war_room', 'bcp_dr_simulator',
      'board_risk_appetite', 'risk_appetite_dashboard', 'brc_ras_dashboard',
      'auditor_3lod_portal', 'immutable_evidence_manifest', 'mas_immutable_manifest',
      'mas_trm', 'mas_trm_reporting', 'global_regulatory_news', 'regulatory_change',
      'incident_mgr', 'iso27001_controls', 'mas_gap_analysis',
      'exceptions', 'security_exceptions', 'risk_waivers', 'workflows', 'workflow_engine', 'approvals_queue',
      'policy_governance', 'document_governance', 'document_register', 'approval_queue', 'acknowledgement_hub', 'implementation_plans', 'review_calendar', 'auditor_governance_pack',
      'saas_hub', 'saas_subscription', 'subscription', 'billing', 'billing_invoices', 'sso_scim', 'api_keys', 'branding', 'data_residency',
      'security_questionnaire', 'security_questionnaires', 'questionnaire_intelligence', 'customer_assurance',
      'live_monitoring', 'monitoring_drift', 'continuous_monitoring'
    ];
    if (!universalModules.includes(activeModule) && !isModuleAllowed(activeModule, currentTenant?.selectedFrameworks, currentTenant?.selectedFrameworkRequirements)) {
      return <CommandCenterDashboard />;
    }

    // RBAC module access check: If current role (or simulated preview role) does not have access,
    // display the AccessRestrictedView
    const alwaysPermitted = [
      // These are navigation-hub modules with their own internal RBAC enforcement
      'command_center', 'dashboard', 'dashboards', 'executive_view', 'executive', 'login',
      'compliance_heatmap', 'compliance_matrix', 'risk_heatmap', 'compliance_maturity_scorecard', 'maturity_scorecard',
      'home', 'my_work', 'governance', 'compliance', 'risk', 'controls_evidence', 'audit', 'audit_assurance',
      'assets_third_parties', 'third_party_assets', 'reports_insights', 'reports_intelligence',
      'skanda_intelligence', 'threat_intelligence',
      // AI Policy Generator has its own admin guard
      'ai_policy_generator', 'policy_generator', 'gemini_policy', 'documents',
      // Questionnaire visibility is intentionally broad: read access is safe, while
      // approval, export and disclosure remain server-enforced permissions.
      'security_questionnaire', 'security_questionnaires', 'questionnaire_intelligence', 'customer_assurance',
      // Live monitoring is visible to every role for read access; ingestion,
      // retest and closure remain server-enforced permissions.
      'live_monitoring', 'monitoring_drift', 'continuous_monitoring',
      // Customer Trust Center is an open customer & prospect assurance surface
      'trust_center', 'trust', 'customer_trust_center', 'security_portal'
    ];
    if (!alwaysPermitted.includes(activeModule) && !canUserAccessModule(activeModule)) {
      return (
        <AccessRestrictedView
          moduleId={activeModule}
          onGoBack={() => setActiveModule('command_center')}
        />
      );
    }

    // MAS Regulatory Profile & Applicability Rules Gating:
    // Only MAS-relevant components are registered in the active routing table.
    // If a module is subject to MAS applicability rules and is not applicable for this profile,
    // render the MASModuleInapplicableView.
    if (!isMASModuleApplicable(activeModule)) {
      return (
        <MASModuleInapplicableView
          moduleId={activeModule}
          onGoBack={() => setActiveModule('mas_compliance_flow')}
        />
      );
    }

    switch (activeModule) {
      case 'login':
        return <LoginPage onLoginSuccess={() => setActiveModule('command_center')} />;

      // 1. HOME / COMMAND CENTER
      case 'home':
      case 'command_center':
      case 'dashboard':
      case 'dashboards':
        return <CommandCenterDashboard />;
      case 'executive_view':
        return <CommandCenterDashboard initialViewMode="executive" />;

      // ZERO TRUST NETWORK ACCESS (ZTNA) — NIST SP 800-207
      case 'ztna':
      case 'ztna_overview':
      case 'ztna_access_intel':
      case 'ztna_identity_trust':
      case 'ztna_device_trust':
      case 'ztna_applications':
      case 'ztna_policy_engine':
      case 'ztna_sessions':
      case 'ztna_connectors':
      case 'ztna_third_party':
      case 'ztna_network_intel':
      case 'threat_risk':
      case 'ztna_threat_risk':
      case 'ztna_compliance':
      case 'ztna_integrations':
      case 'ztna_audit':
      case 'zero_trust':
        return <ZtnaCommandCenter initialTab={activeModule.replace('ztna_', '')} />;

      // 2. MY WORK (Personal Operational Hub)
      case 'my_work':
      case 'my_tasks':
      case 'tasks':
      case 'priority_actions':
      case 'action_items':
      case 'remediation_queue':
      case 'capa_queue':
      case 'my_evidence':
      case 'evidence_due':
      case 'my_policies':
      case 'acknowledgments':
      case 'my_work_queue':
      case 'operational_queue':
        return <CanonicalMyWorkWorkspace />;

      // 3. GOVERNANCE
      case 'governance':
      case 'org_scope':
      case 'scope':
      case 'departments':
      case 'processes':
      case 'stakeholder_obligations':
      case 'clause4_2_obligations':
      case 'policies':
      case 'document_repository':
      case 'policy_generator':
      case 'mas_policy_generator':
      case 'automated_policy_generator':
      case 'management_review':
      case 'discovery':
      case 'business_discovery':
        return <GovernanceWorkspace initialTab={navigationContext?.tab || activeModule} />;

      // 4. COMPLIANCE & FRAMEWORKS
      case 'compliance':
      case 'compliance_heatmap':
      case 'compliance_matrix':
      case 'heatmap':
      case 'frameworks':
      case 'framework_factory':
      case 'framework_marketplace':
      case 'framework_command_center':
      case 'framework_registry':
      case 'framework_graph':
      case 'framework_compare':
      case 'framework_migration':
      case 'framework_ingestion':
      case 'iso27001':
      case 'iso27001_dashboard':
      case 'iso27001_workbench':
      case 'iso27001_clauses':
      case 'iso27001_controls':
      case 'statement_of_applicability':
      case 'soa':
      case 'soa_matrix':
      case 'implementation_journey':
      case 'discovery_questionnaire':
      case 'department_surveys':
      case 'compliance_profile':
      case 'implementation_plan':
      case 'iso_mas_improvements':
      case 'continuous_compliance':
      case 'mas_trm':
      case 'mas_compliance_flow':
      case 'mas_flow_dashboard':
      case 'mas_trm_journey':
      case 'mas_implementation_journey':
      case 'mas_discovery_scoping':
      case 'mas_dashboard':
      case 'mas_classic_dashboard':
      case 'mas_overview':
      case 'mas_applicability':
      case 'mas_assessment_workbench':
      case 'mas_checklist':
      case 'mas_compliance_checklist':
      case 'mas_notice644_simulator':
      case 'mas_notice655_hygiene':
      case 'mas_incident_notification':
      case 'mas_compliance_workflow':
      case 'compliance_gap_visualization':
      case 'feat_genai_sentinel':
      case 'pqc_crypto_migration':
      case 'mas_reporting':
      case 'mas_supervisory_dossier':
      case 'iso42001':
      case 'iso42001_dashboard':
      case 'iso42001_workbench':
      case 'iso42001_scoping':
      case 'iso42001_reporting':
      case 'iso42001_soa':
      case 'iso42001_soa_generator':
      case 'dpdp':
      case 'dpdp_compliance':
      case 'dpdp_act':
      case 'dpdp_checklist':
      case 'dpdp_data_flow':
      case 'dpdp_consent_grievance':
      case 'dpdp_breach_playbook':
      case 'dpdp_training_gap':
      case 'dpdp_academy':
      case 'dpdp_retention':
      case 'dpdp_children':
      case 'dpdp_erasure':
      case 'dpdp_processors':
      case 'dpdp_cross_border':
      case 'dpdp_dpia':
      case 'hipaa':
      case 'hipaa_compliance':
      case 'hipaa_safeguards':
      case 'hipaa_risk_analysis':
      case 'hipaa_baa':
      case 'hipaa_breach':
      case 'pci_dss':
      case 'pci-dss':
      case 'pci_dss_compliance':
      case 'pci_dss_cde':
      case 'pci_dss_scans':
      case 'pci_dss_tra':
      case 'iso27701_soa':
      case 'iso27701_soa_workbench':
      case 'iso27701_pims':
      case 'gap_assessment':
      case 'crosswalk':
      case 'cross_framework_crosswalk':
      case 'cross_regulatory_crosswalk':
      case 'regulatory_sources':
      case 'global_regulatory_news':
        return <ComplianceWorkspace initialTab={navigationContext?.tab || activeModule} initialFramework={navigationContext?.framework} />;

      // 4.1 SKANDA CANONICAL GRC OPERATING SYSTEM SUITE
      case 'compliance_programs':
      case 'programs':
      case 'program_cockpit':
      case 'compliance_program_cockpit':
        return <ComplianceProgramCockpit />;

      case 'control_testing':
      case 'control_tests':
      case 'testing_workspace':
      case 'operating_effectiveness':
        return <ControlTestingWorkspace />;

      case 'exceptions':
      case 'security_exceptions':
      case 'exception_management':
      case 'deviations':
        return <ExceptionManagementWorkspace />;

      case 'mapping_explorer':
      case 'crosswalk_explorer':
      case 'harmonization_matrix':
        return <MappingExplorer onOpen360Drawer={handleOpen360Drawer} />;

      case 'smart_evidence':
      case 'smart_evidence_hub':
        return <SmartEvidenceHub onOpen360Drawer={handleOpen360Drawer} />;

      case 'auditor_clean_room':
        return <AuditorCleanRoom onOpen360Drawer={handleOpen360Drawer} />;

      case 'configurable_risk_matrix':
      case 'risk_matrix_5x5':
        return <ConfigurableRiskMatrix onOpen360Drawer={handleOpen360Drawer} />;

      case 'next_best_action':
      case 'ciso_next_best_action':
      case 'action_queue':
        return (
          <NextBestActionCockpit 
            onOpen360Drawer={handleOpen360Drawer}
            onActionTrigger={(act) => {
              if (act.actionType === 'REVIEW' || act.actionType === 'UPLOAD') {
                setActiveModule('smart_evidence' as any);
              } else if (act.actionType === 'TEST') {
                setActiveModule('auditor_clean_room' as any);
              } else {
                handleOpen360Drawer(act.sourceEntity.id, act.sourceEntity.type);
              }
            }}
          />
        );

      // 4.2 PHASE 13.1 ORGANIZATIONAL DISCOVERY & PROCESS BLUEPRINT STUDIO
      case 'organizational_discovery':
      case 'discovery_workshop':
      case 'process_blueprint':
      case 'documentation_studio':
      case 'interview_workspace':
      case 'discovery_workplan':
        return (
          <OrganizationalDiscoveryWorkspace
            initialTab={
              navigationContext?.tab ||
              (activeModule === 'process_blueprint'
                ? 'process_blueprint'
                : activeModule === 'documentation_studio'
                ? 'doc_studio'
                : activeModule === 'interview_workspace'
                ? 'interview_session'
                : 'overview')
            }
          />
        );

      // 4.3 PHASE 14 POLICY & DOCUMENT GOVERNANCE + CONTROL IMPLEMENTATION
      case 'policy_governance':
      case 'document_governance':
      case 'document_register':
      case 'approval_queue':
      case 'acknowledgement_hub':
      case 'implementation_plans':
      case 'review_calendar':
      case 'auditor_governance_pack':
        return (
          <PolicyGovernanceWorkspace
            initialTab={
              navigationContext?.tab ||
              (activeModule === 'document_register'
                ? 'documents'
                : activeModule === 'approval_queue'
                ? 'review_queue'
                : activeModule === 'acknowledgement_hub'
                ? 'acknowledgement'
                : activeModule === 'implementation_plans'
                ? 'implementation'
                : activeModule === 'review_calendar'
                ? 'review_calendar'
                : activeModule === 'auditor_governance_pack'
                ? 'auditor_pack'
                : 'overview')
            }
          />
        );

      // 4.4 HIGH-END SAAS SUBSCRIPTION & PLATFORM HUB
      case 'saas_hub':
      case 'saas_subscription':
      case 'subscription':
      case 'billing':
      case 'billing_invoices':
      case 'sso_scim':
      case 'api_keys':
      case 'branding':
      case 'data_residency':
        return (
          <EnterpriseSaaSHub
            initialTab={
              navigationContext?.tab ||
              (activeModule === 'billing' || activeModule === 'billing_invoices'
                ? 'billing'
                : activeModule === 'sso_scim'
                ? 'sso_scim'
                : activeModule === 'api_keys'
                ? 'api_keys'
                : activeModule === 'branding'
                ? 'branding'
                : activeModule === 'data_residency'
                ? 'data_residency'
                : activeModule === 'subscription'
                ? 'plans'
                : 'overview')
            }
          />
        );

      // 4.5 PHASE 16 ENTERPRISE TENANT ADMINISTRATION & CUSTOMER SUCCESS
      case 'tenant_admin':
      case 'tenant_administration':
      case 'customer_admin':
      case 'teams_management':
      case 'user_management':
      case 'tenant_offboarding':
        return (
          <EnterpriseTenantAdminWorkspace
            initialTab={
              navigationContext?.tab ||
              (activeModule === 'teams_management'
                ? 'teams'
                : activeModule === 'user_management'
                ? 'users'
                : activeModule === 'tenant_offboarding'
                ? 'offboarding'
                : 'overview')
            }
          />
        );

      case 'customer_success':
      case 'customer_success_command_centre':
      case 'cs_command_centre':
      case 'tenant_portfolio':
      case 'super_admin_tenants':
        return <CustomerSuccessCommandCentre />;

      // 4.6 PHASE 17 PLATFORM REVENUE OPERATIONS & CUSTOMER ACCOUNT PORTAL
      case 'platform_operations':
      case 'platform_governance':
      case 'revenue_operations':
      case 'revops':
        return <PlatformOperationsCommandCentre />;

      case 'customer_account':
      case 'account_portal':
      case 'contracts':
      case 'contract_governance':
        return (
          <CustomerAccountPortal
            initialTab={
              navigationContext?.tab ||
              (activeModule === 'contracts' || activeModule === 'contract_governance'
                ? 'contract'
                : 'overview')
            }
          />
        );

      // 4.7 PHASE 18 ENTERPRISE SERVICE MANAGEMENT & CUSTOMER SUPPORT
      case 'service_management':
      case 'support':
      case 'support_centre':
      case 'customer_support':
      case 'my_cases':
      case 'team_queue':
      case 'incidents':
      case 'incident_command':
      case 'sla_monitor':
      case 'escalations':
      case 'knowledge_base':
      case 'service_catalog':
      case 'service_health':
      case 'problem_management':
      case 'ai_support_copilot':
        return (
          <CustomerSupportWorkspace
            initialTab={
              (navigationContext?.tab as any) ||
              (activeModule === 'my_cases'
                ? 'inbox'
                : activeModule === 'incidents' || activeModule === 'incident_command'
                ? 'incidents'
                : activeModule === 'sla_monitor'
                ? 'sla_monitor'
                : activeModule === 'knowledge_base'
                ? 'knowledge'
                : activeModule === 'service_catalog' || activeModule === 'service_health'
                ? 'service_health'
                : activeModule === 'problem_management'
                ? 'problems'
                : activeModule === 'ai_support_copilot'
                ? 'ai_copilot'
                : 'inbox')
            }
          />
        );

      // 5. RISK
      case 'risk':
      case 'risk_assessment':
      case 'risk_register':
      case 'risk_map':
      case 'risk_treatment':
      case 'risk_treatment_simulator':
      case 'risk_simulator':
      case 'risk_waivers':
      case 'board_risk_appetite':
      case 'risk_appetite_dashboard':
      case 'brc_ras_dashboard':
        return <RiskWorkspace initialTab={navigationContext?.tab || activeModule} />;

      // 6. CONTROLS & EVIDENCE
      case 'controls_evidence':
      case 'control_library':
      case 'controls':
      case 'evidence':
      case 'evidence_centre':
      case 'evidence_upload':
      case 'evidence_requirements':
      case 'evidence_checklist':
      case 'entity_lineage_graph':
      case 'control_lineage_graph':
      case 'control_traceability':
      case 'entity_graph':
      case 'lineage_graph':
        return <ControlsEvidenceWorkspace initialTab={navigationContext?.tab || activeModule} />;

      // 7. AUDIT & ASSURANCE
      case 'audit':
      case 'audit_assurance':
      case 'internal_audit':
      case 'external_audit':
      case 'auditor_portal':
      case 'auditor_inspection':
      case 'audit_centre':
      case 'audit_center':
      case 'findings':
      case 'findings_capa':
      case 'non_conformity':
      case 'non_conformity_log':
      case 'rca_tracker':
      case 'capa':
      case 'remediation':
      case 'remediation_desk':
      case 'remediation_capa':
      case 'continuous_remediation':
      case 'stage_gates':
      case 'stage_gate_verifier':
      case 'sampling':
      case 'audit_sampling_calculator':
      case 'iso19011_sampling':
      case 'dept_checklists':
      case 'department_audit_checklists':
      case 'departmental_audit_checklists':
      case 'auditor_3lod':
      case 'auditor_3lod_portal':
      case 'immutable_evidence_manifest':
      case 'mas_immutable_manifest':
      case 'reporting':
      case 'audit_reporting':
      case 'readiness_cert':
      case 'audit_readiness':
        return <AuditAssuranceWorkspace initialTab={navigationContext?.tab || activeModule} />;

      // 8. ASSETS & THIRD PARTIES
      case 'assets_third_parties':
      case 'third_party_assets':
      case 'vendors':
      case 'vendor_risk':
      case 'assets':
      case 'mas_critical_systems':
      case 'cis_downtime_ledger':
      case 'data_information':
      case 'data_info':
      case 'data_privacy':
        return <ThirdPartyAssetsWorkspace initialTab={navigationContext?.tab || activeModule} />;

      // 9. REPORTS & INSIGHTS
      case 'reports_insights':
      case 'reports_intelligence':
      case 'ciso_summary':
      case 'ciso_executive_summary':
      case 'ciso_one_pager':
      case 'board_deck':
      case 'board_risk_committee_deck':
      case 'mas_brc_reporting_deck':
      case 'brc_deck':
      case 'risk_heatmap':
      case 'compliance_maturity_scorecard':
      case 'maturity_scorecard':
      case 'reports_analytics':
      case 'analytics':
      case 'standards_academy':
      case 'standards_training':
      case 'standards_hub':
      case 'telemetry_stream':
      case 'webhooks':
        return <ReportsIntelligenceWorkspace initialTab={navigationContext?.tab || activeModule} />;

      // 10. SKANDA INTELLIGENCE
      case 'skanda_intelligence':
      case 'threat_intelligence':
      case 'ai_advisor':
      case 'ai_copilot':
      case 'ai_insights':
      case 'brandguard':
      case 'brandguard_dashboard':
      case 'brand_protection':
      case 'attack_surface':
      case 'easm':
      case 'easm_takeover':
      case 'threat_intel':
      case 'zero_hour_ioc':
      case 'dark_web':
      case 'dark_web_monitoring':
      case 'credential_leaks':
      case 'logo_monitoring':
      case 'brand_abuse':
      case 'takedowns':
      case 'takedown_sla':
      case 'live_scanner':
      case 'security_scanner':
      case 'cyber_crisis_war_room':
      case 'cyber_war_room':
      case 'bcp_dr_simulator':
        return <SkandaIntelligenceWorkspace initialTab={navigationContext?.tab || activeModule} />;

      // PHASE 12: CONTINUOUS TELEMETRY, INTEGRATIONS & DRIFT WORKSPACES
      case 'integrations':
      case 'administration_integrations':
      case 'live_integrations':
        return <IntegrationsWorkspace />;

      case 'telemetry':
      case 'telemetry_explorer':
      case 'intelligence_telemetry':
        return <TelemetryExplorerWorkspace />;

      case 'control_drift':
      case 'drift':
      case 'controls_drift':
        return <ControlDriftWorkspace />;

      case 'continuous_evidence':
      case 'evidence_harvesting':
        return <ContinuousEvidenceWorkspace />;

      // PLATFORM SETTINGS & ENTERPRISE ADMIN
      case 'settings':
      case 'localization':
      case 'translation_admin':
      case 'data_sources':
      case 'workflows':
      case 'workflow_engine':
      case 'approvals_queue':
      case 'audit_trail':
      case 'super_admin':
      case 'super_admin_portfolio':
        return <PlatformSettingsWorkspace initialTab={navigationContext?.tab || activeModule} />;

      // USER & ACCESS MANAGEMENT (dedicated RBAC module)
      case 'settings_users':
      case 'user_access_management':
        return <UserAccessManagementModule />;

      // AI POLICY GENERATOR (Gemini-powered, admin only)
      // Note: 'policy_generator' is already routed above to PoliciesModule.
      case 'ai_policy_generator':
      case 'gemini_policy':
        return <AIPolicyGeneratorModule />;

      // MODE 1: GUIDED IMPLEMENTATION JOURNEY & NEW CLIENT ONBOARDING
      case 'guided_journey':
      case 'guided_implementation':
      case 'onboarding_survey':
        return <GuidedImplementationEngine />;
      case 'onboarding_wizard':
      case 'onboarding':
      case 'enterprise_onboarding':
      case 'business_discovery_wizard':
        return <EnterpriseOnboardingWizard />;
      case 'accreditation_registry':
      case 'global_accreditation':
        return <GlobalAccreditationRegistryModule />;
      case 'meeting_scheduler':
      case 'interview_scheduler':
      case 'scheduler':
      case 'meetings':
        return <MeetingSchedulerModule />;
      case 'requirements':
        return <RequirementsModule />;
      case 'implementation':
        return <ImplementationModule />;
      case 'security_questionnaire':
      case 'security_questionnaires':
      case 'questionnaire_intelligence':
      case 'customer_assurance':
        return <SecurityQuestionnaireWorkspace />;
      case 'live_monitoring':
      case 'monitoring_drift':
      case 'continuous_monitoring':
        return <LiveMonitoringWorkspace />;

      // CUSTOMER TRUST CENTER & SECURITY ASSURANCE PORTAL
      case 'trust_center':
      case 'trust':
      case 'customer_trust_center':
      case 'security_portal':
        return <CustomerTrustCenterWorkspace onOpen360Drawer={handleOpen360Drawer} />;

      default:
        return <CommandCenterDashboard />;
    }
  };

  return (
    <div
      id="skanda-page-wrapper"
      style={{ '--sidebar-width': sidebarWidth } as React.CSSProperties}
      className="page-wrapper flex flex-col h-screen h-[100dvh] w-full max-w-full overflow-hidden overflow-x-hidden font-sans transition-colors duration-200 bg-[var(--skanda-bg-primary)] text-[var(--skanda-text-primary)]"
    >
      <a href="#main-module-viewport" className="skip-link">Skip to main content</a>

      {/* ISO 27001 A.8.5 Inactivity Session Security Manager */}
      <SessionSecurityManager />

      {/* Universal Command Palette */}
      {commandPaletteOpen && (
        <React.Suspense fallback={null}>
        <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />
        </React.Suspense>
      )}

      {/* Role Preview Impersonation Sticky Banner */}
      <RolePreviewBanner />

      {/* 1. Global Multi-Tenant Header (At top of screen across full width) */}
      <Header
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onToggleSidebar={showSidebar ? () => {
          if (typeof window !== 'undefined' && window.innerWidth < 1024) {
            setMobileSidebarOpen(prev => !prev);
          } else {
            setSidebarCollapsed(prev => !prev);
          }
        } : undefined}
        onOpenAiCopilot={() => setAiCopilotOpen(true)}
        onOpenPresentation={() => setPresentationModalOpen(true)}
        onOpenKeyboardShortcuts={() => setKeyboardShortcutsOpen(true)}
      />

      {/* 2. Middle Region: Sidebar + Main Content Workspace */}
      <div className="flex flex-1 min-h-0 min-w-0 w-full overflow-hidden">
        {/* Global Collapsible Sidebar Navigation - Hidden until onboarding survey is completed */}
        {showSidebar && (
          <Sidebar
            isCollapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed(prev => !prev)}
            onOpenCommandPalette={() => setCommandPaletteOpen(true)}
            isMobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
            isLoading={isInitialAuthResolving || !isAuthenticated || !currentTenant}
          />
        )}

        {/* Main Workspace Column */}
        <div
          id="main-app-content-container"
          className="flex-1 flex flex-col min-w-0 min-h-0 w-full max-w-full h-full overflow-hidden transition-all duration-300 box-border bg-transparent"
        >
          {/* Big 4 Consultant Guidance Bar (You Are Here, Completed, Next Step, Why This Matters, Output) */}
          {isAuthenticated && activeModule !== 'login' && activeModule !== 'onboarding_survey' && (
            <div className="hidden md:block">
            <ConsultantGuidanceBar
              onOpenJourneyModal={() => setJourneyModalOpen(true)}
              onOpenAiCopilot={(prompt) => {
                setAiCopilotOpen(true);
              }}
            />
            </div>
          )}

          {/* Dynamic Module Content Viewport */}
          <main
            id="main-module-viewport"
            tabIndex={-1}
            className="flex-1 min-w-0 max-w-full overflow-y-auto overflow-x-hidden p-2.5 sm:p-3.5 lg:p-4 xl:p-5 pb-20 sm:pb-24 lg:pb-28 scrollbar-thin transition-colors duration-200 bg-transparent scrollbar-thumb-[var(--skanda-border)]"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeModule}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-full min-h-full min-w-0 overflow-x-hidden"
              >
                <ModuleErrorBoundary resetKey={activeModule}>
                  <React.Suspense fallback={<StateView state={{ kind: 'loading', label: 'Loading page…' }} />}>
                    {renderModule()}
                  </React.Suspense>
                </ModuleErrorBoundary>
              </motion.div>
            </AnimatePresence>
          </main>

          {/* 3. Global Task / Action Bar (Docked neatly above footer) */}
          {isAuthenticated && activeModule !== 'login' && activeModule !== 'onboarding_survey' && (
            <div className="hidden md:block">
            <GlobalTaskActionBar
              onNavigateModule={(mod) => setActiveModule(mod as any)}
            />
            </div>
          )}

          {/* 4. Global Enterprise Footer */}
          <GlobalFooter
            onOpenHelp={() => setTourOpen(true)}
          />
        </div>
      </div>

      {/* Floating GRC AI Copilot Widget (Gated to authenticated active workspaces; hidden during onboarding and login) */}
      {isAuthenticated && activeModule !== 'login' && activeModule !== 'onboarding_survey' && (
        <React.Suspense fallback={null}><AICopilotWidget
          isOpenDefault={aiCopilotOpen}
        /></React.Suspense>
      )}

      {/* Universal 360° Slide-Over Entity Drawer (No Navigation Ping-Pong) */}
      <SlideOverDrawer />

      {/* Master Executive Presentation & Client Pitch Deck Modal */}
      {presentationModalOpen && (
        <React.Suspense fallback={null}>
        <ExecutivePresentationModal
        isOpen={presentationModalOpen}
        onClose={() => setPresentationModalOpen(false)}
      />
        </React.Suspense>
      )}

      {/* One-Click Auditor Pack & Dossier Generator Modal */}
      {auditBinderModalOpen && (
        <React.Suspense fallback={null}>
        <UnifiedAuditBinderModal
        isOpen={auditBinderModalOpen}
        onClose={() => setAuditBinderModalOpen(false)}
      />
        </React.Suspense>
      )}

      {/* Step-by-step product tour (replaces the old welcome modal, which showed made-up figures) */}
      <ProductTour
        open={tourOpen}
        onClose={() => {
          markTourCompleted();
          setTourOpen(false);
        }}
      />

      {/* 11-Stage Implementation Journey Navigator Modal */}
      {journeyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-6xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 relative my-8">
            <button
              type="button"
              onClick={() => setJourneyModalOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              ✕
            </button>
            <React.Suspense fallback={null}><ConsultantJourneyNavigator
              onClose={() => setJourneyModalOpen(false)}
              onNavigateModule={(mod) => {
                setActiveModule(mod as any);
                setJourneyModalOpen(false);
              }}
            /></React.Suspense>
          </div>
        </div>
      )}

      {/* Smart Evidence Verification & OCR Analysis Modal */}
      {smartEvidenceModalOpen && (
        <React.Suspense fallback={null}>
        <SmartEvidenceAnalyzerModal
        isOpen={smartEvidenceModalOpen}
        onClose={() => setSmartEvidenceModalOpen(false)}
        targetControlCode="A.5.15"
        targetControlTitle="Access Control & User Access Review"
      />
        </React.Suspense>
      )}

      {/* Smart Control Experience Modal */}
      {smartControlModalOpen && (
        <React.Suspense fallback={null}>
        <SmartControlDetailModal
        isOpen={smartControlModalOpen}
        onClose={() => setSmartControlModalOpen(false)}
        onOpenUploadEvidence={() => {
          setSmartControlModalOpen(false);
          setSmartEvidenceModalOpen(true);
        }}
        onOpenAiCopilot={(prompt) => {
          setSmartControlModalOpen(false);
          setAiCopilotOpen(true);
        }}
      />
        </React.Suspense>
      )}

      {/* Universal 360° Entity Relational Graph Drawer */}
      {entity360DrawerOpen && (
        <React.Suspense fallback={null}>
        <Entity360Drawer
        isOpen={entity360DrawerOpen}
        onClose={() => setEntity360DrawerOpen(false)}
        entityId={entity360Id}
        entityType={entity360Type}
        onSelectConnectedEntity={(id, type) => {
          setEntity360Id(id);
          setEntity360Type(type);
        }}
      />
        </React.Suspense>
      )}

      {/* SKANDA Global Command Palette (Cmd + K) */}
      {objectSearchOpen && (
        <React.Suspense fallback={null}>
        <GlobalCommandPalette
        isOpen={objectSearchOpen}
        onClose={() => setObjectSearchOpen(false)}
        onSelectEntity={(id, type) => {
          handleOpen360Drawer(id, type);
        }}
      />
        </React.Suspense>
      )}

      {/* SKANDA Keyboard Shortcuts Dialog (? or Cmd+/) */}
      {keyboardShortcutsOpen && (
        <React.Suspense fallback={null}>
        <KeyboardShortcutsDialog
        isOpen={keyboardShortcutsOpen}
        onClose={() => setKeyboardShortcutsOpen(false)}
      />
        </React.Suspense>
      )}

      {/* SKANDA Customer Trust Center Modal */}
      {trustCenterOpen && (
        <React.Suspense fallback={null}>
        <CustomerTrustCenterModal
        isOpen={trustCenterOpen}
        onClose={() => setTrustCenterOpen(false)}
        onNavigateToFullPortal={() => {
          setTrustCenterOpen(false);
          setActiveModule('trust_center');
        }}
      />
        </React.Suspense>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <GRCProvider>
        <ToastProvider>
          <MainAppLayout />
        </ToastProvider>
      </GRCProvider>
    </ErrorBoundary>
  );
}
