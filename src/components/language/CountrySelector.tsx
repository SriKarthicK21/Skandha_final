// ============================================================================
// SKANDA ENTERPRISE GRC: REGIONAL COUNTRY SELECTOR
// Path: src/components/language/CountrySelector.tsx
// ============================================================================

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MapPin, ChevronDown, Check } from 'lucide-react';
import { SupportedCountryCode, CountryRegionalConfig } from '../../types/i18n';
import { SUPPORTED_COUNTRIES, getAllCountriesList } from '../../i18n/localeRegistry';
import { CountryFlag } from '../common/CountryFlag';

interface CountrySelectorProps {
  activeCountryCode: SupportedCountryCode;
  onSelectCountry: (country: CountryRegionalConfig) => void;
  disabled?: boolean;
  theme?: 'light' | 'midnight';
}

export const CountrySelector: React.FC<CountrySelectorProps> = ({
  activeCountryCode,
  onSelectCountry,
  disabled = false,
  theme = 'midnight'
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isLight = theme === 'light';

  const countries = getAllCountriesList();
  const currentConfig = SUPPORTED_COUNTRIES[activeCountryCode] || SUPPORTED_COUNTRIES.IN;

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

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(prev => !prev)}
        className={`flex items-center justify-between space-x-2 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer select-none focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
          disabled ? 'opacity-60 cursor-not-allowed' : ''
        } ${
          isLight
            ? 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'
            : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
        }`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <div className="flex items-center space-x-2">
          <CountryFlag countryCode={currentConfig.countryCode} className="w-4.5 h-3 shrink-0" />
          <span className="font-bold">{currentConfig.countryName}</span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
            {currentConfig.defaultCurrency} ({currentConfig.currencySymbol})
          </span>
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute left-0 mt-2 w-72 rounded-2xl border shadow-2xl p-2 z-50 ${
              isLight
                ? 'bg-white border-slate-200 text-slate-900 shadow-slate-900/15'
                : 'bg-slate-900 border-slate-700 text-white shadow-black/60'
            }`}
          >
            <div className="px-3 py-1.5 border-b border-slate-100 dark:border-slate-800 mb-1">
              <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-slate-400">
                Operating Jurisdiction
              </span>
            </div>
            <div className="space-y-1">
              {countries.map(c => {
                const isSelected = c.countryCode === activeCountryCode;
                return (
                  <button
                    key={c.countryCode}
                    type="button"
                    onClick={() => {
                      onSelectCountry(c);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition cursor-pointer text-xs ${
                      isSelected
                        ? isLight
                          ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-200'
                          : 'bg-indigo-950/70 text-indigo-300 font-bold border border-indigo-800'
                        : isLight
                        ? 'text-slate-700 hover:bg-slate-50'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <CountryFlag countryCode={c.countryCode} className="w-5 h-3.5 shrink-0" />
                      <div>
                        <div className="font-bold text-xs">{c.countryName}</div>
                        <div className="text-[10px] text-slate-400">
                          {c.defaultCurrency} ({c.currencySymbol}) • {c.defaultTimezone}
                        </div>
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
