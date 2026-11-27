import {
  Activity,
  AlertTriangle,
  DollarSign,
  ShieldAlert,
} from "lucide-react";

export interface DashboardKpis {
  totalPaymentVolume24h: number;
  totalTransactions24h: number;
  railBFailureRatePct: number;
  railBFailedCount: number;
  railBTotalCount: number;
  atRiskVolumeUsd: number;
  blockedOrOverdueComplianceCount: number;
  blockedComplianceCount: number;
  overdueComplianceCount: number;
}

interface KpiCardsProps {
  kpis: DashboardKpis;
  dbConnected: boolean;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function KpiCards({ kpis, dbConnected }: KpiCardsProps) {
  const railBDegraded = kpis.railBFailureRatePct >= 5;

  return (
    <section aria-label="Executive KPI Overview">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              24h Total Payment Volume
            </span>
            <DollarSign className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-3 text-2xl font-semibold tracking-tight text-slate-50">
            {dbConnected ? formatCurrency(kpis.totalPaymentVolume24h) : "—"}
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            {dbConnected
              ? `${kpis.totalTransactions24h.toLocaleString()} settled & attempted txns`
              : "Connect database to load live TPV"}
          </p>
        </div>

        <div
          className={`rounded-xl border p-5 shadow-sm ${
            railBDegraded
              ? "border-rose-500/40 bg-rose-950/20"
              : "border-slate-800 bg-slate-900/70"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Rail B Failure Rate
            </span>
            <Activity
              className={`h-4 w-4 ${
                railBDegraded ? "text-rose-400" : "text-slate-400"
              }`}
            />
          </div>
          <div
            className={`mt-3 text-2xl font-semibold tracking-tight ${
              railBDegraded ? "text-rose-400" : "text-slate-50"
            }`}
          >
            {dbConnected ? `${kpis.railBFailureRatePct.toFixed(2)}%` : "—"}
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            {dbConnected
              ? `${kpis.railBFailedCount} failed of ${kpis.railBTotalCount} on Partner Bank B`
              : "SLA threshold: < 1.00%"}
          </p>
        </div>

        <div
          className={`rounded-xl border p-5 shadow-sm ${
            kpis.atRiskVolumeUsd > 0
              ? "border-amber-500/40 bg-amber-950/20"
              : "border-slate-800 bg-slate-900/70"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              At-Risk Volume
            </span>
            <AlertTriangle
              className={`h-4 w-4 ${
                kpis.atRiskVolumeUsd > 0 ? "text-amber-400" : "text-slate-400"
              }`}
            />
          </div>
          <div
            className={`mt-3 text-2xl font-semibold tracking-tight ${
              kpis.atRiskVolumeUsd > 0 ? "text-amber-300" : "text-slate-50"
            }`}
          >
            {dbConnected ? formatCurrency(kpis.atRiskVolumeUsd) : "—"}
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            {dbConnected
              ? "Failed volume requiring partner remediation"
              : "Failed payout exposure"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Blocked / Overdue Tasks
            </span>
            <ShieldAlert
              className={`h-4 w-4 ${
                kpis.blockedOrOverdueComplianceCount > 0
                  ? "text-amber-400"
                  : "text-slate-400"
              }`}
            />
          </div>
          <div className="mt-3 text-2xl font-semibold tracking-tight text-slate-50">
            {dbConnected ? kpis.blockedOrOverdueComplianceCount : "—"}
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            {dbConnected
              ? `${kpis.blockedComplianceCount} blocked · ${kpis.overdueComplianceCount} overdue`
              : "Compliance SLA exceptions"}
          </p>
        </div>
      </div>
    </section>
  );
}
