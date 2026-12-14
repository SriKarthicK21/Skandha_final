# SKANDA Executive Intelligence Platform – Design System Specification
**Document ID:** `DOC-DES-EIP-003`  
**Classification:** Enterprise Design System & UI Specification  
**Date:** November 17, 2026  
**Status:** Approved Standard  

---

## 1. Design System Philosophy

The **Skanda Executive Intelligence Design System** is formulated specifically for enterprise governance, risk, compliance, and cybersecurity leadership. Unlike consumer analytics dashboards that prioritize decorative animations, playful iconography, and vibrant gradients, Skanda adheres to the visual discipline of **financial-grade intelligence platforms**:

- **Data-First Precision:** Visual density is optimized to present maximum signal with zero decorative noise.
- **Sovereign Dark Identity:** High contrast dark-mode surfaces engineered for prolonged operational command center monitoring and executive boardroom presentations.
- **Semantic Color Restraint:** Color is never used decoratively; it is strictly reserved to communicate severity, operational state, and regulatory variance.
- **Deterministic Typography:** Dual-font hierarchy pairing a refined geometric sans-serif for human narrative with an ultra-legible monospace font for mathematical figures and cryptographic hashes.

---

## 2. Color Palette & Token System

### 2.1 Core Surfaces & Structural Tokens
| Token Name | Hex Code | Tailwind / CSS Variable | Description & Intended Usage |
|---|---|---|---|
| **Background** | `#0B1220` | `bg-[#0B1220]` | Canvas base background for the entire intelligence workspace |
| **Primary Surface** | `#111B2B` | `bg-[#111B2B]` | Primary card container, table background, chart cards |
| **Secondary Surface** | `#162235` | `bg-[#162235]` | Nested cards, table headers, toolbar containers |
| **Elevated Surface** | `#1B2940` | `bg-[#1B2940]` | Dropdowns, tooltips, active tab highlights, hover states |
| **Subtle Surface** | `#0E1627` | `bg-[#0E1627]` | Inner chart drawing canvas, recessed matrix cells |
| **Border Default** | `#263449` | `border-[#263449]` | Structural borders between cards and table cells |
| **Border Subtle** | `#1B2639` | `border-[#1B2639]` | Internal dividing lines and chart grid lines |
| **Border Active** | `#3B82F6` | `border-blue-500` | Focus outlines, selected tab indicator |

### 2.2 Typography & Content Tokens
| Token Name | Hex Code | Tailwind Equivalent | Description |
|---|---|---|---|
| **Primary Text** | `#E8EDF5` | `text-[#E8EDF5]` | High-contrast headings, main metric values, active labels |
| **Secondary Text** | `#94A3B8` | `text-slate-400` | Subtitles, chart axis ticks, table column headers |
| **Muted Text** | `#64748B` | `text-slate-500` | Footnotes, baseline descriptions, inactive metadata |
| **Primary Accent** | `#4C8DFF` | `text-[#4C8DFF]` | Interactive links, brand focus indicators, neutral trend lines |

### 2.3 Semantic Status & Severity Tokens
Colors must only be rendered when the underlying telemetry requires state indication.

| Semantic State | Hex Code | Contrast on Surface | Border / Fill Tint | Usage Examples |
|---|---|---|---|---|
| **Success / Optimal** | `#20B486` | 7.4:1 (Passes AAA) | `rgba(32, 180, 134, 0.15)` | Compliance $\ge 90\%$, residual risk within appetite, zero SLA breaches |
| **Warning / Elevated**| `#D9A441` | 6.8:1 (Passes AAA) | `rgba(217, 164, 65, 0.15)` | Moderate residual risk, minor nonconformity, 14-day SLA deadline |
| **Critical / Breach** | `#D65B65` | 5.9:1 (Passes AA)  | `rgba(214, 91, 101, 0.15)` | Critical risk score ($17-25$), major nonconformity, overdue CAPA |
| **Informational**     | `#38BDF8` | 8.1:1 (Passes AAA) | `rgba(56, 189, 248, 0.15)` | Inherent risk trajectory, technical metadata, SoA scoping |

