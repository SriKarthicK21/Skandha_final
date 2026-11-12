import { useEffect } from 'react';
import {
  ShortcutDefinition,
  registerGlobalShortcut,
  registerGlobalShortcuts
} from '../utils/keyboardShortcuts';

/**
 * Hook to register a single global keyboard shortcut that cleanly unregisters on unmount.
 */
export function useGlobalShortcut(shortcut: ShortcutDefinition, deps: React.DependencyList = []) {
  useEffect(() => {
    const unregister = registerGlobalShortcut(shortcut);
    return unregister;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * Hook to register an array of global keyboard shortcuts that cleanly unregister on unmount.
 */
export function useGlobalShortcuts(shortcuts: ShortcutDefinition[], deps: React.DependencyList = []) {
  useEffect(() => {
    const unregister = registerGlobalShortcuts(shortcuts);
    return unregister;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
