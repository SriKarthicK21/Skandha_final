import React from 'react';

export interface CountryFlagProps {
  countryCode?: string;
  localeCode?: string;
  className?: string;
  title?: string;
}

/**
 * CountryFlag
 * Ultra-crisp vector SVG country flag component.
 * 
 * Prevents Windows font engines (e.g. Segoe UI Emoji) from degrading country flag
 * emojis (like 🇮🇳, 🇸🇬, 🇵🇭) into raw regional indicator ASCII letters (like "IN", "SG", "PH").
 */
export const CountryFlag: React.FC<CountryFlagProps> = ({
  countryCode,
  localeCode,
  className = 'w-4.5 h-3',
  title
}) => {
  // Normalize country code from countryCode or localeCode (e.g. 'en-IN' -> 'IN')
  let code = (countryCode || '').toUpperCase().trim();
  if (!code && localeCode) {
    const parts = localeCode.split(/[-_]/);
    if (parts.length > 1) {
      code = parts[1].toUpperCase();
    } else {
      code = parts[0].toUpperCase();
    }
  }

  // Handle common mappings
  if (code === 'INDIA' || code === 'HI' || code === 'TA') code = 'IN';
  if (code === 'SINGAPORE' || code === 'MS' || code === 'ZH') code = 'SG';
  if (code === 'PHILIPPINES' || code === 'FIL' || code === 'TL') code = 'PH';
  if (code === 'EN' || code === 'EN-US') code = 'US';
  if (code === 'EN-GB' || code === 'UK' || code === 'UNITED KINGDOM') code = 'GB';

  const baseStyle = `${className} shrink-0 inline-block align-middle rounded-[2px] shadow-2xs ring-1 ring-black/10 dark:ring-white/10 overflow-hidden`;

  switch (code) {
    case 'IN': // India Tricolor with Ashoka Chakra
      return (
        <svg
          viewBox="0 0 36 24"
          className={baseStyle}
          aria-label={title || 'Flag of India'}
        >
          <title>{title || 'India'}</title>
          {/* Top band: Saffron */}
          <rect width="36" height="8" fill="#FF9933" />
          {/* Middle band: White */}
          <rect y="8" width="36" height="8" fill="#FFFFFF" />
          {/* Bottom band: India Green */}
          <rect y="16" width="36" height="8" fill="#138808" />
          {/* Center Ashoka Chakra in Navy Blue */}
          <g transform="translate(18, 12)">
            <circle cx="0" cy="0" r="3.4" fill="none" stroke="#000080" strokeWidth="0.6" />
            <circle cx="0" cy="0" r="0.8" fill="#000080" />
            {/* 24 spokes (represented by 12 rotated lines) */}
            {[0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165].map(deg => (
              <line
                key={deg}
                x1="-3.2"
                y1="0"
                x2="3.2"
                y2="0"
                stroke="#000080"
                strokeWidth="0.32"
                transform={`rotate(${deg})`}
              />
            ))}
          </g>
        </svg>
      );

    case 'GB': // United Kingdom Union Flag
    case 'UK':
      return (
        <svg
          viewBox="0 0 36 24"
          className={baseStyle}
          aria-label={title || 'Flag of the United Kingdom'}
        >
          <title>{title || 'United Kingdom'}</title>
          {/* Field: Navy Blue */}
          <rect width="36" height="24" fill="#012169" />
          {/* White Saltire Diagonals */}
          <line x1="0" y1="0" x2="36" y2="24" stroke="#FFFFFF" strokeWidth="4" />
          <line x1="0" y1="24" x2="36" y2="0" stroke="#FFFFFF" strokeWidth="4" />
          {/* Red St Patrick Saltire Diagonals */}
          <line x1="0" y1="0" x2="36" y2="24" stroke="#C8102E" strokeWidth="2.2" />
          <line x1="0" y1="24" x2="36" y2="0" stroke="#C8102E" strokeWidth="2.2" />
          {/* White St George Cross */}
          <rect x="14" width="8" height="24" fill="#FFFFFF" />
          <rect y="8" width="36" height="8" fill="#FFFFFF" />
          {/* Red St George Cross */}
          <rect x="15.5" width="5" height="24" fill="#C8102E" />
          <rect y="9.5" width="36" height="5" fill="#C8102E" />
        </svg>
      );

    case 'SG': // Singapore: Red/White with Crescent and 5 Stars
      return (
        <svg
          viewBox="0 0 36 24"
          className={baseStyle}
          aria-label={title || 'Flag of Singapore'}
        >
          <title>{title || 'Singapore'}</title>
          <rect width="36" height="12" fill="#ED2939" />
          <rect y="12" width="36" height="12" fill="#FFFFFF" />
          {/* Crescent Moon */}
          <path d="M 8.5 2.2 A 3.8 3.8 0 1 0 8.5 9.8 A 3.1 3.1 0 1 1 8.5 2.2 Z" fill="#FFFFFF" />
          {/* 5 Five-pointed stars */}
          <circle cx="11.2" cy="3.5" r="0.75" fill="#FFFFFF" />
          <circle cx="13.2" cy="5.1" r="0.75" fill="#FFFFFF" />
          <circle cx="12.4" cy="7.8" r="0.75" fill="#FFFFFF" />
          <circle cx="10.0" cy="7.8" r="0.75" fill="#FFFFFF" />
          <circle cx="9.2" cy="5.1" r="0.75" fill="#FFFFFF" />
        </svg>
      );

    case 'PH': // Philippines: Blue/Red with White Triangle and Golden Sun
      return (
        <svg
          viewBox="0 0 36 24"
          className={baseStyle}
          aria-label={title || 'Flag of the Philippines'}
        >
          <title>{title || 'Philippines'}</title>
          {/* Top: Royal Blue */}
          <rect width="36" height="12" fill="#0038A8" />
          {/* Bottom: Scarlet Red */}
          <rect y="12" width="36" height="12" fill="#CE1126" />
          {/* Equilateral White Triangle at Hoist */}
          <polygon points="0,0 16,12 0,24" fill="#FFFFFF" />
          {/* Golden Sun & Rays */}
          <circle cx="5.5" cy="12" r="2.2" fill="#FCD116" />
          {/* 8 Primary Sun Rays */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
            <line
              key={deg}
              x1="5.5"
              y1="12"
              x2="5.5"
              y2="8.6"
              stroke="#FCD116"
              strokeWidth="0.6"
              strokeLinecap="round"
              transform={`rotate(${deg} 5.5 12)`}
            />
          ))}
          {/* 3 Golden Stars in corners */}
          <circle cx="1.8" cy="3.2" r="0.75" fill="#FCD116" />
          <circle cx="1.8" cy="20.8" r="0.75" fill="#FCD116" />
          <circle cx="12.8" cy="12" r="0.75" fill="#FCD116" />
        </svg>
      );

    case 'EU': // European Union: Blue with Circle of Gold Stars
      return (
        <svg
          viewBox="0 0 36 24"
          className={baseStyle}
          aria-label={title || 'Flag of the European Union'}
        >
          <title>{title || 'European Union'}</title>
          <rect width="36" height="24" fill="#003399" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(deg => {
            const rad = (deg * Math.PI) / 180;
            const cx = 18 + 7 * Math.sin(rad);
            const cy = 12 - 7 * Math.cos(rad);
            return <circle key={deg} cx={cx} cy={cy} r="0.8" fill="#FFCC00" />;
          })}
        </svg>
      );

    case 'US': // United States: Red/White stripes with Blue canton
      return (
        <svg
          viewBox="0 0 36 24"
          className={baseStyle}
          aria-label={title || 'Flag of the United States'}
        >
          <title>{title || 'United States'}</title>
          <rect width="36" height="24" fill="#B22234" />
          <rect y="2.5" width="36" height="2.2" fill="#FFFFFF" />
          <rect y="7.2" width="36" height="2.2" fill="#FFFFFF" />
          <rect y="12" width="36" height="2.2" fill="#FFFFFF" />
          <rect y="16.8" width="36" height="2.2" fill="#FFFFFF" />
          <rect y="21.5" width="36" height="2.5" fill="#FFFFFF" />
          <rect width="14.4" height="13.2" fill="#3C3B6E" />
          {/* Subtle star pattern */}
          <circle cx="3.6" cy="3.3" r="0.6" fill="#FFFFFF" />
          <circle cx="7.2" cy="3.3" r="0.6" fill="#FFFFFF" />
          <circle cx="10.8" cy="3.3" r="0.6" fill="#FFFFFF" />
          <circle cx="5.4" cy="6.6" r="0.6" fill="#FFFFFF" />
          <circle cx="9.0" cy="6.6" r="0.6" fill="#FFFFFF" />
          <circle cx="3.6" cy="9.9" r="0.6" fill="#FFFFFF" />
          <circle cx="7.2" cy="9.9" r="0.6" fill="#FFFFFF" />
          <circle cx="10.8" cy="9.9" r="0.6" fill="#FFFFFF" />
        </svg>
      );

    case 'DE': // Germany: Black/Red/Gold horizontal tricolor
    case 'GERMANY':
      return (
        <svg viewBox="0 0 36 24" className={baseStyle} aria-label={title || 'Flag of Germany'}>
          <title>{title || 'Germany'}</title>
          <rect width="36" height="8" fill="#000000" />
          <rect y="8" width="36" height="8" fill="#DD0000" />
          <rect y="16" width="36" height="8" fill="#FFCE00" />
        </svg>
      );

    case 'JP': // Japan: White field with Red Crimson Sun disc
    case 'JAPAN':
      return (
        <svg viewBox="0 0 36 24" className={baseStyle} aria-label={title || 'Flag of Japan'}>
          <title>{title || 'Japan'}</title>
          <rect width="36" height="24" fill="#FFFFFF" />
          <circle cx="18" cy="12" r="7.2" fill="#BC002D" />
        </svg>
      );

    case 'NG': // Nigeria: Green/White/Green vertical triband
    case 'NIGERIA':
      return (
        <svg viewBox="0 0 36 24" className={baseStyle} aria-label={title || 'Flag of Nigeria'}>
          <title>{title || 'Nigeria'}</title>
          <rect width="12" height="24" fill="#008751" />
          <rect x="12" width="12" height="24" fill="#FFFFFF" />
          <rect x="24" width="12" height="24" fill="#008751" />
        </svg>
      );

    case 'AU': // Australia
      return (
        <svg viewBox="0 0 36 24" className={baseStyle} aria-label={title || 'Flag of Australia'}>
          <title>{title || 'Australia'}</title>
          <rect width="36" height="24" fill="#00008B" />
          <g transform="scale(0.5)">
            <rect width="36" height="24" fill="#012169" />
            <line x1="0" y1="0" x2="36" y2="24" stroke="#FFFFFF" strokeWidth="4" />
            <line x1="0" y1="24" x2="36" y2="0" stroke="#FFFFFF" strokeWidth="4" />
            <line x1="0" y1="0" x2="36" y2="24" stroke="#C8102E" strokeWidth="2.2" />
            <line x1="0" y1="24" x2="36" y2="0" stroke="#C8102E" strokeWidth="2.2" />
            <rect x="14" width="8" height="24" fill="#FFFFFF" />
            <rect y="8" width="36" height="8" fill="#FFFFFF" />
            <rect x="15.5" width="5" height="24" fill="#C8102E" />
            <rect y="9.5" width="36" height="5" fill="#C8102E" />
          </g>
          {/* Commonwealth Star */}
          <circle cx="9" cy="18" r="2.5" fill="#FFFFFF" />
          {/* Southern Cross */}
          <circle cx="27" cy="4" r="0.8" fill="#FFFFFF" />
          <circle cx="29" cy="9" r="0.8" fill="#FFFFFF" />
          <circle cx="27" cy="14" r="0.8" fill="#FFFFFF" />
          <circle cx="25" cy="19" r="0.8" fill="#FFFFFF" />
          <circle cx="28" cy="12" r="0.5" fill="#FFFFFF" />
        </svg>
      );

    case 'GLOBAL':
    case 'WORLD':
    case 'ALL':
      return (
        <svg viewBox="0 0 24 24" className={baseStyle} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label={title || 'Global'}>
          <title>{title || 'Global'}</title>
          <circle cx="12" cy="12" r="10" stroke="#6366F1" fill="#1E1B4B" />
          <line x1="2" y1="12" x2="22" y2="12" stroke="#818CF8" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" stroke="#818CF8" />
        </svg>
      );

    default: // Fallback: Clean country code badge or globe SVG
      if (!code || code === 'GLOBAL' || code === 'DEFAULT') {
        return (
          <svg viewBox="0 0 24 24" className={baseStyle} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label={title || 'Global'}>
            <title>{title || 'Global'}</title>
            <circle cx="12" cy="12" r="10" stroke="#6366F1" fill="#1E1B4B" />
            <circle cx="12" cy="12" r="10" stroke="#6366F1" fill="#1E1B4B" />
            <line x1="2" y1="12" x2="22" y2="12" stroke="#818CF8" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" stroke="#818CF8" />
          </svg>
        );
      }
      return (
        <span
          className={`inline-flex items-center justify-center font-mono font-bold text-xs px-1 py-0.5 rounded-[2px] bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 ring-1 ring-indigo-500/20 shrink-0 ${className}`}
          title={title || code}
        >
          {code}
        </span>
      );
  }
};

export default CountryFlag;