> [!IMPORTANT]
> **Prohibited Anti-Patterns:**
> - Neon gradients (e.g. `bg-gradient-to-r from-pink-500 to-indigo-500`)
> - Semicircular rainbow radial gauges
> - Fluorescent drop shadows (`drop-shadow-[0_0_15px_rgba(...)]`)
> - Exposing internal libraries in badges (`RECHARTS 3.10`)

---

## 3. Typography Scale & Font Pairing

### 3.1 Font Families
- **Primary Body & Headings:** `Inter`, `-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, `Roboto`, `sans-serif`
- **Technical & Numeric Telemetry:** `IBM Plex Mono`, `ui-monospace`, `SFMono-Regular`, `Menlo`, `monospace`

### 3.2 Hierarchical Typographic Scale
| Level | Font Size | Line Height | Weight | Tracking | Family | CSS Classes |
|---|---|---|---|---|---|---|
| **Platform Title** | 22px / 1.375rem | 1.25 | Bold (700) | -0.025em | Sans | `text-xl font-bold tracking-tight text-[#E8EDF5]` |
| **Section Title**  | 14px / 0.875rem | 1.3 | SemiBold (600) | -0.01em | Sans | `text-sm font-semibold tracking-normal text-[#E8EDF5]` |
| **KPI Big Value**   | 32px / 2.0rem   | 1.1 | Bold (700) | -0.03em | Mono | `text-2xl sm:text-3xl font-bold font-mono tracking-tight text-[#E8EDF5]` |
| **Table Header**   | 11px / 0.6875rem| 1.2 | Medium (500) | +0.05em | Sans | `text-xs font-medium uppercase tracking-wider text-slate-400` |
| **Card Caption**   | 12px / 0.75rem  | 1.4 | Normal (400) | Normal | Sans | `text-xs text-slate-400` |
| **Badge / Tag**    | 11px / 0.6875rem| 1.0 | SemiBold (600) | +0.02em | Mono | `text-[11px] font-semibold font-mono px-2 py-0.5 rounded` |

---

## 4. Data Visualization Guidelines

### 4.1 Recharts Standardization Rules
1. **Cartesian Grids:**
   - Stroke color must be `#1B2639` with strokeDasharray `3 3`.
   - Vertical grid lines must be disabled (`vertical={false}`) to reduce visual clutter.
2. **Axes:**
   - XAxis and YAxis tick fill: `#94A3B8` (Slate 400).
   - Tick font size: 11px.
   - Axis lines and tick marks should use stroke `#263449`.
3. **Tooltips:**
   - Standardized `CustomTooltip` container:
     - Background: `#111B2B`
     - Border: `1px solid #263449`
     - Box shadow: `0 10px 25px -5px rgba(0, 0, 0, 0.5)`
     - Text: `#E8EDF5`
     - Numeric values formatted in monospace font with explicit units (`%`, `risks`, `days`).
4. **Legends:**
   - Placed at the top or bottom with compact 11px typography.
   - Clean circular bullet indicators (radius 3px).

---

## 5. Accessibility (WCAG 2.2 Level AA Compliance)

1. **Color Independence:** No metric or status is communicated through color alone. Every badge pairs color with an explicit textual label and icon indicator (e.g. `[CheckCircle2] Within Tolerance`, `[AlertTriangle] Warning`, `[ShieldAlert] Critical`).
2. **Contrast Ratio Compliance:**
   - Primary text (`#E8EDF5`) on `#0B1220` achieves a contrast ratio of **14.2:1** (far exceeds WCAG AAA requirement of 7.0:1).
   - Secondary text (`#94A3B8`) on `#111B2B` achieves a contrast ratio of **5.8:1** (exceeds WCAG AA requirement of 4.5:1).
   - Accent text (`#4C8DFF`) on `#111B2B` achieves **6.1:1** (Passes WCAG AA).
3. **Keyboard & Assistive Technology Navigation:**
   - All interactive tab controls provide `role="tab"`, `aria-selected`, `aria-controls`, and `tabIndex={0}`.
   - Data tables provide full `<thead>`, `<tbody>`, `<th scope="col">` markup with accessible headers.
   - Charts provide screen reader summaries using hidden `sr-only` descriptive blocks.
