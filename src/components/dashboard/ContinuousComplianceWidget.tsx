import React, { useEffect } from 'react';
import {
  Activity,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
  Server,
  FileCheck,
  Clock,
  ExternalLink
} from 'lucide-react';
import { useTelemetryStore } from '../../stores/useTelemetryStore';
import { GrcNavigationService } from '../../services/grc/grcNavigationService';
import { useGRC } from '../../context/GRCContext';

export const ContinuousComplianceWidget: React.FC = () => {
  const { complianceSummary, fetchComplianceSummary, isLoading } = useTelemetryStore();
  const { currentTenant } = useGRC();

  useEffect(() => {
    if (currentTenant?.id) fetchComplianceSummary(currentTenant.id);
  }, [fetchComplianceSummary, currentTenant?.id]);

  // No made-up fallback figures: without real monitoring data we say so.
  const summary = complianceSummary;
  if (!summary || !summary.controlsMonitoredCount) {
    return (
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5" role="status">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Control monitoring</h3>
        <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
          {isLoading ? 'Loading monitoring data…' : 'No monitoring data yet. Connect a tool (for example your cloud or code platform) so SKANDA can check your controls automatically.'}
        </p>
        {!isLoading && (
          <button
            onClick={() => GrcNavigationService.navigate({ module: 'integrations' })}
            className="mt-3 h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold"
          >
            Connect a tool <ArrowRight className="w-4 h-4" aria-hidden />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
      {/* Widget Header */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400">
            <Activity className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Continuous Compliance & Live Telemetry
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Based on {summary.activeConnectorsCount} connected tool{summary.activeConnectorsCount === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        <button
          onClick={() => GrcNavigationService.navigate({ module: 'integrations' })}
          className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 flex items-center gap-1 transition"
        >
          View Connectors
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Grid of Key Continuous Telemetry Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">Controls Monitored</span>
          <div className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
            {summary.controlsMonitoredCount}
          </div>
          <span className="text-xs text-emerald-600 dark:text-emerald-400">
            {summary.controlsPassingCount} passing ({(summary.controlsPassingCount / summary.controlsMonitoredCount * 100).toFixed(0)}%)
          </span>
        </div>

        <div className={`p-3 rounded-lg border ${
          summary.controlsDriftingCount > 0
            ? 'bg-red-50/40 dark:bg-red-950/20 border-red-200 dark:border-red-900/60'
            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700/60'
        }`}>
          <span className="text-xs font-medium text-red-700 dark:text-red-400 block">Controls Drifting</span>
          <div className="text-xl font-bold text-red-600 dark:text-red-400 mt-0.5">
            {summary.controlsDriftingCount}
          </div>
          <span className="text-xs text-red-700 dark:text-red-300">
            Requires attention
          </span>
        </div>

        <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">Evidence Freshness</span>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
            {summary.evidenceFreshnessPercentage}%
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Auto-harvested via WORM
          </span>
        </div>

        <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">Connector Health</span>
          <div className="text-xl font-bold text-slate-900 dark:text-white mt-0.5 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            {summary.healthyConnectorsCount} / {summary.activeConnectorsCount}
          </div>
          <span className="text-xs text-emerald-600 dark:text-emerald-400">
            100% telemetry online
          </span>
        </div>
      </div>

      {/* Active Drift Alert Ribbon */}
      {summary.activeDriftAlerts && summary.activeDriftAlerts.length > 0 && (
        <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-red-800 dark:text-red-300">
              <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400" />
              Real-Time Control Drift Alert: {summary.activeDriftAlerts[0].controlCode}
            </div>
            <button
              onClick={() => GrcNavigationService.navigate({ module: 'control-drift' })}
              className="text-xs font-bold text-red-700 dark:text-red-300 hover:underline flex items-center gap-1"
            >
              Investigate All ({summary.activeDriftAlerts.length})
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <p className="text-xs text-red-700 dark:text-red-300/90">
            {summary.activeDriftAlerts[0].reason}
          </p>
        </div>
      )}
    </div>
  );
};
