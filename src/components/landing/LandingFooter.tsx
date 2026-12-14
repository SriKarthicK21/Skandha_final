// ============================================================================
// SKANDA ENTERPRISE GRC PLATFORM
// PUBLIC LANDING PAGE: DIRECTORY FOOTER
// Path: src/components/landing/LandingFooter.tsx
//
// Governed by SKANDA-LPT-001 (Stage 5 Footer)
// Strict Compliance:
// - Directory columns populated only with verified destinations from the Link Inventory.
// - Unbuilt legal and external documentation links are omitted (logged as Owner Gaps).
// - Clear non-certification disclaimer: SKANDA is a compliance management platform,
//   not an accredited certification body or legal counsel.
// ============================================================================

import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { LANDING_TOKENS } from './landingTokens';
import { LANDING_CONTENT } from './landingContent';

export const LandingFooter: React.FC = () => {
  return (
    <footer aria-label="Footer" className="border-t border-[#1E2E4A] bg-[#050A14] pt-16 pb-12">
      <div className={LANDING_TOKENS.layout.container}>
        {/* Top Section: Brand Statement & Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-8 pb-12 border-b border-[#1E2E4A]">
          {/* Brand Info (2 Columns on large screens) */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#0284C7] text-white flex items-center justify-center">
                <ShieldCheck className="w-4.5 h-4.5" aria-hidden="true" />
              </div>
              <span className="text-lg font-extrabold tracking-tight text-[#F8FAFC]">
                {LANDING_CONTENT.header.logoLabel}
              </span>
            </div>
            <p className="text-sm text-[#94A3B8] max-w-sm leading-relaxed">
              {LANDING_CONTENT.footer.brandStatement}
            </p>
            <div className="pt-2 text-xs font-mono text-[#64748B]">
              Architecture: Multi-Tenant Enterprise SaaS • Zero-Trust Gateway
            </div>
          </div>

          {/* Directory Columns (3 Columns on large screens) */}
          {LANDING_CONTENT.footer.columns.map((col) => (
            <div key={col.title} className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC]">
                {col.title}
              </h4>
              <ul className="space-y-2 text-sm">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="text-[#94A3B8] hover:text-[#38BDF8] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38BDF8] rounded"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Section: Legal Disclaimer & Copyright */}
        <div className="pt-8 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between text-xs text-[#64748B]">
          <p className="max-w-2xl leading-relaxed">
            {LANDING_CONTENT.footer.disclaimer}
          </p>
          <div className="shrink-0 text-[#94A3B8]">
            {LANDING_CONTENT.footer.copyright}
          </div>
        </div>
      </div>
    </footer>
  );
};
