# SKANDA ENTERPRISE GRC PLATFORM
## PUBLIC LANDING PAGE TRANSFORMATION (STAGE 1)
### FORMAL DESIGN DECISION LOG

**Document Identifier:** `SKANDA-S1-DOC-003`  
**Execution Reference:** `SKANDA-LPT-STAGE-1`  
**Parent Directive:** `SKANDA – STAGE 1 DIRECTIVE (v2)` Section 4 & Section 12  
**Operating Mode:** `MODE C – Controlled Implementation`  
**Security Classification:** Design Architecture & Brand Governance  
**Human Approver Field:** `PENDING – AWAITING OWNER AND DESIGN REVIEW`

---

## 1. DESIGN PHILOSOPHY & VISUAL LANGUAGE

In strict adherence to Section 4.2 of the Directive:
- **Tone:** Sovereign enterprise governance, technical precision, operational transparency.
- **Palette:** Deep navy backgrounds (`slate-950` `#020617`, `slate-900` `#0f172a`), refined neutral surfaces, electric-blue (`cyan-600` `#0891b2`) and cyan (`cyan-400` `#22d3ee`) interactive accents, muted border contrasts (`slate-800` `#1e293b`).
- **Restraint:** Completely eliminated gratuitous animations, neon glows, floating cards, artificial 3D geometries, decorative metric tickers, and fabricated customer testimonials or logos.

---

## 2. KEY DESIGN DECISIONS & ALTERNATIVE TRADEOFFS

### Decision D1: Illustrative Product Preview vs. Authenticated Screen Embed
- **Choice:** Implemented `ProductPreviewFrame.tsx` as a pure static SVG/markup frame with non-numeric indicators ("Operating", "Verified", "Guarded").
- **Alternative Evaluated:** Reusing live authenticated dashboard components or charting modules.
- **Why Rejected:** Reusing authenticated components would couple the public landing bundle to internal database models, state contexts, and chart engines (`jspdf`, `html2canvas`), bloating initial page weight and potentially exposing internal data structures.
- **Evidence:** Zero network requests triggered on landing load; zero internal state leakage.

### Decision D2: Font Consolidation to Local `@fontsource/*` Packages
- **Choice:** Standardized typography entirely around local `@fontsource/inter`, `@fontsource/ibm-plex-mono`, and `@fontsource/josefin-sans`.
- **Alternative Evaluated:** Maintaining Google Fonts CDN `<link>` tags with `crossorigin`.
- **Why Rejected:** External CDN links leak client IP addresses to third-party providers, violating enterprise zero-trust sovereign deployment standards.
- **Evidence:** Browser CDP network capture proved 0 third-party network requests on initial page load.

### Decision D3: Token Minimum Font Size Enforcement (>= 12px)
- **Choice:** Replaced all arbitrary sub-12px utility classes (`text-[11px]`, `text-[10px]`, `text-[9px]`) with standard design token `text-xs` (12px).
- **Alternative Evaluated:** Retaining 10px micro-labels for dense data tags.
- **Why Rejected:** Violates project design token rule in `tests/ui/tokens.test.ts` ("no component uses an arbitrary font size below 12px") and impairs accessibility on mobile viewports.
- **Evidence:** `tests/ui/tokens.test.ts` passed 100% after standardization.

### Decision D4: Native Accessible Modal for Framework Disclosures
- **Choice:** Engineered `FrameworkDisclosureModal.tsx` using a native overlay dialog with keyboard focus trapping, Escape key listener, and focus restoration to the trigger button.
- **Alternative Evaluated:** Installing third-party modal libraries (e.g., Headless UI, Radix UI).
- **Why Rejected:** Adding dependencies violates Section 2.4 and Section 6.7 of Directive v2 ("no new dependency").
- **Evidence:** Modal tested across keyboard and touch events; zero new packages added to `package.json`.

### Decision D5: Controlled Unavailable States for Unbuilt Destinations
- **Choice:** Rendered unbuilt links (Resources, Company, Privacy Policy, Terms, Documentation, Status, Support) as non-interactive elements with a visible `"Not yet available"` badge and explanatory dialogue.
- **Alternative Evaluated:** Hiding the links entirely or pointing to fake `#` anchor links.
- **Why Rejected:** Fake anchor links violate truthfulness standards by appearing functional when they are not. Completely hiding them would leave gaps in expected enterprise landing page navigation structure.
- **Evidence:** Clear visual badges prevent user frustration and establish honest transparency.
