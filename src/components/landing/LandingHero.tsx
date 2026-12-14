// ============================================================================
// SKANDA ENTERPRISE GRC PLATFORM
// PUBLIC LANDING PAGE: TWO-COLUMN HERO COMPONENT
// Path: src/components/landing/LandingHero.tsx
//
// Governed by SKANDA-LPT-001 (Stage 3 Hero and Product Preview)
// - Exact approved copy from brief.
// - Semantic anchor links for CTAs with optional SPA state hooks.
// - Two-column responsive layout with illustrative ProductPreviewFrame on right.
// - Trust statement from claims register.
// ============================================================================

import React from 'react';
import { ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { LANDING_TOKENS } from './landingTokens';
import { LANDING_CONTENT } from './landingContent';
import { ProductPreviewFrame } from './ProductPreviewFrame';

interface LandingHeroProps {
  onGetStarted?: () => void;
  onSignIn?: () => void;
}

export const LandingHero: React.FC<LandingHeroProps> = ({ onGetStarted, onSignIn }) => {
  return (
    <section className="relative overflow-hidden pt-8 pb-16 sm:pt-14 sm:pb-24 lg:pt-20 lg:pb-28">
      {/* Background Subtle Gradient Glow */}
      <div
        aria-hidden="true"
        className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] sm:w-[900px] sm:h-[450px] bg-gradient-to-tr from-[#0284C7]/15 to-transparent rounded-full blur-3xl pointer-events-none"
      />

      <div className={LANDING_TOKENS.layout.container}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Column: Copy & Actions (7 Cols on desktop) */}
          <div className="lg:col-span-7 space-y-6 sm:space-y-8 z-10">
            {/* Eyebrow */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0F1D38] border border-[#1E2E4A]">
              <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
              <span className={LANDING_TOKENS.typography.eyebrow}>
                {LANDING_CONTENT.hero.eyebrow}
              </span>
            </div>

            {/* Headline (Exact copy) */}
            <h1 className={LANDING_TOKENS.typography.h1}>
              {LANDING_CONTENT.hero.headline}
            </h1>

            {/* Subhead Description (Exact copy) */}
            <p className={LANDING_TOKENS.typography.bodyLarge}>
              {LANDING_CONTENT.hero.description}
            </p>

            {/* Call to Actions */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  if (onGetStarted) {
                    onGetStarted();
                  } else if (typeof window !== 'undefined') {
                    window.location.assign(LANDING_CONTENT.hero.primaryCta.href);
                  }
                }}
                className="min-h-[48px] px-6 py-3.5 inline-flex items-center justify-center gap-2.5 rounded-xl text-base font-semibold bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-xl shadow-[#0284C7]/25 transition-all hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] cursor-pointer"
              >
                <span>{LANDING_CONTENT.hero.primaryCta.label}</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (onSignIn) {
                    onSignIn();
                  } else if (typeof window !== 'undefined') {
                    window.location.assign(LANDING_CONTENT.hero.secondaryCta.href);
                  }
                }}
                className="min-h-[48px] px-6 py-3.5 inline-flex items-center justify-center rounded-xl text-base font-semibold border border-[#1E2E4A] hover:border-[#38BDF8]/60 hover:bg-[#0F1D38] text-[#F8FAFC] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] cursor-pointer"
              >
                <span>{LANDING_CONTENT.hero.secondaryCta.label}</span>
              </button>
            </div>

            {/* Trust Statement */}
            <div className="pt-2 flex items-center gap-2 text-xs text-[#94A3B8]">
              <ShieldCheck className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />
              <span>{LANDING_CONTENT.hero.trustLabel}</span>
            </div>
          </div>

          {/* Right Column: Product Preview Frame (5 Cols on desktop) */}
          <div className="lg:col-span-5 z-10">
            <ProductPreviewFrame />
          </div>
        </div>
      </div>
    </section>
  );
};
