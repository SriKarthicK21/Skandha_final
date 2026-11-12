// ============================================================================
// SKANDA ENTERPRISE GRC: PREMIUM GLOBAL LANGUAGE SELECTOR
// Path: src/components/language/LanguageSelector.tsx
// ============================================================================

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Globe, Search, Check, ChevronDown, CheckCircle2 } from 'lucide-react';
import { SupportedLocale, LocaleMetadata } from '../../types/i18n';
import { SUPPORTED_LOCALES, getAllLocalesList, getLocaleMetadata } from '../../i18n/localeRegistry';
import { switchLanguage } from '../../i18n';
import { CountryFlag } from '../common/CountryFlag';

interface LanguageSelectorProps {
  theme?: 'light' | 'midnight';
  compact?: boolean;
  onLanguageChange?: (newLocale: SupportedLocale) => void;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  theme = 'midnight',
  compact = false,
  onLanguageChange
}) => {
  const { i18n, t } = useTranslation('common');
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const activeLocale = (i18n.language || 'en-IN') as SupportedLocale;
  const activeMeta = getLocaleMetadata(activeLocale);
  const isLight = theme === 'light';

  // Distinct language entries
  const allLocales = useMemo(() => getAllLocalesList(), []);

  // Filter locales by search query
  const filteredLocales = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return allLocales;
    return allLocales.filter(
      l =>
        l.nativeName.toLowerCase().includes(q) ||
        l.name.toLowerCase().includes(q) ||
        l.countryName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [allLocales, searchQuery]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Focus search input when opened
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setFocusedIndex(-1);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusedIndex(prev => (prev < filteredLocales.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedIndex(prev => (prev > 0 ? prev - 1 : filteredLocales.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (focusedIndex >= 0 && focusedIndex < filteredLocales.length) {
        handleSelectLocale(filteredLocales[focusedIndex].code);
      }
    }
  };

  const handleSelectLocale = async (localeCode: SupportedLocale) => {
    setIsOpen(false);
    if (localeCode !== activeLocale) {
      await switchLanguage(localeCode);
      if (onLanguageChange) {
        onLanguageChange(localeCode);
      }
    }
  };

  return (
    <div ref={containerRef} className="relative shrink-0" onKeyDown={handleKeyDown}>
      {/* Header Language Trigger Button */}
      <button
        id="header-language-selector-btn"
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className={`flex items-center space-x-1.5 px-2.5 py-1 h-8 rounded-lg border text-xs font-semibold transition cursor-pointer select-none focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
          isOpen
            ? isLight
              ? 'bg-indigo-50 text-indigo-700 border-indigo-300 ring-2 ring-indigo-500/20'
              : 'bg-indigo-950/80 text-indigo-300 border-indigo-700 ring-2 ring-indigo-500/20'
            : isLight
            ? 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'
            : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
        }`}
        title={`Select Display Language (Current: ${activeMeta.nativeName} • ${activeMeta.countryName})`}
        aria-label="Select Application Language"
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        <Globe className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
        <CountryFlag countryCode={activeMeta.countryCode} className="w-4 h-2.8 shrink-0" />
        <span className="font-semibold text-xs truncate max-w-[85px] sm:max-w-[110px]">
          {activeMeta.nativeName}
        </span>
        <ChevronDown
          className={`w-3 h-3 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl border shadow-2xl p-2 z-50 overflow-hidden ${
              isLight
                ? 'bg-white border-slate-200 text-slate-900 shadow-slate-900/15'
                : 'bg-slate-900 border-slate-700 text-white shadow-black/60'
            }`}
            role="menu"
            aria-orientation="vertical"
          >
            {/* Header info & Search box */}
            <div className="p-2 border-b border-slate-100 dark:border-slate-800 mb-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-slate-400">
                  Select Language • சர்வதேச மொழி
                </span>
                <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-500 font-bold">
                  {allLocales.length} Locales
                </span>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search language or country..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className={`w-full pl-8 pr-3 py-1.5 rounded-lg text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    isLight
                      ? 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                      : 'bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-500'
                  }`}
                />
              </div>
            </div>

            {/* Language list */}
            <div ref={listRef} className="max-h-64 overflow-y-auto space-y-0.5 p-1 scrollbar-thin">
              {filteredLocales.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400">
                  No matching languages found
                </div>
              ) : (
                filteredLocales.map((locale, index) => {
                  const isSelected = locale.code === activeLocale;
                  const isFocused = index === focusedIndex;

                  return (
                    <button
                      key={locale.code}
                      role="menuitem"
                      type="button"
                      onClick={() => handleSelectLocale(locale.code)}
                      onMouseEnter={() => setFocusedIndex(index)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition cursor-pointer text-xs ${
                        isSelected
                          ? isLight
                            ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-200'
                            : 'bg-indigo-950/70 text-indigo-300 font-bold border border-indigo-800'
                          : isFocused
                          ? isLight
                            ? 'bg-slate-100 text-slate-900'
                            : 'bg-slate-800 text-white'
                          : isLight
                          ? 'text-slate-700 hover:bg-slate-50'
                          : 'text-slate-300 hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                        <CountryFlag countryCode={locale.countryCode} className="w-5 h-3.5 shrink-0" />
                        <div className="flex flex-col min-w-0">
                          <span className="font-bold text-xs truncate">
                            {locale.nativeName}
                          </span>
                          <span className="text-[10px] text-slate-400 truncate">
                            {locale.name} • {locale.countryName}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-1.5 shrink-0">
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-semibold">
                          {locale.code}
                        </span>
                        {isSelected && (
                          <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer status notice */}
            <div className="p-2 border-t border-slate-100 dark:border-slate-800 mt-1 flex items-center justify-between text-[10px] text-slate-400">
              <span>Dynamic Language Switching</span>
              <span className="font-mono text-emerald-500 font-semibold">● No Page Reload</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
