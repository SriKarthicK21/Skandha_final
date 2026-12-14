// ============================================================================
// SKANDA — single navigation configuration
// ----------------------------------------------------------------------------
// One source of truth for the sidebar, breadcrumbs, the product tour and URL
// redirects. Every `moduleId` below is an existing route key rendered by
// src/App.tsx; nothing here adds or removes a screen. Legacy keys that are not
// listed as sidebar links still resolve through LEGACY_ROUTE_MAP.
//
// Labels are written in plain language (a 10th-grade reader should understand
// them). The technical name is kept in `technical` for tooltips and search.
// ============================================================================
import { LEGACY_ROUTE_MAP } from './legacyRouteMap';

export type DestinationId =
  | 'home'
  | 'compliance'
  | 'organisation'
  | 'risks_controls'
  | 'evidence'
  | 'audits'
  | 'ai_governance'
  | 'monitoring'
  | 'reports'
  | 'admin';

export type NavIconName =
  | 'home'
  | 'compliance'
  | 'organisation'
  | 'risks'
  | 'evidence'
  | 'audits'
  | 'ai'
  | 'monitoring'
  | 'reports'
  | 'admin';

export interface NavLink {
  /** Existing route key rendered by App.tsx */
  moduleId: string;
  /** Plain-language label */
  label: string;
  /** Optional technical / legacy name, shown as a hint and used by search */
  technical?: string;
}

export interface NavDestination {
  id: DestinationId;
  label: string;
  icon: NavIconName;
  /** Screen opened when the destination itself is clicked */
  moduleId: string;
  /** One sentence: what you do here (used by tooltips and the tour) */
  description: string;
  links: NavLink[];
  /** Rendered in the separated bottom group of the sidebar */
  placement?: 'bottom';
}

