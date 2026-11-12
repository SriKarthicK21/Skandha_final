import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Keyboard,
  X,
  Search,
  Sparkles,
  Play,
  Command,
  HelpCircle,
  Laptop
} from 'lucide-react';
import {
  ShortcutDefinition,
  ShortcutCategory,
  getRegisteredShortcuts,
  subscribeToShortcuts,
  isApplePlatform
} from '../../utils/keyboardShortcuts';
import { useGRC } from '../../context/GRCContext';

export interface KeyboardShortcutsDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export const KeyboardShortcutsDialog: React.FC<KeyboardShortcutsDialogProps> = ({
  isOpen,
  onClose
}) => {
  const { theme } = useGRC();
  const isLight = theme === 'light';
  const isMac = useMemo(() => isApplePlatform(), []);

  const [shortcuts, setShortcuts] = useState<ShortcutDefinition[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Subscribe to registered shortcuts
  useEffect(() => {
    const unsubscribe = subscribeToShortcuts((list) => {
      setShortcuts(list);
    });
    return unsubscribe;
  }, []);

  // Listen to open/close events
  useEffect(() => {
    const handleCloseEvent = () => onClose();
    window.addEventListener('close-keyboard-shortcuts', handleCloseEvent);
    return () => window.removeEventListener('close-keyboard-shortcuts', handleCloseEvent);
  }, [onClose]);

  // Focus trap and escape key handling
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      setSelectedCategory('all');
      return;
    }

    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 60);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Categories list
  const categories: ShortcutCategory[] = [
    'General & Navigation',
    'Search & Command',
    'AI Copilot',
    'Theme & Accessibility',
    'Audit & Actions'
  ];

  // Filtered shortcuts
  const filteredShortcuts = useMemo(() => {
    return shortcuts.filter((s) => {
      const matchesCat = selectedCategory === 'all' || s.category === selectedCategory;
      const query = searchQuery.trim().toLowerCase();
      if (!query) return matchesCat;

      const matchesText =
        s.description.toLowerCase().includes(query) ||
        s.formattedKeys.toLowerCase().includes(query) ||
        s.category.toLowerCase().includes(query) ||
        s.keyBadges.some((k) => k.toLowerCase().includes(query));

      return matchesCat && matchesText;
    });
  }, [shortcuts, selectedCategory, searchQuery]);

  // Group by category
  const groupedShortcuts = useMemo(() => {
    const map = new Map<ShortcutCategory, ShortcutDefinition[]>();
    categories.forEach((cat) => map.set(cat, []));

    filteredShortcuts.forEach((sc) => {
      const existing = map.get(sc.category) || [];
      existing.push(sc);
      map.set(sc.category, existing);
    });

    return Array.from(map.entries()).filter(([_, items]) => items.length > 0);
  }, [filteredShortcuts]);

  if (!isOpen) return null;

  return (
    <div
      id="keyboard-shortcuts-dialog-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="keyboard-shortcuts-title"
    >
      <div
        ref={dialogRef}
        id="keyboard-shortcuts-dialog"
        data-testid="keyboard-shortcuts-dialog"
        className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[85vh] transition-all duration-200 animate-in zoom-in-95 ${
          isLight
            ? 'bg-white border-slate-200 text-slate-900 shadow-slate-900/20'
            : 'bg-[#111827] border-slate-800 text-slate-100 shadow-black/60'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between px-5 py-4 border-b ${
            isLight ? 'bg-slate-50/80 border-slate-200' : 'bg-slate-900/60 border-slate-800'
          }`}
        >
          <div className="flex items-center space-x-2.5">
            <div
              className={`p-2 rounded-xl border ${
                isLight
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-600'
                  : 'bg-indigo-950/60 border-indigo-800 text-indigo-400'
              }`}
            >
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="keyboard-shortcuts-title"
                className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2"
              >
                Keyboard Shortcuts
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                  {shortcuts.length} Hotkeys
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Navigate and execute actions instantly across the SKANDA GRC platform
              </p>
            </div>
          </div>

          <button
            id="close-keyboard-shortcuts-btn"
            type="button"
            onClick={onClose}
            className={`p-2 rounded-lg border transition cursor-pointer select-none focus:outline-none focus:ring-2 focus:ring-indigo-500/50 ${
              isLight
                ? 'text-slate-500 hover:text-slate-900 hover:bg-slate-100 border-slate-200'
                : 'text-slate-400 hover:text-white hover:bg-slate-800 border-slate-700'
            }`}
            aria-label="Close keyboard shortcuts dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Filter Toolbar */}
        <div
          className={`px-5 py-3 border-b flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 ${
            isLight ? 'bg-white border-slate-100' : 'bg-slate-900/20 border-slate-800/80'
          }`}
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by action or key (e.g., search, sidebar, theme)..."
              className={`w-full pl-9 pr-3 py-1.5 rounded-lg border text-xs transition focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                isLight
                  ? 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
                  : 'bg-slate-900/60 border-slate-700 text-slate-100 placeholder:text-slate-500'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                Clear
              </button>
            )}
          </div>

          {/* Category Tabs */}
          <div className="flex items-center space-x-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none text-xs">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer shrink-0 ${
                selectedCategory === 'all'
                  ? isLight
                    ? 'bg-indigo-600 text-white'
                    : 'bg-indigo-500 text-white'
                  : isLight
                  ? 'text-slate-600 hover:bg-slate-100'
                  : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer shrink-0 ${
                  selectedCategory === cat
                    ? isLight
                      ? 'bg-indigo-600 text-white'
                      : 'bg-indigo-500 text-white'
                    : isLight
                    ? 'text-slate-600 hover:bg-slate-100'
                    : 'text-slate-400 hover:bg-slate-800'
                }`}
              >
                {cat.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Hotkeys Content List */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {groupedShortcuts.length === 0 ? (
            <div className="py-12 text-center">
              <HelpCircle className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-60" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                No matching shortcuts found
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Try searching with different keywords or switch back to "All"
              </p>
            </div>
          ) : (
            groupedShortcuts.map(([category, items]) => (
              <div key={category} className="space-y-2">
                <div className="flex items-center justify-between pb-1 border-b border-slate-200/80 dark:border-slate-800/80">
                  <h3 className="text-[11px] font-bold font-mono tracking-wider uppercase text-slate-500 dark:text-slate-400">
                    {category}
                  </h3>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {items.length} {items.length === 1 ? 'action' : 'actions'}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {items.map((sc) => (
                    <div
                      key={sc.id}
                      className={`group flex items-center justify-between p-2.5 rounded-xl border transition ${
                        isLight
                          ? 'bg-slate-50/60 hover:bg-slate-100/80 border-slate-200/70'
                          : 'bg-slate-900/40 hover:bg-slate-800/60 border-slate-800/80'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0 pr-3">
                        <span className="text-xs font-medium text-slate-800 dark:text-slate-200 leading-snug">
                          {sc.description}
                        </span>
                      </div>

                      <div className="flex items-center space-x-2 shrink-0">
                        {/* Key badges container */}
                        <div className="flex items-center space-x-1">
                          {sc.keyBadges.map((badge, idx) => (
                            <React.Fragment key={idx}>
                              <kbd
                                className={`inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-md border text-[11px] font-mono font-semibold tracking-tight shadow-xs select-none ${
                                  isLight
                                    ? 'bg-white border-slate-300 text-slate-800 shadow-slate-200'
                                    : 'bg-slate-800 border-slate-700 text-slate-200 shadow-slate-950'
                                }`}
                              >
                                {badge === '⌘/Ctrl'
                                  ? isMac
                                    ? '⌘'
                                    : 'Ctrl'
                                  : badge === 'Alt/Option'
                                  ? isMac
                                    ? '⌥'
                                    : 'Alt'
                                  : badge}
                              </kbd>
                              {idx < sc.keyBadges.length - 1 && (
                                <span className="text-[10px] text-slate-400 font-mono">+</span>
                              )}
                            </React.Fragment>
                          ))}
                        </div>

                        {/* Direct trigger button */}
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            setTimeout(() => {
                              try {
                                sc.action(new KeyboardEvent('keydown'));
                              } catch {
                                // ignore trigger errors
                              }
                            }, 100);
                          }}
                          title={`Execute ${sc.description}`}
                          className={`opacity-0 group-hover:opacity-100 p-1 rounded-md text-[10px] font-semibold transition cursor-pointer flex items-center space-x-1 ${
                            isLight
                              ? 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700'
                              : 'bg-indigo-950/70 hover:bg-indigo-900/90 text-indigo-300'
                          }`}
                        >
                          <Play className="w-2.5 h-2.5 fill-current" />
                          <span className="hidden sm:inline">Run</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div
          className={`flex flex-col sm:flex-row items-center justify-between px-5 py-3 border-t text-xs ${
            isLight
              ? 'bg-slate-50/90 border-slate-200 text-slate-600'
              : 'bg-slate-900/80 border-slate-800 text-slate-400'
          }`}
        >
          <div className="flex items-center space-x-2 text-[11px]">
            <Laptop className="w-3.5 h-3.5 text-slate-400" />
            <span>
              Platform: <strong className="font-semibold text-slate-700 dark:text-slate-300">{isMac ? 'macOS (⌘ Command)' : 'Windows / Linux (Ctrl)'}</strong>
            </span>
          </div>

          <div className="flex items-center space-x-3 mt-2 sm:mt-0 text-[11px]">
            <span className="flex items-center space-x-1">
              <span>Press</span>
              <kbd className="px-1.5 py-0.5 rounded border text-[10px] font-mono bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700">
                ?
              </kbd>
              <span>anywhere to toggle</span>
            </span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="flex items-center space-x-1">
              <span>Press</span>
              <kbd className="px-1.5 py-0.5 rounded border text-[10px] font-mono bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700">
                Esc
              </kbd>
              <span>to dismiss</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
