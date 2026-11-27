import { FileText, CheckSquare, Clock, Server } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { hasDatabaseConfigured } from "@/lib/env";
import { Navbar } from "@/components/navbar";
import { KpiCards, type DashboardKpis } from "@/components/kpi-cards";

export const dynamic = "force-dynamic";

interface RailSummary {
  id: string;
  name: string;
  status: string;
  slaMs: number;
  totalCount: number;
  failedCount: number;
}

interface ComplianceSummary {
  id: string;
  title: string;
  ownerHandle: string;
  dueDate: Date;
  status: string;
  blockerNote: string | null;
}

async function loadDashboardData(): Promise<{
  dbConnected: boolean;
  kpis: DashboardKpis;
  rails: RailSummary[];
  complianceTasks: ComplianceSummary[];
}> {
  const emptyKpis: DashboardKpis = {
    totalPaymentVolume24h: 0,
    totalTransactions24h: 0,
    railBFailureRatePct: 0,
    railBFailedCount: 0,
    railBTotalCount: 0,
    atRiskVolumeUsd: 0,
    blockedOrOverdueComplianceCount: 0,
    blockedComplianceCount: 0,
    overdueComplianceCount: 0,
  };

  if (!hasDatabaseConfigured()) {
    return {
      dbConnected: false,
      kpis: emptyKpis,
      rails: [],
      complianceTasks: [],
    };
  }

  try {
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [railsData, transactions24h, complianceTasks] = await Promise.all([
      prisma.payoutRail.findMany({ orderBy: { name: "asc" } }),
      prisma.transaction.findMany({
        where: { createdAt: { gte: since24h } },
        select: {
          railId: true,
          amountUsd: true,
          status: true,
        },
      }),
      prisma.complianceTask.findMany({ orderBy: { dueDate: "asc" } }),
    ]);

    let totalPaymentVolume24h = 0;
    let atRiskVolumeUsd = 0;

    const statsByRail = new Map<string, { total: number; failed: number }>();

    for (const tx of transactions24h) {
      const amount = Number(tx.amountUsd);
      totalPaymentVolume24h += amount;

      const current = statsByRail.get(tx.railId) ?? { total: 0, failed: 0 };
      current.total += 1;
      if (tx.status === "FAILED") {
        current.failed += 1;
        atRiskVolumeUsd += amount;
      }
      statsByRail.set(tx.railId, current);
    }

    const rails: RailSummary[] = railsData.map((rail) => {
      const counts = statsByRail.get(rail.id) ?? { total: 0, failed: 0 };
      return {
        id: rail.id,
        name: rail.name,
        status: rail.status,
        slaMs: rail.slaMs,
        totalCount: counts.total,
        failedCount: counts.failed,
      };
    });

    const railB = rails.find((r) => r.name.includes("Rail B"));
    const railBTotalCount = railB?.totalCount ?? 0;
    const railBFailedCount = railB?.failedCount ?? 0;
    const railBFailureRatePct =
      railBTotalCount > 0 ? (railBFailedCount / railBTotalCount) * 100 : 0;

    // For At-Risk Volume KPI, highlight Rail B failed volume if Rail B exists,
    // otherwise fall back to total failed volume.
    const railBModel = railsData.find((r) => r.name.includes("Rail B"));
    if (railBModel) {
      let railBFailedVolume = 0;
      for (const tx of transactions24h) {
        if (tx.railId === railBModel.id && tx.status === "FAILED") {
          railBFailedVolume += Number(tx.amountUsd);
        }
      }
      atRiskVolumeUsd = railBFailedVolume;
    }

    const blockedComplianceCount = complianceTasks.filter(
      (t) => t.status === "BLOCKED"
    ).length;
    const overdueComplianceCount = complianceTasks.filter(
      (t) => t.status === "OVERDUE"
    ).length;

    return {
      dbConnected: true,
      kpis: {
        totalPaymentVolume24h,
        totalTransactions24h: transactions24h.length,
        railBFailureRatePct,
        railBFailedCount,
        railBTotalCount,
        atRiskVolumeUsd,
        blockedOrOverdueComplianceCount:
          blockedComplianceCount + overdueComplianceCount,
        blockedComplianceCount,
        overdueComplianceCount,
      },
      rails,
      complianceTasks,
    };
  } catch {
    return {
      dbConnected: false,
      kpis: emptyKpis,
      rails: [],
      complianceTasks: [],
    };
  }
}

