/**
 * Global Keyboard Shortcut Manager for SKANDA Enterprise GRC Platform
 * Complies with WCAG 2.2 AA SC 2.1.1 (Keyboard) and SC 2.1.4 (Character Key Shortcuts).
 * 
 * Provides:
 * 1. registerGlobalShortcut / registerGlobalShortcuts: typed helper functions
 * 2. Automatic prevention of accidental triggers in text inputs/contentEditable
 * 3. Cross-platform Mac (⌘) vs Windows/Linux (Ctrl) normalization
 * 4. Reactive shortcut registry for the Keyboard Shortcuts Dialog
 */

export type ShortcutCategory =
  | 'General & Navigation'
  | 'Search & Command'
  | 'AI Copilot'
  | 'Theme & Accessibility'
  | 'Audit & Actions';

export interface ShortcutDefinition {
  /** Unique key identifier */
  id: string;
  /**
   * Array of key specifications.
   * Supports: 'mod' (Cmd on Mac, Ctrl on PC), 'ctrl', 'meta', 'alt', 'shift',
   * and single keys like 'k', 'j', 's', '/', '?', 'escape', 'enter', 'space', etc.
   */
  keys: string[];
  /** Display label for UI badge display, e.g. '⌘K / Ctrl+K' */
  formattedKeys: string;
  /** Readable key combo elements for <kbd> rendering */
  keyBadges: string[];
  /** Action description */
  description: string;
  /** Category grouping for the Shortcuts modal */
  category: ShortcutCategory;
  /** Action handler */
  action: (e: KeyboardEvent) => void;
  /** If true, fires even when cursor is in an input or textarea (default: false) */
  allowInInputs?: boolean;
  /** Automatically call e.preventDefault() (default: true) */
  preventDefault?: boolean;
  /** Enable or disable without unregistering */
  enabled?: boolean;
}

// Registry State
const registeredShortcuts = new Map<string, ShortcutDefinition>();
const subscribers = new Set<(shortcuts: ShortcutDefinition[]) => void>();

function notifySubscribers() {
  const list = Array.from(registeredShortcuts.values());
  subscribers.forEach((sub) => {
    try {
      sub(list);
    } catch {
      // ignore subscriber errors
    }
  });
}

/**
 * Returns true if running on macOS or iOS
 */
export function isApplePlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Mac|iPod|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
}

/**
 * Checks if target element is an interactive text input
 */
export function isEditableElement(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toUpperCase();
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable ||
    target.getAttribute('role') === 'textbox'
  );
}

/**
 * Evaluates whether an incoming KeyboardEvent satisfies shortcut keys specification
 */
export function matchesShortcut(event: KeyboardEvent, keys: string[]): boolean {
  const isMac = isApplePlatform();
  const lowerKeys = keys.map((k) => k.toLowerCase());

  const requiresMod = lowerKeys.includes('mod');
  const requiresCtrl = lowerKeys.includes('ctrl') || (requiresMod && !isMac);
  const requiresMeta = lowerKeys.includes('meta') || lowerKeys.includes('cmd') || (requiresMod && isMac);
  const requiresAlt = lowerKeys.includes('alt') || lowerKeys.includes('opt');
  const requiresShift = lowerKeys.includes('shift');

  // Verify Modifiers
  if (requiresCtrl && !event.ctrlKey) return false;
  if (!requiresCtrl && event.ctrlKey && !requiresMod) return false;

  if (requiresMeta && !event.metaKey) return false;
  if (!requiresMeta && event.metaKey && !requiresMod) return false;

  if (requiresAlt && !event.altKey) return false;
  if (!requiresAlt && event.altKey) return false;

  if (requiresShift && !event.shiftKey) return false;
  // Note: if user presses '?' on US keyboards, shiftKey is naturally true for '?'
  // So we only enforce !event.shiftKey if the main key isn't already a shifted character.

  // Extract non-modifier key tokens
  const nonModifierKeys = lowerKeys.filter(
    (k) => !['mod', 'ctrl', 'meta', 'cmd', 'alt', 'opt', 'shift'].includes(k)
  );

  if (nonModifierKeys.length === 0) {
    return false;
  }

  const primaryTargetKey = nonModifierKeys[0];
  const eventKey = (event.key || '').toLowerCase();
  const eventCode = (event.code || '').toLowerCase();

  // Special match mappings
  if (primaryTargetKey === '?' && (event.key === '?' || (event.shiftKey && event.key === '/'))) {
    return true;
  }
  if (primaryTargetKey === '/' && event.key === '/') {
    return true;
  }
  if (primaryTargetKey === 'escape' && (eventKey === 'escape' || eventCode === 'escape')) {
    return true;
  }
  if (primaryTargetKey === 'enter' && (eventKey === 'enter' || eventCode === 'enter')) {
    return true;
  }
  if (primaryTargetKey === 'space' && (eventKey === ' ' || eventCode === 'space')) {
    return true;
  }

  // General letter or number match
  return (
    eventKey === primaryTargetKey ||
    eventCode === `key${primaryTargetKey}` ||
    eventCode === `digit${primaryTargetKey}`
  );
}

