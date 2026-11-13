import React, { useState } from 'react';
import { useGRC } from '../../context/GRCContext';
import { Phase1Registration } from './Phase1Registration';
import { Phase2ScopeSoA } from './Phase2ScopeSoA';
import { Phase3DocGeneration } from './Phase3DocGeneration';
import { Phase4MoUExecution } from './Phase4MoUExecution';
import {
  Building2,
  Layers,
  Sparkles,
  FileSignature,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  RotateCcw,
  UserCheck,
  Crown,
  PlusCircle,
  ExternalLink,
  ChevronRight
} from 'lucide-react';

export const OnboardingWizard: React.FC = () => {
  const {
    currentTenant,
    setActiveModule,
    quickLoginAsAdmin,
    quickLoginAsSuperAdmin,
    startNewEntityOnboarding,
    currentRole
  } = useGRC();
  const currentPhase = currentTenant?.onboardingPhase || 1;

  // Active step inside the wizard
  const [activeStep, setActiveStep] = useState<number>(
    currentPhase > 4 ? 4 : currentPhase
  );

  const steps = [
    {
      num: 1,
      title: 'About your company',
      subtitle: 'Name, address and what you do',
      icon: Building2,
      explain: 'Tell us who you are. This is used on your documents and to suggest what applies to you. If you are not sure about a field, leave it and come back later.'
    },
    {
      num: 2,
      title: 'What to include',
      subtitle: 'Scope and the controls that apply',
      icon: Layers,
      explain: 'Choose which parts of the company the programme covers (the "scope") and which security controls apply. You can change this later.'
    },
    {
      num: 3,
      title: 'Your starter documents',
      subtitle: 'First policies, drafted for you',
      icon: Sparkles,
      explain: 'SKANDA drafts your first policies from your answers. They are drafts: a person in your company must read and approve them before they count.'
    },
    {
      num: 4,
      title: 'Confirm and start',
      subtitle: 'Review and sign the agreement',
      icon: FileSignature,
      explain: 'Check your details and sign the service agreement. After this, your workspace opens and a short tour shows you where everything is.'
    }
  ];

  // Demo shortcuts (switching to sample accounts) are only for demos and testing.
  // Turn them on with ?demo=1 or localStorage skanda_demo_tools=true.
  const showDemoTools = (() => {
    try {
      return new URLSearchParams(window.location.search).get('demo') === '1' || localStorage.getItem('skanda_demo_tools') === 'true';
    } catch {
      return false;
    }
  })();

  const isCurrentTenantComplete = Boolean(
    currentTenant && (currentTenant.onboardingPhase >= 5 || currentTenant.mou?.executed)
  );

  return (
    <div className="p-4 lg:p-8 space-y-6 max-w-6xl mx-auto">
      {/* Simple page header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-primary-700 dark:text-primary-300">Set up your organisation</p>
            <h1 className="text-xl font-semibold text-slate-900 dark:text-white tracking-tight">
              Welcome! Let’s set up {currentTenant?.name && currentTenant.name !== 'New Organization Registration' ? currentTenant.name : 'your workspace'}
            </h1>
            <p className="text-sm text-slate-700 dark:text-slate-300 max-w-3xl">
              Four short steps. Your answers are saved as you go, and you can come back to any finished step.
            </p>
          </div>

          {showDemoTools && (
            <div className="flex flex-wrap items-center gap-2 shrink-0" aria-label="Demo tools">
              <button onClick={quickLoginAsAdmin} className="flex items-center gap-1.5 px-3 h-9 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer" id="btn-quick-admin-login">
                <UserCheck className="w-3.5 h-3.5" /> Demo: sample company
              </button>
              <button onClick={quickLoginAsSuperAdmin} className="flex items-center gap-1.5 px-3 h-9 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer" id="btn-quick-superadmin-login">
                <Crown className="w-3.5 h-3.5" /> Demo: platform admin
              </button>
              <button onClick={startNewEntityOnboarding} className="flex items-center gap-1.5 px-3 h-9 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer" id="btn-register-new-entity">
                <PlusCircle className="w-3.5 h-3.5" /> Start over
              </button>
            </div>
          )}
        </div>

        {isCurrentTenantComplete && (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden /> Setup is complete for {currentTenant?.name}.
            </p>
            <button
              onClick={() => setActiveModule('command_center')}
              className="flex items-center gap-1 px-4 h-9 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold cursor-pointer"
              id="btn-enter-command-center"
            >
              Go to Home <ChevronRight className="w-4 h-4" aria-hidden />
            </button>
          </div>
        )}
      </div>

      {/* Wizard Stepper Progress Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 lg:p-6 shadow-xs transition-colors duration-200">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight">
              Step {activeStep} of 4: {steps[activeStep - 1].title}
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 max-w-3xl">
              {steps[activeStep - 1].explain}
            </p>
          </div>
          {currentTenant?.onboardingPhase === 5 && (
            <div className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Fully Onboarded & Active</span>
            </div>
          )}
        </div>

        {/* 4 Steps Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 [&>button:disabled]:opacity-60 [&>button:disabled]:cursor-not-allowed">
          {steps.map(step => {
            const isCompleted = currentPhase > step.num;
            const isCurrent = activeStep === step.num;
            const StepIcon = step.icon;
            const isLocked = step.num > currentPhase && step.num > activeStep;

            return (
              <button
                key={step.num}
                type="button"
                disabled={isLocked}
                aria-current={isCurrent ? 'step' : undefined}
                title={isLocked ? 'Finish the earlier steps first' : undefined}
                onClick={() => setActiveStep(step.num)}
                className={`p-3 rounded-xl text-left border transition-all flex items-start space-x-3 cursor-pointer ${
                  isCurrent
                    ? 'bg-blue-50/80 dark:bg-blue-950/60 border-blue-500 text-blue-900 dark:text-blue-200 shadow-xs ring-1 ring-blue-500/20'
                    : isCompleted
                    ? 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                    isCompleted
                      ? 'bg-emerald-600 text-white'
                      : isCurrent
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : step.num}
                </div>

                <div className="min-w-0">
                  <div className={`text-xs font-bold truncate ${isCurrent ? 'text-blue-950 dark:text-blue-200' : 'text-[#0F172A] dark:text-white'}`}>{step.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{step.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Render Step Content */}
      <div className="transition-all">
        {activeStep === 1 && (
          <Phase1Registration onComplete={() => setActiveStep(2)} />
        )}
        {activeStep === 2 && (
          <Phase2ScopeSoA
            onBack={() => setActiveStep(1)}
            onComplete={() => setActiveStep(3)}
          />
        )}
        {activeStep === 3 && (
          <Phase3DocGeneration
            onBack={() => setActiveStep(2)}
            onComplete={() => setActiveStep(4)}
          />
        )}
        {activeStep === 4 && (
          <Phase4MoUExecution
            onBack={() => setActiveStep(3)}
            onComplete={() => {
              setActiveStep(4);
            }}
          />
        )}
      </div>
    </div>
  );
};
