/**
 * Demo-mode switch (Gate 3a).
 *
 * Matches the pattern already used by the onboarding demo tools
 * (OnboardingWizard.tsx:71-74): `?demo=1` or localStorage `skanda_demo_tools=true`.
 * Demo mode is a presentation switch only — it never grants permission and never
 * enables enforcement. Screens behind it show sample data and must label it.
 */
export function isDemoModeEnabled(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    return (
      new URLSearchParams(window.location.search).get('demo') === '1' ||
      localStorage.getItem('skanda_demo_tools') === 'true'
    );
  } catch {
    return false;
  }
}
