/**
 * SKANDA Enterprise GRC Design System Tokens
 * Single Source of Truth for Layout, Spacing, Typography, Radii, Shadows, Elevation,
 * Buttons, KPI Cards, and Responsive Grid Architecture.
 */

export const DESIGN_TOKENS = {
  // ── Foundation (single source) ─────────────────────────────────────────────
  // These values are emitted as Tailwind theme tokens in src/index.css
  // ("SKANDA FOUNDATION TOKENS"). tests/ui/tokens.test.ts fails if the two drift.
  // Brand primary = #3157D5 (interactive blue). The navy #0F2747 in the older
  // `--skanda-brand-primary` CSS variable is now treated as a surface colour only.
  primaryScale: {
    50: '#F1F4FD',
    100: '#E1E8FB',
    200: '#C3D0F7',
    300: '#98AEF0',
    400: '#6F8DE8',
    500: '#4A6FE0',
    600: '#3157D5',
    700: '#2446B5',
    800: '#1E3A94',
    900: '#1B3277',
    950: '#121F4A',
  },
  // Type scale in px. Minimum readable size is 12px (`xs`).
  typeScale: {
    xs: { size: '12px', lineHeight: '16px' },
    sm: { size: '13px', lineHeight: '20px' },
    base: { size: '14px', lineHeight: '22px' },
    lg: { size: '16px', lineHeight: '24px' },
    xl: { size: '18px', lineHeight: '26px' },
    '2xl': { size: '22px', lineHeight: '30px' },
    '3xl': { size: '28px', lineHeight: '36px' },
    '4xl': { size: '34px', lineHeight: '42px' },
  },
  minimumFontSizePx: 12,

  // Brand & Master Color Palette (Calm, Precision-Engineered Enterprise)
  colors: {
    brand: {
      primary: '#3157D5',       // Precision Enterprise Royal Blue
      primaryHover: '#2446B5',
      primaryDark: '#8BA7FF',   // Dark mode high-contrast brand
      primaryDarkHover: '#A7BBFF',
      secondary: '#172033',     // Dark Slate
      accent: '#3157D5',
      accentHover: '#2446B5',
      subtle: '#EEF2F7',
    },
    // SKANDA Sovereign Gateway Tokens (Calibrated Enterprise Identity Palette - Phase 4)
    gateway: {
      light: {
        background: '#F3F6FD',
        canvasAlt: '#F7F8FA',
        surface: '#FFFFFF',
        primarySurface: '#FFFFFF',
        secondarySurface: '#EAF0FF',
        primaryText: '#101828',
        secondaryText: '#475569',
        mutedText: '#64748B',
        primaryAccent: '#3157D5',
        secondaryAccent: '#06B6D4',
        border: '#D8E2F2',
        borderHover: '#B8CBE6',
      },
      dark: {
        background: '#070B16',
        canvasAlt: '#0B1020',
        surface: '#101A30',
        primarySurface: '#101A30',
        secondarySurface: '#15223A',
        primaryText: '#F8FAFC',
        secondaryText: '#CBD5E1',
        mutedText: '#94A3B8',
        primaryAccent: '#4F7DFF',
        secondaryAccent: '#22D3EE',
        border: '#293750',
        borderHover: '#3B4D70',
      },
      domains: {
        governance: { light: '#3157D5', dark: '#4F7DFF' },
        risk: { light: '#7C3AED', dark: '#A78BFA' },
        compliance: { light: '#2563EB', dark: '#3B82F6' },
        privacy: { light: '#0D9488', dark: '#14B8A6' },
        evidence: { light: '#06B6D4', dark: '#22D3EE' },
        audit: { light: '#4F46E5', dark: '#6366F1' },
        regulatory: { light: '#9333EA', dark: '#C084FC' },
        monitoring: { light: '#0D9488', dark: '#2DD4BF' },
      }
    },
    neutral: {
      50: '#F5F7FA',            // Light mode application canvas
      100: '#F8FAFC',           // Light mode secondary surface
      150: '#EEF2F7',           // Light mode tertiary surface
      200: '#DCE3EC',           // Light mode border
      250: '#E8EDF3',           // Light mode divider
      300: '#CBD5E1',
      400: '#94A3B8',           // Light mode disabled text / Dark mode muted text
      500: '#64748B',           // Light mode muted text / Dark mode disabled text
      600: '#475569',           // Light mode secondary text
      700: '#334155',
      800: '#172033',           // Light mode primary text
      850: '#162136',           // Dark mode secondary surface
      900: '#111A2E',           // Dark mode primary surface
      950: '#0B1020',           // Dark mode application canvas
    },
    semantic: {
      success: {
        bgLight: '#ECFDF5',
        textLight: '#15803D',
        borderLight: '#A7F3D0',
        bgDark: 'rgba(74, 222, 128, 0.12)',
        textDark: '#4ADE80',
        borderDark: 'rgba(74, 222, 128, 0.28)',
        solid: '#15803D',
      },
      warning: {
        bgLight: '#FFFBEB',
        textLight: '#B45309',
        borderLight: '#FDE68A',
        bgDark: 'rgba(251, 191, 36, 0.12)',
        textDark: '#FBBF24',
        borderDark: 'rgba(251, 191, 36, 0.28)',
        solid: '#B45309',
      },
      danger: {
        bgLight: '#FEF2F2',
        textLight: '#B91C1C',
        borderLight: '#FECACA',
        bgDark: 'rgba(253, 164, 175, 0.12)',
        textDark: '#FDA4AF',
        borderDark: 'rgba(253, 164, 175, 0.28)',
        solid: '#B91C1C',
      },
      info: {
        bgLight: '#F0F9FF',
        textLight: '#0369A1',
        borderLight: '#BAE6FD',
        bgDark: 'rgba(125, 211, 252, 0.12)',
        textDark: '#7DD3FC',
        borderDark: 'rgba(125, 211, 252, 0.28)',
        solid: '#0369A1',
      },
    },
  },

  // Spacing Scale (Strict 4px Grid - High-Density Enterprise)
  spacing: {
    0: '0px',
    1: '3px',    // micro gaps, icons
    2: '6px',    // tag/badge padding, compact gaps
    3: '10px',   // card inner header margins
    4: '12px',   // standard card padding, component gaps
    5: '16px',   // comfortable card padding
    6: '20px',   // section headers, standard grid gap
    8: '24px',   // major section gaps, page container padding
    10: '32px',  // large layout dividers
    12: '40px',  // empty state vertical padding
    16: '48px',  // top level page clearance
  },

  // Component Heights (Zero Arbitrary Heights - Compact 100% Zoom Fit)
  heights: {
    header: '54px',
    topBanner: '38px',
    buttonSm: '28px',
    buttonMd: '32px',
    buttonLg: '36px',
    buttonXl: '40px',
    inputSm: '28px',
    inputMd: '32px',
    inputLg: '36px',
    inputEnterprise: '42px',
    kpiCardMin: '104px',
    actionCardMin: '160px',
    tableRow: '38px',
    tableHeader: '32px',
    sidebarWidth: '240px',
    sidebarCollapsedWidth: '64px',
    drawerWidth: '520px',
  },

  // Enterprise SaaS Input Design Tokens (Strict System Contract)
  input: {
    height: '42px',
    radius: '10px',
    paddingX: '14px',
    iconSize: 17,
    iconGap: '10px',
    border: 'var(--input-border, #DCE3EC)',
    borderFocus: 'var(--input-border-focus, #3157D5)',
    focusRing: 'var(--input-focus-ring, rgba(49, 87, 213, 0.18))',
    bg: 'var(--input-bg, #FFFFFF)',
    text: 'var(--input-text, #172033)',
    placeholder: 'var(--input-placeholder, #94A3B8)',
  },

  // Standard Border Radii (Calm, Precision Enterprise)
  radii: {
    xs: '4px',
    sm: '6px',
    md: '8px',
    lg: '10px',
    xl: '14px',
    pill: '9999px',
  },

  // Standard Shadows (Subtle, Anti-AI Glow)
  shadows: {
    none: 'none',
    subtle: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    card: '0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.04)',
    elevated: '0 4px 6px -1px rgba(15, 23, 42, 0.07), 0 2px 4px -2px rgba(15, 23, 42, 0.05)',
    modal: '0 20px 25px -5px rgba(15, 23, 42, 0.1), 0 8px 10px -6px rgba(15, 23, 42, 0.1)',
  },

  // Typography Scale (Inter / Plus Jakarta Sans)
  typography: {
    display: {
      fontSize: '1.5rem',       // 21px - 24px
      lineHeight: '1.875rem',   // 26px - 30px
      fontWeight: '700',
      letterSpacing: '-0.025em',
    },
    pageTitle: {
      fontSize: '1.25rem',      // 17.5px - 20px
      lineHeight: '1.625rem',   // 22px - 26px
      fontWeight: '700',
      letterSpacing: '-0.02em',
    },
    sectionTitle: {
      fontSize: '1rem',         // 14px - 16px
      lineHeight: '1.375rem',   // 19px - 22px
      fontWeight: '600',
      letterSpacing: '-0.015em',
    },
    cardTitle: {
      fontSize: '0.8125rem',    // 11.5px - 13px
      lineHeight: '1.125rem',   // 16px - 18px
      fontWeight: '600',
      letterSpacing: '-0.01em',
    },
    body: {
      fontSize: '0.8125rem',    // 11.5px - 13px
      lineHeight: '1.25rem',    // 17px - 20px
      fontWeight: '400',
    },
    bodyMedium: {
      fontSize: '0.8125rem',    // 11.5px - 13px
      lineHeight: '1.25rem',    // 17px - 20px
      fontWeight: '500',
    },
    small: {
      fontSize: '0.75rem',      // 10.5px - 12px
      lineHeight: '1rem',       // 14px - 16px
      fontWeight: '400',
    },
    smallMedium: {
      fontSize: '0.75rem',      // 10.5px - 12px
      lineHeight: '1rem',       // 14px - 16px
      fontWeight: '500',
    },
    caption: {
      fontSize: '0.6875rem',    // 9.5px - 11px
      lineHeight: '0.875rem',   // 12px - 14px
      fontWeight: '500',
      letterSpacing: '0.025em',
    },
    mono: {
      fontFamily: '"IBM Plex Mono", "JetBrains Mono", monospace',
      fontSize: '0.75rem',
      lineHeight: '1rem',
    },
  },

  // Icon Standardization (Strictly 14, 16, 18, 20, 24px)
  iconSizes: {
    xs: 14, // inline tags & trailing carets
    sm: 16, // metadata & secondary actions
    md: 18, // buttons & interactive controls
    lg: 20, // card headers & badges
    xl: 24, // major navigation & section banners
  },

  // Z-Index Token Architecture (Strict Layering)
  zIndex: {
    base: 0,
    card: 1,
    sticky: 10,
    guidanceBar: 20,
    header: 30,
    dropdown: 40,
    copilot: 42,
    copilotPanel: 45,
    popover: 50,
    drawerBackdrop: 60,
    drawer: 65,
    modalBackdrop: 70,
    modal: 75,
    toast: 90,
    tooltip: 100,
  },

  // Modal and Drawer Sizing Architecture
  viewportConstraints: {
    modalMaxHeight: 'calc(100vh - 3rem)',
    modalMaxWidth: '1100px',
    drawerMaxWidth: '560px',
    drawerMinDesktopWidth: '440px',
    headerHeight: '54px',
    footerHeight: '36px',
    taskBarHeight: '46px',
    sidebarWidth: '240px',
    sidebarCollapsedWidth: '64px',
    pageMaxWidth: '1600px',
  },

  // Motion Design Tokens & Hierarchy
  motion: {
    durations: {
      instant: '80ms',
      fast: '140ms',       // Micro-interactions (hover, press, focus)
      standard: '200ms',   // Component state changes (tabs, accordions)
      medium: '280ms',     // Page transitions, modal & drawer slides
      slow: '450ms',       // Data count-up, complex chart progressive entrances
      dataViz: '800ms',    // KPI count-up, bar grow, radial progress fill
    },
    easings: {
      standard: 'cubic-bezier(0.16, 1, 0.3, 1)',   // Ultra-smooth decelerate
      enter: 'cubic-bezier(0, 0, 0.2, 1)',         // Decelerate curve
      exit: 'cubic-bezier(0.4, 0, 1, 1)',          // Accelerate curve
      sharp: 'cubic-bezier(0.4, 0, 0.6, 1)',       // Swift micro-transitions
      spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)', // Subtle tactile rebound (buttons only)
    },
    hover: {
      cardTranslateY: '-2px',
      buttonTranslateY: '-1px',
      pressTranslateY: '1px',
    }
  },

  // Visual Depth & Elevation Architecture
  depth: {
    level0: {
      name: 'Page Background',
      bgLight: '#F5F7FA',
      bgDark: '#0B1020',
      border: 'transparent',
      shadow: 'none'
    },
    level1: {
      name: 'Standard Card Surface',
      bgLight: '#FFFFFF',
      bgDark: '#111A2E',
      borderLight: '#DCE3EC',
      borderDark: '#29364D',
      shadow: '0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.04)'
    },
    level2: {
      name: 'Elevated Card / Dropdown',
      bgLight: '#F8FAFC',
      bgDark: '#162136',
      borderLight: '#DCE3EC',
      borderDark: '#29364D',
      shadow: '0 4px 6px -1px rgba(15, 23, 42, 0.07), 0 2px 4px -2px rgba(15, 23, 42, 0.05)'
    },
    level3: {
      name: 'Modal / Drawer Dialog',
      bgLight: '#FFFFFF',
      bgDark: '#1B2940',
      borderLight: '#DCE3EC',
      borderDark: '#29364D',
      shadow: '0 20px 25px -5px rgba(15, 23, 42, 0.12), 0 8px 10px -6px rgba(15, 23, 42, 0.1)'
    },
    level4: {
      name: 'Critical Alert Overlay',
      bgLight: '#FFFFFF',
      bgDark: '#111A2E',
      borderLight: '#B91C1C',
      borderDark: '#FDA4AF',
      shadow: '0 25px 50px -12px rgba(185, 28, 28, 0.25)'
    }
  },

  // Grid Layout Breakpoint Rules
  grid: {
    pageMaxWidth: '1600px',
    pagePadding: 'px-4 sm:px-6 lg:px-8',
    sectionGap: 'space-y-6',
    cardGap: 'gap-4 sm:gap-5 lg:gap-6',
    // 12-column desktop breakdowns
    cols12: 'grid grid-cols-12 gap-4 sm:gap-5 lg:gap-6 items-stretch',
    cols4: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6 items-stretch',
    cols3: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6 items-stretch',
    cols2: 'grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 lg:gap-6 items-stretch',
  }
} as const;

export default DESIGN_TOKENS;