export const NAV_DESTINATIONS: NavDestination[] = [
  {
    id: 'home',
    label: 'Home',
    icon: 'home',
    moduleId: 'command_center',
    description: 'See where you stand and what to do next.',
    links: [
      { moduleId: 'command_center', label: 'Overview', technical: 'Command Centre' },
      { moduleId: 'my_work', label: 'My tasks', technical: 'My Work' },
      { moduleId: 'next_best_action', label: 'Next step', technical: 'Next Best Action' },
      { moduleId: 'executive_view', label: 'Summary for leaders', technical: 'Executive Overview' },
    ],
  },
  {
    id: 'compliance',
    label: 'My Compliance',
    icon: 'compliance',
    moduleId: 'frameworks',
    description: 'Choose your standards and follow the step-by-step plan.',
    links: [
      { moduleId: 'frameworks', label: 'My standards', technical: 'Frameworks Portfolio' },
      { moduleId: 'implementation_journey', label: 'Step-by-step plan', technical: 'Implementation Journey / Roadmap' },
      { moduleId: 'iso27001', label: 'ISO 27001', technical: 'ISO/IEC 27001:2022 ISMS' },
      { moduleId: 'gap_assessment', label: 'Gap check', technical: 'Gap Assessment' },
      { moduleId: 'statement_of_applicability', label: 'Which controls apply', technical: 'Statement of Applicability (SoA)' },
      { moduleId: 'crosswalk', label: 'Overlap between standards', technical: 'Cross-Framework Crosswalk' },
      { moduleId: 'iso27701_pims', label: 'Privacy (ISO 27701)', technical: 'ISO/IEC 27701 PIMS' },
      { moduleId: 'dpdp', label: 'India data law (DPDP)', technical: 'DPDP Act 2023' },
      { moduleId: 'mas_trm', label: 'Singapore MAS TRM', technical: 'MAS TRM 2021' },
      { moduleId: 'hipaa', label: 'Healthcare (HIPAA)', technical: 'HIPAA Security, Privacy & Breach Rules (45 CFR Parts 160 & 164)' },
      { moduleId: 'pci_dss', label: 'Payment Cards (PCI-DSS v4.0)', technical: 'PCI DSS v4.0.1 Reqs 1–12 & CDE Scope' },
    ],
  },
  {
    id: 'organisation',
    label: 'Organisation',
    icon: 'organisation',
    moduleId: 'org_scope',
    description: 'Describe your company, teams, systems and suppliers.',
    links: [
      { moduleId: 'org_scope', label: 'Company & scope', technical: 'Organisation & Scope' },
      { moduleId: 'departments', label: 'Departments', technical: 'Departments & Units' },
      { moduleId: 'organizational_discovery', label: 'Questions about your company', technical: 'Organisational Discovery' },
      { moduleId: 'stakeholder_obligations', label: 'Who expects what from you', technical: 'Clause 4.2 Stakeholder Obligations' },
      { moduleId: 'assets', label: 'Systems & equipment', technical: 'Assets & CMDB' },
      { moduleId: 'data_information', label: 'Data you hold', technical: 'Data Classification & Flow' },
      { moduleId: 'vendors', label: 'Suppliers', technical: 'Vendor Directory & TPRM' },
    ],
  },
  {
    id: 'risks_controls',
    label: 'Risks & Controls',
    icon: 'risks',
    moduleId: 'risk_register',
    description: 'List what could go wrong and how you protect against it.',
    links: [
      { moduleId: 'risk_register', label: 'Risk list', technical: 'Risk Register & Assessment' },
      { moduleId: 'risk_map', label: 'Risk map', technical: 'Risk Matrix & Heatmap' },
      { moduleId: 'risk_treatment', label: 'Plan the fixes', technical: 'Risk Treatment' },
      { moduleId: 'exceptions', label: 'Accepted exceptions', technical: 'Exceptions & Waivers' },
      { moduleId: 'control_library', label: 'Security controls', technical: 'Control Library' },
      { moduleId: 'control_testing', label: 'Test your controls', technical: 'Control Testing' },
      { moduleId: 'policies', label: 'Policies', technical: 'Policies & SOPs' },
      { moduleId: 'policy_governance', label: 'Policy approvals', technical: 'Policy Governance Workflow' },
      { moduleId: 'ai_policy_generator', label: 'Draft a policy with AI', technical: 'AI Policy Generator' },
    ],
  },
  {
    id: 'evidence',
    label: 'Evidence',
    icon: 'evidence',
    moduleId: 'evidence_centre',
    description: 'Upload proof that you do what you say. A reviewer checks it.',
    links: [
      { moduleId: 'evidence_centre', label: 'All evidence', technical: 'Evidence Centre & Vault' },
      { moduleId: 'evidence_upload', label: 'Upload evidence', technical: 'Intake & Upload' },
      { moduleId: 'evidence_requirements', label: 'What evidence is needed', technical: 'Evidence Checklist' },
      { moduleId: 'smart_evidence', label: 'Evidence helper', technical: 'Smart Evidence Hub' },
    ],
  },
  {
    id: 'audits',
    label: 'Audits',
    icon: 'audits',
    moduleId: 'internal_audit',
    description: 'Check yourself, fix what you find, and get ready for the auditor.',
    links: [
      { moduleId: 'internal_audit', label: 'Internal audits', technical: 'Internal Audit Program' },
      { moduleId: 'findings_capa', label: 'Problems found', technical: 'Findings & Non-Conformities' },
      { moduleId: 'remediation_desk', label: 'Track the fixes', technical: 'Remediation & CAPA' },
      { moduleId: 'management_review', label: 'Leadership review', technical: 'Management Review (Clause 9.3)' },
      { moduleId: 'readiness_cert', label: 'Ready for certification?', technical: 'Certification Readiness' },
      { moduleId: 'auditor_portal', label: 'Auditor inspection', technical: 'Auditor Inspection Portal' },
      { moduleId: 'auditor_clean_room', label: 'Auditor workspace', technical: 'Auditor Clean Room' },
      { moduleId: 'audit_sampling_calculator', label: 'Sampling helper', technical: 'ISO 19011 Sampling Engine' },
      { moduleId: 'external_audit', label: 'External audit', technical: 'External Audit Portal' },
      { moduleId: 'meeting_scheduler', label: 'Meetings & minutes', technical: 'Meeting Scheduler' },
    ],
  },
  {
    id: 'ai_governance',
    label: 'AI Governance',
    icon: 'ai',
    moduleId: 'iso42001',
    description: 'Manage how your company uses AI safely (ISO 42001).',
    links: [
      { moduleId: 'iso42001', label: 'AI management (ISO 42001)', technical: 'ISO/IEC 42001 AIMS' },
      { moduleId: 'feat_genai_sentinel', label: 'AI risk watch', technical: 'GenAI Risk Sentinel' },
    ],
  },
  {
    id: 'monitoring',
    label: 'Monitoring',
    icon: 'monitoring',
    moduleId: 'live_monitoring',
    description: 'Watch your controls and systems after you are set up.',
    links: [
      { moduleId: 'live_monitoring', label: 'Control monitoring', technical: 'Live Monitoring & Drift' },
      { moduleId: 'integrations', label: 'Connected tools', technical: 'Integrations & Connectors' },
      { moduleId: 'incidents', label: 'Incidents', technical: 'Incident Command Room' },
      { moduleId: 'ztna_overview', label: 'Zero-trust access', technical: 'ZTNA Command Center' },
      { moduleId: 'brandguard', label: 'Brand & threat watch', technical: 'BrandGuard Intelligence' },
      { moduleId: 'attack_surface', label: 'Internet exposure', technical: 'Attack Surface (EASM)' },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: 'reports',
    moduleId: 'reports_analytics',
    description: 'Create reports for leaders, customers and auditors.',
    links: [
      { moduleId: 'reports_analytics', label: 'All reports', technical: 'Reports & Analytics' },
      { moduleId: 'ciso_executive_summary', label: 'One-page summary', technical: 'CISO 1-Page Summary' },
      { moduleId: 'board_deck', label: 'Board slides', technical: 'Board Risk Committee Deck' },
      { moduleId: 'compliance_maturity_scorecard', label: 'Maturity score', technical: 'Maturity Scorecard' },
      { moduleId: 'compliance_heatmap', label: 'Compliance heatmap', technical: 'Compliance Heatmap' },
      { moduleId: 'trust_center', label: 'Trust page for customers', technical: 'Customer Trust Centre' },
      { moduleId: 'security_questionnaire', label: 'Customer questionnaires', technical: 'Security Questionnaire' },
    ],
  },
  {
    id: 'admin',
    label: 'Administration',
    icon: 'admin',
    moduleId: 'settings',
    description: 'Users, access, settings, subscription and support.',
    placement: 'bottom',
    links: [
      { moduleId: 'settings', label: 'Settings', technical: 'Platform Settings' },
      { moduleId: 'user_access_management', label: 'Users & access', technical: 'User & Access Management' },
      { moduleId: 'workflows', label: 'Approval rules', technical: 'Workflow Engine' },
      { moduleId: 'audit_trail', label: 'Activity log', technical: 'Enterprise Audit Ledger' },
      { moduleId: 'saas_hub', label: 'Subscription', technical: 'Subscription & SaaS Hub' },
      { moduleId: 'support_centre', label: 'Help & support', technical: 'Support Centre' },
      { moduleId: 'super_admin_portfolio', label: 'All organisations (SKANDA staff)', technical: 'Super Admin Portfolio' },
    ],
  },
];

const DESTINATION_BY_ID = new Map(NAV_DESTINATIONS.map((d) => [d.id, d]));
const DESTINATION_BY_LINK = new Map<string, DestinationId>();
for (const d of NAV_DESTINATIONS) {
  for (const l of d.links) DESTINATION_BY_LINK.set(l.moduleId, d.id);
}

/** Which of the ten destinations a route key belongs to (sidebar active state, breadcrumbs). */
export function findDestinationId(moduleId: string): DestinationId | null {
  const direct = DESTINATION_BY_LINK.get(moduleId);
  if (direct) return direct;
  const legacy = LEGACY_ROUTE_MAP[moduleId];
  if (legacy && legacy.destination !== 'onboarding' && legacy.destination !== 'public') {
    return legacy.destination;
  }
  return null;
}

export function getDestination(id: DestinationId): NavDestination | undefined {
  return DESTINATION_BY_ID.get(id);
}

/** Plain-language label for any route key (falls back to a humanised key). */
export function getModuleLabel(moduleId: string): string {
  for (const d of NAV_DESTINATIONS) {
    const link = d.links.find((l) => l.moduleId === moduleId);
    if (link) return link.label;
  }
  return moduleId.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Breadcrumb trail: [destination label, page label]. */
export function getBreadcrumbs(moduleId: string): string[] {
  const destId = findDestinationId(moduleId);
  if (!destId) return [getModuleLabel(moduleId)];
  const dest = DESTINATION_BY_ID.get(destId)!;
  const page = getModuleLabel(moduleId);
  return page === dest.label ? [dest.label] : [dest.label, page];
}

// ---------------------------------------------------------------------------
// URLs. Each screen gets a real, shareable path: /app/<routeKey>.
// The older `?module=<key>` form keeps working (read-only compatibility).
// ---------------------------------------------------------------------------
export const APP_PATH_PREFIX = '/app/';
export const SIGN_IN_PATH = '/signin';

export function pathForModule(moduleId: string): string {
  return `${APP_PATH_PREFIX}${encodeURIComponent(moduleId)}`;
}

export function moduleFromLocation(loc: { pathname: string; search: string }): string | null {
  const q = new URLSearchParams(loc.search).get('module');
  if (q) return q;
  if (loc.pathname.startsWith(APP_PATH_PREFIX)) {
    const key = decodeURIComponent(loc.pathname.slice(APP_PATH_PREFIX.length).replace(/\/+$/, ''));
    return key || null;
  }
  return null;
}

export function isKnownModule(moduleId: string): boolean {
  return moduleId in LEGACY_ROUTE_MAP || DESTINATION_BY_LINK.has(moduleId) || moduleId === 'onboarding_survey';
}
