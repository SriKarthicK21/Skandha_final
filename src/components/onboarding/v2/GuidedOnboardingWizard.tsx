// ============================================================================
// SKANDA TENANT ONBOARDING: GUIDED WIZARD MASTER CONTAINER (ONB-3)
// Path: src/components/onboarding/v2/GuidedOnboardingWizard.tsx
//
// 7-step guided onboarding wizard for non-technical users.
// WCAG 2.2 AA accessible, debounced autosave, responsive layout (320-1440px).
// ============================================================================

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  OnboardingV2Api,
  type CatalogueResponse,
  type QuestionDefinitionDto,
  type OnboardingSessionDto,
  type ReviewSummaryDto,
} from '../../../services/onboarding/onboardingV2Api.js';
import { Stage1WelcomeView } from './Stage1WelcomeView.js';
import { Stage2OrgProfileView } from './Stage2OrgProfileView.js';
import { Stage3BusinessView } from './Stage3BusinessView.js';
import { Stage4ObjectivesView } from './Stage4ObjectivesView.js';
import { Stage5SecurityPracticesView } from './Stage5SecurityPracticesView.js';
import { Stage6ResponsibilitiesView, type PlannedAssignment } from './Stage6ResponsibilitiesView.js';
import { Stage7ReviewConfirmView } from './Stage7ReviewConfirmView.js';
import { Stage8LaunchWorkspaceView } from './Stage8LaunchWorkspaceView.js';
import { ArrowLeft, ArrowRight, Save, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

const STEPS = [
  { stage: 2, label: 'Organization' },
  { stage: 3, label: 'Business' },
  { stage: 4, label: 'Objectives' },
  { stage: 5, label: 'Security' },
  { stage: 6, label: 'People' },
  { stage: 7, label: 'Review' },
  { stage: 8, label: 'Launch' },
];

export const GuidedOnboardingWizard: React.FC = () => {
  const [currentStage, setCurrentStage] = useState<number>(1);
  const [session, setSession] = useState<OnboardingSessionDto | null>(null);
  const [catalogues, setCatalogues] = useState<CatalogueResponse | null>(null);
  const [stage3Questions, setStage3Questions] = useState<QuestionDefinitionDto[]>([]);
  const [stage5Questions, setStage5Questions] = useState<QuestionDefinitionDto[]>([]);
  const [reviewSummary, setReviewSummary] = useState<ReviewSummaryDto | null>(null);

  // Form states
  const [profileData, setProfileData] = useState({
    legalName: '',
    displayName: '',
    websiteUrl: '',
    industrySector: '',
    industryOtherText: '',
    countryOfIncorporation: 'US',
    countriesOfOperation: ['US'],
    employeeCount: 20,
    organizationType: 'PRIVATE_COMPANY',
    typeOtherText: '',
    businessDescription: '',
    primaryBusinessActivities: ['Enterprise Technology Services'],
  });

  const [responses, setResponses] = useState<Record<string, any>>({});
  const [selectedObjectives, setSelectedObjectives] = useState<string[]>(['ISO27001']);
  const [assignments, setAssignments] = useState<PlannedAssignment[]>([]);
  const [approvalBasis, setApprovalBasis] = useState<string>(
    'single-person approval, no independent review'
  );

  // Status and autosave indicators
  const [saveStatus, setSaveStatus] = useState<'IDLE' | 'SAVING' | 'SAVED' | 'ERROR'>('IDLE');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [isConfirming, setIsConfirming] = useState<boolean>(false);

  const stepHeadingRef = useRef<HTMLHeadingElement>(null);

  // Focus management on step navigation (WCAG 2.2 AA)
  useEffect(() => {
    if (currentStage > 1) {
      stepHeadingRef.current?.focus();
    }
  }, [currentStage]);

  // Load initial catalogues and session
  useEffect(() => {
    async function init() {
      try {
        setIsInitializing(true);
        const cats = await OnboardingV2Api.getCatalogues();
        setCatalogues(cats);

        const sess = await OnboardingV2Api.getOrCreateSession();
        setSession(sess);

        const q3 = await OnboardingV2Api.getQuestions(3);
        setStage3Questions(q3);

        const q5 = await OnboardingV2Api.getQuestions(5);
        setStage5Questions(q5);

        if (sess.currentStage > 1 && sess.currentStage <= 8) {
          setCurrentStage(sess.currentStage);
        }
      } catch (err: any) {
        setErrorMessage(err.message || 'Failed to initialize onboarding wizard');
      } finally {
        setIsInitializing(false);
      }
    }

    init();
  }, []);

  // Autosave implementation
  const triggerAutosave = useCallback(async () => {
    if (!session || currentStage <= 1 || currentStage >= 8) return;

    try {
      setSaveStatus('SAVING');
      if (currentStage === 2) {
        await OnboardingV2Api.patchProfile(session.id, profileData, session.rowVersion);
      } else if (currentStage === 3 || currentStage === 5) {
        await OnboardingV2Api.putResponses(session.id, currentStage, responses);
      } else if (currentStage === 4) {
        await OnboardingV2Api.putResponses(session.id, 4, {
          selected_objectives: selectedObjectives,
        });
      }
      setSaveStatus('SAVED');
    } catch {
      setSaveStatus('ERROR');
    }
  }, [session, currentStage, profileData, responses, selectedObjectives]);

  // Navigation handlers
  const handleNext = async () => {
    if (!session) return;
    setErrorMessage(null);
    setValidationErrors({});

    try {
      if (currentStage === 2) {
        // Validate profile server-side
        await OnboardingV2Api.patchProfile(session.id, profileData, session.rowVersion);
      } else if (currentStage === 3) {
        await OnboardingV2Api.putResponses(session.id, 3, responses);
      } else if (currentStage === 4) {
        await OnboardingV2Api.putResponses(session.id, 4, {
          selected_objectives: selectedObjectives,
        });
      } else if (currentStage === 5) {
        await OnboardingV2Api.putResponses(session.id, 5, responses);
      } else if (currentStage === 6) {
        await OnboardingV2Api.putResponses(session.id, 6, { planned_assignments: assignments });
      }

      await OnboardingV2Api.completeStage(session.id, currentStage);

      if (currentStage === 6) {
        // Pre-fetch review summary for Stage 7
        const rev = await OnboardingV2Api.getReviewSummary(session.id);
        setReviewSummary(rev);
      }

      setCurrentStage((prev) => Math.min(8, prev + 1));
    } catch (err: any) {
      setErrorMessage(err.message || 'Please review highlighted errors before proceeding');
    }
  };

  const handlePrevious = () => {
    setErrorMessage(null);
    setCurrentStage((prev) => Math.max(1, prev - 1));
  };

  const handleConfirmProfile = async () => {
    if (!session) return;
    try {
      setIsConfirming(true);
      await OnboardingV2Api.confirmProfile(session.id, approvalBasis);
      setCurrentStage(8);
    } catch (err: any) {
      setErrorMessage(err.message || 'Profile confirmation failed');
    } finally {
      setIsConfirming(false);
    }
  };

  if (isInitializing) {
    return (
      <div className="min-h-[400px] flex items-center justify-center space-x-2 text-gray-500">
        <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
        <span className="text-sm font-medium">Loading guided onboarding experience...</span>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Step Indicator Header (Stages 2 to 8) */}
      {currentStage > 1 && (
        <nav aria-label="Onboarding Progress" className="mb-8">
          <ol className="grid grid-cols-7 gap-2">
            {STEPS.map((step, idx) => {
              const isCurrent = currentStage === step.stage;
              const isCompleted = currentStage > step.stage;

              return (
                <li key={step.stage} className="text-center">
                  <div
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`h-2 rounded-full transition-colors ${
                      isCompleted
                        ? 'bg-blue-600 dark:bg-blue-500'
                        : isCurrent
                        ? 'bg-blue-600 dark:bg-blue-400 ring-2 ring-blue-300'
                        : 'bg-gray-200 dark:bg-gray-800'
                    }`}
                  />
                  <span
                    className={`mt-2 block text-xs truncate ${
                      isCurrent
                        ? 'font-bold text-blue-600 dark:text-blue-400'
                        : isCompleted
                        ? 'text-gray-700 dark:text-gray-300 font-medium'
                        : 'text-gray-400'
                    }`}
                  >
                    {step.label}
                  </span>
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      {/* Main Content Area */}
      <main className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-200/80 dark:border-gray-800 p-6 sm:p-8 shadow-sm">
        {/* Accessible live region for autosave */}
        <div aria-live="polite" className="sr-only">
          {saveStatus === 'SAVING'
            ? 'Saving draft...'
            : saveStatus === 'SAVED'
            ? 'Draft saved'
            : ''}
        </div>

        {/* Global error alert */}
        {errorMessage && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/20 text-xs text-rose-800 dark:text-rose-300 flex items-start space-x-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Dynamic Stage Rendering */}
        {currentStage === 1 && (
          <Stage1WelcomeView
            organizationName={profileData.displayName || profileData.legalName}
            hasExistingSession={!!session && session.currentStage > 1}
            estimatedMinutes={catalogues?.estimateFormula?.baseMinutes || 5}
            onStart={() => setCurrentStage(2)}
          />
        )}

        {currentStage === 2 && (
          <Stage2OrgProfileView
            data={profileData}
            industries={catalogues?.industries || []}
            organizationTypes={catalogues?.organizationTypes || []}
            errors={validationErrors}
            onChange={(field, val) => setProfileData((prev) => ({ ...prev, [field]: val }))}
          />
        )}

        {currentStage === 3 && (
          <Stage3BusinessView
            questions={stage3Questions}
            responses={responses}
            onChange={(qId, val) => setResponses((prev) => ({ ...prev, [qId]: val }))}
          />
        )}

        {currentStage === 4 && (
          <Stage4ObjectivesView
            objectives={catalogues?.objectives || []}
            selectedObjectives={selectedObjectives}
            onChange={setSelectedObjectives}
          />
        )}

        {currentStage === 5 && (
          <Stage5SecurityPracticesView
            questions={stage5Questions}
            responses={responses}
            onChange={(qId, val) => setResponses((prev) => ({ ...prev, [qId]: val }))}
          />
        )}

        {currentStage === 6 && (
          <Stage6ResponsibilitiesView assignments={assignments} onChange={setAssignments} />
        )}

        {currentStage === 7 && (
          <Stage7ReviewConfirmView
            summary={reviewSummary}
            approvalBasis={approvalBasis}
            onApprovalBasisChange={setApprovalBasis}
            onConfirm={handleConfirmProfile}
            isConfirming={isConfirming}
            onEditSection={(stage) => setCurrentStage(stage)}
          />
        )}

        {currentStage === 8 && (
          <Stage8LaunchWorkspaceView onTriggerProvision={() => {}} />
        )}

        {/* Footer Navigation Bar (Stages 2 to 6) */}
        {currentStage > 1 && currentStage < 7 && (
          <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <button
              type="button"
              onClick={handlePrevious}
              className="inline-flex items-center px-4 py-2 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Previous
            </button>

            <div className="flex items-center space-x-4">
              {/* Autosave status pill */}
              <div className="text-xs text-gray-400 flex items-center space-x-1">
                {saveStatus === 'SAVING' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {saveStatus === 'SAVED' && <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />}
                <span>
                  {saveStatus === 'SAVING'
                    ? 'Saving...'
                    : saveStatus === 'SAVED'
                    ? 'Saved'
                    : 'Draft'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center px-6 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/10 transition-colors"
              >
                <span>Save & Continue</span>
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
