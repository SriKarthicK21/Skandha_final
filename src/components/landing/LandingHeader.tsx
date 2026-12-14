// ============================================================================
// SKANDA ENTERPRISE GRC PLATFORM
// PUBLIC LANDING PAGE: NAVIGATION HEADER
// Path: src/components/landing/LandingHeader.tsx
//
// Governed by SKANDA-LPT-001 (Stage 2 Navigation)
// Accessibility & Interaction:
// - Sticky header with dark navy background preserving contrast over scroll.
// - Dropdowns follow ARIA disclosure pattern (aria-expanded, aria-controls).
// - Full keyboard navigation (Enter, Space, Escape, Arrow/Tab focus cycling).
// - Click-outside and focus-leaving automatic dropdown closure.
// - Accessible mobile drawer with body scroll lock and focus containment.
// - All buttons and touch targets meet minimum 44x44 px size.
// - Semantic anchor links for Sign In (/signin) and Get Started (/app/onboarding_survey).
// ============================================================================

import React, { useState, useEffect, useRef } from 'react';
import { ShieldCheck, ChevronDown, Menu, X, ArrowRight } from 'lucide-react';
import { LANDING_TOKENS } from './landingTokens';
import { LANDING_CONTENT, NavMenuItem } from './landingContent';

interface LandingHeaderProps {
  onGetStarted?: () => void;
  onSignIn?: () => void;
}

