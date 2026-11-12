// ============================================================================
// SKANDA ENTERPRISE GRC: CUSTOMER TRUST CENTER MODAL
// Path: src/components/trust/CustomerTrustCenterModal.tsx
//
// Modal interface providing rapid customer security assurance, with immediate
// link to the full-page Customer Trust Center Portal workspace.
// ============================================================================

import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Server,
  FileCheck2,
  AlertTriangle,
  Globe,
  Mail,
  Key,
  CheckCircle2,
  ExternalLink,
  X,
  FileText,
  Clock,
  Layers,
  Sparkles,
  Maximize2
} from 'lucide-react';
import { STATUTORY_CLAUSES, TRUST_CERTIFICATIONS, SUBPROCESSOR_REGISTER } from '../../data/trustCenterData';
import { useGRC } from '../../context/GRCContext';

interface CustomerTrustCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToFullPortal?: () => void;
}

export const CustomerTrustCenterModal: React.FC<CustomerTrustCenterModalProps> = ({
  isOpen,
  onClose,
  onNavigateToFullPortal
}) => {
  const { setActiveModule } = useGRC();
  const [activeTab, setActiveTab] = useState<'security' | 'compliance' | 'iso_governance' | 'subprocessors' | 'bcp_dr' | 'contact'>('security');

  if (!isOpen) return null;

  const handleOpenFullWorkspace = () => {
    onClose();
    if (onNavigateToFullPortal) {
      onNavigateToFullPortal();
    } else {
      setActiveModule('trust_center');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  SKANDA Customer Trust Center
                </h2>
                <span className="px-2 py-0.5 text-xs font-semibold rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                  Live Posture
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Verified Security, Privacy, Cryptographic Integrity & Regulatory Assurance
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenFullWorkspace}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition cursor-pointer"
              title="Expand to Full Trust Center Portal Workspace"
            >
              <Maximize2 className="w-3.5 h-3.5 text-blue-600" />
              Open Full Portal
            </button>
            <button
              onClick={onClose}
              aria-label="Close Trust Center"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex overflow-x-auto border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 px-6 gap-2 pt-2">
          {[
            { id: 'security', label: 'Security & Encryption', icon: Lock },
            { id: 'compliance', label: 'Compliance & Audits', icon: FileCheck2 },
            { id: 'iso_governance', label: 'Statutory ISO 7.5 & 9.3', icon: Sparkles },
            { id: 'subprocessors', label: 'Subprocessors & Privacy', icon: Server },
            { id: 'bcp_dr', label: 'Availability & BCP/DR', icon: Clock },
            { id: 'contact', label: 'Security Contact', icon: Mail }
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-3 py-2 text-xs font-medium border-b-2 whitespace-nowrap transition -mb-px cursor-pointer ${
                  active
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400 font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          {/* TAB 1: SECURITY */}
          {activeTab === 'security' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50">
                <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-1 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-blue-600" /> Multi-Layered Cryptographic Architecture
                </h4>
                <p className="text-xs text-blue-800/80 dark:text-blue-300/80 leading-relaxed">
                  All customer data is encrypted in transit using TLS 1.3 with strict Forward Secrecy and at rest using
                  AES-256-GCM envelope encryption anchored in dedicated cloud Key Management Services (AWS KMS CMK).
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-1">
                  <h5 className="font-semibold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Database-Level Row-Level Security (RLS)
                  </h5>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    PostgreSQL RLS policies strictly isolate every customer tenant at the database kernel layer. Even direct
                    raw queries are blocked from accessing cross-tenant rows.
                  </p>
                </div>

                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-1">
                  <h5 className="font-semibold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Cryptographic SHA-256 Integrity Verification
                  </h5>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Evidence files are indexed with SHA-256 digests to verify binary content integrity. Storage tier configuration
                    and AWS S3 Object Lock compliance status are disclosed transparently per ISO/IEC 27001 Clause 7.5.
                  </p>
                </div>

                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-1">
                  <h5 className="font-semibold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Outbound SSRF Defense
                  </h5>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Outbound webhook dispatches validate DNS resolution and strictly block RFC 1918 private subnets, loopback
                    addresses, and AWS metadata endpoints (169.254.169.254).
                  </p>
                </div>

                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-1">
                  <h5 className="font-semibold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Antivirus & Malware Screening
                  </h5>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Every uploaded compliance document undergoes real-time magic-number MIME verification, executable
                    extension blocking, and streaming antivirus scanning.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: COMPLIANCE */}
          {activeTab === 'compliance' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50">
                <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-1 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" /> Truthful Regulatory Disclosure
                </h4>
                <p className="text-xs text-blue-800/80 dark:text-blue-300/80 leading-relaxed">
                  SKANDA strictly adheres to auditor integrity. We do not claim external certifications until certified by an
                  accredited certification body. Platform controls are explicitly differentiated from Customer ISMS controls.
                </p>
              </div>

              <div className="space-y-3">
                {TRUST_CERTIFICATIONS.map(cert => (
                  <div
                    key={cert.id}
                    className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h5 className="font-bold text-xs text-slate-900 dark:text-white">{cert.name}</h5>
                        <span className="text-[10px] text-slate-500 font-mono">({cert.standardCode})</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{cert.scopeSummary}</p>
                    </div>
                    <span
                      className={`px-2.5 py-1 text-xs font-semibold rounded shrink-0 ${
                        cert.status === 'VERIFIED' || cert.status === 'COMPLIANT'
                          ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800'
                      }`}
                    >
                      {cert.statusLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: STATUTORY ISO 7.5 & 9.3 */}
          {activeTab === 'iso_governance' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/50 space-y-1">
                <h4 className="font-semibold text-purple-900 dark:text-purple-200 text-xs flex items-center gap-1.5 uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  Statutory ISO/IEC 27001:2022 Clauses 7.5 & 9.3 Clarification
                </h4>
                <p className="text-xs text-purple-800/90 dark:text-purple-300/90 leading-relaxed">
                  The numerical indicators <strong className="font-mono">7.5</strong> and <strong className="font-mono">9.3</strong> in SKANDA represent international ISO 27001 standard clauses—they are <strong>not scores or ratings out of 10</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-blue-600 dark:text-blue-400">Clause 7.5: Documented Information</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">100% Indexed</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {STATUTORY_CLAUSES['7.5'].executiveSummary}
                  </p>
                  <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800">
                    Governs lifecycle control, cryptographic SHA-256 evidence indexing, and retention SLAs mapped to governing mandates (MAS Notice 655 7-year audit retention).
                  </p>
                </div>

                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-purple-600 dark:text-purple-400">Clause 9.3: Executive Management Review</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200">7 / 7 Ratified</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {STATUTORY_CLAUSES['9.3'].executiveSummary}
                  </p>
                  <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800">
                    Last completed review: 2026-06-25 (Signed off by Marcus Vance, CEO & SriKarthiK, CISO). Next review scheduled: 2026-12-15.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SUBPROCESSORS */}
          {activeTab === 'subprocessors' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                SKANDA engages the following third-party infrastructure subprocessors under strict Data Protection Agreements (DPAs):
              </p>
              {SUBPROCESSOR_REGISTER.map(sub => (
                <div key={sub.id} className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900 dark:text-white">{sub.name}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {sub.dataCenterLocations[0]}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{sub.purpose}</p>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-mono pt-1">
                    Audited: {sub.certifications.join(', ')}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* TAB 5: BCP / DR */}
          {activeTab === 'bcp_dr' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-500">Recovery Point Objective (RPO)</span>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">&lt; 15 Minutes</div>
                  <p className="text-xs text-slate-500 mt-1">Continuous Write-Ahead Log (WAL) streaming to durable multi-AZ object store</p>
                </div>
                <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-500">Recovery Time Objective (RTO)</span>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">&lt; 60 Minutes</div>
                  <p className="text-xs text-slate-500 mt-1">Automated Point-In-Time Recovery (PITR) pipeline with tested staging reconnect</p>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Automated multi-AZ replication guarantees high availability against data center outages. Annual disaster recovery
                simulations validate complete database restore, connection pool reconstitution, and RLS tenant isolation preservation.
              </p>
            </div>
          )}

          {/* TAB 6: CONTACT */}
          {activeTab === 'contact' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-2">
                <h5 className="font-semibold text-slate-900 dark:text-white">Security & Vulnerability Coordination</h5>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  We welcome responsible disclosures from security researchers and customers. All security reports are acknowledged
                  within 4 hours by the CISO on-call desk.
                </p>
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-4 text-xs font-mono">
                  <span className="text-blue-600 dark:text-blue-400">Email: security@skanda.io</span>
                  <span className="text-slate-500">PGP Key ID: 0x566728183327</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span>Last Auditor Review: October 2026</span>
            <span>·</span>
            <span className="font-semibold text-blue-600 dark:text-blue-400">ISO 27001 Cl. 7.5 & 9.3 Ratified</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenFullWorkspace}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium transition cursor-pointer"
            >
              Open Full Portal
            </button>
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
export default CustomerTrustCenterModal;
