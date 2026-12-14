// ============================================================================
// SKANDA TENANT ONBOARDING: PROVISIONING SAGA TEST SUITE (ONB-2)
// Path: tests/onboarding/provisioning-saga.test.ts
//
// Tests for idempotent, resumable multi-step provisioning saga:
// 1. Full successful 5-step execution
// 2. Idempotency key semantics (same key -> same job, no duplicate execution)
// 3. Different key -> distinct job
// 4. Failure injection at step boundaries
// 5. Resumable execution (skips previously completed steps on retry)
// 6. Reverse-order compensations
// 7. Entitlement verification enforcement
// ============================================================================

import { describe, it, expect, beforeEach, runAllSuites } from './test-helper.js';
import { ProvisioningSaga, type StepDefinition } from '../../server/services/onboarding/saga/ProvisioningSaga.js';
import { EntitlementPort } from '../../server/services/onboarding/EntitlementPort.js';
import type { IOnboardingRepository } from '../../server/services/onboarding/repositories/IOnboardingRepository.js';
import type {
  ProvisioningJob,
  ProvisioningJobStatus,
  ModuleActivation,
  NavPlacement,
  OnboardingSession,
  OrganizationProfile,
  ProfileVersion,
  QuestionnaireResponse,
} from '../../server/services/onboarding/types.js';

// In-memory mock repository for saga testing
class MockSagaRepository implements IOnboardingRepository {
  public jobs: Map<string, ProvisioningJob> = new Map();
  public moduleActivations: Map<string, ModuleActivation> = new Map();

  findJobByIdempotencyKey(tenantId: string, idempotencyKey: string): ProvisioningJob | null {
    for (const job of this.jobs.values()) {
      if (job.tenantId === tenantId && job.idempotencyKey === idempotencyKey) {
        return { ...job };
      }
    }
    return null;
  }

