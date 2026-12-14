// ============================================================================
// SKANDA ENTERPRISE GRC: PREMIUM GLOBAL LANGUAGE SELECTOR
// Path: src/components/language/LanguageSelector.tsx
// ============================================================================

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Globe, Search, Check, ChevronDown, CheckCircle2 } from 'lucide-react';
import { SupportedLocale, LocaleMetadata, SupportedCountryCode } from '../../types/i18n';
import {
  SUPPORTED_LOCALES,
  SUPPORTED_COUNTRIES,
  getAllLocalesList,
  getAllCountriesList,
  getLocaleMetadata
} from '../../i18n/localeRegistry';
import { switchLanguage } from '../../i18n';
import { CountryFlag } from '../common/CountryFlag';
import { useToast } from '../common/ToastContainer';

interface LanguageSelectorProps {
  theme?: 'light' | 'midnight';
  compact?: boolean;
  onLanguageChange?: (newLocale: SupportedLocale) => void;
  className?: string;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  theme = 'midnight',
  compact = false,
  onLanguageChange,
  className = ''
}) => {
  const { i18n, t } = useTranslation(['common']);
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Optional toast context
  let showToastFn: ((toast: { title: string; type: 'success' | 'error' | 'warning' | 'info' }) => void) | null = null;
  try {
    const { showToast } = useToast();
    showToastFn = showToast;
  } catch {
    // Graceful fallback outside ToastProvider
  }

  const activeLocale = (i18n.language || 'en-IN') as SupportedLocale;
  const activeMeta = getLocaleMetadata(activeLocale);
  const isLight = theme === 'light';

  const allLocales = useMemo(() => getAllLocalesList(), []);
  const allCountries = useMemo(() => getAllCountriesList(), []);

  // Filter and group by country
  const groupedLocales = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    return allCountries
      .map(country => {
        const countryLocales = country.availableLocales
          .map(code => SUPPORTED_LOCALES[code])
          .filter(Boolean)
          .filter(locale => {
            if (!q) return true;
            return (
              locale.nativeName.toLowerCase().includes(q) ||
              locale.name.toLowerCase().includes(q) ||
              locale.countryName.toLowerCase().includes(q) ||
              locale.code.toLowerCase().includes(q)
            );
          });

        return {
          country,
          locales: countryLocales
        };
      })
      .filter(group => group.locales.length > 0);
  }, [allCountries, searchQuery]);

  // Flattened visible list for keyboard navigation
  const flatVisibleLocales = useMemo(() => {
    return groupedLocales.flatMap(g => g.locales);
  }, [groupedLocales]);

  // Close on outside click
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
      setFocusedIndex(prev => (prev < flatVisibleLocales.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedIndex(prev => (prev > 0 ? prev - 1 : flatVisibleLocales.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (focusedIndex >= 0 && focusedIndex < flatVisibleLocales.length) {
        handleSelectLocale(flatVisibleLocales[focusedIndex].code);
      }
    }
  };

  const handleSelectLocale = async (localeCode: SupportedLocale) => {
    setIsOpen(false);
    if (localeCode !== activeLocale) {
      await switchLanguage(localeCode);
      const newMeta = getLocaleMetadata(localeCode);
      if (showToastFn) {
        showToastFn({ title: `Language switched to ${newMeta.nativeName} (${newMeta.name})`, type: 'success' });
      }
      if (onLanguageChange) {
        onLanguageChange(localeCode);
      }
    }
  };

  return (
    <div ref={containerRef} className={`relative shrink-0 ${className}`} onKeyDown={handleKeyDown}>
      {/* Header Language Trigger Button */}
      <button
        id="header-language-selector-btn"
        data-testid="header-language-selector-btn"
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className={`flex items-center space-x-2 px-3 py-1.5 h-9 rounded-xl border text-xs font-semibold transition cursor-pointer select-none focus:outline-none focus:ring-2 focus:ring-[#4C8DFF]/40 ${
          isOpen
            ? isLight
              ? 'bg-indigo-50 text-indigo-700 border-indigo-300 ring-2 ring-indigo-500/20'
              : 'bg-[#1B2940] text-white border-[#4C8DFF] ring-2 ring-[#4C8DFF]/30'
            : isLight
            ? 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'
            : 'bg-[#111B2B] hover:bg-[#162235] text-[#E8EDF5] border-[#263449]'
        }`}
        title={`Select Display Language (Current: ${activeMeta.nativeName} • ${activeMeta.countryName})`}
        aria-label="Select Application Language"
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        <Globe className="w-3.5 h-3.5 text-[#4C8DFF] shrink-0" />
        <CountryFlag countryCode={activeMeta.countryCode} className="w-4 h-2.8 shrink-0" />
        <span className="font-semibold text-xs truncate max-w-[95px] sm:max-w-[125px]">
          {activeMeta.nativeName}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${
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
            className={`absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border shadow-2xl p-2 z-50 overflow-hidden font-sans ${
              isLight
                ? 'keep-white bg-white border-slate-200 text-slate-900 shadow-slate-900/15'
                : 'bg-[#111B2B] border-[#263449] text-[#E8EDF5] shadow-black/80'
            }`}
            style={{ backgroundColor: isLight ? '#FFFFFF' : '#111B2B' }}
            role="menu"
            aria-orientation="vertical"
          >
            {/* Header info & Search box */}
            <div className={`p-2.5 border-b mb-1 ${isLight ? 'border-slate-200' : 'border-[#263449]'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-mono uppercase font-bold tracking-wider ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  Select Language
                </span>
                <span className={`text-xs font-mono px-2 py-0.5 rounded-md border font-bold ${
                  isLight ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-[#1B2940] text-[#4C8DFF] border-[#263449]'
                }`}>
                  {allLocales.length} Locales · {allCountries.length} Countries
                </span>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search language, country or BCP 47..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className={`w-full pl-8 pr-3 py-1.5 rounded-lg text-xs border focus:outline-none focus:border-[#4C8DFF] transition ${
                    isLight
                      ? 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                      : 'bg-[#0E1627] border-[#263449] text-slate-100 placeholder-slate-500'
                  }`}
                />
              </div>
            </div>

            {/* Language list grouped by Country */}
            <div ref={listRef} className="max-h-80 overflow-y-auto space-y-3 p-1.5 scrollbar-thin">
              {groupedLocales.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400">
                  No matching languages found
                </div>
              ) : (
                groupedLocales.map(group => (
                  <div key={group.country.countryCode} className="space-y-1">
                    {/* Country Header */}
                    <div className={`flex items-center space-x-2 px-2 py-1 text-xs font-bold font-mono tracking-wider uppercase rounded-md ${
                      isLight ? 'text-slate-600 bg-slate-100' : 'text-slate-400 bg-[#162235]/60'
                    }`}>
                      <CountryFlag countryCode={group.country.countryCode} className="w-4 h-2.8 shrink-0" />
                      <span>{group.country.countryName}</span>
                      <span className="text-xs text-slate-500 font-normal">
                        ({group.locales.length} {group.locales.length === 1 ? 'language' : 'languages'})
                      </span>
                    </div>

                    {/* Country Locales */}
                    <div className="space-y-0.5 pl-1">
                      {group.locales.map(locale => {
                        const isSelected = locale.code === activeLocale;
                        const isFocused =
                          flatVisibleLocales.findIndex(l => l.code === locale.code) === focusedIndex;

                        return (
                          <button
                            key={locale.code}
                            role="menuitem"
                            type="button"
                            onClick={() => handleSelectLocale(locale.code)}
                            onMouseEnter={() =>
                              setFocusedIndex(flatVisibleLocales.findIndex(l => l.code === locale.code))
                            }
                            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition cursor-pointer text-xs ${
                              isSelected
                                ? isLight
                                  ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-200'
                                  : 'bg-[#1B2940] text-[#E8EDF5] font-bold border border-[#4C8DFF]/40 shadow-xs'
                                : isFocused
                                ? isLight
                                  ? 'bg-slate-100 text-slate-900'
                                  : 'bg-[#162235] text-white'
                                : isLight
                                ? 'text-slate-700 hover:bg-slate-50'
                                : 'text-slate-300 hover:bg-[#162235]/80'
                            }`}
                          >
                            <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                              <CountryFlag countryCode={locale.countryCode} className="w-4.5 h-3 shrink-0" />
                              <div className="flex flex-col min-w-0">
                                <span className={`font-semibold text-xs truncate ${isLight ? 'text-slate-900' : 'text-[#E8EDF5]'}`}>
                                  {locale.nativeName}
                                </span>
                                <span className={`text-xs truncate ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                                  {locale.name}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center space-x-2 shrink-0">
                              <span className={`text-xs font-mono px-1.5 py-0.5 rounded border font-semibold ${
                                isLight
                                  ? 'bg-slate-100 border-slate-300 text-slate-700'
                                  : 'bg-[#0E1627] border-[#263449] text-slate-400'
                              }`}>
                                {locale.code}
                              </span>
                              {isSelected && (
                                <Check className="w-4 h-4 text-[#20B486] shrink-0" />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Subtle Enterprise Assurance Footer */}
            <div className={`p-2 border-t mt-1 flex items-center justify-between text-xs ${
              isLight ? 'border-slate-200 text-slate-600' : 'border-[#263449] text-slate-400'
            }`}>
              <span className={`font-mono ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                Active: <strong className={isLight ? 'text-slate-900' : 'text-[#E8EDF5]'}>{activeMeta.nativeName}</strong> ({activeMeta.code})
              </span>
              <span className="flex items-center space-x-1 text-[#059669] dark:text-[#20B486]">
                <CheckCircle2 className="w-3 h-3" />
                <span className="font-medium text-xs">Sovereign Isolated</span>
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