/**
 * Master Global Keydown Listener
 */
let isListenerActive = false;

function handleGlobalKeyDown(event: KeyboardEvent) {
  const isInput = isEditableElement(event.target);

  for (const shortcut of registeredShortcuts.values()) {
    if (shortcut.enabled === false) continue;
    if (isInput && !shortcut.allowInInputs) continue;

    if (matchesShortcut(event, shortcut.keys)) {
      if (shortcut.preventDefault !== false) {
        event.preventDefault();
        event.stopPropagation();
      }
      shortcut.action(event);
      return;
    }
  }
}

function ensureListener() {
  if (typeof window === 'undefined' || isListenerActive) return;
  window.addEventListener('keydown', handleGlobalKeyDown, { capture: true });
  isListenerActive = true;
}

function teardownListenerIfEmpty() {
  if (registeredShortcuts.size === 0 && isListenerActive && typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleGlobalKeyDown, { capture: true });
    isListenerActive = false;
  }
}

/**
 * Register a single global keyboard shortcut.
 * Returns an unregister cleanup function.
 * 
 * Example:
 * ```ts
 * const unregister = registerGlobalShortcut({
 *   id: 'open-palette',
 *   keys: ['mod', 'k'],
 *   formattedKeys: '⌘K / Ctrl+K',
 *   keyBadges: ['⌘/Ctrl', 'K'],
 *   description: 'Open Command Palette & Global Search',
 *   category: 'Search & Command',
 *   action: () => setOpen(true),
 * });
 * ```
 */
export function registerGlobalShortcut(shortcut: ShortcutDefinition): () => void {
  ensureListener();
  registeredShortcuts.set(shortcut.id, shortcut);
  notifySubscribers();

  return () => {
    registeredShortcuts.delete(shortcut.id);
    notifySubscribers();
    teardownListenerIfEmpty();
  };
}

/**
 * Register multiple global keyboard shortcuts at once.
 * Returns a batch unregister cleanup function.
 */
export function registerGlobalShortcuts(shortcuts: ShortcutDefinition[]): () => void {
  const unregisterFns = shortcuts.map((s) => registerGlobalShortcut(s));
  return () => {
    unregisterFns.forEach((unreg) => unreg());
  };
}

/**
 * Retrieve all currently registered shortcuts (e.g. for the Shortcuts Dialog)
 */
export function getRegisteredShortcuts(): ShortcutDefinition[] {
  return Array.from(registeredShortcuts.values());
}

/**
 * Subscribe to shortcut registry updates
 */
export function subscribeToShortcuts(callback: (shortcuts: ShortcutDefinition[]) => void): () => void {
  subscribers.add(callback);
  callback(getRegisteredShortcuts());
  return () => {
    subscribers.delete(callback);
  };
}

/**
 * Helper to open the Keyboard Shortcuts Dialog via CustomEvent
 */
export function openKeyboardShortcutsDialog(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('open-keyboard-shortcuts'));
  }
}

/**
 * Helper to close the Keyboard Shortcuts Dialog via CustomEvent
 */
export function closeKeyboardShortcutsDialog(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('close-keyboard-shortcuts'));
  }
}