  createProvisioningJob(job: any): ProvisioningJob {
    const id = `job-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const fullJob: ProvisioningJob = {
      id,
      idempotencyKey: job.idempotencyKey,
      sessionId: job.sessionId,
      tenantId: job.tenantId,
      status: job.status,
      currentStep: job.currentStep,
      stepStateJson: job.stepStateJson,
      resultSummaryJson: job.resultSummaryJson || null,
      errorMessage: job.errorMessage || null,
      attemptCount: job.attemptCount || 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedAt: null,
    };
    this.jobs.set(id, fullJob);
    return { ...fullJob };
  }

  updateProvisioningJobStatus(
    tenantId: string,
    jobId: string,
    status: ProvisioningJobStatus,
    stepState: Record<string, unknown>,
    currentStep?: string | null,
    errorMessage?: string | null,
    resultSummary?: Record<string, unknown> | null
  ): ProvisioningJob {
    const job = this.jobs.get(jobId);
    if (!job || job.tenantId !== tenantId) {
      throw new Error(`Job '${jobId}' not found for tenant '${tenantId}'`);
    }

    job.status = status;
    job.stepStateJson = JSON.stringify(stepState);
    if (currentStep !== undefined) job.currentStep = currentStep;
    if (errorMessage !== undefined) job.errorMessage = errorMessage;
    if (resultSummary !== undefined) job.resultSummaryJson = JSON.stringify(resultSummary);
    job.updatedAt = new Date().toISOString();
    if (status === 'COMPLETED') {
      job.completedAt = new Date().toISOString();
    }
    this.jobs.set(jobId, job);
    return { ...job };
  }

  setModuleActivation(
    tenantId: string,
    moduleId: string,
    isActivated: boolean,
    navPlacement: NavPlacement,
    actorEmail: string
  ): ModuleActivation {
    const key = `${tenantId}:${moduleId}`;
    const mod: ModuleActivation = {
      id: `act-${moduleId}`,
      tenantId,
      moduleId,
      isActivated,
      activatedAt: new Date().toISOString(),
      activatedBy: actorEmail,
      navPlacement,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.moduleActivations.set(key, mod);
    return mod;
  }

  listModuleActivations(tenantId: string): ModuleActivation[] {
    return Array.from(this.moduleActivations.values()).filter((m) => m.tenantId === tenantId);
  }

  // Stubs for unused repository methods in saga
  findSessionById(): any { return null; }
  findActiveSession(): any { return null; }
  createSession(): any { return null; }
  updateSessionStatus(): any { return null; }
  updateSessionProgress(): any { return null; }
  findProfileBySessionId(): any { return null; }
  saveProfile(): any { return null; }
  createProfileVersion(): any { return null; }
  listProfileVersions(): any { return []; }
  getProfileVersion(): any { return null; }
  saveResponse(): any { return null; }
  listResponsesBySession(): any { return []; }
}

describe('ProvisioningSaga (Idempotence, Resume, Compensations)', () => {
  let repo: MockSagaRepository;
  let entitlementPort: EntitlementPort;

  beforeEach(() => {
    repo = new MockSagaRepository();
    // Entitlement mock providing PRO tier for test tenant
    entitlementPort = new EntitlementPort((tenantId) => ({
      tenantId,
      saasTier: 'PRO',
      isActive: true,
      features: ['risk_management', 'internal_controls'],
    }));
  });

  it('successfully executes all default saga steps to COMPLETED', async () => {
    const saga = new ProvisioningSaga(repo, entitlementPort);

    const job = await saga.execute({
      tenantId: 'tenant-saga-1',
      sessionId: 'sess-1',
      primaryFrameworkCode: 'ISO27001',
      selectedModules: ['risk_management', 'internal_controls'],
      actorEmail: 'admin@acme.com',
      actorRole: 'TENANT_ADMIN',
      idempotencyKey: 'idemp-saga-001',
    });

    expect(job.status).toBe('COMPLETED');
    expect(job.completedAt).toBeDefined();

    const summary = JSON.parse(job.resultSummaryJson!);
    expect(summary.INITIALIZE_PROGRAMS.framework).toBe('ISO27001');
    expect(summary.INITIALIZE_CONTROLS.controlsCount).toBe(114);
    expect(summary.INITIALIZE_PROCESSES.processes).toContain('risk_assessment');
    expect(summary.INITIALIZE_APPLICATIONS.systemInventoryCount).toBe(1);
    expect(summary.ACTIVATE_MODULES.activatedModules).toEqual(['risk_management', 'internal_controls']);

    // Check module activations in repo
    const activations = repo.listModuleActivations('tenant-saga-1');
    expect(activations.length).toBe(2);
    expect(activations.some((m) => m.moduleId === 'risk_management' && m.isActivated)).toBe(true);
  });

  it('guarantees idempotency: multiple calls with same key produce same result without re-executing', async () => {
    const saga = new ProvisioningSaga(repo, entitlementPort);

    const firstJob = await saga.execute({
      tenantId: 'tenant-saga-1',
      sessionId: 'sess-1',
      primaryFrameworkCode: 'ISO27001',
      actorEmail: 'admin@acme.com',
      actorRole: 'TENANT_ADMIN',
      idempotencyKey: 'idemp-duplicate-test',
    });

    expect(firstJob.status).toBe('COMPLETED');

    // Second call with same idempotency key
    const secondJob = await saga.execute({
      tenantId: 'tenant-saga-1',
      sessionId: 'sess-1',
      primaryFrameworkCode: 'ISO27001',
      actorEmail: 'admin@acme.com',
      actorRole: 'TENANT_ADMIN',
      idempotencyKey: 'idemp-duplicate-test',
    });

    expect(secondJob.id).toBe(firstJob.id);
    expect(secondJob.status).toBe('COMPLETED');
    expect(secondJob.createdAt).toBe(firstJob.createdAt);
  });

  it('produces distinct jobs for different idempotency keys', async () => {
    const saga = new ProvisioningSaga(repo, entitlementPort);

    const jobA = await saga.execute({
      tenantId: 'tenant-saga-1',
      sessionId: 'sess-1',
      primaryFrameworkCode: 'ISO27001',
      actorEmail: 'admin@acme.com',
      actorRole: 'TENANT_ADMIN',
      idempotencyKey: 'key-AAA',
    });

    const jobB = await saga.execute({
      tenantId: 'tenant-saga-1',
      sessionId: 'sess-2',
      primaryFrameworkCode: 'SOC2',
      actorEmail: 'admin@acme.com',
      actorRole: 'TENANT_ADMIN',
      idempotencyKey: 'key-BBB',
    });

    expect(jobA.id).not.toBe(jobB.id);
    expect(jobA.idempotencyKey).toBe('key-AAA');
    expect(jobB.idempotencyKey).toBe('key-BBB');
  });

  it('handles injected step failure and marks job FAILED with error state', async () => {
    const saga = new ProvisioningSaga(repo, entitlementPort);

    await expect(
      saga.execute(
        {
          tenantId: 'tenant-saga-1',
          sessionId: 'sess-1',
          primaryFrameworkCode: 'ISO27001',
          actorEmail: 'admin@acme.com',
          actorRole: 'TENANT_ADMIN',
          idempotencyKey: 'idemp-fail-inject',
        },
        { failAtStep: 'INITIALIZE_CONTROLS' }
      )
    ).rejects.toThrow(/Step 'INITIALIZE_CONTROLS' failed/);

    const savedJob = repo.findJobByIdempotencyKey('tenant-saga-1', 'idemp-fail-inject');
    expect(savedJob).toBeDefined();
    expect(savedJob!.status).toBe('FAILED');
    expect(savedJob!.currentStep).toBe('INITIALIZE_CONTROLS');
    expect(savedJob!.errorMessage).toContain('Injected test failure');

    const stepState = JSON.parse(savedJob!.stepStateJson);
    expect(stepState.INITIALIZE_PROGRAMS.status).toBe('COMPLETED');
    expect(stepState.INITIALIZE_CONTROLS.status).toBe('PENDING');
  });

  it('resumes from failed step on retry, reusing previous step output', async () => {
    let programExecutions = 0;
    let controlsExecutions = 0;

    const customSteps: StepDefinition[] = [
      {
        name: 'STEP_1_PROG',
        execute: async () => {
          programExecutions++;
          return { doneProg: true };
        },
        compensate: async () => {},
      },
      {
        name: 'STEP_2_CTRL',
        execute: async () => {
          controlsExecutions++;
          if (controlsExecutions === 1) {
            throw new Error('Transient network error on controls');
          }
          return { doneCtrl: true };
        },
        compensate: async () => {},
      },
    ];

    const saga = new ProvisioningSaga(repo, entitlementPort, customSteps);

    // First attempt fails at step 2
    await expect(
      saga.execute({
        tenantId: 'tenant-saga-1',
        sessionId: 'sess-1',
        primaryFrameworkCode: 'ISO27001',
        actorEmail: 'admin@acme.com',
        actorRole: 'TENANT_ADMIN',
        idempotencyKey: 'resumable-saga-key',
      })
    ).rejects.toThrow(/Transient network error on controls/);

    expect(programExecutions).toBe(1);
    expect(controlsExecutions).toBe(1);

    // Second attempt resumes
    const completedJob = await saga.execute({
      tenantId: 'tenant-saga-1',
      sessionId: 'sess-1',
      primaryFrameworkCode: 'ISO27001',
      actorEmail: 'admin@acme.com',
      actorRole: 'TENANT_ADMIN',
      idempotencyKey: 'resumable-saga-key',
    });

    expect(completedJob.status).toBe('COMPLETED');
    // Step 1 was NOT re-executed because its output was replayed from persisted state!
    expect(programExecutions).toBe(1);
    // Step 2 was executed on retry and succeeded!
    expect(controlsExecutions).toBe(2);
  });

  it('executes reverse compensations when failure compensation is triggered', async () => {
    const compensationOrder: string[] = [];

    const customSteps: StepDefinition[] = [
      {
        name: 'STEP_ALPHA',
        execute: async () => ({ alpha: 1 }),
        compensate: async () => {
          compensationOrder.push('STEP_ALPHA');
        },
      },
      {
        name: 'STEP_BETA',
        execute: async () => ({ beta: 2 }),
        compensate: async () => {
          compensationOrder.push('STEP_BETA');
        },
      },
      {
        name: 'STEP_GAMMA',
        execute: async () => {
          throw new Error('Failure in Gamma');
        },
        compensate: async () => {
          compensationOrder.push('STEP_GAMMA');
        },
      },
    ];

    const saga = new ProvisioningSaga(repo, entitlementPort, customSteps);

    await expect(
      saga.execute(
        {
          tenantId: 'tenant-saga-1',
          sessionId: 'sess-1',
          primaryFrameworkCode: 'ISO27001',
          actorEmail: 'admin@acme.com',
          actorRole: 'TENANT_ADMIN',
          idempotencyKey: 'comp-test-key',
        },
        { autoCompensateOnFailure: true }
      )
    ).rejects.toThrow(/Failure in Gamma/);

    // Compensations must run in reverse order of completed steps: BETA then ALPHA
    expect(compensationOrder).toEqual(['STEP_BETA', 'STEP_ALPHA']);
  });

  it('rejects execution if tenant is not entitled to framework', async () => {
    // Free tier tenant attempting to provision ISO42001 (which requires ENTERPRISE)
    const freePort = new EntitlementPort(() => ({ saasTier: 'FREE' }));
    const saga = new ProvisioningSaga(repo, freePort);

    await expect(
      saga.execute({
        tenantId: 'tenant-free',
        sessionId: 'sess-1',
        primaryFrameworkCode: 'ISO42001',
        actorEmail: 'admin@free.com',
        actorRole: 'TENANT_ADMIN',
        idempotencyKey: 'unentitled-test',
      })
    ).rejects.toThrow(/is not included in the STARTER tier|requires an ENTERPRISE subscription tier/);
  });
});

runAllSuites();