export default async function DashboardPage() {
  const { dbConnected, kpis, rails, complianceTasks } =
    await loadDashboardData();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar dbConnected={dbConnected} />

      <main className="mx-auto max-w-7xl space-y-8 px-6 py-8">
        <KpiCards kpis={kpis} dbConnected={dbConnected} />

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-6">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-2 text-indigo-400">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-slate-100">
                      Latest Executive Briefing
                    </h2>
                    <p className="text-xs text-slate-400">
                      PII-redacted AI synthesis of ledger &amp; compliance posture
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-0.5 text-[11px] font-medium text-slate-400">
                  M2 Ready
                </span>
              </div>

              <div className="mt-6 rounded-lg border border-dashed border-slate-800 bg-slate-950/60 p-6 text-center">
                <p className="text-sm font-medium text-slate-300">
                  No executive briefing generated yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Click &ldquo;Generate Executive Digest&rdquo; to synthesize
                  payout rail anomalies, at-risk volume, and compliance
                  escalations.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-6">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2 text-emerald-400">
                    <CheckSquare className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-slate-100">
                      Human-in-the-Loop Approval Queue
                    </h2>
                    <p className="text-xs text-slate-400">
                      Proposed Slack &amp; Linear actions awaiting executive sign-off
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-0.5 text-[11px] font-medium text-slate-400">
                  0 Pending
                </span>
              </div>

              <div className="mt-6 rounded-lg border border-dashed border-slate-800 bg-slate-950/60 p-6 text-center">
                <p className="text-sm font-medium text-slate-300">
                  Approval queue is clear
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Outbound Slack escalations and incident tickets drafted by
                  Quorum will appear here for explicit approval before execution.
                </p>
              </div>
            </div>
          </div>
        </section>

        {dbConnected && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
              <div className="mb-4 flex items-center gap-2">
                <Server className="h-4 w-4 text-slate-400" />
                <h3 className="text-sm font-semibold text-slate-100">
                  Payout Rail Telemetry (24h)
                </h3>
              </div>
              <div className="space-y-3">
                {rails.map((rail) => {
                  const failureRate =
                    rail.totalCount > 0
                      ? ((rail.failedCount / rail.totalCount) * 100).toFixed(2)
                      : "0.00";
                  const isDegraded = rail.status !== "HEALTHY";

                  return (
                    <div
                      key={rail.id}
                      className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-950/60 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-200">
                          {rail.name}
                        </p>
                        <p className="text-xs text-slate-400">
                          {rail.totalCount} txns · {rail.failedCount} failed (
                          {failureRate}%) · SLA {rail.slaMs}ms
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isDegraded
                            ? "border border-rose-500/40 bg-rose-500/10 text-rose-300"
                            : "border border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        }`}
                      >
                        {rail.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
              <div className="mb-4 flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-400" />
                <h3 className="text-sm font-semibold text-slate-100">
                  Compliance Watchlist
                </h3>
              </div>
              <div className="space-y-3">
                {complianceTasks.map((task) => {
                  const isOverdue = task.status === "OVERDUE";
                  return (
                    <div
                      key={task.id}
                      className="rounded-lg border border-slate-800/80 bg-slate-950/60 px-4 py-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium text-slate-200">
                            {task.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            Owner: {task.ownerHandle} · Due{" "}
                            {task.dueDate.toISOString().slice(0, 10)}
                          </p>
                          {task.blockerNote && (
                            <p className="mt-1 text-xs text-amber-300/90">
                              Blocker: {task.blockerNote}
                            </p>
                          )}
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            isOverdue
                              ? "border border-rose-500/40 bg-rose-500/10 text-rose-300"
                              : "border border-amber-500/40 bg-amber-500/10 text-amber-300"
                          }`}
                        >
                          {task.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
