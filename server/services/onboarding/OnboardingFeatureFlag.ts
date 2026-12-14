// ============================================================================
// SKANDA TENANT ONBOARDING: FEATURE FLAG (ONB-2 / DEC-14)
// Path: server/services/onboarding/OnboardingFeatureFlag.ts
//
// Controls activation of Onboarding v2 domain services and workflows.
// Safe Default: FALSE (legacy in-memory onboarding remains default).
// Can be activated via SKANDA_ONBOARDING_V2=true environment variable
// or controlled in unit/integration tests.
// ============================================================================

export class OnboardingFeatureFlag {
  private static overrideValue: boolean | null = null;

  /**
   * Returns whether Onboarding v2 is enabled.
   * Default is false unless explicitly enabled via environment or test override.
   */
  public static isEnabled(): boolean {
    if (this.overrideValue !== null) {
      return this.overrideValue;
    }
    const envVal = process.env.SKANDA_ONBOARDING_V2;
    return envVal === 'true' || envVal === '1';
  }

  /**
   * For testing purposes only: override the feature flag value.
   */
  public static setOverride(enabled: boolean | null): void {
    this.overrideValue = enabled;
  }

  /**
   * Resets the override to evaluate from environment.
   */
  public static reset(): void {
    this.overrideValue = null;
  }
}
