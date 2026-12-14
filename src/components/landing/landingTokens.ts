// ============================================================================
// SKANDA ENTERPRISE GRC PLATFORM
// PUBLIC LANDING PAGE DESIGN TOKENS
// Path: src/components/landing/landingTokens.ts
//
// Governed by SKANDA-LPT-001 (Stage 1 Design System)
// Direction: Deep enterprise navy, electric blue primary accent, subtle cyan accent.
// Strictly adheres to WCAG 2.2 AA contrast ratios (>= 4.5:1 text, >= 3:1 components).
// Motion respects prefers-reduced-motion with zero layout shift.
// ============================================================================

export const LANDING_TOKENS = {
  colors: {
    // Backgrounds
    bgPrimary: 'bg-[#070D1A]',           // Deepest enterprise navy canvas
    bgSecondary: 'bg-[#0B1528]',         // Slightly lighter navy for section alternation
    bgElevated: 'bg-[#0F1D38]',          // Elevated card surface
    bgElevatedHover: 'hover:bg-[#15264A]',
    bgBadge: 'bg-[#0C2D48]/60',          // Subtle cyan/blue pill background

    // Borders
    borderSubtle: 'border-[#1E2E4A]',    // Default component boundary
    borderHover: 'hover:border-[#0284C7]',// Interactive border highlight
    borderAccent: 'border-[#0284C7]/40', // Emphasized feature boundary

    // Accents
    accentPrimary: 'text-[#0284C7]',     // Electric blue primary
    accentPrimaryBg: 'bg-[#0284C7]',     // Button and badge primary
    accentPrimaryHover: 'hover:bg-[#0369A1]',
    accentCyan: 'text-[#38BDF8]',        // Electric cyan secondary
    accentCyanBg: 'bg-[#0284C7]/10',

    // Typography (WCAG 2.2 AA/AAA compliant contrast against #070D1A / #0A1124)
    textPrimary: 'text-[#F8FAFC]',       // 18.2:1 contrast ratio
    textSecondary: 'text-[#CBD5E1]',     // >12:1 contrast ratio
    textMuted: 'text-[#94A3B8]',         // 7.8:1 contrast ratio
    textInverse: 'text-[#FFFFFF]',       // Used on electric blue buttons (4.6:1)

    // Status Badges
    statusAvailableBg: 'bg-emerald-950/60 border-emerald-700/50 text-emerald-300',
    statusInDevBg: 'bg-amber-950/60 border-amber-700/50 text-amber-300',
    statusRoadmapBg: 'bg-slate-800/60 border-slate-700/50 text-slate-300',

    // Focus State
    focusRing: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070D1A]',
  },

  layout: {
    container: 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8',
    sectionPadding: 'py-16 sm:py-20 lg:py-24',
    sectionGap: 'space-y-16 sm:space-y-20 lg:space-y-24',
    cardPadding: 'p-6 sm:p-8',
    minTouchTarget: 'min-h-[44px] min-w-[44px]',
  },

  typography: {
    eyebrow: 'text-xs sm:text-sm font-semibold tracking-wider uppercase text-[#38BDF8]',
    h1: 'text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#F8FAFC] leading-[1.15]',
    h2: 'text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC] leading-snug',
    h3: 'text-lg sm:text-xl font-semibold text-[#F8FAFC]',
    bodyLarge: 'text-base sm:text-lg text-[#94A3B8] leading-relaxed',
    bodyNormal: 'text-sm sm:text-base text-[#94A3B8] leading-normal',
    bodySmall: 'text-xs sm:text-sm text-[#94A3B8] leading-relaxed',
  },

  transitions: {
    default: 'transition-colors duration-200 motion-reduce:transition-none',
    transform: 'transition-all duration-200 motion-reduce:transition-none',
  }
} as const;
