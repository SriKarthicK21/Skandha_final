/**
 * SKANDA Enterprise GRC Command Centre
 * dashboardRoutes.ts
 *
 * Express REST API router providing modular endpoints for Executive Metrics,
 * Risk Intelligence, Compliance Health, AI Insights, and Compliance Timeline.
 */

import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { ExecutiveMetricsService } from './services/dashboard/ExecutiveMetricsService.js';
import { RiskIntelligenceService } from './services/dashboard/RiskIntelligenceService.js';
import { ComplianceHealthService } from './services/dashboard/ComplianceHealthService.js';
import { AIInsightsService } from './services/dashboard/AIInsightsService.js';
import { ContinuousComplianceTimelineService } from './services/dashboard/ContinuousComplianceTimelineService.js';

export const dashboardRouter = Router();

const DB_PATH = path.join(process.cwd(), 'data', 'grc_database.json');

function loadGrcDb(): any {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('[Dashboard API] Error reading GRC database:', err);
  }
  return {
    tenantId: 'tenant_skanda',
    lastSyncedAt: new Date().toISOString(),
    state: { tenants: [], risks: [], evidence: [], findings: [], controls: [] }
  };
}

function resolveTenantId(req: Request): string {
  const headerTenant = req.headers['x-tenant-id'] as string;
  const queryTenant = req.query.tenantId as string;
  return headerTenant || queryTenant || 'tenant_skanda';
}

/**
 * 1. Executive Metrics API (6 KPIs with 7d, 30d, 90d, quarterly, ytd periods)
 */
dashboardRouter.get('/executive-metrics', (req: Request, res: Response) => {
  const tenantId = resolveTenantId(req);
  const period = (req.query.period as any) || '30d';
  const db = loadGrcDb();
  const result = ExecutiveMetricsService.calculateExecutiveMetrics(tenantId, db, period);
  res.json({ success: true, ...result });
});

/**
 * 2. Enterprise Risk Intelligence API (5x5 Heatmap, Inherent vs Residual, Dept distribution)
 */
dashboardRouter.get('/risk-intelligence', (req: Request, res: Response) => {
  const tenantId = resolveTenantId(req);
  const db = loadGrcDb();
  const result = RiskIntelligenceService.getRiskIntelligence(tenantId, db);
  res.json({ success: true, ...result });
});

/**
 * 3. Continuous Compliance Health API (11 Frameworks with weighted aggregation)
 */
dashboardRouter.get('/compliance-health', (req: Request, res: Response) => {
  const tenantId = resolveTenantId(req);
  const db = loadGrcDb();
  const result = ComplianceHealthService.getComplianceHealth(tenantId, db);
  res.json({ success: true, ...result });
});

/**
 * 4. AI GRC Intelligence & Recommendations API
 */
dashboardRouter.get('/ai-insights', (req: Request, res: Response) => {
  const tenantId = resolveTenantId(req);
  const db = loadGrcDb();
  const result = AIInsightsService.getAIInsights(tenantId, db);
  res.json({ success: true, ...result });
});

/**
 * 5. Continuous Compliance Timeline API
 */
dashboardRouter.get('/timeline', (req: Request, res: Response) => {
  const tenantId = resolveTenantId(req);
  const category = req.query.category as string;
  const department = req.query.department as string;
  const search = req.query.search as string;
  const db = loadGrcDb();
  const result = ContinuousComplianceTimelineService.getTimeline(tenantId, db, category, department, search);
  res.json({ success: true, ...result });
});

/**
 * 6. Consolidated Command Centre Summary API
 */
dashboardRouter.get('/summary', (req: Request, res: Response) => {
  const tenantId = resolveTenantId(req);
  const db = loadGrcDb();
  const exec = ExecutiveMetricsService.calculateExecutiveMetrics(tenantId, db);
  const risk = RiskIntelligenceService.getRiskIntelligence(tenantId, db);
  const comp = ComplianceHealthService.getComplianceHealth(tenantId, db);
  const ai = AIInsightsService.getAIInsights(tenantId, db);

  res.json({
    success: true,
    tenantId,
    timestamp: new Date().toISOString(),
    executiveSummary: exec.summary,
    kpis: exec.kpis,
    riskMetrics: risk.metrics,
    complianceWeightedScore: comp.deterministicWeightedScore,
    frameworksCount: comp.frameworksCount,
    criticalInsightsCount: ai.criticalInsights.length,
    recommendedActionsCount: ai.recommendedActions.length
  });
});
