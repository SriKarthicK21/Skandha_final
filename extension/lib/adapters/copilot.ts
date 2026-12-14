// ============================================================================
// SKANDA AI GUARDIAN — MICROSOFT COPILOT ADAPTER
// Path: extension/lib/adapters/copilot.ts
//
// In accordance with Provisional Decision DEC-EXT-11:
// Scoped to Microsoft Copilot consumer web chat (copilot.microsoft.com).
// Unreachable surfaces: M365 Copilot Office apps, Edge sidebar.
// ============================================================================

import type { PlatformAdapter, AdapterHealthCheck } from './types';

export class CopilotAdapter implements PlatformAdapter {
  readonly platformId = 'copilot';
  readonly displayName = 'Microsoft Copilot';

  locatePromptInput(root: Document | Element = document): HTMLElement | null {
    return (
      root.querySelector<HTMLElement>('textarea#userInput') ||
      root.querySelector<HTMLElement>('textarea[placeholder*="Ask me"]') ||
      root.querySelector<HTMLElement>('div[contenteditable="true"][aria-label*="Copilot"]') ||
      root.querySelector<HTMLElement>('textarea')
    );
  }

  locateSubmitButton(root: Document | Element = document): HTMLElement | null {
    return (
      root.querySelector<HTMLElement>('button[aria-label="Submit"]') ||
      root.querySelector<HTMLElement>('button[data-testid="submit-button"]') ||
      root.querySelector<HTMLElement>('button:has(svg.submit-icon)')
    );
  }

  extractPromptText(input: HTMLElement): string {
    if (typeof HTMLTextAreaElement !== 'undefined' && input instanceof HTMLTextAreaElement) {
      return input.value;
    }
    if ('value' in input && typeof (input as any).value === 'string') {
      return (input as any).value;
    }
    return input.innerText || input.textContent || '';
  }

  writeBackText(input: HTMLElement, text: string): boolean {
    try {
      if (typeof HTMLTextAreaElement !== 'undefined' && input instanceof HTMLTextAreaElement) {
        input.value = text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        return input.value === text;
      }
      if ('value' in input) {
        (input as any).value = text;
        return (input as any).value === text;
      }
      input.innerText = text;
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
      return (input.innerText || input.textContent || '').trim() === text.trim();
    } catch {
      return false;
    }
  }

  checkHealth(root: Document | Element = document): AdapterHealthCheck {
    const input = this.locatePromptInput(root);
    const submit = this.locateSubmitButton(root);
    const healthy = Boolean(input);
    return {
      healthy,
      inputFound: Boolean(input),
      submitButtonFound: Boolean(submit),
      reason: healthy ? undefined : 'Microsoft Copilot input element not found',
      diagnosticCode: healthy ? undefined : 'ADAPTER_COPILOT_SELECTOR_UNRESOLVED'
    };
  }
}
