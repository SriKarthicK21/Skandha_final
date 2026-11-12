import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { useGRC } from '../../context/GRCContext';
import { SidebarNavTooltip, SidebarNavTooltipData } from './SidebarNavTooltip';
import { SidebarSkeletonLoader } from './SidebarSkeletonLoader';
import { isModuleAllowed } from '../../utils/frameworkVisibility';
import { getPrimaryBusinessArea, PrimaryBusinessArea } from '../../utils/navigationMapping';
import {
  LayoutDashboard,
  Building,
  ShieldCheck,
  Flame,
  Library,
  ClipboardList,
  Truck,
  LineChart,
  Settings,
  ChevronDown,
  PanelLeftClose,
  PanelLeft,
  Eye,
  LogOut,
  X,
  Layers,
  CheckSquare,
  Sparkles,
  Search,
  Headphones,
  FileText,
  Network,
} from 'lucide-react';

// ─── Props ────────────────────────────────────────────────────────────────────
interface SidebarProps {
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onOpenCommandPalette?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  isLoading?: boolean;
}

// ─── Nav types ────────────────────────────────────────────────────────────────
interface NavSubItem {
  id: string;
  label: string;
  badge?: string | number;
  badgeColor?: string;
}

interface BusinessNavSection {
  id: PrimaryBusinessArea;
  label: string;
  targetModule: string;
  icon: React.ElementType;
  badge?: string | number;
  badgeColor?: string;
  subItems: NavSubItem[];
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────
export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed = false,
  onToggleCollapse,
  onOpenCommandPalette,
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
    tasks,
    logout,
    currentRole,
    currentUser,
    isAuthenticated,
    isPreviewRoleActive,
    previewRole,
    canUserAccessModule,
    disableRolePreview,
  } = useGRC();
  const { t } = useTranslation(['navigation', 'common']);

  const getTranslatedSectionLabel = useCallback((sectionId: string, fallback: string): string => {
    const map: Record<string, string> = {
      home: 'sections.dashboard',
      my_work: 'sections.myWork',
      governance: 'sections.governance',
      compliance: 'sections.compliance',
      risk: 'sections.risk',
      controls_evidence: 'sections.controlsEvidence',
      audit: 'sections.auditAssurance',
      assets: 'sections.assetsThirdParties',
      reports: 'sections.reportsIntelligence',
      settings: 'sections.settings',
      trust_center: 'sections.trustCenter',
      admin: 'sections.settings'
    };
    const key = map[sectionId];
    return key ? t(key, { defaultValue: fallback }) : fallback;
  }, [t]);

  const getTranslatedModuleLabel = useCallback((moduleId: string, fallback: string): string => {
    const map: Record<string, string> = {
      command_center: 'modules.commandCenter',
      executive_view: 'modules.executiveOverview',
      board_risk_appetite: 'modules.boardRiskAppetite',
      board_deck: 'modules.boardRiskDeck',
      next_best_action: 'modules.nextBestAction',
      guided_journey: 'modules.guidedJourney',
      my_work: 'modules.myWork',
      tasks: 'modules.tasks',
      remediation_queue: 'modules.remediationQueue',
      my_evidence: 'modules.evidenceQueue',
      my_policies: 'modules.policySignoffs',
      org_scope: 'modules.orgScope',
      departments: 'modules.departments',
      organizational_discovery: 'modules.organizationalDiscovery',
      policy_governance: 'modules.policyGovernance',
      policies: 'modules.policies',
      management_review: 'modules.managementReview',
      stakeholder_obligations: 'modules.stakeholderObligations',
      compliance_programs: 'modules.complianceCockpit',
      frameworks: 'modules.frameworks',
      iso27001: 'modules.iso27001',
      mas_trm: 'modules.masTrm',
      iso42001: 'modules.iso42001',
      iso27701: 'modules.iso27701',
      dpdp: 'modules.dpdp',
      gap_assessment: 'modules.gapAssessment',
      statement_of_applicability: 'modules.soa',
      crosswalk: 'modules.crosswalk',
      risk_assessment: 'modules.riskRegister',
      risk_map: 'modules.riskHeatmap',
      risk_treatment: 'modules.riskTreatmentSimulator',
      control_library: 'modules.controlLibrary',
      control_testing: 'modules.controlTesting',
      evidence_centre: 'modules.evidenceCentre',
      evidence_upload: 'modules.evidenceUpload',
      live_monitoring: 'modules.continuousEvidence',
      internal_audit: 'modules.internalAudit',
      auditor_portal: 'modules.auditorPortal',
      findings_capa: 'modules.findingsCapa',
      remediation_desk: 'modules.remediationDesk',
      iso19011_sampling: 'modules.auditSampling',
      assets: 'modules.assets',
      vendors: 'modules.vendors',
      data_info: 'modules.dataAssets',
      reports_analytics: 'modules.reports',
      ciso_one_pager: 'modules.cisoOnePager',
      compliance_maturity_scorecard: 'modules.maturityScorecard',
      brandguard: 'modules.brandGuard',
      skanda_intelligence: 'modules.skandaIntelligence',
      settings: 'modules.settings',
      user_access_management: 'modules.usersRbac',
      workflows: 'modules.workflows',
      integrations: 'modules.integrations',
      audit_trail: 'modules.auditTrail',
      saas_hub: 'modules.saasHub',
      super_admin_portfolio: 'modules.superAdmin'
    };
    const key = map[moduleId];
    return key ? t(key, { defaultValue: fallback }) : fallback;
  }, [t]);

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredTooltip, setHoveredTooltip] = useState<SidebarNavTooltipData | null>(null);
  const [isResolvingPermissions, setIsResolvingPermissions] = useState(false);

  // Re-evaluate on role / framework change
  useEffect(() => {
    setIsResolvingPermissions(true);
    const t = setTimeout(() => setIsResolvingPermissions(false), 150);
    return () => clearTimeout(t);
  }, [currentRole, previewRole, currentTenant?.selectedFrameworks]);

  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<{ resolving?: boolean }>;
      setIsResolvingPermissions(ce.detail?.resolving ?? true);
    };
    window.addEventListener('skanda:resolving-permissions', handler);
    return () => window.removeEventListener('skanda:resolving-permissions', handler);
  }, []);

  useEffect(() => {
    if (!isCollapsed) setHoveredTooltip(null);
  }, [isCollapsed]);

  // Alt+S keyboard shortcut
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

  const shouldShowSkeleton = isLoading || isResolvingPermissions || !currentTenant || !currentRole;
  const activePrimaryArea = useMemo(() => getPrimaryBusinessArea(activeModule), [activeModule]);

  const toggleSection = useCallback((sectionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedSections(prev => ({
      ...prev,
      [sectionId]: prev[sectionId] !== undefined ? !prev[sectionId] : activePrimaryArea !== sectionId,
    }));
  }, [activePrimaryArea]);

  const isSectionExpanded = (sectionId: string) => {
    if (searchQuery.trim().length > 0) return true;
    if (expandedSections[sectionId] !== undefined) return expandedSections[sectionId];
    return activePrimaryArea === sectionId;
  };

  const openNCs  = (findings || []).filter(f => f.status !== 'Closed Verified').length;
  const pendingEv = (evidence || []).filter(e => e.status === 'Pending Review').length;

  // ── Role flags ───────────────────────────────────────────────────────────────
  const effectiveRole = (isPreviewRoleActive && previewRole ? previewRole : currentRole) as string;

  const isSuperAdmin  = ['SUPER_ADMIN', 'SUPER_ADMINISTRATOR'].includes(effectiveRole);
  const isCISO        = ['COMPANY_ADMIN', 'CISO', 'TENANT_ADMIN'].includes(effectiveRole);
  const isAuditor     = ['INTERNAL_AUDITOR', 'PLATFORM_AUDITOR', 'EXTERNAL_AUDITOR'].includes(effectiveRole);
  const isGRCAdmin    = ['GRC_ADMINISTRATOR', 'GRC_ADMIN'].includes(effectiveRole);
  const isAnalyst     = ['GRC_ANALYST', 'DEPARTMENT_CONTRIBUTOR', 'RISK_OWNER', 'CONTROL_OWNER'].includes(effectiveRole);
  const isExec        = ['EXECUTIVE_VIEWER', 'EXECUTIVE', 'READ_ONLY'].includes(effectiveRole);
  const isAdminLike   = isSuperAdmin || isCISO || isGRCAdmin;

  // ── Build nav sections dynamically per role ──────────────────────────────────
  // Helper: only include a section when cond is true
  function maybeSection(cond: boolean, section: BusinessNavSection): BusinessNavSection[] {
    return cond ? [section] : [];
  }

  const businessSections: BusinessNavSection[] = [

    // 1. Dashboard — every role
    {
      id: 'home',
      label: 'Dashboard',
      targetModule: 'command_center',
      icon: LayoutDashboard,
      subItems: [
        { id: 'command_center', label: 'Command Centre' },
        ...(isExec
          ? [
              { id: 'executive_view',    label: 'Executive Overview' },
              { id: 'board_risk_appetite', label: 'Board Risk Appetite' },
              { id: 'board_deck',        label: 'Board Risk Deck' },
            ]
          : [
              { id: 'next_best_action',  label: 'Next Best Action' },
              { id: 'executive_view',    label: 'Executive Summary' },
              { id: 'guided_journey',    label: 'Implementation Journey' },
            ]
        ),
      ],
    },

    // 2. My Work — non-exec
    ...maybeSection(!isExec, {
      id: 'my_work',
      label: 'My Work',
      targetModule: 'my_work',
      icon: CheckSquare,
      badge: (tasks || []).length || undefined,
      subItems: [
        { id: 'tasks',             label: 'Assigned Tasks & Milestones' },
        { id: 'remediation_queue', label: 'Remediation Queue' },
        ...(!isAuditor ? [{ id: 'my_evidence', label: 'Evidence Upload Queue' }] : []),
        { id: 'my_policies',       label: 'Document Sign-offs' },
      ],
    }),

    // 3. Governance — admin-like roles + analysts (limited)
    ...maybeSection(isAdminLike, {
      id: 'governance',
      label: 'Governance',
      targetModule: 'governance',
      icon: Building,
      subItems: [
        { id: 'org_scope',                label: 'Organization & Scope' },
        { id: 'departments',              label: 'Departments & Units' },
        { id: 'organizational_discovery', label: 'Organizational Discovery' },
        { id: 'policy_governance',        label: 'Policy & Document Governance' },
        { id: 'policies',                 label: 'Policies & SOPs' },
        { id: 'management_review',        label: 'Management Review' },
        { id: 'stakeholder_obligations',  label: 'Stakeholder Obligations' },
      ],
    }),
    ...maybeSection(!isAdminLike && isAnalyst, {
      id: 'governance',
      label: 'Governance',
      targetModule: 'governance',
      icon: Building,
      subItems: [
        { id: 'policies',    label: 'Policies & SOPs' },
        { id: 'departments', label: 'My Department' },
      ],
    }),

    // 4. Compliance — all roles
    {
      id: 'compliance',
      label: 'Compliance',
      targetModule: 'compliance',
      icon: ShieldCheck,
      badge: currentTenant?.selectedFrameworks?.length || undefined,
      subItems: [
        ...(isAdminLike
          ? [
              { id: 'compliance_programs', label: 'Compliance Programs' },
              { id: 'frameworks',          label: 'Frameworks Portfolio' },
            ]
          : []),
        { id: 'iso27001',                   label: 'ISO 27001 ISMS' },
        ...(isAdminLike || isCISO ? [{ id: 'mas_trm', label: 'MAS TRM 2021' }] : []),
        { id: 'gap_assessment',             label: 'Gap Assessment' },
        { id: 'statement_of_applicability', label: 'Statement of Applicability' },
        ...(isAdminLike
          ? [
              { id: 'live_monitoring', label: 'Live Monitoring & Drift' },
              { id: 'crosswalk',       label: 'Cross-Framework Crosswalk' },
            ]
          : []),
        ...(isExec
          ? [
              { id: 'compliance_heatmap',          label: 'Compliance Heatmap' },
              { id: 'compliance_maturity_scorecard', label: 'Maturity Scorecard' },
            ]
          : []),
      ],
    },

    // 4b. Zero Trust Network Access (ZTNA) — NIST SP 800-207
    {
      id: 'ztna',
      label: 'Zero Trust (ZTNA)',
      targetModule: 'ztna',
      icon: Network,
      badge: 'NIST',
      badgeColor: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
      subItems: [
        { id: 'ztna_overview', label: 'ZTNA Command Center' },
        { id: 'ztna_access_intel', label: 'Access Intelligence' },
        { id: 'ztna_identity_trust', label: 'Identity Trust' },
        { id: 'ztna_device_trust', label: 'Device Trust' },
        { id: 'ztna_applications', label: 'Private Applications' },
        { id: 'ztna_policy_engine', label: 'Policy Engine (NIST 800-207)' },
        { id: 'ztna_sessions', label: 'Active Sessions' },
        { id: 'ztna_connectors', label: 'Gateways & Connectors' },
        { id: 'ztna_third_party', label: 'Third-Party & JIT Access' },
        { id: 'ztna_network_intel', label: 'Network Intelligence' },
        { id: 'ztna_threat_risk', label: 'Threat & Risk Analytics' },
        { id: 'ztna_compliance', label: 'Compliance & Governance' },
        { id: 'ztna_integrations', label: 'PEP Provider Integrations' },
        { id: 'ztna_audit', label: 'Audit History' },
      ],
    },

    // 5. Risk — all roles (exec gets trimmed view)
    {
      id: 'risk',
      label: 'Risk',
      targetModule: 'risk',
      icon: Flame,
      subItems: isExec
        ? [
            { id: 'risk_map',           label: 'Risk Summary' },
            { id: 'board_risk_appetite', label: 'Board Risk Appetite' },
          ]
        : [
            { id: 'risk_assessment',        label: 'Risk Register & Assessment' },
            { id: 'risk_map',               label: 'Risk Matrix & Heatmap' },
            ...(!isAuditor
              ? [
                  { id: 'configurable_risk_matrix', label: 'Configurable Risk Matrix' },
                  { id: 'risk_treatment',           label: 'Treatment Simulator' },
                ]
              : []),
            ...(isAdminLike || isCISO
              ? [
                  { id: 'exceptions',        label: 'Exceptions & Waivers' },
                  { id: 'board_risk_appetite', label: 'Board Risk Appetite' },
                ]
              : []),
          ],
    },

    // 6. Controls & Evidence — all roles
    {
      id: 'controls_evidence',
      label: 'Controls & Evidence',
      targetModule: 'controls_evidence',
      icon: Library,
      badge: pendingEv > 0 ? `${pendingEv} New` : undefined,
      badgeColor: 'bg-sky-50 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 border border-sky-200/50',
      subItems: [
        { id: 'control_library',     label: 'Control Library & Status' },
        ...(isAdminLike || isCISO ? [{ id: 'control_testing', label: 'Control Testing' }] : []),
        { id: 'evidence_centre',     label: 'Evidence Centre & Vault' },
        ...(isAdminLike || isAnalyst
          ? [
              { id: 'evidence_upload', label: 'Intake & Upload' },
              { id: 'smart_evidence',  label: 'Smart Evidence Hub' },
            ]
          : []),
        { id: 'evidence_requirements', label: 'Evidence Checklist' },
      ],
    },

    // 7. Audit & Assurance — all roles
    {
      id: 'audit',
      label: 'Audit & Assurance',
      targetModule: 'audit',
      icon: ClipboardList,
      badge: openNCs > 0 ? `${openNCs} NC` : undefined,
      badgeColor: openNCs > 0
        ? 'bg-rose-50 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-200/50'
        : undefined,
      subItems: [
        { id: 'internal_audit', label: 'Internal Audit Program' },
        ...(isAdminLike || isAuditor
          ? [
              { id: 'auditor_clean_room',       label: 'Auditor Clean Room' },
              { id: 'auditor_portal',           label: 'Auditor Inspection Portal' },
              { id: 'stage_gate_verifier',      label: 'Stage 1 vs 2 Gate Verifier' },
              { id: 'audit_sampling_calculator', label: 'ISO 19011 Sampling Engine' },
            ]
          : []),
        { id: 'findings_capa',    label: 'Findings & Non-Conformities' },
        { id: 'non_conformity_log', label: 'Closed-Loop CAPA & RCA' },
        { id: 'remediation_desk', label: 'Remediation & CAPA' },
        ...(isAdminLike || isCISO ? [{ id: 'external_audit', label: 'External Audit Portal' }] : []),
      ],
    },

    // 8. Documents & AI Policy — admin + CISO only
    ...maybeSection(isAdminLike || isCISO, {
      id: 'documents',
      label: 'Documents & AI Policy',
      targetModule: 'ai_policy_generator',
      icon: FileText,
      badge: 'Gemini',
      badgeColor: 'bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200/50',
      subItems: [
        { id: 'ai_policy_generator', label: '✦ AI Policy Generator' },
        { id: 'policies',            label: 'Policy Library & SOPs' },
        { id: 'policy_governance',   label: 'Policy Governance Workflow' },
        { id: 'readiness_cert',      label: 'Certification Readiness' },
      ],
    }),

    // 9. Assets & Third Parties — admin + analyst
    ...maybeSection(isAdminLike || isAnalyst, {
      id: 'assets_third_parties',
      label: 'Assets & Third Parties',
      targetModule: 'assets_third_parties',
      icon: Truck,
      subItems: [
        { id: 'assets',               label: 'Assets & CMDB' },
        { id: 'vendors',              label: 'Vendor Directory & TPRM' },
        { id: 'data_information',     label: 'Data Classification & Flow' },
        { id: 'security_questionnaire', label: 'Security Questionnaire' },
        ...(isAdminLike ? [{ id: 'mas_critical_systems', label: 'Critical Systems (RTO ≤ 4h)' }] : []),
      ],
    }),

    // 10. Reports & Insights — all roles
    {
      id: 'reports_insights',
      label: 'Reports & Insights',
      targetModule: 'reports_insights',
      icon: LineChart,
      subItems: [
        { id: 'reports_analytics',           label: 'Reports & Analytics' },
        { id: 'compliance_heatmap',          label: 'Compliance Heatmap' },
        { id: 'compliance_maturity_scorecard', label: 'Maturity Scorecard' },
        ...(isAdminLike || isCISO
          ? [
              { id: 'ciso_executive_summary', label: 'CISO 1-Page Summary' },
              { id: 'board_deck',             label: 'Board Risk Committee Deck' },
            ]
          : []),
        { id: 'readiness_cert', label: 'Certification Readiness' },
        { id: 'trust_center',   label: 'Customer Trust Centre' },
      ],
    },

    // 11. Skanda Intelligence — admin + CISO only
    ...maybeSection(isAdminLike || isCISO, {
      id: 'skanda_intelligence',
      label: 'Skanda Intelligence',
      targetModule: 'skanda_intelligence',
      icon: Sparkles,
      badge: 'AI',
      badgeColor: 'bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200/50',
      subItems: [
        { id: 'ai_advisor',           label: 'AI Advisory Desk' },
        { id: 'brandguard',           label: 'BrandGuard Intelligence' },
        { id: 'attack_surface',       label: 'Attack Surface (EASM)' },
        { id: 'incidents',            label: 'Incident Command Room' },
        { id: 'cyber_crisis_war_room', label: 'Cyber Crisis War Room' },
      ],
    }),

    // 12. Service Management — admin only
    ...maybeSection(isAdminLike, {
      id: 'service_management',
      label: 'Service Management',
      targetModule: 'service_management',
      icon: Headphones,
      subItems: [
        { id: 'support_centre',   label: 'Support Centre' },
        { id: 'incidents',        label: 'Incident Command Room' },
        { id: 'sla_monitor',      label: 'SLA Observability' },
        { id: 'problem_management', label: 'Problem Management' },
      ],
    }),

    // 13. Administration — admin only
    ...maybeSection(isAdminLike, {
      id: 'admin',
      label: 'Administration',
      targetModule: 'settings',
      icon: Settings,
      subItems: [
        // Only Super Admin / CISO can manage users
        ...(isSuperAdmin || isCISO
          ? [{ id: 'user_access_management', label: 'User & Access Management' }]
          : []),
        { id: 'settings',     label: 'Platform Settings' },
        { id: 'audit_trail',  label: 'Enterprise Audit Ledger' },
        ...(isSuperAdmin
          ? [
              { id: 'super_admin_portfolio', label: 'Super Admin Portfolio' },
              { id: 'saas_hub',             label: 'Subscription & SaaS Hub' },
              { id: 'integrations',         label: 'Integrations & Connectors' },
              { id: 'workflows',            label: 'Workflow Engine' },
            ]
          : [{ id: 'integrations', label: 'Integrations & Connectors' }]),
      ],
    }),
  ];

  // ── Search + RBAC filter ──────────────────────────────────────────────────
  const filteredSections = useMemo<BusinessNavSection[]>(() => {
    const query = searchQuery.trim().toLowerCase();

    // First apply RBAC — hide entirely items the role cannot access
    const rbacFiltered = businessSections
      .map(section => ({
        ...section,
        subItems: section.subItems.filter(sub => canUserAccessModule(sub.id)),
      }))
      .filter(section => section.subItems.length > 0);

    if (!query) return rbacFiltered;

    return rbacFiltered
      .map(section => {
        const sectionMatch = section.label.toLowerCase().includes(query) || section.id.includes(query);
        const matchingSubs = section.subItems.filter(
          sub => sub.label.toLowerCase().includes(query) || sub.id.includes(query),
        );
        if (!sectionMatch && matchingSubs.length === 0) return null;
        return { ...section, subItems: sectionMatch && matchingSubs.length === 0 ? section.subItems : matchingSubs };
      })
      .filter((s): s is BusinessNavSection => s !== null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, activeModule, currentRole, previewRole, isPreviewRoleActive, pendingEv, openNCs]);

  const handleNavClick = (section: BusinessNavSection) => {
    setActiveModule(section.targetModule);
    setExpandedSections(prev => ({ ...prev, [section.id]: true }));
  };

  // ── Nav list renderer ─────────────────────────────────────────────────────
  const renderNavList = (isMobileView = false, closeMobileFn?: () => void) => {
    if (filteredSections.length === 0) {
      return (
        <div className="py-8 px-3 text-center">
          <Search className="w-5 h-5 mx-auto text-slate-400 dark:text-slate-500 mb-2 opacity-60" />
          <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
            No modules found for &ldquo;{searchQuery}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-2 text-xs text-primary-600 dark:text-primary-400 font-semibold hover:underline"
          >
            Clear filter
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-1">
        {filteredSections.map(section => {
          const Icon = section.icon;
          const isSectionActive = activePrimaryArea === section.id;
          const expanded = !isCollapsed && isSectionExpanded(section.id);

          // Sub-items: also apply framework visibility
          const visibleSubItems = section.subItems.filter(sub =>
            isModuleAllowed(
              sub.id,
              currentTenant?.selectedFrameworks,
              currentTenant?.selectedFrameworkRequirements,
            ),
          );

          return (
            <div key={section.id} className="space-y-0.5">
              {/* ── Primary section button ────────────────────────────────── */}
              <div
                role="button"
                tabIndex={0}
                aria-current={isSectionActive ? 'page' : undefined}
                data-active={isSectionActive ? 'true' : undefined}
                className={`sidebar-nav-item group relative w-full flex items-center rounded-lg text-xs font-medium cursor-pointer select-none transition-colors duration-150 border ${
                  isCollapsed ? 'justify-center h-10 px-0' : 'justify-between h-9 px-2.5'
                } ${
                  isSectionActive
                    ? 'active bg-slate-100/90 dark:bg-slate-800/90 text-primary-900 dark:text-white font-semibold border-slate-200/90 dark:border-slate-700/80 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/50 border-transparent'
                }`}
                onMouseEnter={e => {
                  if (isCollapsed && !isMobileView) {
                    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                    setHoveredTooltip({
                      title: getTranslatedSectionLabel(section.id, section.label),
                      badge: section.badge,
                      badgeColor: section.badgeColor,
                      top: rect.top + rect.height / 2,
                      left: rect.right + 10,
                    });
                  }
                }}
                onMouseLeave={() => { if (isCollapsed) setHoveredTooltip(null); }}
                onClick={() => {
                  setHoveredTooltip(null);
                  handleNavClick(section);
                  if (isMobileView) closeMobileFn?.();
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setHoveredTooltip(null);
                    handleNavClick(section);
                    if (isMobileView) closeMobileFn?.();
                  }
                }}
              >
                {/* Active left accent */}
                {isSectionActive && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-primary-600 dark:bg-primary-400 ${isCollapsed ? 'left-0.5' : 'left-0'}`}
                  />
                )}

                <div className={`flex items-center min-w-0 ${isCollapsed ? 'justify-center w-full' : 'gap-2.5 flex-1'}`}>
                  <div className="w-5 h-5 flex items-center justify-center shrink-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-colors duration-150 ${
                        isSectionActive
                          ? 'text-primary-600 dark:text-primary-400'
                          : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                      }`}
                    />
                  </div>
                  {!isCollapsed && (
                    <span className="truncate text-left leading-none tracking-tight">{getTranslatedSectionLabel(section.id, section.label)}</span>
                  )}
                </div>

                {!isCollapsed && (
                  <div className="flex items-center gap-1.5 shrink-0 ml-1.5">
                    {section.badge !== undefined && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded leading-none ${
                          section.badgeColor || 'bg-slate-200/80 dark:bg-slate-700/80 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {section.badge}
                      </span>
                    )}
                    {visibleSubItems.length > 0 && (
                      <button
                        type="button"
                        onClick={e => toggleSection(section.id, e)}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        title={expanded ? 'Collapse' : 'Expand'}
                        aria-label={expanded ? `Collapse ${getTranslatedSectionLabel(section.id, section.label)}` : `Expand ${getTranslatedSectionLabel(section.id, section.label)}`}
                      >
                        <motion.div
                          animate={{ rotate: expanded ? 0 : -90 }}
                          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </motion.div>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* ── Sub-items ─────────────────────────────────────────────── */}
              <AnimatePresence initial={false}>
                {!isCollapsed && expanded && visibleSubItems.length > 0 && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden ml-3.5 pl-3 border-l border-slate-200/80 dark:border-slate-800/80 space-y-0.5 py-1"
                  >
                    {visibleSubItems.map((sub, sIdx) => {
                      const isSubActive = activeModule === sub.id;
                      return (
                        <motion.button
                          key={sub.id}
                          type="button"
                          initial={{ opacity: 0, x: -4 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.15, delay: Math.min(sIdx * 0.02, 0.1) }}
                          whileHover={{ x: 2 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            setActiveModule(sub.id);
                            if (isMobileView) closeMobileFn?.();
                          }}
                          aria-current={isSubActive ? 'page' : undefined}
                          data-active={isSubActive ? 'true' : undefined}
                          className={`sidebar-sub-item group relative w-full h-8 px-2 flex items-center rounded-md text-[12px] transition-colors duration-150 border text-left cursor-pointer ${
                            isSubActive
                              ? 'active bg-slate-100/90 dark:bg-slate-800/80 text-primary-700 dark:text-primary-300 font-semibold border-slate-200/80 dark:border-slate-700/70 shadow-2xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/60 dark:hover:bg-slate-800/40 border-transparent'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors duration-150 ${
                                isSubActive
                                  ? 'bg-primary-600 dark:bg-primary-400'
                                  : 'bg-transparent group-hover:bg-slate-300 dark:group-hover:bg-slate-600'
                              }`}
                            />
                            <span className="truncate">{getTranslatedModuleLabel(sub.id, sub.label)}</span>
                          </div>
                        </motion.button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    );
  };

  // ── Desktop sidebar ───────────────────────────────────────────────────────
  return (
    <>
      <aside
        className={`sidebar hidden lg:flex shrink-0 h-full border-r flex-col justify-between z-30 select-none bg-sidebar border-stroke text-ink shadow-2xs transition-colors duration-150 ${
          isCollapsed
            ? 'is-collapsed w-[64px] min-w-[64px] max-w-[64px]'
            : 'w-[240px] min-w-[240px] max-w-[240px]'
        }`}
        style={{
          width: isCollapsed ? 64 : 240,
          minWidth: isCollapsed ? 64 : 240,
          maxWidth: isCollapsed ? 64 : 240,
        }}
        aria-label="Sidebar Navigation"
      >
        {/* Sub-header */}
        <div
          className={`h-11 px-3 border-b shrink-0 flex items-center ${
            isCollapsed ? 'justify-center' : 'justify-between'
          } border-stroke bg-slate-50/70 dark:bg-[#0B132B]/50`}
        >
          {!isCollapsed && (
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-mono">
              Workspaces
            </span>
          )}
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-1 rounded-lg border transition text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 border-transparent hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer"
              title={isCollapsed ? 'Expand Sidebar (Alt+S)' : 'Collapse Sidebar (Alt+S)'}
              aria-label={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              {isCollapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Search */}
        {!isCollapsed ? (
          <div className="px-3 pt-2.5 pb-2 shrink-0 border-b border-slate-100 dark:border-slate-800/80 bg-sidebar">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 absolute left-2.5 text-slate-400 dark:text-slate-500 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={e => { if (e.key === 'Escape') { setSearchQuery(''); (e.target as HTMLInputElement).blur(); } }}
                placeholder="Filter GRC modules…"
                className="w-full h-8 pl-8 pr-7 text-xs rounded-lg border bg-slate-50 dark:bg-slate-900/80 text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-primary-500 transition-colors"
                aria-label="Filter GRC modules"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 p-0.5 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Clear filter"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="px-2 pt-2 pb-1.5 shrink-0 flex justify-center border-b border-slate-100 dark:border-slate-800/80 bg-sidebar">
            <button
              type="button"
              onClick={() => onToggleCollapse?.()}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              aria-label="Expand to search"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Framework scope pill */}
        {!isCollapsed && !shouldShowSkeleton && (
          <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800/80 shrink-0">
            <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center space-x-1.5 min-w-0">
                <Layers className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400 shrink-0" />
                <span className="font-medium text-slate-700 dark:text-slate-300 text-[11px] truncate">
                  {currentTenant?.selectedFrameworks?.length ?? 0} Frameworks Active
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveModule('frameworks')}
                className="text-[11px] text-primary-600 dark:text-primary-400 font-semibold hover:underline shrink-0 cursor-pointer"
              >
                Scope
              </button>
            </div>
          </div>
        )}

        {/* Scrollable nav */}
        <div
          onScroll={() => { if (isCollapsed) setHoveredTooltip(null); }}
          className="flex-1 overflow-y-auto px-3 py-3 scrollbar-thin scrollbar-thumb-[#CBD5E1] dark:scrollbar-thumb-[#273449] bg-sidebar"
        >
          {shouldShowSkeleton ? (
            <SidebarSkeletonLoader isCollapsed={isCollapsed} />
          ) : (
            renderNavList(false)
          )}
        </div>

        {/* Role preview banner */}
        {!isCollapsed && isPreviewRoleActive && (
          <div className="p-2.5 mx-3 mb-2 rounded-xl text-xs border bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-200">
            <div className="flex items-center justify-between">
              <span className="font-bold flex items-center space-x-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                <Eye className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                <span>Simulated Persona</span>
              </span>
              <button
                type="button"
                onClick={disableRolePreview}
                className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
              >
                Exit
              </button>
            </div>
            {previewRole && (
              <p className="text-[10px] mt-0.5 text-amber-600 dark:text-amber-400 truncate">
                Viewing as: {previewRole.replace(/_/g, ' ')}
              </p>
            )}
          </div>
        )}

        {/* User footer */}
        <div
          className={`shrink-0 border-t border-stroke px-3 py-3 flex items-center bg-sidebar ${
            isCollapsed ? 'justify-center' : 'gap-2.5'
          }`}
        >
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center text-white text-[11px] font-bold shrink-0">
            {currentUser?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 truncate">
                {currentUser?.name || currentUser?.email || 'User'}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {effectiveRole.replace(/_/g, ' ')}
              </p>
            </div>
          )}
          {!isCollapsed && (
            <button
              type="button"
              onClick={logout}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </aside>

      {/* ── Mobile overlay ──────────────────────────────────────────────── */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
          />
          <aside className="relative z-50 w-72 h-full bg-sidebar border-r border-stroke flex flex-col">
            {/* Mobile header */}
            <div className="h-14 px-4 border-b border-stroke flex items-center justify-between bg-slate-50/70 dark:bg-[#0B132B]/50 shrink-0">
              <span className="text-sm font-bold text-slate-800 dark:text-white">SKANDA GRC</span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition cursor-pointer"
                aria-label="Close mobile sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mobile search */}
            <div className="px-3 pt-2.5 pb-2 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 absolute left-2.5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Filter GRC modules…"
                  className="w-full h-8 pl-8 pr-3 text-xs rounded-lg border bg-slate-50 dark:bg-slate-900/80 text-slate-800 dark:text-slate-200 placeholder-slate-400 border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </div>
            </div>

            {/* Mobile nav */}
            <div className="flex-1 overflow-y-auto px-3 py-3">
              {renderNavList(true, onCloseMobile)}
            </div>

            {/* Mobile footer */}
            <div className="shrink-0 border-t border-stroke px-4 py-3 flex items-center gap-3 bg-sidebar">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                {currentUser?.name?.[0]?.toUpperCase() || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                  {currentUser?.name || currentUser?.email || 'User'}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {effectiveRole.replace(/_/g, ' ')}
                </p>
              </div>
              <button
                type="button"
                onClick={logout}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                title="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Collapsed tooltip */}
      {hoveredTooltip && isCollapsed && (
        <SidebarNavTooltip data={hoveredTooltip} />
      )}
    </>
  );
};

export default Sidebar;
