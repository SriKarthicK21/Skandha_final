// ============================================================================
// SKANDA AI GUARDIAN — CLAUDE ADAPTER
// Path: extension/lib/adapters/claude.ts
// ============================================================================

import type { PlatformAdapter, AdapterHealthCheck } from './types';

export class ClaudeAdapter implements PlatformAdapter {
  readonly platformId = 'claude';
  readonly displayName = 'Claude';

  locatePromptInput(root: Document | Element = document): HTMLElement | null {
    return (
      root.querySelector<HTMLElement>('div.ProseMirror[contenteditable="true"]') ||
      root.querySelector<HTMLElement>('div[contenteditable="true"][aria-label*="Claude"]') ||
      root.querySelector<HTMLElement>('div[contenteditable="true"]') ||
      root.querySelector<HTMLElement>('textarea')
    );
  }

  locateSubmitButton(root: Document | Element = document): HTMLElement | null {
    return (
      root.querySelector<HTMLElement>('button[aria-label="Send Message"]') ||
      root.querySelector<HTMLElement>('button[aria-label="Send message"]') ||
      root.querySelector<HTMLElement>('button:has(svg path[d*="M1.946"])')
    );
  }

  extractPromptText(input: HTMLElement): string {
    if (typeof HTMLTextAreaElement !== 'undefined' && (input instanceof HTMLTextAreaElement || input instanceof HTMLInputElement)) {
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
      // Claude ProseMirror rich editor writeback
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
      reason: healthy ? undefined : 'Claude ProseMirror prompt editor not found',
      diagnosticCode: healthy ? undefined : 'ADAPTER_CLAUDE_SELECTOR_UNRESOLVED'
    };
  }
}
