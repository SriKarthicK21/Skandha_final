// ============================================================================
// SKANDA AI GUARDIAN — CONTENT SCRIPT SENSOR & DOM INTERCEPTOR
// Path: extension/entrypoints/content.ts
//
// In accordance with WS-1, WS-2, WS-3, WS-6, WS-7:
// 1. Matches scoped strictly to registered GenAI platforms from PLATFORM_REGISTRY.
// 2. Unregistered origins exit immediately with zero listeners attached.
// 3. Capture-phase DOM listeners for paste, submit, keyboard Enter, and button clicks.
// 4. Closed Shadow DOM notification host replaces direct DOM injection.
// 5. Zero innerHTML / outerHTML / insertAdjacentHTML anywhere.
// 6. Strict Enforcement Contract: Decision paired with verifiable Outcome.
// 7. Zero raw prompt content sent over messages or logged.
// ============================================================================

import { identifyPlatform, getBaselineHostPatterns } from '../lib/registry/platforms';
import { getAdapterForPlatform } from '../lib/adapters';
import { scanText, scoreFindings, redactText } from '../lib/detectors';
import { inspectFile } from '../lib/documents';
import { NoticeHost } from '../lib/ui/noticeHost';
import { computeContentFingerprint, type ClassBDecisionPayload } from '../lib/privacy/dataClasses';
import type { Finding, Decision } from '../lib/types';
import type { EnforcementOutcome } from '../lib/adapters/types';
import { SafeLogger } from '../lib/utils/logger';

const logger = new SafeLogger('ContentScript');
const noticeHost = NoticeHost.getInstance();

