"use client";

import { useState } from "react";
import { ShieldCheck, Database, Sparkles, CheckCircle2 } from "lucide-react";

interface NavbarProps {
  dbConnected: boolean;
}

export function Navbar({ dbConnected }: NavbarProps) {
  const [digestNotice, setDigestNotice] = useState(false);

  const handleGenerateDigest = () => {
    setDigestNotice(true);
    setTimeout(() => setDigestNotice(false), 3500);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-indigo-400">
            <span className="text-sm font-bold tracking-tight">Q</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-slate-100">
                Quorum
              </h1>
              <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-slate-400">
                AI Chief of Staff
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Fintech Ledger &amp; Compliance Command Center
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs">
            <Database
              className={`h-3.5 w-3.5 ${
                dbConnected ? "text-emerald-400" : "text-amber-400"
              }`}
            />
            <span
              className={dbConnected ? "text-emerald-300" : "text-amber-300"}
            >
              {dbConnected ? "DB Connected" : "DB Unconfigured"}
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-300">
            <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" />
            <span>PII Guardrail Active</span>
          </div>

          <button
            type="button"
            onClick={handleGenerateDigest}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 focus:ring-offset-slate-950"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Generate Executive Digest</span>
          </button>
        </div>
      </div>

      {digestNotice && (
        <div className="border-t border-indigo-500/20 bg-indigo-950/50 px-6 py-2">
          <div className="mx-auto flex max-w-7xl items-center gap-2 text-xs text-indigo-200">
            <CheckCircle2 className="h-3.5 w-3.5 text-indigo-400" />
            <span>
              Executive Digest synthesis is staged for Milestone 2 wiring. Live
              Postgres telemetry is active below.
            </span>
          </div>
        </div>
      )}
    </header>
  );
}
