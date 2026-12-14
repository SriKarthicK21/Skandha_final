// ============================================================================
// SKANDA ENTERPRISE GRC PLATFORM
// PUBLIC LANDING PAGE (TRANSFORMATION V2)
// Path: src/components/landing/LandingPage.tsx
//
// Governed by SKANDA-LPT-001 (Enterprise Landing Page Transformation Directive v2)
// Sections:
// 1. Navigation Header (Sticky, ARIA disclosure dropdowns, skip link)
// 2. Hero Section (Two-column, exact copy, illustrative ProductPreviewFrame)
// 3. Trust & Capability Strip (5 verified indicators)
// 4. Platform Capabilities (6 cards)
// 5. How SKANDA Works (4 connected numbered journey steps)
// 6. Framework Coverage (14 frameworks with Available / In Dev / Roadmap badges)
// 7. AI-Powered GRC (Dual block: AI Copilot & AI Guardian)
// 8. Continuous Compliance Visualizer (8 operational capabilities)
// 9. Enterprise Security Proofs (6 code-verified security proofs)
// 10. Final Conversion Section (Semantic CTAs)
// 11. Directory Footer (Verified destinations, non-certification disclaimer)
// ============================================================================

import React from 'react';
import {
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Database,
  Activity,
  FileCheck,
  Sparkles,
  Bot,
  ExternalLink,
  ChevronRight,
  Layers,
  Scale
} from 'lucide-react';
import { LANDING_TOKENS } from './landingTokens';
import { LANDING_CONTENT, FrameworkItem } from './landingContent';
import { LandingHeader } from './LandingHeader';
import { LandingHero } from './LandingHero';
import { LandingFooter } from './LandingFooter';

