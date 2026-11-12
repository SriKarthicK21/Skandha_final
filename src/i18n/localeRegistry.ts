// ============================================================================
// SKANDA ENTERPRISE GRC: LOCALE & COUNTRY REGISTRY
// Path: src/i18n/localeRegistry.ts
// ============================================================================

import {
  SupportedLocale,
  SupportedCountryCode,
  SupportedCurrencyCode,
  LocaleMetadata,
  CountryRegionalConfig
} from '../types/i18n';

export const SUPPORTED_LOCALES: Record<SupportedLocale, LocaleMetadata> = {
  // India Locales
  'en-IN': {
    code: 'en-IN',
    name: 'English (India)',
    nativeName: 'English',
    countryCode: 'IN',
    countryName: 'India',
    flag: '🇮🇳',
    dir: 'ltr',
    defaultCurrency: 'INR',
    defaultTimezone: 'Asia/Kolkata',
    script: 'Latin',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'hh:mm A',
    numberFormatPattern: 'en-IN'
  },
  'ta-IN': {
    code: 'ta-IN',
    name: 'Tamil (India)',
    nativeName: 'தமிழ்',
    countryCode: 'IN',
    countryName: 'India',
    flag: '🇮🇳',
    dir: 'ltr',
    defaultCurrency: 'INR',
    defaultTimezone: 'Asia/Kolkata',
    script: 'Tamil',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'hh:mm A',
    numberFormatPattern: 'ta-IN'
  },
  'hi-IN': {
    code: 'hi-IN',
    name: 'Hindi (India)',
    nativeName: 'हिन्दी',
    countryCode: 'IN',
    countryName: 'India',
    flag: '🇮🇳',
    dir: 'ltr',
    defaultCurrency: 'INR',
    defaultTimezone: 'Asia/Kolkata',
    script: 'Devanagari',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'hh:mm A',
    numberFormatPattern: 'hi-IN'
  },

  // Singapore Locales
  'en-SG': {
    code: 'en-SG',
    name: 'English (Singapore)',
    nativeName: 'English',
    countryCode: 'SG',
    countryName: 'Singapore',
    flag: '🇸🇬',
    dir: 'ltr',
    defaultCurrency: 'SGD',
    defaultTimezone: 'Asia/Singapore',
    script: 'Latin',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'hh:mm A',
    numberFormatPattern: 'en-SG'
  },
  'zh-SG': {
    code: 'zh-SG',
    name: 'Simplified Chinese (Singapore)',
    nativeName: '简体中文',
    countryCode: 'SG',
    countryName: 'Singapore',
    flag: '🇸🇬',
    dir: 'ltr',
    defaultCurrency: 'SGD',
    defaultTimezone: 'Asia/Singapore',
    script: 'Simplified Han',
    dateFormat: 'YYYY/MM/DD',
    timeFormat: 'HH:mm',
    numberFormatPattern: 'zh-SG'
  },
  'ms-SG': {
    code: 'ms-SG',
    name: 'Malay (Singapore)',
    nativeName: 'Bahasa Melayu',
    countryCode: 'SG',
    countryName: 'Singapore',
    flag: '🇸🇬',
    dir: 'ltr',
    defaultCurrency: 'SGD',
    defaultTimezone: 'Asia/Singapore',
    script: 'Latin',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'hh:mm A',
    numberFormatPattern: 'ms-SG'
  },
  'ta-SG': {
    code: 'ta-SG',
    name: 'Tamil (Singapore)',
    nativeName: 'தமிழ்',
    countryCode: 'SG',
    countryName: 'Singapore',
    flag: '🇸🇬',
    dir: 'ltr',
    defaultCurrency: 'SGD',
    defaultTimezone: 'Asia/Singapore',
    script: 'Tamil',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'hh:mm A',
    numberFormatPattern: 'ta-SG'
  },

  // Philippines Locales
  'en-PH': {
    code: 'en-PH',
    name: 'English (Philippines)',
    nativeName: 'English',
    countryCode: 'PH',
    countryName: 'Philippines',
    flag: '🇵🇭',
    dir: 'ltr',
    defaultCurrency: 'PHP',
    defaultTimezone: 'Asia/Manila',
    script: 'Latin',
    dateFormat: 'MM/DD/YYYY',
    timeFormat: 'hh:mm A',
    numberFormatPattern: 'en-PH'
  },
  'fil-PH': {
    code: 'fil-PH',
    name: 'Filipino (Philippines)',
    nativeName: 'Wikang Filipino',
    countryCode: 'PH',
    countryName: 'Philippines',
    flag: '🇵🇭',
    dir: 'ltr',
    defaultCurrency: 'PHP',
    defaultTimezone: 'Asia/Manila',
    script: 'Latin',
    dateFormat: 'MM/DD/YYYY',
    timeFormat: 'hh:mm A',
    numberFormatPattern: 'fil-PH'
  }
};

