// ============================================================================
// SKANDA TENANT ONBOARDING: PROFILE VALIDATION & NORMALIZATION (ONB-3)
// Path: server/services/onboarding/profileValidation.ts
//
// Rigorous server-side validation, NFC Unicode normalization, trimming,
// control-character stripping, SSRF-safe URL checking, and field derivation.
// ============================================================================

export interface OrgProfileInput {
  legalName: string;
  displayName?: string;
  websiteUrl?: string;
  industrySector: string;
  industryOtherText?: string;
  countryOfIncorporation: string; // ISO 3166-1 alpha-2
  countriesOfOperation: string[]; // ISO 3166-1 alpha-2 array
  employeeCount: number;
  businessDescription?: string;
  primaryBusinessActivities: string[];
  activitiesOtherText?: string;
  organizationType: string;
  typeOtherText?: string;
  descriptionPreference?: 'PROVIDED' | 'PREFER_NOT_TO_SAY' | 'UNKNOWN';
}

export interface ValidatedProfile {
  legalName: string;
  displayName: string;
  websiteUrl?: string;
  industrySector: string;
  industryOtherText?: string;
  countryOfIncorporation: string;
  countriesOfOperation: string[];
  employeeCount: number;
  derivedSizeBand: 'MICRO' | 'SMALL' | 'MEDIUM' | 'MID_MARKET' | 'ENTERPRISE';
  operatesInternationally: boolean;
  businessDescription: string;
  primaryBusinessActivities: string[];
  activitiesOtherText?: string;
  organizationType: string;
  typeOtherText?: string;
  descriptionPreference: 'PROVIDED' | 'PREFER_NOT_TO_SAY' | 'UNKNOWN';
}

export interface ProfileValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  data?: ValidatedProfile;
}

// ISO 3166-1 alpha-2 regex
const ISO_COUNTRY_REGEX = /^[A-Z]{2}$/;

// Governed Industries catalog
export const GOVERNED_INDUSTRIES = [
  'FINANCIAL_SERVICES',
  'HEALTHCARE_LIFE_SCIENCES',
  'TECHNOLOGY_SAAS',
  'ECOMMERCE_RETAIL',
  'MANUFACTURING_SUPPLY_CHAIN',
  'PROFESSIONAL_SERVICES',
  'ENERGY_UTILITIES',
  'PUBLIC_SECTOR_EDUCATION',
  'OTHER',
] as const;

export const GOVERNED_ORGANIZATION_TYPES = [
  'PRIVATE_COMPANY',
  'PUBLIC_LISTED',
  'NON_PROFIT',
  'PARTNERSHIP',
  'GOVERNMENT_BODY',
  'OTHER',
] as const;

export class ProfileValidator {
  /**
   * Sanitizes string: NFC Unicode normalization, strips control chars, trims.
   */
  public static sanitizeString(input: unknown): string {
    if (typeof input !== 'string') return '';
    return input
      .normalize('NFC')
      .replace(/[\x00-\x1F\x7F-\x9F]/g, '') // strip control characters
      .trim();
  }

  /**
   * Checks if an IP or hostname belongs to loopback, link-local, or private RFC1918/RFC4193 subnets.
   */
  public static isPrivateOrLoopbackHost(hostname: string): boolean {
    const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');

    // Hostnames
    if (host === 'localhost' || host.endsWith('.localhost') || host === 'local' || host.endsWith('.local')) {
      return true;
    }

    // IPv6 Loopback and Unique Local
    if (host === '::1' || host === '::' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:')) {
      return true;
    }

    // IPv4 Checks
    const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4Match) {
      const octet1 = parseInt(ipv4Match[1], 10);
      const octet2 = parseInt(ipv4Match[2], 10);

      // 0.0.0.0/8
      if (octet1 === 0) return true;
      // 127.0.0.0/8 (Loopback)
      if (octet1 === 127) return true;
      // 10.0.0.0/8 (Private)
      if (octet1 === 10) return true;
      // 172.16.0.0/12 (Private)
      if (octet1 === 172 && octet2 >= 16 && octet2 <= 31) return true;
      // 192.168.0.0/16 (Private)
      if (octet1 === 192 && octet2 === 168) return true;
      // 169.254.0.0/16 (Link-local / Cloud Metadata)
      if (octet1 === 169 && octet2 === 254) return true;
    }

