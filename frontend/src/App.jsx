import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Clock,
  Database,
  FolderTree,
  RefreshCw,
  Server,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  API_BASE_URL,
  APP_INFO,
  ROADMAP_PHASES,
  TECH_STACK,
} from "./config/constants";
import { checkBackendHealth } from "./services/api";

function StatusBadge({ status }) {
  if (status === "done") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Complete
      </span>
    );
  }
  if (status === "next") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-600/20">
        <Clock className="h-3.5 w-3.5" />
        Up Next
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
      Planned
    </span>
  );
}

export default function App() {
  const [health, setHealth] = useState({
    loading: true,
    online: false,
    database: "unknown",
    message: "Checking backend connection...",
  });

  const runHealthCheck = useCallback(async () => {
    setHealth((prev) => ({ ...prev, loading: true }));
    try {
      const data = await checkBackendHealth();
      setHealth({
        loading: false,
        online: true,
        database: data.database || "unknown",
        message: data.service || "API is reachable",
        timestamp: data.timestamp,
      });
    } catch {
      setHealth({
        loading: false,
        online: false,
        database: "unreachable",
        message:
          "Local backend not running yet. Start backend/ with `npm run dev` when testing locally.",
      });
    }
  }, []);

  useEffect(() => {
    runHealthCheck();
  }, [runHealthCheck]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold leading-tight text-slate-900">
                {APP_INFO.shortName}
              </p>
              <p className="text-xs text-slate-500">Healthcare Platform</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
            {APP_INFO.currentPhase}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        {/* Hero */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold text-brand-600">
              Foundation Ready
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {APP_INFO.name}
            </h1>
            <p className="mt-3 text-base text-slate-600">
              Project structure is initialized with separate{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-sm font-medium text-slate-800">
                frontend/
              </code>{" "}
              and{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-sm font-medium text-slate-800">
                backend/
              </code>{" "}
              applications, Express REST API configuration, Mongoose database
              setup, environment templates, and GitHub Pages deployment.
            </p>
          </div>

          {/* Live Health Check */}
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                  <Server className="h-4 w-4 text-slate-400" />
                  Backend API
                </span>
                <button
                  type="button"
                  onClick={runHealthCheck}
                  disabled={health.loading}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${health.loading ? "animate-spin" : ""}`}
                  />
                  Retry
                </button>
              </div>
              <p className="mt-2 flex items-center gap-2 text-sm font-semibold">
                {health.loading ? (
                  <span className="text-slate-600">Checking...</span>
                ) : health.online ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span className="text-emerald-700">Online</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 text-amber-600" />
                    <span className="text-amber-700">Offline (static preview)</span>
                  </>
                )}
              </p>
              <p className="mt-1 truncate text-xs text-slate-500" title={API_BASE_URL}>
                {API_BASE_URL}/health
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <span className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                <Database className="h-4 w-4 text-slate-400" />
                MongoDB Status
              </span>
              <p className="mt-2 text-sm font-semibold capitalize text-slate-800">
                {health.loading ? "Checking..." : health.database}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Configured via <code className="text-slate-700">backend/.env</code>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <span className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                <FolderTree className="h-4 w-4 text-slate-400" />
                Architecture
              </span>
              <p className="mt-2 text-sm font-semibold text-slate-800">
                Monorepo (Frontend + Backend)
              </p>
              <p className="mt-1 text-xs text-slate-500">
                GitHub Pages ready with HashRouter
              </p>
            </div>
          </div>

          {!health.loading && !health.online && (
            <p className="mt-3 text-xs text-slate-500">{health.message}</p>
          )}
        </section>

        {/* Tech Stack */}
        <section className="grid gap-4 md:grid-cols-3">
          {TECH_STACK.map((group) => (
            <div
              key={group.layer}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-teal-600" />
                <h2 className="text-sm font-semibold text-slate-900">
                  {group.layer}
                </h2>
              </div>
              <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
                {group.items.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        {/* 10-Phase Roadmap */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Development Roadmap
              </h2>
              <p className="text-sm text-slate-500">
                Built step by step — complete one phase before moving to the next.
              </p>
            </div>
            <span className="text-xs font-medium text-slate-500">
              1 of 10 phases initialized
            </span>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {ROADMAP_PHASES.map((phase) => (
              <div
                key={phase.id}
                className={`rounded-xl border p-4 ${
                  phase.status === "done"
                    ? "border-emerald-200 bg-emerald-50/40"
                    : phase.status === "next"
                      ? "border-brand-200 bg-brand-50/30"
                      : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Phase {phase.id} — {phase.title}
                  </h3>
                  <StatusBadge status={phase.status} />
                </div>
                <p className="mt-1.5 text-xs text-slate-600">{phase.summary}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        {APP_INFO.name} • Phase 1 Setup Complete
      </footer>
    </div>
  );
}
