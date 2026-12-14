// ============================================================================
// SKANDA TENANT ONBOARDING: FRONTEND API CLIENT V2 (ONB-3)
// Path: src/services/onboarding/onboardingV2Api.ts
//
// Typed API client for Onboarding REST API V2 with optimistic concurrency,
// debounced autosave helpers, and error mapping.
// ============================================================================

export interface CatalogueResponse {
  tenantTier: string;
  industries: string[];
  organizationTypes: string[];
  objectives: Array<{
    code: string;
    titleKey: string;
    descriptionKey: string;
    frameworkType: boolean;
    isEntitled: boolean;
    entitlementNote: string;
  }>;
  estimateFormula: {
    baseMinutes: number;
    perQuestionSeconds: number;
    disclaimer: string;
  };
}

export interface QuestionDefinitionDto {
  id: string;
  stage: number;
  section: string;
  textKey: string;
  helpKey?: string;
  answerType: string;
  options?: Array<{
    value: string;
    labelKey: string;
    descriptionKey?: string;
    labelPlain?: string;
    labelProfessional?: string;
    maturityLevel?: number;
  }>;
  required: boolean;
  condition?: any;
  questionKey?: string;
  plainLanguageWording?: string;
  professionalWording?: string;
  whyAmIBeingAsked?: string;
  frameworkMappings?: Array<{
    framework: string;
    clauseOrControl: string;
    verificationStatus: string;
  }>;
}

export interface OnboardingSessionDto {
  id: string;
  tenantId: string;
  organizationId: string;
  status: string;
  experienceMode: string;
  currentStage: number;
  progressPercentage: number;
  rowVersion: number;
}

export interface ReviewSummaryDto {
  session: OnboardingSessionDto;
  profile: Record<string, { value: any; provenance: string }> | null;
  objectives: Array<{ code: string; isEntitled: boolean; entitlementNote: string }>;
  practiceSummary: {
    disclaimer: string;
    totalPracticesAssessed: number;
    answerCounts: {
      yes: number;
      partially: number;
      no: number;
      notSure: number;
      notApplicable: number;
    };
    gapCount: number;
    scoringDisabled: boolean;
    practices: Array<{
      questionId: string;
      areaKey: string;
      declaredAnswer: string;
      isGap: boolean;
      isUnknownOrNA: boolean;
    }>;
  };
  provenanceRules: Record<string, string>;
}

export class OnboardingV2Api {
  private static baseUrl = '/api/v2/onboarding';

  private static getHeaders(idempotencyKey?: string): HeadersInit {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token') || '';
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }
    return headers;
  }

  public static async getCatalogues(): Promise<CatalogueResponse> {
    const res = await fetch(`${this.baseUrl}/catalogues`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Failed to load catalogues: ${res.statusText}`);
    const json = await res.json();
    return json.data;
  }

  public static async getQuestions(stage: number): Promise<QuestionDefinitionDto[]> {
    const res = await fetch(`${this.baseUrl}/questions/${stage}`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Failed to load questions: ${res.statusText}`);
    const json = await res.json();
    return json.data.questions;
  }

  public static async getOrCreateSession(): Promise<OnboardingSessionDto> {
    const res = await fetch(`${this.baseUrl}/session`, {
      method: 'POST',
      headers: this.getHeaders(`sess-${Date.now()}`),
    });
    if (!res.ok) throw new Error(`Failed to create or get session: ${res.statusText}`);
    const json = await res.json();
    return json.data;
  }

  public static async getSession(id: string): Promise<{ session: OnboardingSessionDto; profile: any; responses: any[] }> {
    const res = await fetch(`${this.baseUrl}/session/${id}`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Failed to get session: ${res.statusText}`);
    const json = await res.json();
    return json.data;
  }

  public static async patchProfile(sessionId: string, profileData: any, expectedVersion?: number): Promise<any> {
    const res = await fetch(`${this.baseUrl}/session/${sessionId}/profile`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify({ ...profileData, expectedVersion }),
    });
    if (res.status === 409) {
      throw new Error('CONCURRENCY_CONFLICT: Another user or tab updated this profile. Please refresh.');
    }
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to update profile');
    }
    const json = await res.json();
    return json.data;
  }

  public static async putResponses(sessionId: string, stage: number, responses: Record<string, any>): Promise<any> {
    const res = await fetch(`${this.baseUrl}/session/${sessionId}/responses`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ stage, responses }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to save responses');
    }
    return res.json();
  }

  public static async completeStage(sessionId: string, stageNumber: number): Promise<OnboardingSessionDto> {
    const res = await fetch(`${this.baseUrl}/session/${sessionId}/stage/${stageNumber}/complete`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Failed to complete stage ${stageNumber}`);
    const json = await res.json();
    return json.data;
  }

  public static async getReviewSummary(sessionId: string): Promise<ReviewSummaryDto> {
    const res = await fetch(`${this.baseUrl}/session/${sessionId}/review`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Failed to get review summary: ${res.statusText}`);
    const json = await res.json();
    return json.data;
  }

  public static async confirmProfile(sessionId: string, approvalBasis?: string): Promise<any> {
    const res = await fetch(`${this.baseUrl}/session/${sessionId}/confirm`, {
      method: 'POST',
      headers: this.getHeaders(`conf-${Date.now()}`),
      body: JSON.stringify({ approvalBasis }),
    });
    if (!res.ok) throw new Error('Failed to confirm profile');
    const json = await res.json();
    return json.data;
  }

  public static async triggerProvisioning(sessionId: string): Promise<any> {
    const res = await fetch(`${this.baseUrl}/session/${sessionId}/provision`, {
      method: 'POST',
      headers: this.getHeaders(`prov-${Date.now()}`),
    });
    const json = await res.json();
    return { status: res.status, ...json };
  }
}