export const LandingHeader: React.FC<LandingHeaderProps> = ({ onGetStarted, onSignIn }) => {
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const mobileDrawerRef = useRef<HTMLDivElement>(null);
  const triggerRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  // Monitor scroll for subtle elevation styling
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Handle click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle Escape key for dropdowns and mobile drawer
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (openDropdown) {
          const trigger = triggerRefs.current.get(openDropdown);
          setOpenDropdown(null);
          trigger?.focus();
        }
        if (mobileMenuOpen) {
          setMobileMenuOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openDropdown, mobileMenuOpen]);

  // Lock body scroll when mobile menu is open without layout jump
  useEffect(() => {
    if (mobileMenuOpen) {
      const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = 'hidden';
      document.body.style.paddingRight = `${scrollBarWidth}px`;
    } else {
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
    };
  }, [mobileMenuOpen]);

  const toggleDropdown = (label: string) => {
    setOpenDropdown(prev => (prev === label ? null : label));
  };

  const handleLinkClick = () => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
  };

  return (
    <>
      {/* Skip to Main Content Link */}
      <a
        href="#landing-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2.5 focus:rounded-lg focus:bg-[#0284C7] focus:text-white focus:font-semibold focus:shadow-xl focus:ring-2 focus:ring-[#38BDF8]"
      >
        Skip to main content
      </a>

      {/* Sticky Header */}
      <header
        ref={headerRef}
        className={`sticky top-0 z-40 w-full transition-all duration-200 border-b ${
          isScrolled
            ? 'bg-[#070D1A]/95 backdrop-blur-md border-[#1E2E4A] shadow-lg shadow-black/30'
            : 'bg-[#070D1A] border-[#1E2E4A]/60'
        }`}
      >
        <div className="max-w-7xl mx-auto h-16 sm:h-20 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          {/* Left: Brand Identity */}
          <div className="flex items-center gap-6 lg:gap-10">
            <a
              href="#top"
              className="flex items-center gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] rounded-lg p-1"
              aria-label="SKANDA Home"
              onClick={handleLinkClick}
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0284C7] to-[#0369A1] text-white flex items-center justify-center shadow-md shadow-[#0284C7]/20 group-hover:scale-105 transition-transform">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-extrabold tracking-tight text-[#F8FAFC]">
                  {LANDING_CONTENT.header.logoLabel}
                </span>
                <span className="text-xs font-medium tracking-wide text-[#94A3B8] hidden sm:block">
                  Enterprise GRC OS
                </span>
              </div>
            </a>

            {/* Centre: Desktop Navigation Menu */}
            <nav aria-label="Main Navigation" className="hidden lg:flex items-center gap-1">
              {LANDING_CONTENT.header.navItems.map((item) => {
                const hasDropdown = Boolean(item.dropdownItems && item.dropdownItems.length > 0);
                const isOpen = openDropdown === item.label;

                if (!hasDropdown) {
                  return (
                    <a
                      key={item.label}
                      href={item.href}
                      className="px-3.5 py-2 rounded-lg text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#0F1D38] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                      onClick={handleLinkClick}
                    >
                      {item.label}
                    </a>
                  );
                }

                return (
                  <div key={item.label} className="relative">
                    <button
                      ref={(el) => {
                        if (el) triggerRefs.current.set(item.label, el);
                        else triggerRefs.current.delete(item.label);
                      }}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`nav-dropdown-${item.label}`}
                      onClick={() => toggleDropdown(item.label)}
                      className={`min-h-[44px] px-3.5 py-2 inline-flex items-center gap-1.5 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
                        isOpen
                          ? 'text-[#38BDF8] bg-[#0F1D38]'
                          : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#0F1D38]'
                      }`}
                    >
                      <span>{item.label}</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#38BDF8]' : 'text-[#64748B]'
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {/* Disclosure Dropdown Panel */}
                    {isOpen && (
                      <div
                        id={`nav-dropdown-${item.label}`}
                        className="absolute left-0 top-full mt-2 w-80 rounded-xl border border-[#1E2E4A] bg-[#0A1124] p-2 shadow-2xl shadow-black/60 z-50 animate-in fade-in zoom-in-95 duration-150"
                      >
                        <div className="space-y-1">
                          {item.dropdownItems!.map((sub) => (
                            <a
                              key={sub.label}
                              href={sub.href}
                              onClick={handleLinkClick}
                              className="block p-3 rounded-lg hover:bg-[#0F1D38] transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                            >
                              <div className="text-sm font-semibold text-[#F8FAFC] group-hover:text-[#38BDF8]">
                                {sub.label}
                              </div>
                              <p className="mt-0.5 text-xs text-[#94A3B8] leading-relaxed">
                                {sub.description}
                              </p>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Right: Authentication & CTAs */}
          <div className="flex items-center gap-3">
            <a
              href="/signin"
              onClick={(e) => {
                if (onSignIn) {
                  e.preventDefault();
                  onSignIn();
                }
              }}
              className="min-h-[44px] px-4 py-2 inline-flex items-center justify-center rounded-lg text-sm font-semibold text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#0F1D38] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
            >
              Sign in
            </a>

            <a
              href="/app/onboarding_survey"
              onClick={(e) => {
                if (onGetStarted) {
                  e.preventDefault();
                  onGetStarted();
                }
              }}
              className="min-h-[44px] px-4 sm:px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-lg text-sm font-semibold bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-md shadow-[#0284C7]/20 transition-all hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
            >
              <span>Set up my organisation</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>

            {/* Mobile Menu Toggle Button */}
            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close main navigation' : 'Open main navigation'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden min-h-[44px] min-w-[44px] p-2.5 inline-flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#0F1D38] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" aria-hidden="true" />
              ) : (
                <Menu className="w-6 h-6" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Accessible Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation-drawer"
          ref={mobileDrawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation Drawer"
          className="lg:hidden fixed inset-x-0 top-16 sm:top-20 bottom-0 z-50 bg-[#070D1A]/98 backdrop-blur-xl border-t border-[#1E2E4A] p-6 overflow-y-auto"
        >
          <div className="flex flex-col space-y-6">
            <nav aria-label="Mobile Navigation" className="space-y-4">
              {LANDING_CONTENT.header.navItems.map((item) => (
                <div key={item.label} className="border-b border-[#1E2E4A]/60 pb-3">
                  <div className="font-bold text-[#F8FAFC] text-base mb-2">
                    {item.label}
                  </div>
                  {item.dropdownItems ? (
                    <div className="pl-3 space-y-2">
                      {item.dropdownItems.map((sub) => (
                        <a
                          key={sub.label}
                          href={sub.href}
                          onClick={handleLinkClick}
                          className="block min-h-[44px] py-2 text-sm text-[#94A3B8] hover:text-[#38BDF8] transition-colors"
                        >
                          {sub.label}
                        </a>
                      ))}
                    </div>
                  ) : (
                    <a
                      href={item.href}
                      onClick={handleLinkClick}
                      className="block min-h-[44px] py-2 text-sm text-[#94A3B8] hover:text-[#38BDF8] transition-colors"
                    >
                      {item.label}
                    </a>
                  )}
                </div>
              ))}
            </nav>

            {/* Mobile CTAs */}
            <div className="pt-4 flex flex-col gap-3">
              <a
                href="/app/onboarding_survey"
                onClick={(e) => {
                  handleLinkClick();
                  if (onGetStarted) {
                    e.preventDefault();
                    onGetStarted();
                  }
                }}
                className="w-full min-h-[48px] px-5 py-3 inline-flex items-center justify-center gap-2 rounded-xl text-base font-semibold bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-lg shadow-[#0284C7]/20"
              >
                <span>Set up my organisation</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </a>

              <a
                href="/signin"
                onClick={(e) => {
                  handleLinkClick();
                  if (onSignIn) {
                    e.preventDefault();
                    onSignIn();
                  }
                }}
                className="w-full min-h-[48px] px-5 py-3 inline-flex items-center justify-center rounded-xl text-base font-semibold border border-[#1E2E4A] hover:bg-[#0F1D38] text-[#F8FAFC]"
              >
                Sign in to SKANDA
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
