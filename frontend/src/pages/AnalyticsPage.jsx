import { useEffect, useState } from "react";
import {
  BarChart3,
  BedDouble,
  CheckCircle2,
  CreditCard,
  Download,
  TrendingUp,
  XCircle,
} from "lucide-react";
import PublicLayout from "../layouts/PublicLayout";
import StatCard from "../components/StatCard";
import StatusPill from "../components/StatusPill";
import { useAuth } from "../context/AuthContext";
import { apiRequest, getStoredToken } from "../services/api";
import { API_BASE_URL } from "../config/constants";

const DEMO_EXECUTIVE = {
  summary: {
    totalAppointments: 312,
    completedAppointments: 244,
    cancelledAppointments: 34,
    completionRate: 78,
    cancellationRate: 11,
    totalRevenue: 18450,
    occupancyRate: 68,
    totalBeds: 120,
    availableBeds: 38,
    hospitalCount: 1,
  },
  doctorStats: [
    { name: "Dr. Ayesha Khan", specialty: "Cardiology", total: 96, completed: 80, cancelled: 8, completionRate: 83 },
    { name: "Dr. Priya Nair", specialty: "Pediatrics", total: 84, completed: 68, cancelled: 9, completionRate: 81 },
    { name: "Dr. Rohan Mehta", specialty: "Neurology", total: 72, completed: 54, cancelled: 10, completionRate: 75 },
    { name: "Dr. Daniel Brooks", specialty: "Orthopedics", total: 60, completed: 42, cancelled: 7, completionRate: 70 },
  ],
  patientTrends: [
    { period: "2026-07", count: 18 },
    { period: "2026-08", count: 24 },
    { period: "2026-09", count: 29 },
    { period: "2026-10", count: 35 },
    { period: "2026-11", count: 42 },
    { period: "2026-12", count: 51 },
  ],
  revenueByMethod: [
    { method: "Sandbox Card", revenue: 11200, count: 162 },
    { method: "UPI (Sandbox)", revenue: 4650, count: 78 },
    { method: "Insurance", revenue: 2600, count: 34 },
  ],
  departmentPerformance: [
    { hospital: "CityCare Medical Center", department: "Cardiology", activeDoctors: 6, status: "Active" },
    { hospital: "CityCare Medical Center", department: "Neurology", activeDoctors: 4, status: "Active" },
    { hospital: "CityCare Medical Center", department: "Emergency & ICU", activeDoctors: 8, status: "Active" },
  ],
  cancellationAnalysis: {
    rate: 11,
    totalCancelled: 34,
    reasons: [
      { reason: "Schedule conflict", count: 15 },
      { reason: "Felt better / recovered", count: 10 },
      { reason: "No reason provided", count: 9 },
    ],
  },
};

