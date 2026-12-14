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
  },

  // United States Locales
  'en-US': {
    code: 'en-US',
    name: 'English (United States)',
    nativeName: 'English (US)',
    countryCode: 'US',
    countryName: 'United States',
    flag: '🇺🇸',
    dir: 'ltr',
    defaultCurrency: 'USD',
    defaultTimezone: 'America/New_York',
    script: 'Latin',
    dateFormat: 'MM/DD/YYYY',
    timeFormat: 'hh:mm A',
    numberFormatPattern: 'en-US'
  },

  // United Kingdom Locales
  'en-GB': {
    code: 'en-GB',
    name: 'English (United Kingdom)',
    nativeName: 'English (UK)',
    countryCode: 'GB',
    countryName: 'United Kingdom',
    flag: '🇬🇧',
    dir: 'ltr',
    defaultCurrency: 'GBP',
    defaultTimezone: 'Europe/London',
    script: 'Latin',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'HH:mm',
    numberFormatPattern: 'en-GB'
  },

  // Germany Locales
  'de-DE': {
    code: 'de-DE',
    name: 'German (Germany)',
    nativeName: 'Deutsch',
    countryCode: 'DE',
    countryName: 'Germany',
    flag: '🇩🇪',
    dir: 'ltr',
    defaultCurrency: 'EUR',
    defaultTimezone: 'Europe/Berlin',
    script: 'Latin',
    dateFormat: 'DD.MM.YYYY',
    timeFormat: 'HH:mm',
    numberFormatPattern: 'de-DE'
  },

  // Japan Locales
  'ja-JP': {
    code: 'ja-JP',
    name: 'Japanese (Japan)',
    nativeName: '日本語',
    countryCode: 'JP',
    countryName: 'Japan',
    flag: '🇯🇵',
    dir: 'ltr',
    defaultCurrency: 'JPY',
    defaultTimezone: 'Asia/Tokyo',
    script: 'Japanese (Kanji/Kana)',
    dateFormat: 'YYYY/MM/DD',
    timeFormat: 'HH:mm',
    numberFormatPattern: 'ja-JP'
  },

  // Nigeria Locales
  'en-NG': {
    code: 'en-NG',
    name: 'English (Nigeria)',
    nativeName: 'English',
    countryCode: 'NG',
    countryName: 'Nigeria',
    flag: '🇳🇬',
    dir: 'ltr',
    defaultCurrency: 'NGN',
    defaultTimezone: 'Africa/Lagos',
    script: 'Latin',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'hh:mm A',
    numberFormatPattern: 'en-NG'
  },
  'ha-NG': {
    code: 'ha-NG',
    name: 'Hausa (Nigeria)',
    nativeName: 'Harshen Hausa',
    countryCode: 'NG',
    countryName: 'Nigeria',
    flag: '🇳🇬',
    dir: 'ltr',
    defaultCurrency: 'NGN',
    defaultTimezone: 'Africa/Lagos',
    script: 'Latin (Boko)',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'hh:mm A',
    numberFormatPattern: 'ha-NG'
  },
  'yo-NG': {
    code: 'yo-NG',
    name: 'Yoruba (Nigeria)',
    nativeName: 'Èdè Yorùbá',
    countryCode: 'NG',
    countryName: 'Nigeria',
    flag: '🇳🇬',
    dir: 'ltr',
    defaultCurrency: 'NGN',
    defaultTimezone: 'Africa/Lagos',
    script: 'Latin',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'hh:mm A',
    numberFormatPattern: 'yo-NG'
  },
  'ig-NG': {
    code: 'ig-NG',
    name: 'Igbo (Nigeria)',
    nativeName: 'Asụsụ Igbo',
    countryCode: 'NG',
    countryName: 'Nigeria',
    flag: '🇳🇬',
    dir: 'ltr',
    defaultCurrency: 'NGN',
    defaultTimezone: 'Africa/Lagos',
    script: 'Latin',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: 'hh:mm A',
    numberFormatPattern: 'ig-NG'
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
  US: {
    countryCode: 'US',
    countryName: 'United States',
    flag: '🇺🇸',
    region: 'North America',
    defaultLanguage: 'en-US',
    availableLocales: ['en-US'],
    defaultCurrency: 'USD',
    currencySymbol: '$',
    currencyName: 'US Dollar',
    defaultTimezone: 'America/New_York',
    availableTimezones: ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles'],
    defaultDateFormat: 'MM/DD/YYYY'
  },
  GB: {
    countryCode: 'GB',
    countryName: 'United Kingdom',
    flag: '🇬🇧',
    region: 'Western Europe',
    defaultLanguage: 'en-GB',
    availableLocales: ['en-GB'],
    defaultCurrency: 'GBP',
    currencySymbol: '£',
    currencyName: 'British Pound',
    defaultTimezone: 'Europe/London',
    availableTimezones: ['Europe/London'],
    defaultDateFormat: 'DD/MM/YYYY'
  },
  DE: {
    countryCode: 'DE',
    countryName: 'Germany',
    flag: '🇩🇪',
    region: 'Western Europe',
    defaultLanguage: 'de-DE',
    availableLocales: ['de-DE'],
    defaultCurrency: 'EUR',
    currencySymbol: '€',
    currencyName: 'Euro',
    defaultTimezone: 'Europe/Berlin',
    availableTimezones: ['Europe/Berlin'],
    defaultDateFormat: 'DD.MM.YYYY'
  },
  PH: {
    countryCode: 'PH',
    countryName: 'Philippines',
    flag: '🇵🇭',
    region: 'Southeast Asia',
    defaultLanguage: 'fil-PH',
    availableLocales: ['fil-PH', 'en-PH'],
    defaultCurrency: 'PHP',
    currencySymbol: '₱',
    currencyName: 'Philippine Peso',
    defaultTimezone: 'Asia/Manila',
    availableTimezones: ['Asia/Manila'],
    defaultDateFormat: 'MM/DD/YYYY'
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
  JP: {
    countryCode: 'JP',
    countryName: 'Japan',
    flag: '🇯🇵',
    region: 'East Asia',
    defaultLanguage: 'ja-JP',
    availableLocales: ['ja-JP'],
    defaultCurrency: 'JPY',
    currencySymbol: '¥',
    currencyName: 'Japanese Yen',
    defaultTimezone: 'Asia/Tokyo',
    availableTimezones: ['Asia/Tokyo'],
    defaultDateFormat: 'YYYY/MM/DD'
  },
  NG: {
    countryCode: 'NG',
    countryName: 'Nigeria',
    flag: '🇳🇬',
    region: 'West Africa',
    defaultLanguage: 'en-NG',
    availableLocales: ['en-NG', 'ha-NG', 'yo-NG', 'ig-NG'],
    defaultCurrency: 'NGN',
    currencySymbol: '₦',
    currencyName: 'Nigerian Naira',
    defaultTimezone: 'Africa/Lagos',
    availableTimezones: ['Africa/Lagos'],
    defaultDateFormat: 'DD/MM/YYYY'
  }
};

export const CURRENCY_METADATA: Record<SupportedCurrencyCode, { symbol: string; name: string; precision: number }> = {
  INR: { symbol: '₹', name: 'Indian Rupee', precision: 2 },
  USD: { symbol: '$', name: 'US Dollar', precision: 2 },
  GBP: { symbol: '£', name: 'British Pound', precision: 2 },
  EUR: { symbol: '€', name: 'Euro', precision: 2 },
  PHP: { symbol: '₱', name: 'Philippine Peso', precision: 2 },
  SGD: { symbol: 'S$', name: 'Singapore Dollar', precision: 2 },
  JPY: { symbol: '¥', name: 'Japanese Yen', precision: 0 },
  NGN: { symbol: '₦', name: 'Nigerian Naira', precision: 2 }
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
