// ============================================================================
// SKANDA AI GUARDIAN — CHATGPT ADAPTER
// Path: extension/lib/adapters/chatgpt.ts
// ============================================================================

import type { PlatformAdapter, AdapterHealthCheck } from './types';

export class ChatGPTAdapter implements PlatformAdapter {
  readonly platformId = 'chatgpt';
  readonly displayName = 'ChatGPT';

  locatePromptInput(root: Document | Element = document): HTMLElement | null {
    return (
      root.querySelector<HTMLElement>('#prompt-textarea') ||
      root.querySelector<HTMLElement>('div[contenteditable="true"][data-placeholder*="Message"]') ||
      root.querySelector<HTMLElement>('textarea[data-id="root"]') ||
      root.querySelector<HTMLElement>('textarea')
    );
  }

  locateSubmitButton(root: Document | Element = document): HTMLElement | null {
    return (
      root.querySelector<HTMLElement>('button[data-testid="send-button"]') ||
      root.querySelector<HTMLElement>('button[aria-label="Send prompt"]') ||
      root.querySelector<HTMLElement>('button[aria-label="Send message"]')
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
      if (typeof HTMLTextAreaElement !== 'undefined' && (input instanceof HTMLTextAreaElement || input instanceof HTMLInputElement)) {
        const proto = Object.getPrototypeOf(input);
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        if (setter) {
          setter.call(input, text);
        } else {
          input.value = text;
        }
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        return input.value === text;
      }

      if ('value' in input) {
        (input as any).value = text;
        return (input as any).value === text;
      }

      // ContentEditable rich editor handling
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
      reason: healthy ? undefined : 'ChatGPT prompt input selector (#prompt-textarea) not found',
      diagnosticCode: healthy ? undefined : 'ADAPTER_CHATGPT_SELECTOR_UNRESOLVED'
    };
  }
}