export default function AnalyticsPage() {
  const { user, authMode } = useAuth();
  const isLiveApi = authMode === "api" && ["doctor", "admin"].includes(user?.role);

  const [data, setData] = useState(DEMO_EXECUTIVE);
  const [source, setSource] = useState("demo");

  useEffect(() => {
    if (!isLiveApi) return;
    apiRequest("/analytics/executive")
      .then((res) => {
        if (res.analytics) {
          setData(res.analytics);
          setSource("api");
        }
      })
      .catch(() => {});
  }, [isLiveApi]);

  const handleExportCsv = async () => {
    if (source === "api" && user?.role === "admin") {
      try {
        const res = await fetch(`${API_BASE_URL}/analytics/export-csv`, {
          headers: { Authorization: `Bearer ${getStoredToken()}` },
        });
        if (res.ok) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "smartcare-analytics.csv";
          a.click();
          URL.revokeObjectURL(url);
          return;
        }
      } catch {
        // Fallback client CSV below
      }
    }

    const csv = [
      "Doctor,Specialty,Total,Completed,Cancelled,Completion Rate",
      ...data.doctorStats.map(
        (d) => `"${d.name}","${d.specialty}",${d.total},${d.completed},${d.cancelled},${d.completionRate}%`
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "smartcare-doctor-analytics.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxPatientTrend = Math.max(1, ...data.patientTrends.map((p) => p.count));
  const maxRevenue = Math.max(1, ...data.revenueByMethod.map((r) => r.revenue));

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600">
              <BarChart3 className="h-4 w-4" />
              Phase 17 — Advanced Hospital Analytics
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              Executive Performance Reports
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Hospital KPIs, doctor statistics, patient trends, revenue, departments, and cancellations.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex w-fit items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-700"
          >
            <Download className="h-4 w-4" />
            Export CSV Report
          </button>
        </div>

        {/* KPIs */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Revenue"
            value={`$${Number(data.summary.totalRevenue || 0).toLocaleString()}`}
            hint={source === "api" ? "Live MongoDB aggregation" : "Sample report"}
            icon={CreditCard}
            tone="teal"
          />
          <StatCard
            label="Completion Rate"
            value={`${data.summary.completionRate}%`}
            hint={`${data.summary.completedAppointments} / ${data.summary.totalAppointments} visits`}
            icon={CheckCircle2}
            tone="blue"
          />
          <StatCard
            label="Cancellation Rate"
            value={`${data.summary.cancellationRate}%`}
            hint={`${data.summary.cancelledAppointments} cancelled visits`}
            icon={XCircle}
            tone="rose"
          />
          <StatCard
            label="Bed Occupancy"
            value={`${data.summary.occupancyRate}%`}
            hint={`${data.summary.availableBeds} / ${data.summary.totalBeds} beds free`}
            icon={BedDouble}
            tone="amber"
          />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Patient Registration Trends */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <TrendingUp className="h-4 w-4 text-brand-600" />
              Patient Registration Trends
            </h2>
            <div className="mt-6 flex h-44 items-end gap-3">
              {data.patientTrends.map((p) => {
                const pct = Math.max(15, Math.round((p.count / maxPatientTrend) * 100));
                return (
                  <div key={p.period} className="flex flex-1 flex-col items-center gap-1.5">
                    <span className="text-[11px] font-bold text-slate-700">{p.count}</span>
                    <div className="flex h-32 w-full items-end rounded-lg bg-slate-100 p-1">
                      <div
                        className="w-full rounded-md bg-gradient-to-t from-brand-600 to-teal-500"
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-slate-500">{p.period.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Revenue by Method */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
            <h2 className="text-base font-bold text-slate-900">Revenue Analytics</h2>
            <div className="mt-5 space-y-4">
              {data.revenueByMethod.map((r) => {
                const pct = Math.round((r.revenue / maxRevenue) * 100);
                return (
                  <div key={r.method} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-800">{r.method}</span>
                      <span className="text-slate-600">
                        ${r.revenue.toLocaleString()} ({r.count})
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-teal-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Doctor Appointment Statistics */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Doctor Appointment Statistics</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 uppercase tracking-wide text-slate-500">
                  <th className="py-2.5 pr-4">Doctor</th>
                  <th className="py-2.5 pr-4">Specialty</th>
                  <th className="py-2.5 pr-4">Total</th>
                  <th className="py-2.5 pr-4">Completed</th>
                  <th className="py-2.5 pr-4">Cancelled</th>
                  <th className="py-2.5">Completion %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.doctorStats.map((d) => (
                  <tr key={d.name}>
                    <td className="py-3 pr-4 font-semibold text-slate-900">{d.name}</td>
                    <td className="py-3 pr-4 text-slate-600">{d.specialty}</td>
                    <td className="py-3 pr-4 text-slate-800">{d.total}</td>
                    <td className="py-3 pr-4 text-emerald-700 font-semibold">{d.completed}</td>
                    <td className="py-3 pr-4 text-rose-700 font-semibold">{d.cancelled}</td>
                    <td className="py-3 font-bold text-brand-700">{d.completionRate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Departments & Cancellation Analysis */}
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Department Performance</h2>
            <div className="mt-4 space-y-2.5 text-xs">
              {data.departmentPerformance.map((d, i) => (
                <div key={`${d.department}-${i}`} className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5">
                  <div>
                    <p className="font-semibold text-slate-900">{d.department}</p>
                    <p className="text-slate-500">{d.hospital} • {d.activeDoctors} doctors</p>
                  </div>
                  <StatusPill status={d.status} />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Cancellation Analysis</h2>
            <p className="text-xs text-slate-500">
              {data.cancellationAnalysis.totalCancelled} cancellations ({data.cancellationAnalysis.rate}% overall)
            </p>
            <div className="mt-4 space-y-2.5 text-xs">
              {data.cancellationAnalysis.reasons.map((r) => (
                <div key={r.reason} className="flex items-center justify-between rounded-xl bg-rose-50/60 p-3">
                  <span className="font-medium text-rose-900">{r.reason}</span>
                  <span className="font-bold text-rose-700">{r.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
