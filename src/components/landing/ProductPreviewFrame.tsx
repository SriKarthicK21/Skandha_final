// ============================================================================
// SKANDA ENTERPRISE GRC PLATFORM
// PUBLIC LANDING PAGE: PRODUCT PREVIEW FRAME
// Path: src/components/landing/ProductPreviewFrame.tsx
//
// Governed by SKANDA-LPT-001 (Stage 3 Hero and Product Preview)
// Strict Compliance:
// - Visibly labelled "Product preview – illustrative data" in the visible UI.
// - Static typed fixture with internally coherent mathematical metrics (142/180 = 78.9%).
// - Exposes role="img" with aria-label for assistive technology.
// - Inner details marked aria-hidden="true" so fictional metrics are not read as facts.
// - Zero authenticated requests, zero network calls, zero real tenant data.
// ============================================================================

import React from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  Activity,
  Layers,
  Search,
  Lock,
  Compass,
  FileText,
  Clock
} from 'lucide-react';
import { LANDING_TOKENS } from './landingTokens';

export const ProductPreviewFrame: React.FC = () => {
  return (
    <div
      role="img"
      aria-label="Illustrative preview of the SKANDA compliance dashboard. The metrics and organization status shown are static, fictional, and illustrative only."
      className="relative rounded-2xl border border-[#1E2E4A] bg-[#0A1124] shadow-2xl overflow-hidden"
    >
      {/* Visible Illustrative Data Callout Banner */}
      <div className="bg-[#0284C7]/20 border-b border-[#0284C7]/30 px-4 py-2 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#38BDF8] animate-pulse motion-reduce:animate-none" />
          <span className="font-semibold text-[#38BDF8] uppercase tracking-wider text-xs">
            Product preview – illustrative data
          </span>
        </div>
        <span className="text-[#94A3B8] hidden sm:inline text-xs">
          Fictional Organization Scenario
        </span>
      </div>

      {/* Decorative Application Window Chrome */}
      <div aria-hidden="true" className="bg-[#0B1528] border-b border-[#1E2E4A] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-rose-500/80" />
          <div className="w-3 h-3 rounded-full bg-amber-500/80" />
          <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
          <span className="ml-2 text-xs font-mono text-[#94A3B8]">skanda-os://acme-global/command-center</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-950/80 border border-emerald-600/40 text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            All Engines Operational
          </span>
        </div>
      </div>

      {/* Application Frame Interior (Aria-Hidden from Assistive Tree) */}
      <div aria-hidden="true" className="p-4 sm:p-6 space-y-5 select-none">
        {/* Top Header Summary in Frame */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1E2E4A]">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                Enterprise Portfolio Overview
              </span>
              <span className="px-2 py-0.5 rounded text-xs font-mono bg-[#1E2E4A] text-[#94A3B8]">
                Tenant ID: demo-alpha
              </span>
            </div>
            <h4 className="text-lg font-bold text-[#F8FAFC]">Global Compliance Readiness</h4>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right">
              <div className="text-xl sm:text-2xl font-extrabold text-[#38BDF8] tabular-nums">142 / 180</div>
              <div className="text-xs text-[#94A3B8]">Active Controls Mapped</div>
            </div>
          </div>
        </div>

        {/* 3 Metric Summary Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl border border-[#1E2E4A] bg-[#0F1D38] min-w-0">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-xs font-medium text-[#94A3B8] truncate">ISO 27001:2022</span>
              <span className="text-xs font-bold text-emerald-400 shrink-0 tabular-nums">76 / 93</span>
            </div>
            <div className="mt-2 h-1.5 w-full bg-[#1E2E4A] rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full w-4/5" />
            </div>
            <div className="mt-2 text-xs text-[#94A3B8]">76 of 93 Controls Satisfied</div>
          </div>

          <div className="p-3.5 rounded-xl border border-[#1E2E4A] bg-[#0F1D38] min-w-0">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-xs font-medium text-[#94A3B8] truncate">SOC 2 Type 2</span>
              <span className="text-xs font-bold text-[#38BDF8] shrink-0 tabular-nums">38 / 51</span>
            </div>
            <div className="mt-2 h-1.5 w-full bg-[#1E2E4A] rounded-full overflow-hidden">
              <div className="h-full bg-[#0284C7] rounded-full w-3/4" />
            </div>
            <div className="mt-2 text-xs text-[#94A3B8]">38 of 51 Criteria Verified</div>
          </div>

          <div className="p-3.5 rounded-xl border border-[#1E2E4A] bg-[#0F1D38] min-w-0">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-xs font-medium text-[#94A3B8] truncate">ISO/IEC 42001 (AI)</span>
              <span className="text-xs font-bold text-purple-400 shrink-0 tabular-nums">28 / 36</span>
            </div>
            <div className="mt-2 h-1.5 w-full bg-[#1E2E4A] rounded-full overflow-hidden">
              <div className="h-full bg-purple-500 rounded-full w-3/4" />
            </div>
            <div className="mt-2 text-xs text-[#94A3B8]">28 of 36 AI Controls Mapped</div>
          </div>
        </div>

        {/* 2-Column Progress Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Active Evidence Pipeline */}
          <div className="p-3.5 rounded-xl border border-[#1E2E4A] bg-[#0B1528] space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#F8FAFC]">
              <span className="flex items-center gap-1.5 text-[#38BDF8]">
                <FileCheck className="w-3.5 h-3.5" /> Evidence Freshness
              </span>
              <span className="text-emerald-400 text-xs">Up to Date</span>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-[#1E2E4A]/60">
                <span className="text-[#94A3B8] truncate max-w-[180px]">AWS CloudTrail Immutability Log</span>
                <span className="text-emerald-400 font-mono text-xs">Verified WORM</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[#1E2E4A]/60">
                <span className="text-[#94A3B8] truncate max-w-[180px]">IdP MFA Enrolment Export</span>
                <span className="text-emerald-400 font-mono text-xs">Active</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-[#94A3B8] truncate max-w-[180px]">Quarterly Access Attestation</span>
                <span className="text-[#38BDF8] font-mono text-xs">Next: 42d</span>
              </div>
            </div>
          </div>

          {/* Governance & Audit Timeline */}
          <div className="p-3.5 rounded-xl border border-[#1E2E4A] bg-[#0B1528] space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#F8FAFC]">
              <span className="flex items-center gap-1.5 text-[#38BDF8]">
                <Activity className="w-3.5 h-3.5" /> Recent Compliance Activity
              </span>
              <span className="text-[#94A3B8] text-xs">Audit Logged</span>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-[#1E2E4A]/60">
                <span className="text-[#94A3B8] truncate max-w-[170px]">POL-ACC-01 Approved by CISO</span>
                <span className="text-[#94A3B8] font-mono text-xs">2h ago</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[#1E2E4A]/60">
                <span className="text-[#94A3B8] truncate max-w-[170px]">ISO 27001 SoA v2.1 Published</span>
                <span className="text-[#94A3B8] font-mono text-xs">Yesterday</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-[#94A3B8] truncate max-w-[170px]">DPDP Data Map Reconciled</span>
                <span className="text-[#94A3B8] font-mono text-xs">3d ago</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
