// ============================================================================
// SKANDA AI GUARDIAN — PLATFORM ADAPTERS & ENFORCEMENT CONTRACT TESTS
// Path: extension/tests/adapters.test.ts
//
// In accordance with Section 3.2.5:
// Verifies adapter locating strategies, text extraction, write-back, and
// health checks across ChatGPT, Claude, Gemini, Copilot, and Perplexity.
// ============================================================================

import test from 'node:test';
import assert from 'node:assert';
import { getAdapterForPlatform, PLATFORM_REGISTRY } from '../lib/adapters/index.js';

// Simple mock DOM environment for unit testing adapters without full browser
class MockElement {
  tagName: string;
  id: string = '';
  value: string = '';
  innerText: string = '';
  attributes: Map<string, string> = new Map();
  children: MockElement[] = [];

  constructor(tagName: string) {
    this.tagName = tagName.toUpperCase();
  }

  setAttribute(k: string, v: string) { this.attributes.set(k, v); }
  getAttribute(k: string) { return this.attributes.get(k) ?? null; }
  matches(selector: string): boolean {
    if (selector.includes('#') && selector.includes(this.id)) return true;
    if (selector.toLowerCase().includes(this.tagName.toLowerCase())) return true;
    return false;
  }
  dispatchEvent(_event: any): boolean { return true; }

  querySelector<T = any>(selector: string): T | null {
    if (selector.includes('#prompt-textarea') && this.id === 'prompt-textarea') return this as any;
    if (selector.includes('send-button') && this.getAttribute('data-testid') === 'send-button') return this as any;
    if (selector.includes('ProseMirror') && this.getAttribute('class')?.includes('ProseMirror')) return this as any;
    if (selector.includes('userInput') && this.id === 'userInput') return this as any;

    for (const child of this.children) {
      const found = child.querySelector(selector);
      if (found) return found;
    }
    return null;
  }
}

test('Adapters 1: Adapter registry resolves all baseline platforms', () => {
  const platforms = ['chatgpt', 'claude', 'gemini', 'copilot', 'perplexity'];
  for (const pid of platforms) {
    const adapter = getAdapterForPlatform(pid);
    assert.ok(adapter, `Adapter for ${pid} must be registered`);
    assert.strictEqual(adapter.platformId, pid);
  }
});

test('Adapters 2: Health check reports degraded with diagnostic code on empty DOM', () => {
  const dummyDoc: any = { querySelector: () => null };
  const adapter = getAdapterForPlatform('chatgpt')!;
  const health = adapter.checkHealth(dummyDoc);

  assert.strictEqual(health.healthy, false);
  assert.strictEqual(health.inputFound, false);
  assert.ok(health.diagnosticCode?.includes('ADAPTER_CHATGPT_SELECTOR_UNRESOLVED'));
});

test('Adapters 3: Health check reports healthy when selectors are resolved', () => {
  const mockInput: any = new MockElement('textarea');
  mockInput.id = 'prompt-textarea';

  const mockSubmit: any = new MockElement('button');
  mockSubmit.setAttribute('data-testid', 'send-button');

  const mockDoc: any = {
    querySelector: (sel: string) => {
      if (sel.includes('#prompt-textarea') || sel.includes('textarea')) return mockInput;
      if (sel.includes('send-button')) return mockSubmit;
      return null;
    }
  };

  const adapter = getAdapterForPlatform('chatgpt')!;
  const health = adapter.checkHealth(mockDoc);

  assert.strictEqual(health.healthy, true);
  assert.strictEqual(health.inputFound, true);
  assert.strictEqual(health.submitButtonFound, true);
});

test('Adapters 4: Text extraction and write-back on mock textarea', () => {
  const mockTextarea: any = {
    value: 'Original confidential text',
    dispatchEvent: () => true
  };
  // Simulate HTMLTextAreaElement prototype
  Object.setPrototypeOf(mockTextarea, {
    constructor: { name: 'HTMLTextAreaElement' }
  });

  const adapter = getAdapterForPlatform('chatgpt')!;
  const extracted = adapter.extractPromptText(mockTextarea);
  assert.strictEqual(extracted, 'Original confidential text');

  const success = adapter.writeBackText(mockTextarea, 'Sanitized text');
  assert.strictEqual(success, true);
  assert.strictEqual(mockTextarea.value, 'Sanitized text');
});
