/**
 * SKANDA Enterprise GRC Motion Design System Tokens
 * Unified motion architecture inspired by Linear, Datadog, Vercel, and Stripe.
 * Provides calibrated durations, easing curves, spring physics, and WCAG-compliant
 * prefers-reduced-motion configurations.
 */

export const MOTION_TOKENS = {
  // Calibrated Durations
  durations: {
    instant: 0.08,    // 80ms - micro-clicks, active states
    fast: 0.16,       // 160ms (120-180ms) - hovers, tooltips, button presses
    standard: 0.24,   // 240ms (200-300ms) - modals, drawers, dropdowns, accordion expansion
    emphasis: 0.38,   // 380ms (350-500ms) - page transitions, kpi reveals, card entrances
    dataViz: 0.75,    // 750ms - metric count-up, radial progress, chart animations
  },

  // Premium Easing Curves
  easings: {
    // Ultra-smooth decelerate curve (Linear / Apple standard)
    smooth: [0.16, 1, 0.3, 1] as const,
    // Enter / Decelerate
    enter: [0, 0, 0.2, 1] as const,
    // Exit / Accelerate
    exit: [0.4, 0, 1, 1] as const,
    // Snappy micro-interactions
    snappy: [0.2, 0.8, 0.2, 1] as const,
    // Standard cubic-bezier
    easeInOut: [0.4, 0, 0.2, 1] as const,
  },

  // Calibrated Spring Physics
  springs: {
    // Gentle & Silky (Cards, page components, slide panels - zero overshoot)
    gentle: {
      type: 'spring' as const,
      stiffness: 260,
      damping: 24,
      mass: 0.8,
    },
    // Snappy & Precise (Tabs, pills, navigation indicators)
    snappy: {
      type: 'spring' as const,
      stiffness: 420,
      damping: 32,
      mass: 0.6,
    },
    // Tactile (Buttons, icons, badge clicks)
    tactile: {
      type: 'spring' as const,
      stiffness: 520,
      damping: 28,
      mass: 0.5,
    },
    // Floating / Modal (Subtle scale rebound)
    modal: {
      type: 'spring' as const,
      stiffness: 340,
      damping: 26,
      mass: 0.7,
    },
  },

  // Stagger Delays for Sequential Element Entrances
  stagger: {
    cards: 0.05,        // 50ms interval between sequential cards
    listItems: 0.03,    // 30ms interval between table rows / list items
    kpiGrid: 0.06,      // 60ms interval across KPI grid metrics
  },

  // Reduced Motion Fallback
  reducedMotion: {
    transition: { duration: 0.01 },
  },
} as const;

export default MOTION_TOKENS;