    return false;
  }

  /**
   * Normalizes website URL ensuring strictly http/https protocol and zero SSRF fetching.
   */
  public static normalizeAndValidateUrl(rawUrl: string): { valid: boolean; normalized?: string; error?: string } {
    const trimmed = this.sanitizeString(rawUrl);
    if (!trimmed) return { valid: true };

    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return { valid: false, error: 'Website must use http or https protocol' };
      }
      if (!parsed.hostname || parsed.hostname.includes(' ')) {
        return { valid: false, error: 'Invalid domain name in website URL' };
      }
      if (this.isPrivateOrLoopbackHost(parsed.hostname)) {
        return { valid: false, error: 'Local, loopback, or private network addresses are not permitted.' };
      }
      return { valid: true, normalized: parsed.origin + parsed.pathname.replace(/\/+$/, '') };
    } catch {
      return { valid: false, error: 'Invalid URL format' };
    }
  }

  /**
   * Derives size band from employee count:
   * 1-10: MICRO, 11-50: SMALL, 51-250: MEDIUM, 251-1000: MID_MARKET, 1001+: ENTERPRISE.
   */
  public static deriveSizeBand(employees: number): 'MICRO' | 'SMALL' | 'MEDIUM' | 'MID_MARKET' | 'ENTERPRISE' {
    if (employees <= 10) return 'MICRO';
    if (employees <= 50) return 'SMALL';
    if (employees <= 250) return 'MEDIUM';
    if (employees <= 1000) return 'MID_MARKET';
    return 'ENTERPRISE';
  }

  /**
   * Validates and normalizes organization profile inputs.
   */
  public static validate(input: Partial<OrgProfileInput>): ProfileValidationResult {
    const errors: Record<string, string> = {};

    // 1. Legal Name (Required, 2-150 chars)
    const legalName = this.sanitizeString(input.legalName);
    if (!legalName) {
      errors.legalName = 'Legal organization name is required.';
    } else if (legalName.length < 2 || legalName.length > 150) {
      errors.legalName = 'Legal organization name must be between 2 and 150 characters.';
    }

    // 2. Display Name (Optional, defaults to legalName, max 100 chars)
    const displayNameRaw = this.sanitizeString(input.displayName);
    const displayName = displayNameRaw || legalName;
    if (displayName.length > 100) {
      errors.displayName = 'Display name cannot exceed 100 characters.';
    }

    // 3. Website (Optional, normalized http/https)
    let websiteUrl: string | undefined;
    if (input.websiteUrl) {
      const urlCheck = this.normalizeAndValidateUrl(input.websiteUrl);
      if (!urlCheck.valid) {
        errors.websiteUrl = urlCheck.error || 'Invalid website URL.';
      } else {
        websiteUrl = urlCheck.normalized;
      }
    }

    // 4. Industry Sector
    const industrySector = this.sanitizeString(input.industrySector);
    if (!industrySector) {
      errors.industrySector = 'Industry sector is required.';
    }

    const industryOtherText = this.sanitizeString(input.industryOtherText);
    if (industrySector === 'OTHER' && !industryOtherText) {
      errors.industryOtherText = 'Please specify your industry sector.';
    }

    // 5. Country of Incorporation (ISO 3166-1 alpha-2)
    const countryOfInc = this.sanitizeString(input.countryOfIncorporation).toUpperCase();
    if (!countryOfInc) {
      errors.countryOfIncorporation = 'Country of incorporation is required.';
    } else if (!ISO_COUNTRY_REGEX.test(countryOfInc)) {
      errors.countryOfIncorporation = 'Country of incorporation must be a valid 2-letter ISO country code.';
    }

    // 6. Countries of Operation (Unique array of ISO codes, rejects duplicates within submission)
    const rawCountries = Array.isArray(input.countriesOfOperation) ? input.countriesOfOperation : [];
    const sanitizedCountries: string[] = [];
    const countrySet = new Set<string>();

    for (const c of rawCountries) {
      const code = this.sanitizeString(c).toUpperCase();
      if (!ISO_COUNTRY_REGEX.test(code)) {
        errors.countriesOfOperation = `Invalid ISO country code in operations: '${c}'`;
        break;
      }
      if (countrySet.has(code)) {
        errors.countriesOfOperation = `Duplicate operating country code submitted: '${code}'`;
        break;
      }
      countrySet.add(code);
      sanitizedCountries.push(code);
    }

    if (!errors.countriesOfOperation && sanitizedCountries.length === 0) {
      // Default to country of incorporation if operations empty
      sanitizedCountries.push(countryOfInc);
    }

    // 7. Employee Count (Bounded integer: 1 to 5,000,000)
    const empCount = typeof input.employeeCount === 'number' ? Math.floor(input.employeeCount) : NaN;
    if (isNaN(empCount) || empCount < 1 || empCount > 5000000) {
      errors.employeeCount = 'Employee count must be a positive integer between 1 and 5,000,000.';
    }

    // 8. Derived Facts (Duplication prevention)
    const derivedSizeBand = this.deriveSizeBand(isNaN(empCount) ? 1 : empCount);
    const operatesInternationally =
      sanitizedCountries.length > 1 ||
      (sanitizedCountries.length === 1 && sanitizedCountries[0] !== countryOfInc);

    // 9. Organization Type
    const organizationType = this.sanitizeString(input.organizationType) || 'PRIVATE_COMPANY';
    const typeOtherText = this.sanitizeString(input.typeOtherText);
    if (organizationType === 'OTHER' && !typeOtherText) {
      errors.typeOtherText = 'Please specify your organization type.';
    }

    // 10. Primary Business Activities (Unique array)
    const rawActs = Array.isArray(input.primaryBusinessActivities) ? input.primaryBusinessActivities : [];
    const activities: string[] = [];
    const actSet = new Set<string>();
    for (const a of rawActs) {
      const sanitized = this.sanitizeString(a);
      if (sanitized) {
        if (actSet.has(sanitized)) {
          errors.primaryBusinessActivities = `Duplicate business activity submitted: '${sanitized}'`;
          break;
        }
        actSet.add(sanitized);
        activities.push(sanitized);
      }
    }

    // 11. Business Description (User words, max 2000 chars, distinguishes preference)
    const rawDesc = this.sanitizeString(input.businessDescription);
    if (rawDesc.length > 2000) {
      errors.businessDescription = 'Business description cannot exceed 2,000 characters.';
    }

    const descriptionPreference = input.descriptionPreference || (rawDesc ? 'PROVIDED' : 'UNKNOWN');

    if (Object.keys(errors).length > 0) {
      return { valid: false, errors };
    }

    return {
      valid: true,
      errors: {},
      data: {
        legalName,
        displayName,
        websiteUrl,
        industrySector,
        industryOtherText: industrySector === 'OTHER' ? industryOtherText : undefined,
        countryOfIncorporation: countryOfInc,
        countriesOfOperation: sanitizedCountries,
        employeeCount: empCount,
        derivedSizeBand,
        operatesInternationally,
        businessDescription: rawDesc,
        primaryBusinessActivities: activities,
        activitiesOtherText: this.sanitizeString(input.activitiesOtherText) || undefined,
        organizationType,
        typeOtherText: organizationType === 'OTHER' ? typeOtherText : undefined,
        descriptionPreference,
      },
    };
  }
}