export default defineContentScript({
  matches: getBaselineHostPatterns(),
  runAt: 'document_start',
  async main() {
    const platform = identifyPlatform(location.href);
    if (!platform) {
      // Unregistered origin: fail closed and do not attach any interceptors
      return;
    }

    const platformId = platform.id;
    const adapter = getAdapterForPlatform(platformId);
    const destinationName = platform.displayName;
    const bypassForms = new WeakSet<HTMLFormElement>();
    const bypassButtons = new WeakSet<HTMLElement>();
    let isEvaluating = false;

    logger.info(`Initialized sensor on registered platform: ${destinationName} (${platform.id})`);

    /**
     * Local Policy Decision Engine.
     */
    function evaluateLocalPolicy(
      findings: readonly Finding[],
      uninspectableCount: number
    ): { decision: Decision; score: number; reasons: string[] } {
      const score = scoreFindings(findings as Finding[]);
      const categories = new Set(findings.map(f => f.category));

      if ([...categories].some(c => ['private_key', 'api_key', 'credential', 'payment_card'].includes(c))) {
        return {
          decision: 'block',
          score: Math.max(90, score),
          reasons: ['Critical authentication credentials or payment card data detected']
        };
      }

      if (uninspectableCount > 0) {
        return {
          decision: 'block',
          score: Math.max(80, score),
          reasons: ['One or more file attachments could not be safely inspected']
        };
      }

      if ([...categories].some(c => ['aadhaar', 'pan', 'internal_confidential', 'bank_account'].includes(c)) || score >= 55) {
        return {
          decision: 'approval',
          score: Math.max(65, score),
          reasons: ['Regulated PII, banking, or organizational confidential data detected']
        };
      }

      if (findings.length > 0) {
        return {
          decision: 'warn',
          score,
          reasons: ['Potentially sensitive information detected in prompt']
        };
      }

      return {
        decision: 'allow',
        score: 0,
        reasons: ['No policy violations detected']
      };
    }

    /**
     * Asynchronously dispatches Class B decision metadata to background outbox.
     * ZERO raw prompt text is included.
     */
    async function logDecisionTelemetry(
      decision: Decision,
      outcome: EnforcementOutcome,
      findings: readonly Finding[],
      score: number,
      rawPromptText: string
    ): Promise<void> {
      try {
        const fingerprint = await computeContentFingerprint(rawPromptText);
        const coarseTime = new Date().toISOString().slice(0, 16) + ':00.000Z'; // Minute granularity

        const payload: ClassBDecisionPayload = {
          eventId: crypto.randomUUID(),
          platformId,
          decision: decision.toUpperCase() as any,
          outcome,
          findingCategories: [...new Set(findings.map(f => f.category))],
          totalFindingCount: findings.reduce((sum, f) => sum + f.count, 0),
          maxRiskScore: score,
          contentFingerprintSha256: fingerprint,
          characterCount: rawPromptText.length,
          timestampCoarse: coarseTime,
          policyVersion: '1.0.0'
        };

        await chrome.runtime.sendMessage({
          type: 'AIG_LOG_DECISION',
          payload
        });
      } catch (err) {
        logger.error('Failed to dispatch decision telemetry', 'TEL_DISPATCH_FAIL', err);
      }
    }

    /**
     * Central Enforcement Pipeline.
     */
    async function handleEnforcement(
      promptText: string,
      files: File[],
      operation: 'submit' | 'paste',
      cancelInteraction: () => void,
      resumeInteraction?: () => void
    ): Promise<void> {
      if (isEvaluating) return;
      isEvaluating = true;

      try {
        // 1. Text scanning
        const findings: Finding[] = scanText(promptText);

        // 2. File metadata & text scanning
        let uninspectable = 0;
        for (const file of files) {
          const res = await inspectFile(file);
          findings.push(...res.findings);
          if (!res.inspectable) {
            uninspectable++;
          }
        }

        // 3. Decision
        const evaluation = evaluateLocalPolicy(findings, uninspectable);
        const { decision, score, reasons } = evaluation;

        // 4. Actuate Enforcement Contract
        if (decision === 'allow') {
          await logDecisionTelemetry('allow', 'NO_ACTION_REQUIRED', findings, score, promptText);
          resumeInteraction?.();
          return;
        }

        // For non-allow decisions, cancel triggering interaction
        cancelInteraction();

        if (decision === 'warn') {
          await logDecisionTelemetry('warn', 'INTERACTION_CANCELLED', findings, score, promptText);
          noticeHost.show({
            state: 'WARN',
            title: 'Review Recommended',
            platformDisplayName: destinationName,
            message: `${reasons.join('; ')}. Ensure transmission complies with organizational data handling policies.`,
            actions: [
              {
                label: 'Proceed Anyway',
                isPrimary: true,
                run: () => {
                  resumeInteraction?.();
                }
              },
              {
                label: 'Cancel Submission',
                run: () => {}
              }
            ],
            autoDismissMs: 10000
          });
          return;
        }

        if (decision === 'redact') {
          const masked = redactText(promptText);
          await logDecisionTelemetry('redact', 'INTERACTION_CANCELLED', findings, score, promptText);

          noticeHost.show({
            state: 'RESTRICTED',
            title: 'Redaction Available',
            platformDisplayName: destinationName,
            message: 'Sensitive patterns were identified. You may replace the field with sanitized text before resubmitting.',
            actions: [
              {
                label: 'Apply Redacted Text',
                isPrimary: true,
                run: () => {
                  const input = (adapter?.locatePromptInput() || document.querySelector('textarea, [contenteditable="true"]')) as HTMLElement | null;
                  if (input && adapter?.writeBackText(input, masked)) {
                    void logDecisionTelemetry('redact', 'APPLIED', findings, score, promptText);
                  }
                }
              },
              {
                label: 'Discard',
                run: () => {}
              }
            ]
          });
          return;
        }

        // BLOCK & APPROVAL Decisions
        await logDecisionTelemetry(decision, 'INTERACTION_CANCELLED', findings, score, promptText);

        noticeHost.show({
          state: 'BLOCKED',
          title: decision === 'approval' ? 'Compliance Review Required' : 'Data Transmission Blocked',
          platformDisplayName: destinationName,
          message: `${reasons.join('; ')}. Submission interaction was prevented by Skanda AI Guardian.`
        });

      } finally {
        isEvaluating = false;
      }
    }

    // ========================================================================
    // CAPTURE-PHASE EVENT LISTENERS
    // ========================================================================

    // 1. Capture-Phase: Clipboard Paste Listener
    document.addEventListener('paste', (event: ClipboardEvent) => {
      // Ignore untrusted synthetic events
      if (!event.isTrusted) return;

      const clipboardText = event.clipboardData?.getData('text/plain') ?? '';
      if (!clipboardText) return;

      const findings = scanText(clipboardText);
      const evalResult = evaluateLocalPolicy(findings, 0);

      if (evalResult.decision === 'block' || evalResult.decision === 'approval') {
        event.preventDefault();
        event.stopImmediatePropagation();

        void logDecisionTelemetry(evalResult.decision, 'INTERACTION_CANCELLED', findings, evalResult.score, clipboardText);

        noticeHost.show({
          state: 'BLOCKED',
          title: 'Sensitive Paste Blocked',
          platformDisplayName: destinationName,
          message: `Pasting of ${evalResult.reasons.join('; ')} was blocked before entering ${destinationName}.`
        });
      }
    }, true);

    // 2. Capture-Phase: Form Submit Listener
    document.addEventListener('submit', (event: SubmitEvent) => {
      if (!event.isTrusted) return;

      const form = event.target as HTMLFormElement;
      if (!(form instanceof HTMLFormElement)) return;
      if (bypassForms.has(form)) {
        bypassForms.delete(form);
        return;
      }

      const input = adapter?.locatePromptInput(form) || form.querySelector<HTMLElement>('textarea, [contenteditable="true"]');
      const text = input ? (adapter?.extractPromptText(input) ?? '') : '';
      const fileInputs = form.querySelectorAll<HTMLInputElement>('input[type="file"]');
      const files = Array.from(fileInputs).flatMap(i => Array.from(i.files ?? []));

      if (!text.trim() && files.length === 0) return;

      event.preventDefault();
      event.stopImmediatePropagation();

      void handleEnforcement(
        text,
        files,
        'submit',
        () => {}, // Already cancelled via preventDefault
        () => {
          bypassForms.add(form);
          form.requestSubmit(event.submitter as HTMLElement | null ?? undefined);
        }
      );
    }, true);

    // 3. Capture-Phase: Keyboard Enter Listener
    document.addEventListener('keydown', (event: KeyboardEvent) => {
      if (!event.isTrusted || event.key !== 'Enter' || event.shiftKey || event.isComposing) return;

      const target = event.target as HTMLElement;
      if (!target.matches('textarea, [contenteditable="true"], [role="textbox"]')) return;

      const form = target.closest('form');
      if (form) {
        // Will be intercepted by form submit listener
        return;
      }

      // Standalone prompt editors without enclosing form (e.g. dynamic SPAs)
      const text = adapter?.extractPromptText(target) ?? target.innerText ?? '';
      if (!text.trim()) return;

      event.preventDefault();
      event.stopImmediatePropagation();

      void handleEnforcement(
        text,
        [],
        'submit',
        () => {},
        () => {
          // If allowed, dispatch untrusted enter keydown to resume native submission
          target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }));
        }
      );
    }, true);

    // 4. Capture-Phase: Button Click Listener
    document.addEventListener('click', (event: MouseEvent) => {
      if (!event.isTrusted) return;

      const target = event.target as HTMLElement;
      const button = target.closest('button, [role="button"]') as HTMLElement | null;
      if (!button || bypassButtons.has(button)) {
        if (button) bypassButtons.delete(button);
        return;
      }

      const submitBtn = adapter?.locateSubmitButton() || button;
      const isSubmitTarget = submitBtn === button || button.matches('[data-testid*="send"], [aria-label*="Send"], [aria-label*="Submit"]');
      if (!isSubmitTarget) return;

      // Avoid double interception if button is inside a native form
      if (button.closest('form')) return;

      const input = adapter?.locatePromptInput() || document.querySelector<HTMLElement>('textarea, [contenteditable="true"]');
      const text = input ? (adapter?.extractPromptText(input) ?? '') : '';
      if (!text.trim()) return;

      event.preventDefault();
      event.stopImmediatePropagation();

      void handleEnforcement(
        text,
        [],
        'submit',
        () => {},
        () => {
          bypassButtons.add(button);
          button.click();
        }
      );
    }, true);
  }
});