interface LandingPageProps {
  onGetStarted?: () => void;
  onSignIn?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted, onSignIn }) => {
  return (
    <div
      data-theme-surface="dark"
      className={`dark-surface min-h-screen ${LANDING_TOKENS.colors.bgPrimary} ${LANDING_TOKENS.colors.textPrimary} antialiased selection:bg-[#0284C7]/30 selection:text-[#38BDF8]`}
    >
      {/* 1. Accessible Sticky Navigation Header */}
      <LandingHeader onGetStarted={onGetStarted} onSignIn={onSignIn} />

      <main id="landing-main" className="focus:outline-none">
        {/* 2. Two-Column Hero & Illustrative Product Preview */}
        <LandingHero onGetStarted={onGetStarted} onSignIn={onSignIn} />

        {/* 3. Trust and Capability Strip (Below Hero) */}
        <section aria-label="Enterprise Trust and Capabilities" className="border-y border-[#1E2E4A] bg-[#0A1124] py-8 sm:py-10">
          <div className={LANDING_TOKENS.layout.container}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 lg:gap-4">
              {LANDING_CONTENT.trustStrip.map((item) => (
                <div key={item.title} className="flex items-start gap-3.5 group">
                  <div className="w-9 h-9 rounded-lg bg-[#0F1D38] border border-[#1E2E4A] text-[#38BDF8] flex items-center justify-center shrink-0 group-hover:border-[#0284C7] transition-colors">
                    <item.icon className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-[#F8FAFC]">{item.title}</h2>
                    <p className="mt-0.5 text-xs text-[#94A3B8] leading-relaxed">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Platform Capabilities (6 Cards) */}
        <section id="capabilities" aria-labelledby="capabilities-heading" className={LANDING_TOKENS.layout.sectionPadding}>
          <div className={LANDING_TOKENS.layout.container}>
            <div className="text-center max-w-3xl mx-auto space-y-3 sm:space-y-4">
              <span className={LANDING_TOKENS.typography.eyebrow}>Core Capabilities</span>
              <h2 id="capabilities-heading" className={LANDING_TOKENS.typography.h2}>
                {LANDING_CONTENT.capabilities.headline}
              </h2>
              <p className={LANDING_TOKENS.typography.bodyLarge}>
                {LANDING_CONTENT.capabilities.subheadline}
              </p>
            </div>

            <div className="mt-12 sm:mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {LANDING_CONTENT.capabilities.cards.map((card) => (
                <a
                  key={card.title}
                  href={card.anchorHref}
                  className="rounded-2xl border border-[#1E2E4A] bg-[#0A1124] p-7 hover:border-[#0284C7] hover:bg-[#0F1D38] transition-all group flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                >
                  <div className="space-y-4">
                    <div className="w-12 h-12 rounded-xl bg-[#0F1D38] border border-[#1E2E4A] text-[#38BDF8] flex items-center justify-center group-hover:scale-105 group-hover:bg-[#0284C7] group-hover:text-white transition-all shadow-md">
                      <card.icon className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-bold text-[#F8FAFC] group-hover:text-[#38BDF8] transition-colors">
                      {card.title}
                    </h3>
                    <p className="text-sm text-[#94A3B8] leading-relaxed">
                      {card.description}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-[#1E2E4A]/60 flex items-center gap-1.5 text-xs font-semibold text-[#38BDF8]">
                    <span>Learn more</span>
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* 5. How SKANDA Works (4 Connected Numbered Steps) */}
        <section id="how-it-works" aria-labelledby="how-heading" className="border-t border-[#1E2E4A] bg-[#050A14] py-16 sm:py-24">
          <div className={LANDING_TOKENS.layout.container}>
            <div className="text-center max-w-3xl mx-auto space-y-3 sm:space-y-4">
              <span className={LANDING_TOKENS.typography.eyebrow}>The Compliance Lifecycle</span>
              <h2 id="how-heading" className={LANDING_TOKENS.typography.h2}>
                {LANDING_CONTENT.howItWorks.headline}
              </h2>
              <p className={LANDING_TOKENS.typography.bodyLarge}>
                {LANDING_CONTENT.howItWorks.subheadline}
              </p>
            </div>

            <div className="mt-12 sm:mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative">
              {LANDING_CONTENT.howItWorks.steps.map((step) => (
                <div
                  key={step.title}
                  className="rounded-2xl border border-[#1E2E4A] bg-[#0A1124] p-6 sm:p-7 relative flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="w-8 h-8 rounded-full bg-[#0284C7]/20 border border-[#0284C7]/40 text-[#38BDF8] text-sm font-bold flex items-center justify-center">
                        {step.stepNumber}
                      </span>
                      <step.icon className="w-5 h-5 text-[#94A3B8]" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-bold text-[#F8FAFC]">
                      {step.title}
                    </h3>
                    <p className="text-sm text-[#94A3B8] leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Framework Coverage (14 Frameworks Structured Grid) */}
        <section id="frameworks" aria-labelledby="frameworks-heading" className={LANDING_TOKENS.layout.sectionPadding}>
          <div className={LANDING_TOKENS.layout.container}>
            <div className="text-center max-w-3xl mx-auto space-y-3 sm:space-y-4">
              <span className={LANDING_TOKENS.typography.eyebrow}>Multi-Standard Catalog</span>
              <h2 id="frameworks-heading" className={LANDING_TOKENS.typography.h2}>
                {LANDING_CONTENT.frameworks.headline}
              </h2>
              <p className={LANDING_TOKENS.typography.bodyLarge}>
                {LANDING_CONTENT.frameworks.subheadline}
              </p>
            </div>

            {/* Frameworks Grid */}
            <div className="mt-12 sm:mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
              {LANDING_CONTENT.frameworks.items.map((fw: FrameworkItem) => {
                const badgeStyle =
                  fw.status === 'AVAILABLE'
                    ? LANDING_TOKENS.colors.statusAvailableBg
                    : fw.status === 'IN_DEVELOPMENT'
                    ? LANDING_TOKENS.colors.statusInDevBg
                    : LANDING_TOKENS.colors.statusRoadmapBg;

                return (
                  <div
                    key={fw.code}
                    className="rounded-xl border border-[#1E2E4A] bg-[#0A1124] p-5 flex flex-col justify-between hover:border-[#0284C7]/60 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono text-[#94A3B8]">{fw.code}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${badgeStyle}`}>
                          {fw.statusLabel}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-[#F8FAFC]">{fw.title}</h3>
                      <div className="text-xs font-medium text-[#38BDF8]">{fw.category}</div>
                      <p className="text-xs text-[#94A3B8] leading-relaxed pt-1">
                        {fw.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. AI-Powered GRC (Dual Block: Copilot & Guardian) */}
        <section id="ai-governance" aria-labelledby="aigrc-heading" className="border-t border-[#1E2E4A] bg-[#050A14] py-16 sm:py-24">
          <div className={LANDING_TOKENS.layout.container}>
            <div className="text-center max-w-3xl mx-auto space-y-3 sm:space-y-4">
              <span className={LANDING_TOKENS.typography.eyebrow}>Intelligent Governance</span>
              <h2 id="aigrc-heading" className={LANDING_TOKENS.typography.h2}>
                {LANDING_CONTENT.aiGrc.headline}
              </h2>
              <p className={LANDING_TOKENS.typography.bodyLarge}>
                {LANDING_CONTENT.aiGrc.subheadline}
              </p>
            </div>

            <div className="mt-12 sm:mt-16 grid grid-cols-1 lg:grid-cols-2 gap-8">
              {LANDING_CONTENT.aiGrc.blocks.map((block) => (
                <div
                  key={block.title}
                  className="rounded-2xl border border-[#1E2E4A] bg-[#0A1124] p-8 sm:p-10 flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#0284C7]/20 border border-[#0284C7]/40 text-[#38BDF8] flex items-center justify-center">
                          <Sparkles className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <h3 className="text-xl font-bold text-[#F8FAFC]">{block.title}</h3>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                        block.badgeColor === 'emerald'
                          ? LANDING_TOKENS.colors.statusAvailableBg
                          : LANDING_TOKENS.colors.statusInDevBg
                      }`}>
                        {block.badge}
                      </span>
                    </div>

                    <p className="text-sm text-[#94A3B8] leading-relaxed">
                      {block.description}
                    </p>

                    <div className="space-y-2.5 pt-2">
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                        Key System Safeguards & Capabilities
                      </div>
                      <ul className="space-y-2 text-sm text-[#94A3B8]">
                        {block.capabilities.map((cap, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{cap}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 8. Continuous Compliance Visualizer */}
        <section id="continuous-compliance" aria-labelledby="continuous-heading" className={LANDING_TOKENS.layout.sectionPadding}>
          <div className={LANDING_TOKENS.layout.container}>
            <div className="text-center max-w-3xl mx-auto space-y-3 sm:space-y-4">
              <span className={LANDING_TOKENS.typography.eyebrow}>Continuous Assurance</span>
              <h2 id="continuous-heading" className={LANDING_TOKENS.typography.h2}>
                {LANDING_CONTENT.continuousCompliance.headline}
              </h2>
              <p className={LANDING_TOKENS.typography.bodyLarge}>
                {LANDING_CONTENT.continuousCompliance.subheadline}
              </p>
            </div>

            <div className="mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {LANDING_CONTENT.continuousCompliance.features.map((feat) => (
                <div
                  key={feat.title}
                  className="rounded-xl border border-[#1E2E4A] bg-[#0A1124] p-5 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-[#F8FAFC]">{feat.title}</h3>
                  </div>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 9. Enterprise Security Proofs */}
        <section id="enterprise-security" aria-labelledby="security-heading" className="border-t border-[#1E2E4A] bg-[#050A14] py-16 sm:py-24">
          <div className={LANDING_TOKENS.layout.container}>
            <div className="text-center max-w-3xl mx-auto space-y-3 sm:space-y-4">
              <span className={LANDING_TOKENS.typography.eyebrow}>Zero-Trust Architecture</span>
              <h2 id="security-heading" className={LANDING_TOKENS.typography.h2}>
                {LANDING_CONTENT.enterpriseSecurity.headline}
              </h2>
              <p className={LANDING_TOKENS.typography.bodyLarge}>
                {LANDING_CONTENT.enterpriseSecurity.subheadline}
              </p>
            </div>

            <div className="mt-12 sm:mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {LANDING_CONTENT.enterpriseSecurity.proofs.map((proof) => (
                <div
                  key={proof.title}
                  className="min-w-0 rounded-2xl border border-[#1E2E4A] bg-[#0A1124] p-7 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#0F1D38] border border-[#1E2E4A] text-[#38BDF8] flex items-center justify-center">
                      <proof.icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-bold text-[#F8FAFC]">
                      {proof.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
                      {proof.technicalMechanism}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#1E2E4A]/60 min-w-0">
                    <span className="block text-xs font-mono text-[#94A3B8] break-all leading-relaxed">
                      {proof.verifiedEvidence}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 10. Final Conversion Section */}
        <section aria-labelledby="conversion-heading" className="relative py-20 sm:py-28 overflow-hidden bg-gradient-to-b from-[#070D1A] to-[#050A14]">
          <div className={LANDING_TOKENS.layout.container}>
            <div className="max-w-4xl mx-auto text-center rounded-3xl border border-[#0284C7]/30 bg-gradient-to-br from-[#0F1D38] to-[#0A1124] p-8 sm:p-14 shadow-2xl relative">
              <span className={LANDING_TOKENS.typography.eyebrow}>Audit Readiness Operating System</span>
              <h2 id="conversion-heading" className="mt-3 text-3xl sm:text-4xl font-extrabold text-[#F8FAFC] tracking-tight">
                {LANDING_CONTENT.conversion.headline}
              </h2>
              <p className="mt-4 text-base sm:text-lg text-[#94A3B8] max-w-2xl mx-auto leading-relaxed">
                {LANDING_CONTENT.conversion.description}
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                <a
                  href={LANDING_CONTENT.conversion.primaryCta.href}
                  onClick={(e) => {
                    if (onGetStarted) {
                      e.preventDefault();
                      onGetStarted();
                    }
                  }}
                  className="w-full sm:w-auto min-h-[48px] px-8 py-3.5 inline-flex items-center justify-center gap-2.5 rounded-xl text-base font-semibold bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-xl shadow-[#0284C7]/30 transition-all hover:scale-[1.02]"
                >
                  <span>{LANDING_CONTENT.conversion.primaryCta.label}</span>
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </a>

                <a
                  href={LANDING_CONTENT.conversion.secondaryCta.href}
                  onClick={(e) => {
                    if (onSignIn) {
                      e.preventDefault();
                      onSignIn();
                    }
                  }}
                  className="w-full sm:w-auto min-h-[48px] px-8 py-3.5 inline-flex items-center justify-center rounded-xl text-base font-semibold border border-[#1E2E4A] hover:bg-[#0F1D38] text-[#F8FAFC] transition-colors"
                >
                  <span>{LANDING_CONTENT.conversion.secondaryCta.label}</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 11. Directory Footer */}
      <LandingFooter />
    </div>
  );
};

export default LandingPage;
