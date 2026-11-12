// ============================================================================
// SKANDA ENTERPRISE GRC: REGIONAL LOCALIZATION SETTINGS & PREVIEW
// Path: src/components/language/LocaleSettings.tsx
// ============================================================================

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useGRC } from '../../context/GRCContext';
import { Globe, DollarSign, Clock, Calendar, Check, ShieldCheck, Sparkles, AlertCircle } from 'lucide-react';
import { CountrySelector } from './CountrySelector';
import { SupportedLocale, SupportedCurrencyCode, SupportedCountryCode } from '../../types/i18n';
import { SUPPORTED_LOCALES, SUPPORTED_COUNTRIES } from '../../i18n/localeRegistry';
import { useToast } from '../common/ToastContainer';

export const LocaleSettings: React.FC = () => {
  const { t } = useTranslation(['common', 'settings']);
  const {
    currentLocale,
    changeLanguage,
    countryConfig,
    formatCurrency,
    formatDate,
    formatDateTime,
    formatNumber,
    formatPercent,
    formatRelativeTime,
    currentTenant,
    theme
  } = useGRC();
  const { showToast } = useToast();

  const [selectedCountryCode, setSelectedCountryCode] = useState<SupportedCountryCode>(
    countryConfig.countryCode
  );
  const [selectedCurrency, setSelectedCurrency] = useState<SupportedCurrencyCode>(
    countryConfig.defaultCurrency
  );

  const isLight = theme === 'light';
  const meta = SUPPORTED_LOCALES[currentLocale] || SUPPORTED_LOCALES['en-IN'];
  const testAmount = 1250000.50;
  const now = new Date();

  const handleCountryChange = (config: any) => {
    setSelectedCountryCode(config.countryCode);
    setSelectedCurrency(config.defaultCurrency);
    showToast({
      title: `Operating Country: ${config.countryName}`,
      message: `Default currency set to ${config.defaultCurrency} (${config.currencySymbol}). Languages remain independently customizable.`,
      type: 'info'
    });
  };

  return (
    <div className="space-y-6">
      {/* Principle Banner */}
      <div className={`p-4 rounded-2xl border flex items-start space-x-3 ${
        isLight ? 'bg-indigo-50/70 border-indigo-200 text-indigo-950' : 'bg-indigo-950/40 border-indigo-900/60 text-indigo-200'
      }`}>
        <Sparkles className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <p className="font-bold text-sm">Decoupled Regional & Language Architecture</p>
          <p className="text-slate-600 dark:text-slate-300">
            Country, display language, currency, and timezone are strictly independent attributes.
            Changing your active language or display currency never modifies underlying audit evidence, financial thresholds, or regulatory standard identifiers.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Settings Configuration Card */}
        <div className={`p-6 rounded-2xl border ${
          isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-slate-900 border-slate-800 shadow-xs'
        }`}>
          <h3 className="text-base font-bold mb-4 flex items-center space-x-2">
            <Globe className="w-4.5 h-4.5 text-indigo-500" />
            <span>Regional Preferences</span>
          </h3>

          <div className="space-y-4">
            {/* Country Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                Operating Country & Regulatory Jurisdiction
              </label>
              <CountrySelector
                activeCountryCode={selectedCountryCode}
                onSelectCountry={handleCountryChange}
                theme={theme}
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Defines statutory jurisdiction (e.g., MAS in Singapore, DPDP Act in India).
              </p>
            </div>

            {/* Display Language */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                Preferred Display Language
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {Object.values(SUPPORTED_LOCALES).map(loc => {
                  const isSelected = loc.code === currentLocale;
                  return (
                    <button
                      key={loc.code}
                      type="button"
                      onClick={() => changeLanguage(loc.code)}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex items-center justify-between text-xs ${
                        isSelected
                          ? 'bg-indigo-600 text-white border-indigo-600 font-bold shadow-xs'
                          : isLight
                          ? 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                      }`}
                    >
                      <div className="truncate">
                        <div className="font-bold flex items-center gap-1.5">
                          <span>{loc.flag}</span>
                          <span className="truncate">{loc.nativeName}</span>
                        </div>
                        <div className="text-[10px] opacity-75 truncate">{loc.name}</div>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 shrink-0 ml-1" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Display Currency */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                Display Currency
              </label>
              <div className="flex space-x-2">
                {[
                  { code: 'INR', symbol: '₹', label: 'INR (₹) - Indian Rupee' },
                  { code: 'SGD', symbol: 'S$', label: 'SGD (S$) - Singapore Dollar' },
                  { code: 'PHP', symbol: '₱', label: 'PHP (₱) - Philippine Peso' }
                ].map(curr => (
                  <button
                    key={curr.code}
                    type="button"
                    onClick={() => setSelectedCurrency(curr.code as SupportedCurrencyCode)}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      selectedCurrency === curr.code
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : isLight
                        ? 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                    }`}
                  >
                    {curr.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Live Formatting Preview Card */}
        <div className={`p-6 rounded-2xl border ${
          isLight ? 'bg-slate-50/80 border-slate-200' : 'bg-slate-900/80 border-slate-800'
        }`}>
          <h3 className="text-base font-bold mb-4 flex items-center space-x-2">
            <ShieldCheck className="w-4.5 h-4.5 text-emerald-500" />
            <span>Intl Live Formatting Inspector</span>
          </h3>

          <div className="space-y-3.5 text-xs">
            <div className={`p-3.5 rounded-xl border ${
              isLight ? 'bg-white border-slate-200' : 'bg-slate-800/60 border-slate-700/80'
            }`}>
              <div className="text-[10px] font-mono uppercase text-slate-400 font-bold mb-1">
                Currency Formatting ({selectedCurrency})
              </div>
              <div className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {formatCurrency(testAmount, selectedCurrency)}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Raw Value: 1250000.50 (Never altered during display change)
              </div>
            </div>

            <div className={`p-3.5 rounded-xl border ${
              isLight ? 'bg-white border-slate-200' : 'bg-slate-800/60 border-slate-700/80'
            }`}>
              <div className="text-[10px] font-mono uppercase text-slate-400 font-bold mb-1">
                Date & Time ({meta.defaultTimezone})
              </div>
              <div className="text-sm font-bold font-mono">
                {formatDateTime(now)}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Formatted Date Only: {formatDate(now)}
              </div>
            </div>

            <div className={`p-3.5 rounded-xl border ${
              isLight ? 'bg-white border-slate-200' : 'bg-slate-800/60 border-slate-700/80'
            }`}>
              <div className="text-[10px] font-mono uppercase text-slate-400 font-bold mb-1">
                Relative Time & Digit Grouping
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-400">1 Hour Ago: </span>
                  <span className="font-semibold">{formatRelativeTime(Date.now() - 3600000)}</span>
                </div>
                <div>
                  <span className="text-slate-400">In 3 Days: </span>
                  <span className="font-semibold">{formatRelativeTime(Date.now() + 259200000)}</span>
                </div>
                <div>
                  <span className="text-slate-400">Compliance Rate: </span>
                  <span className="font-mono font-bold text-indigo-500">{formatPercent(0.942, 1)}</span>
                </div>
                <div>
                  <span className="text-slate-400">Large Integer: </span>
                  <span className="font-mono font-bold">{formatNumber(4500000)}</span>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  showToast({
                    title: 'Preferences Saved',
                    message: 'Your localization preferences have been successfully recorded.',
                    type: 'success'
                  });
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold cursor-pointer text-xs shadow-xs"
              >
                Save Regional Preferences
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
