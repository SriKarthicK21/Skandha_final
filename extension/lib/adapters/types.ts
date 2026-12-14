// ============================================================================
// SKANDA AI GUARDIAN — PLATFORM ADAPTER TYPES & ENFORCEMENT CONTRACT
// Path: extension/lib/adapters/types.ts
//
// In accordance with WS-2:
// All platform-specific selectors, locators, and quirks live exclusively in
// adapters. The detection core takes text and context only and has zero DOM
// selectors.
// ============================================================================

export type EnforcementDecision = 'ALLOW' | 'WARN' | 'BLOCK' | 'REDACT' | 'UNAVAILABLE';

export type EnforcementOutcome =
  | 'INTERACTION_CANCELLED'   // The triggering submit/paste event was cancelled before page code executed
  | 'APPLIED'                 // Redaction was written back and verified by re-reading the field
  | 'NOT_ENFORCEABLE_ON_PATH' // The path cannot be controlled (e.g. unobserved programmatic submit)
  | 'NO_ACTION_REQUIRED';     // Prompt allowed; normal execution

export interface EnforcementReport {
  readonly decision: EnforcementDecision;
  readonly outcome: EnforcementOutcome;
  readonly reasons: readonly string[];
  readonly riskScore: number;
  readonly platformId: string;
  readonly targetElementTag?: string;
  readonly timestamp: string;
}

export interface AdapterHealthCheck {
  readonly healthy: boolean;
  readonly inputFound: boolean;
  readonly submitButtonFound: boolean;
  readonly reason?: string;
  readonly diagnosticCode?: string;
}

export interface PlatformAdapter {
  readonly platformId: string;
  readonly displayName: string;

  /** Locates active prompt input element (textarea or contenteditable). */
  locatePromptInput(root?: Document | Element): HTMLElement | null;

  /** Locates submit/send button element. */
  locateSubmitButton(root?: Document | Element): HTMLElement | null;

  /** Extracts raw prompt text from the active input. */
  extractPromptText(input: HTMLElement): string;

  /** Writes redacted or modified text back into the editor, handling platform quirks. */
  writeBackText(input: HTMLElement, text: string): boolean;

  /** Runs health check on current DOM state. */
  checkHealth(root?: Document | Element): AdapterHealthCheck;
}
