// ============================================================================
// SKANDA ENTERPRISE GRC: REACT-I18NEXT TYPE AUGMENTATION
// Path: src/types/translation.d.ts
// ============================================================================

import 'react-i18next';

declare module 'react-i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: {
      common: Record<string, any>;
      navigation: Record<string, any>;
      dashboard: Record<string, any>;
      governance: Record<string, any>;
      risk: Record<string, any>;
      compliance: Record<string, any>;
      audit: Record<string, any>;
      policies: Record<string, any>;
      evidence: Record<string, any>;
      assets: Record<string, any>;
      vendors: Record<string, any>;
      privacy: Record<string, any>;
      aiGovernance: Record<string, any>;
      sod: Record<string, any>;
      settings: Record<string, any>;
      notifications: Record<string, any>;
      validation: Record<string, any>;
      reports: Record<string, any>;
    };
  }
}
