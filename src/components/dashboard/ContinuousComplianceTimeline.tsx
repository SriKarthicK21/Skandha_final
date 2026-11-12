import React, { useState, useMemo } from 'react';
import {
  Clock,
  ShieldCheck,
  Search,
  Filter,
  FileCheck2,
  Lock,
  Layers,
  Flame,
  User,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ChevronDown
} from 'lucide-react';
import { useGRC } from '../../context/GRCContext';

interface ContinuousComplianceTimelineProps {
  onNavigateModule?: (moduleId: string) => void;
  density?: 'compact' | 'expanded';
}

export const ContinuousComplianceTimeline: React.FC<ContinuousComplianceTimelineProps> = ({
  onNavigateModule,
  density = 'expanded'
}) => {
  const { theme, currentTenant } = useGRC();
  const isLight = theme === 'light';

  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const rawEvents = [
    {
      id: 'evt-001',
      timestamp: 'Today, 10:15 AM',
      category: 'EVIDENCE',
      title: 'Okta Q3 Privileged Access Review Artifact Cryptographically Sealed',
      description: 'Automated identity collector ingested 142 user access recertification records into Evidence Vault with SHA-256 seal verified.',
      actor: 'SriKarthiK (CISO)',
      department: 'SecOps',
      framework: 'ISO 27001 / MAS TRM',
      controlCode: 'A.5.15',
      sha256Seal: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      status: 'VERIFIED',
      targetModule: 'evidence_centre'
    },
    {
      id: 'evt-002',
      timestamp: 'Today, 08:30 AM',
      category: 'AUDIT',
      title: 'Stage 1 Documentation Audit Attestation Approved',
      description: 'Lead external auditor David Vance ratified Clauses 4 through 10 and Statement of Applicability with zero major non-conformities.',
      actor: 'David Vance (Lead Auditor)',
      department: 'Governance',
      framework: 'ISO 27001:2022',
      controlCode: 'Clauses 4-10',
      sha256Seal: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
      status: 'VERIFIED',
      targetModule: 'readiness_cert'
    },
    {
      id: 'evt-003',
      timestamp: 'Yesterday, 04:45 PM',
      category: 'RISK',
      title: 'Residual Risk RSK-2026-01 Downgraded to Low (Score 3.2)',
      description: 'PAM token auto-rotation and session termination controls verified active, reducing residual threat exposure from 7.5 to 3.2.',
      actor: 'Sarah Chen (Cloud Lead)',
      department: 'Engineering',
      framework: 'ISO 27001 / NIST CSF',
      controlCode: 'A.8.2',
      sha256Seal: 'c5d2b1f8e916a4b2c3d4e5f67890123456789abcdef0123456789abcdef01234',
      status: 'COMPLETED',
      targetModule: 'risk_map'
    },
    {
      id: 'evt-004',
      timestamp: '23 Sep 2026, 11:20 AM',
      category: 'REGULATORY',
      title: 'MAS TRM 2024 Notice & Technology Cyber Hygiene Re-Indexed',
      description: 'Regulatory watch engine ingested updated Monetary Authority of Singapore guidelines; crosswalk mapped to 114 existing controls.',
      actor: 'SKANDA Regulatory Sentinel',
      department: 'Legal',
      framework: 'MAS TRM',
      controlCode: 'TRM-Sec-5',
      sha256Seal: '7a1b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef',
      status: 'VERIFIED',
      targetModule: 'mas_trm'
    },
    {
      id: 'evt-005',
      timestamp: '22 Sep 2026, 02:10 PM',
      category: 'POLICY',
      title: 'Global Information Security Policy (POL-ISMS-001) Ratified',
      description: 'Board Risk Committee signed annual ISMS Policy revision with updated AI acceptable use clauses.',
      actor: 'Marcus Aurelius (CEO)',
      department: 'Executive Governance',
      framework: 'ISO 27001 / ISO 42001',
      controlCode: 'A.5.1',
      sha256Seal: '9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcba',
      status: 'VERIFIED',
      targetModule: 'management_reviews'
    },
    {
      id: 'evt-006',
      timestamp: '21 Sep 2026, 09:00 AM',
      category: 'CONTROL',
      title: 'Control A.8.24 (Use of Cryptography) Telemetry Synchronized',
      description: 'AWS KMS key auto-rotation verified across 8 multi-region KMS key rings. Zero unrotated customer keys detected.',
      actor: 'CloudWatch Telemetry Pipe',
      department: 'DevOps',
      framework: 'ISO 27001 / PCI DSS',
      controlCode: 'A.8.24',
      sha256Seal: 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789',
      status: 'VERIFIED',
      targetModule: 'evidence_library'
    }
  ];

  const filteredEvents = useMemo(() => {
    return rawEvents.filter((evt) => {
      if (selectedCategory !== 'ALL' && evt.category !== selectedCategory) return false;
      if (selectedDepartment !== 'ALL' && !evt.department.toLowerCase().includes(selectedDepartment.toLowerCase())) return false;
      if (searchQuery.trim().length > 0) {
        const q = searchQuery.toLowerCase();
        return (
          evt.title.toLowerCase().includes(q) ||
          evt.description.toLowerCase().includes(q) ||
          evt.actor.toLowerCase().includes(q) ||
          evt.controlCode.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rawEvents, selectedCategory, selectedDepartment, searchQuery]);

  const categories = ['ALL', 'EVIDENCE', 'AUDIT', 'RISK', 'REGULATORY', 'POLICY', 'CONTROL'];
  const departments = ['ALL', 'SecOps', 'Engineering', 'DevOps', 'Governance', 'Legal'];

  const getCategoryBadge = (cat: string) => {
    switch (cat) {
      case 'EVIDENCE':
        return isLight ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      case 'AUDIT':
        return isLight ? 'bg-purple-50 text-purple-800 border-purple-300' : 'bg-purple-500/15 text-purple-400 border-purple-500/30';
      case 'RISK':
        return isLight ? 'bg-rose-50 text-rose-800 border-rose-300' : 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      case 'REGULATORY':
        return isLight ? 'bg-sky-50 text-sky-800 border-sky-300' : 'bg-sky-500/15 text-sky-400 border-sky-500/30';
      case 'POLICY':
        return isLight ? 'bg-amber-50 text-amber-800 border-amber-300' : 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      case 'CONTROL':
        return isLight ? 'bg-indigo-50 text-indigo-800 border-indigo-300' : 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30';
      default:
        return isLight ? 'bg-slate-100 text-slate-800 border-slate-300' : 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <div id="continuous-compliance-timeline" className={`p-4 sm:p-5 rounded-2xl border transition-all ${
      isLight ? 'bg-white border-slate-200 shadow-2xs' : 'bg-[#0C1222] border-[#1B2639] shadow-md'
    }`}>
      {/* Header & Filters */}
      <div className={`flex flex-col lg:flex-row lg:items-center justify-between pb-3.5 border-b gap-3 ${
        isLight ? 'border-slate-200' : 'border-[#1B2639]'
      }`}>
        <div className="flex items-center space-x-2.5">
          <div className={`p-2 rounded-xl border ${
            isLight ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-[#8B5CF6]/15 border-[#8B5CF6]/30 text-[#A78BFA]'
          }`}>
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-sm sm:text-base font-bold tracking-tight text-[var(--skanda-text-heading)]">
                CONTINUOUS COMPLIANCE TIMELINE
              </h2>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                isLight ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}>
                IMMUTABLE AUDIT TRAIL
              </span>
            </div>
            <p className="text-xs text-[var(--skanda-text-muted)]">
              Real-time chronological events, cryptographic evidence seals, and stakeholder sign-offs.
            </p>
          </div>
        </div>

        {/* Filter controls */}
        <div className="flex items-center space-x-2 flex-wrap gap-y-2">
          {/* Search box */}
          <div className={`relative flex items-center rounded-xl border px-2.5 py-1 text-xs ${
            isLight ? 'bg-slate-50 border-slate-300 text-slate-800' : 'bg-[#0B101E] border-[#1B2639] text-slate-200'
          }`}>
            <Search className="w-3.5 h-3.5 text-slate-400 mr-1.5 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search timeline..."
              className="bg-transparent focus:outline-hidden text-xs w-32 sm:w-40"
            />
          </div>

          {/* Category Filter */}
          <div className={`flex items-center p-0.5 rounded-xl border text-xs font-medium ${
            isLight ? 'bg-slate-100 border-slate-300' : 'bg-[#0B101E] border-[#1B2639]'
          }`}>
            {categories.slice(0, 5).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-lg transition font-semibold text-[11px] cursor-pointer ${
                  selectedCategory === cat
                    ? isLight ? 'bg-indigo-600 text-white shadow-xs' : 'bg-[#7C3AED] text-white shadow-xs'
                    : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-[#A7B0C0] hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Timeline Stream */}
      <div className="pt-4 space-y-3 relative before:absolute before:inset-0 before:left-5 sm:before:left-6 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
        {filteredEvents.map((evt) => (
          <div
            key={evt.id}
            className={`relative flex items-start space-x-3.5 sm:space-x-4 pl-2 group`}
          >
            {/* Timeline bullet icon */}
            <div className={`relative z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center shrink-0 ${
              isLight ? 'bg-white border-indigo-500 shadow-2xs' : 'bg-[#0C1222] border-[#8B5CF6] shadow-xs'
            }`}>
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-500 dark:text-[#A78BFA]" />
            </div>

            {/* Event Content Card */}
            <div className={`flex-1 p-3.5 rounded-xl border transition-all duration-200 hover:-translate-y-0.5 ${
              isLight ? 'bg-slate-50/70 border-slate-200 hover:bg-slate-50' : 'bg-[#0E1627] border-[#1B2639] hover:bg-[#121B30]'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-1">
                <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${getCategoryBadge(evt.category)}`}>
                    {evt.category}
                  </span>
                  <span className="text-xs font-mono font-semibold text-[var(--skanda-text-secondary)]">
                    {evt.framework} • {evt.controlCode}
                  </span>
                  <span className="text-xs text-[var(--skanda-text-muted)]">
                    • {evt.department}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-[var(--skanda-text-muted)]">
                  {evt.timestamp}
                </span>
              </div>

              <h4 className="text-xs sm:text-sm font-bold text-[var(--skanda-text-heading)]">
                {evt.title}
              </h4>
              <p className="text-xs text-[var(--skanda-text-body)] mt-0.5 leading-relaxed">
                {evt.description}
              </p>

              {/* Attribution and Cryptographic Seal Bar */}
              <div className={`mt-2.5 pt-2 border-t flex flex-col sm:flex-row sm:items-center justify-between text-[11px] gap-2 ${
                isLight ? 'border-slate-200 text-slate-600' : 'border-[#1B2639] text-[#7F8BA3]'
              }`}>
                <div className="flex items-center space-x-1.5">
                  <span className="font-semibold text-[var(--skanda-text-heading)]">Attested by:</span>
                  <span>{evt.actor}</span>
                </div>

                <div className="flex items-center space-x-3">
                  <span className="font-mono text-[10px] truncate max-w-[160px] sm:max-w-[200px]" title={`SHA-256 Seal: ${evt.sha256Seal}`}>
                    Seal: {evt.sha256Seal.slice(0, 16)}...
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigateModule?.(evt.targetModule)}
                    className={`text-indigo-600 dark:text-indigo-400 font-semibold hover:underline flex items-center space-x-0.5 cursor-pointer shrink-0`}
                  >
                    <span>Inspect</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