export const SUPPORTED_COUNTRIES: Record<SupportedCountryCode, CountryRegionalConfig> = {
  IN: {
    countryCode: 'IN',
    countryName: 'India',
    flag: '🇮🇳',
    region: 'South Asia',
    defaultLanguage: 'en-IN',
    availableLocales: ['en-IN', 'ta-IN', 'hi-IN'],
    defaultCurrency: 'INR',
    currencySymbol: '₹',
    currencyName: 'Indian Rupee',
    defaultTimezone: 'Asia/Kolkata',
    availableTimezones: ['Asia/Kolkata'],
    defaultDateFormat: 'DD/MM/YYYY'
  },
  SG: {
    countryCode: 'SG',
    countryName: 'Singapore',
    flag: '🇸🇬',
    region: 'Southeast Asia',
    defaultLanguage: 'en-SG',
    availableLocales: ['en-SG', 'zh-SG', 'ms-SG', 'ta-SG'],
    defaultCurrency: 'SGD',
    currencySymbol: 'S$',
    currencyName: 'Singapore Dollar',
    defaultTimezone: 'Asia/Singapore',
    availableTimezones: ['Asia/Singapore'],
    defaultDateFormat: 'DD/MM/YYYY'
  },
  PH: {
    countryCode: 'PH',
    countryName: 'Philippines',
    flag: '🇵🇭',
    region: 'Southeast Asia',
    defaultLanguage: 'en-PH',
    availableLocales: ['en-PH', 'fil-PH'],
    defaultCurrency: 'PHP',
    currencySymbol: '₱',
    currencyName: 'Philippine Peso',
    defaultTimezone: 'Asia/Manila',
    availableTimezones: ['Asia/Manila'],
    defaultDateFormat: 'MM/DD/YYYY'
  }
};

export const CURRENCY_METADATA: Record<SupportedCurrencyCode, { symbol: string; name: string; precision: number }> = {
  INR: { symbol: '₹', name: 'Indian Rupee', precision: 2 },
  SGD: { symbol: 'S$', name: 'Singapore Dollar', precision: 2 },
  PHP: { symbol: '₱', name: 'Philippine Peso', precision: 2 }
};

export function getLocaleMetadata(locale: SupportedLocale): LocaleMetadata {
  return SUPPORTED_LOCALES[locale] || SUPPORTED_LOCALES['en-IN'];
}

export function getCountryConfig(countryCode: SupportedCountryCode | string): CountryRegionalConfig {
  const code = (countryCode || 'IN').toUpperCase() as SupportedCountryCode;
  return SUPPORTED_COUNTRIES[code] || SUPPORTED_COUNTRIES.IN;
}

export function getAllLocalesList(): LocaleMetadata[] {
  return Object.values(SUPPORTED_LOCALES);
}

export function getAllCountriesList(): CountryRegionalConfig[] {
  return Object.values(SUPPORTED_COUNTRIES);
}
