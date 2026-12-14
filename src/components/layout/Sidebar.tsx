import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useGRC } from '../../context/GRCContext';
import { SidebarNavTooltip, SidebarNavTooltipData } from './SidebarNavTooltip';
import { SidebarSkeletonLoader } from './SidebarSkeletonLoader';
import { isModuleAllowed } from '../../utils/frameworkVisibility';
import { isDemoModeEnabled } from '../../utils/demoMode';
import { NAV_DESTINATIONS, NavDestination, NavIconName, NavLink, findDestinationId } from '../../navigation/navConfig';
import {
  House,
  ShieldCheck,
  Building2,
  ShieldAlert,
  FolderCheck,
  ClipboardCheck,
  Bot,
  Activity,
  LineChart,
  Settings,
  ChevronDown,
  PanelLeftClose,
  PanelLeft,
  Eye,
  LogOut,
  X,
  Search,
  GraduationCap,
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// SKANDA Sidebar — driven entirely by src/navigation/navConfig.ts.
// Ten destinations; Administration is separated at the bottom. Visibility uses
// the existing permission check (canUserAccessModule) and the tenant's
// framework selection. Presentation never grants access.
// ─────────────────────────────────────────────────────────────────────────────

interface SidebarProps {
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onOpenCommandPalette?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  isLoading?: boolean;
}

type IconCmp = React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
const ICONS: Record<NavIconName, IconCmp> = {
  home: House,
  compliance: ShieldCheck,
  organisation: Building2,
  risks: ShieldAlert,
  evidence: FolderCheck,
  audits: ClipboardCheck,
  ai: Bot,
  monitoring: Activity,
  reports: LineChart,
  admin: Settings,
};

const DESTINATION_KEY_MAP: Record<string, string> = {
  home: 'sections.dashboard',
  compliance: 'sections.compliance',
  organisation: 'sections.governance',
  risks_controls: 'sections.risk',
  evidence: 'sections.controlsEvidence',
  audits: 'sections.auditAssurance',
  ai_governance: 'sections.skandaIntelligence',
  monitoring: 'sections.monitoring',
  reports: 'sections.reportsIntelligence',
  admin: 'sections.settings',
};

const MODULE_KEY_MAP: Record<string, string> = {
  command_center: 'commandCenter',
  my_work: 'myWork',
  next_best_action: 'nextBestAction',
  executive_view: 'executiveOverview',
  frameworks: 'frameworks',
  implementation_journey: 'guidedJourney',
  iso27001: 'iso27001',
  gap_assessment: 'gapAssessment',
  statement_of_applicability: 'soa',
  crosswalk: 'crosswalk',
  iso27701_pims: 'iso27701',
  dpdp: 'dpdp',
  mas_trm: 'masTrm',
  hipaa: 'hipaa',
  pci_dss: 'pciDss',
  org_scope: 'orgScope',
  departments: 'departments',
  organizational_discovery: 'organizationalDiscovery',
  stakeholder_obligations: 'stakeholderObligations',
  assets: 'assets',
  data_information: 'dataAssets',
  vendors: 'vendors',
  risk_register: 'riskRegister',
  risk_map: 'riskHeatmap',
  risk_treatment: 'riskTreatmentSimulator',
  control_library: 'controlLibrary',
  control_testing: 'controlTesting',
  policies: 'policies',
  policy_governance: 'policyGovernance',
  evidence_centre: 'evidenceCentre',
  evidence_upload: 'evidenceUpload',
  internal_audit: 'internalAudit',
  findings_capa: 'findingsCapa',
  remediation_desk: 'remediationDesk',
  management_review: 'managementReview',
  auditor_portal: 'auditorPortal',
  auditor_clean_room: 'auditorCleanRoom',
  audit_sampling_calculator: 'auditSampling',
  iso42001: 'iso42001',
  live_monitoring: 'continuousEvidence',
  integrations: 'integrations',
  reports_analytics: 'reports',
  ciso_executive_summary: 'cisoOnePager',
  compliance_maturity_scorecard: 'maturityScorecard',
  settings: 'settings',
  user_access_management: 'usersRbac',
  workflows: 'workflows',
  audit_trail: 'auditTrail',
  saas_hub: 'saasHub',
  super_admin_portfolio: 'superAdmin',
};

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed = false,
  onToggleCollapse,
  isMobileOpen = false,
  onCloseMobile,
  isLoading = false,
}) => {
  const {
    activeModule,
    setActiveModule,
    currentTenant,
    evidence,
    findings,
    logout,
    currentRole,
    currentUser,
    isPreviewRoleActive,
    previewRole,
    canUserAccessModule,
    disableRolePreview,
  } = useGRC();
  const { t } = useTranslation(['navigation', 'common']);

  const getTranslatedDestinationLabel = useCallback(
    (d: NavDestination): string => {
      const key = DESTINATION_KEY_MAP[d.id];
      if (key) {
        const translated = t(`navigation:${key}`, { defaultValue: '' });
        if (translated) return translated;
      }
      return d.label;
    },
    [t],
  );

  const getTranslatedModuleLabel = useCallback(
    (l: NavLink): string => {
      const key = MODULE_KEY_MAP[l.moduleId];
      if (key) {
        const translated = t(`navigation:modules.${key}`, { defaultValue: '' });
        if (translated) return translated;
      }
      return l.label;
    },
    [t],
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [hoveredTooltip, setHoveredTooltip] = useState<SidebarNavTooltipData | null>(null);

  useEffect(() => {
    if (!onToggleCollapse) return;
    const handler = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return;
      if (e.altKey && (e.key.toLowerCase() === 's' || e.code === 'KeyS')) {
        e.preventDefault();
        onToggleCollapse();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onToggleCollapse]);

  const activeDestination = useMemo(() => findDestinationId(activeModule), [activeModule]);
  const effectiveRole = (isPreviewRoleActive && previewRole ? previewRole : currentRole) as string;

  // Counts come from records already loaded in the app — never invented.
  const inTenant = (r: { tenantId?: string }) => !currentTenant?.id || r.tenantId === currentTenant.id;
  const openFindings = (findings || []).filter((f) => inTenant(f) && f.status !== 'Closed Verified').length;
  const evidenceAwaitingReview = (evidence || []).filter((e) => inTenant(e) && e.status === 'Pending Review').length;
  const badgeFor = (id: string): number | undefined => {
    if (id === 'audits' && openFindings > 0) return openFindings;
    if (id === 'evidence' && evidenceAwaitingReview > 0) return evidenceAwaitingReview;
    return undefined;
  };

  const visibleDestinations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const result: NavDestination[] = [];
    for (const d of NAV_DESTINATIONS) {
      const links = d.links.filter(
        (l) =>
          canUserAccessModule(l.moduleId) &&
          // Gate 3a / D2: the GenAI Sentinel is demo-only; hide its link outside demo mode.
          (l.moduleId !== 'feat_genai_sentinel' || isDemoModeEnabled()) &&
          isModuleAllowed(l.moduleId, currentTenant?.selectedFrameworks, currentTenant?.selectedFrameworkRequirements),
      );
      if (links.length === 0) continue;
      if (!q) {
        result.push({ ...d, links });
        continue;
      }
      const dLabel = getTranslatedDestinationLabel(d);
      const destMatch = dLabel.toLowerCase().includes(q) || d.label.toLowerCase().includes(q);
      const matching = links.filter((l) => {
        const lLabel = getTranslatedModuleLabel(l);
        return (
          lLabel.toLowerCase().includes(q) ||
          l.label.toLowerCase().includes(q) ||
          (l.technical || '').toLowerCase().includes(q) ||
          l.moduleId.includes(q)
        );
      });
      if (destMatch || matching.length > 0) result.push({ ...d, links: matching.length > 0 ? matching : links });
    }
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, currentRole, previewRole, isPreviewRoleActive, currentTenant?.selectedFrameworks, getTranslatedDestinationLabel, getTranslatedModuleLabel]);

  const isExpanded = useCallback(
    (id: string) => {
      if (searchQuery.trim()) return true;
      if (expanded[id] !== undefined) return expanded[id];
      return activeDestination === id;
    },
    [expanded, searchQuery, activeDestination],
  );

  const go = (moduleId: string, closeMobile?: () => void) => {
    setHoveredTooltip(null);
    setActiveModule(moduleId);
    closeMobile?.();
  };

  const showTip = (el: HTMLElement, title: string, badge?: number) => {
    const r = el.getBoundingClientRect();
    setHoveredTooltip({ title, badge, top: r.top + r.height / 2, left: r.right + 10 });
  };

  const renderDestination = (d: NavDestination, isMobileView: boolean, closeMobile?: () => void) => {
    const Icon = ICONS[d.icon];
    const isActive = activeDestination === d.id;
    const showLabel = !isCollapsed || isMobileView;
    const open = showLabel && isExpanded(d.id);
    const badge = badgeFor(d.id);
    const listId = `nav-links-${d.id}${isMobileView ? '-m' : ''}`;
    const rail = !showLabel;
    const dLabel = getTranslatedDestinationLabel(d);

    return (
      <li key={d.id}>
        <div
          className={`relative flex items-center rounded-lg border transition-colors duration-150 ${
            isActive
              ? 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
              : 'border-transparent hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
          }`}
        >
          {isActive && <span aria-hidden="true" className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-primary-600 dark:bg-primary-400" />}
          <button
            type="button"
            data-tour={isMobileView ? undefined : `nav-${d.id}`}
            aria-current={activeModule === d.moduleId ? 'page' : undefined}
            aria-label={rail ? dLabel : undefined}
            title={rail ? undefined : d.description}
            onClick={() => {
              setExpanded((p) => ({ ...p, [d.id]: true }));
              go(d.moduleId, isMobileView ? closeMobile : undefined);
            }}
            onMouseEnter={(e) => rail && showTip(e.currentTarget, dLabel, badge)}
            onMouseLeave={() => rail && setHoveredTooltip(null)}
            onFocus={(e) => rail && showTip(e.currentTarget, dLabel, badge)}
            onBlur={() => rail && setHoveredTooltip(null)}
            className={`flex-1 min-w-0 flex items-center gap-2.5 h-9 rounded-lg text-sm cursor-pointer ${rail ? 'justify-center px-0' : 'px-2.5'} ${
              isActive ? 'font-semibold text-slate-900 dark:text-white' : 'font-medium text-slate-700 dark:text-slate-300'
            }`}
          >
            <Icon aria-hidden className={`w-4 h-4 shrink-0 ${isActive ? 'text-primary-600 dark:text-primary-400' : 'text-slate-500 dark:text-slate-400'}`} />
            {!rail && <span className="truncate text-left">{dLabel}</span>}
            {!rail && badge !== undefined && (
              <span className="ml-auto text-xs font-semibold px-1.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100">
                {badge}
                <span className="sr-only"> open</span>
              </span>
            )}
          </button>
          {!rail && d.links.length > 1 && (
            <button
              type="button"
              onClick={() => setExpanded((p) => ({ ...p, [d.id]: !open }))}
              aria-expanded={open}
              aria-controls={listId}
              aria-label={`${open ? 'Hide' : 'Show'} ${dLabel} pages`}
              className="shrink-0 w-8 h-8 mr-0.5 flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700/60 cursor-pointer"
            >
              <ChevronDown aria-hidden className={`w-4 h-4 transition-transform duration-150 ${open ? '' : '-rotate-90'}`} />
            </button>
          )}
        </div>

        {open && d.links.length > 1 && (
          <ul id={listId} className="ml-4 pl-3 my-1 border-l border-slate-200 dark:border-slate-800 space-y-0.5">
            {d.links.map((l) => {
              const isSub = activeModule === l.moduleId;
              const lLabel = getTranslatedModuleLabel(l);
              return (
                <li key={l.moduleId}>
                  <button
                    type="button"
                    onClick={() => go(l.moduleId, isMobileView ? closeMobile : undefined)}
                    aria-current={isSub ? 'page' : undefined}
                    title={l.technical}
                    className={`w-full h-8 px-2 flex items-center rounded-md text-xs text-left cursor-pointer transition-colors duration-150 ${
                      isSub
                        ? 'bg-slate-100 dark:bg-slate-800 text-primary-700 dark:text-primary-300 font-semibold'
                        : 'text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <span className="truncate">{lLabel}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </li>
    );
  };

  const renderNav = (isMobileView: boolean, closeMobile?: () => void) => {
    if (visibleDestinations.length === 0) {
      return (
        <div className="py-8 px-3 text-center">
          <p className="text-xs text-slate-700 dark:text-slate-400">{t('common:feedback.emptyState', `No pages match "${searchQuery}".`)}</p>
          <button type="button" onClick={() => setSearchQuery('')} className="mt-2 text-xs font-semibold text-primary-700 dark:text-primary-300 underline">
            {t('common:actions.clearFilter', 'Clear filter')}
          </button>
        </div>
      );
    }
    const main = visibleDestinations.filter((d) => d.placement !== 'bottom');
    const bottom = visibleDestinations.filter((d) => d.placement === 'bottom');
    return (
      <>
        <ul className="space-y-1">{main.map((d) => renderDestination(d, isMobileView, closeMobile))}</ul>
        {bottom.length > 0 && (
          <ul className="space-y-1 mt-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            {bottom.map((d) => renderDestination(d, isMobileView, closeMobile))}
          </ul>
        )}
      </>
    );
  };

  const filterInput = (id: string) => (
    <div className="relative flex items-center">
      <Search aria-hidden className="w-3.5 h-3.5 absolute left-2.5 text-slate-500 pointer-events-none" />
      <label htmlFor={id} className="sr-only">
        {t('common:actions.search', 'Find a page')}
      </label>
      <input
        id={id}
        type="text"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && setSearchQuery('')}
        placeholder={t('common:actions.search', 'Find a page…')}
        className="w-full h-8 pl-8 pr-7 text-xs rounded-lg border bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-500 border-slate-300 dark:border-slate-700"
      />
      {searchQuery && (
        <button type="button" onClick={() => setSearchQuery('')} className="absolute right-1 w-6 h-6 flex items-center justify-center rounded text-slate-500" aria-label={t('common:actions.clearFilter', 'Clear filter')}>
          <X aria-hidden className="w-3 h-3" />
        </button>
      )}
    </div>
  );

  const tourButton = (compact: boolean) => (
    <button
      type="button"
      data-tour={compact ? undefined : 'tour-button'}
      onClick={() => window.dispatchEvent(new CustomEvent('skanda:start-tour'))}
      aria-label={compact ? t('navigation:modules.guidedJourney', 'How to use SKANDA (guided tour)') : undefined}
      className={`w-full flex items-center gap-2 h-9 rounded-lg text-xs font-semibold text-primary-700 dark:text-primary-300 hover:bg-primary-50 dark:hover:bg-primary-950/40 cursor-pointer ${compact ? 'justify-center' : 'px-2.5'}`}
    >
      <GraduationCap aria-hidden className="w-4 h-4 shrink-0" />
      {!compact && <span>{t('navigation:modules.guidedJourney', 'How to use SKANDA')}</span>}
    </button>
  );

  const userFooter = (compact: boolean) => (
    <div className={`shrink-0 border-t border-stroke px-3 py-3 flex items-center bg-sidebar ${compact ? 'justify-center' : 'gap-2.5'}`}>
      <div aria-hidden className="w-7 h-7 rounded-full bg-primary-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
        {currentUser?.name?.[0]?.toUpperCase() || 'U'}
      </div>
      {!compact && (
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">{currentUser?.name || currentUser?.email || 'User'}</p>
          <p className="text-xs text-slate-600 dark:text-slate-400 truncate">{effectiveRole?.replace(/_/g, ' ')}</p>
        </div>
      )}
      {!compact && (
        <button
          type="button"
          onClick={logout}
          className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
          aria-label={t('common:actions.close', 'Sign out')}
          title={t('common:actions.close', 'Sign out')}
        >
          <LogOut aria-hidden className="w-4 h-4" />
        </button>
      )}
    </div>
  );

  const shouldShowSkeleton = isLoading || !currentTenant || !currentRole;

  return (
    <>
      <aside
        data-tour="sidebar"
        className={`sidebar hidden lg:flex shrink-0 h-full border-r flex-col z-30 bg-sidebar border-stroke text-ink ${
          isCollapsed ? 'is-collapsed w-[64px] min-w-[64px]' : 'w-[240px] min-w-[240px]'
        }`}
        style={{ width: isCollapsed ? 64 : 240 }}
      >
        <nav aria-label="Main" className="flex-1 min-h-0 flex flex-col">
          <div className={`h-11 px-3 border-b shrink-0 flex items-center border-stroke ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
            {!isCollapsed && <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">{t('common:labels.overview', 'Menu')}</span>}
            {onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
                title={isCollapsed ? 'Expand menu (Alt+S)' : 'Collapse menu (Alt+S)'}
                aria-label={isCollapsed ? 'Expand menu' : 'Collapse menu'}
              >
                {isCollapsed ? <PanelLeft aria-hidden className="w-4 h-4" /> : <PanelLeftClose aria-hidden className="w-4 h-4" />}
              </button>
            )}
          </div>

          {!isCollapsed && <div className="px-3 pt-2.5 pb-2 shrink-0 border-b border-slate-100 dark:border-slate-800">{filterInput('sidebar-filter')}</div>}

          <div onScroll={() => isCollapsed && setHoveredTooltip(null)} className="flex-1 overflow-y-auto px-2.5 py-3 scrollbar-thin">
            {shouldShowSkeleton ? <SidebarSkeletonLoader isCollapsed={isCollapsed} /> : renderNav(false)}
          </div>

          <div className="px-2.5 pb-2 shrink-0">{tourButton(isCollapsed)}</div>
        </nav>

        {!isCollapsed && isPreviewRoleActive && (
          <div className="p-2.5 mx-3 mb-2 rounded-xl text-xs border bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-200">
            <div className="flex items-center justify-between">
              <span className="font-bold flex items-center gap-1.5">
                <Eye aria-hidden className="w-3.5 h-3.5" /> Viewing as another role
              </span>
              <button type="button" onClick={disableRolePreview} className="font-semibold underline cursor-pointer">
                Exit
              </button>
            </div>
            {previewRole && <p className="mt-0.5 truncate">Role: {previewRole.replace(/_/g, ' ')}</p>}
          </div>
        )}

        {userFooter(isCollapsed)}
      </aside>

      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="fixed inset-0 bg-black/40" onClick={onCloseMobile} aria-hidden="true" />
          <aside className="relative z-50 w-72 max-w-[85vw] h-full bg-sidebar border-r border-stroke flex flex-col">
            <div className="h-14 px-4 border-b border-stroke flex items-center justify-between shrink-0">
              <span className="text-sm font-bold text-slate-800 dark:text-white">SKANDA</span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close menu"
              >
                <X aria-hidden className="w-4 h-4" />
              </button>
            </div>
            <nav aria-label="Main (mobile)" className="flex-1 min-h-0 flex flex-col">
              <div className="px-3 pt-2.5 pb-2 border-b border-slate-100 dark:border-slate-800 shrink-0">{filterInput('sidebar-filter-mobile')}</div>
              <div className="flex-1 overflow-y-auto px-2.5 py-3">{renderNav(true, onCloseMobile)}</div>
              <div className="px-2.5 pb-2">{tourButton(false)}</div>
            </nav>
            {userFooter(false)}
          </aside>
        </div>
      )}

      {hoveredTooltip && isCollapsed && <SidebarNavTooltip tooltip={hoveredTooltip} />}
    </>
  );
};

export default Sidebar;
