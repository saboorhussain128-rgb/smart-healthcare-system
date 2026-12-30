import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Baby,
  Bone,
  Brain,
  CalendarCheck,
  CheckCircle2,
  Clock,
  HeartPulse,
  Hospital,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  Ticket,
  UserCheck,
  XCircle,
} from "lucide-react";
import PublicLayout from "../layouts/PublicLayout";
import { API_BASE_URL, ROADMAP_PHASES } from "../config/constants";
import { checkBackendHealth } from "../services/api";
import {
  FEATURED_DOCTORS,
  HOW_IT_WORKS,
  SPECIALTIES,
} from "../data/mockData";

const SPECIALTY_ICONS = {
  HeartPulse,
  Brain,
  Baby,
  Bone,
  Stethoscope,
  Sparkles,
};

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [health, setHealth] = useState({
    loading: true,
    online: false,
    database: "checking",
  });

  const runHealthCheck = useCallback(async () => {
    setHealth((prev) => ({ ...prev, loading: true }));
    try {
      const data = await checkBackendHealth();
      setHealth({
        loading: false,
        online: true,
        database: data.database || "unknown",
      });
    } catch {
      setHealth({
        loading: false,
        online: false,
        database: "offline",
      });
    }
  }, []);

  useEffect(() => {
    runHealthCheck();
  }, [runHealthCheck]);

  const filteredDoctors = FEATURED_DOCTORS.filter((doc) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      doc.name.toLowerCase().includes(q) ||
      doc.specialty.toLowerCase().includes(q) ||
      doc.hospital.toLowerCase().includes(q)
    );
  });

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-white via-brand-50/40 to-slate-50">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Smart Healthcare Management System
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Connected healthcare for{" "}
              <span className="bg-gradient-to-r from-brand-600 to-teal-600 bg-clip-text text-transparent">
                patients, doctors & hospitals
              </span>
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Book verified specialists in seconds, track live clinic queue
              tokens, and manage prescriptions, lab reports, and family health
              records from one responsive platform.
            </p>

            {/* Quick Search */}
            <div className="mt-7 flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-2.5 px-3 py-2">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search doctor, specialty (e.g. Cardiology), or clinic..."
                  className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <a
                href="#doctors"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
              >
                Find Doctors
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>

            {/* CTAs */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                to="/patient"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm transition-colors hover:bg-slate-50"
              >
                Explore Patient Portal
              </Link>
              <Link
                to="/doctor"
                className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-700 transition-colors hover:bg-teal-100"
              >
                Explore Doctor Portal
              </Link>
            </div>
          </div>

          {/* Hero Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/60 sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Next Appointment
                  </p>
                  <p className="mt-0.5 text-base font-bold text-slate-900">
                    Dr. Ayesha Khan
                  </p>
                  <p className="text-xs text-slate-500">
                    Cardiology • CityCare Medical Center
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-teal-600 text-sm font-bold text-white">
                  AK
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-brand-50 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-brand-700">
                    <Ticket className="h-3.5 w-3.5" />
                    Queue Token
                  </div>
                  <p className="mt-1 text-2xl font-bold text-brand-700">A-14</p>
                  <p className="text-[11px] text-brand-600/80">Est. wait: 15 min</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                    <Clock className="h-3.5 w-3.5" />
                    Scheduled Slot
                  </div>
                  <p className="mt-1 text-lg font-bold text-slate-900">4:30 PM</p>
                  <p className="text-[11px] text-slate-500">Today • In-Clinic</p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs">
                  <span className="flex items-center gap-2 font-medium text-slate-700">
                    <CalendarCheck className="h-4 w-4 text-emerald-600" />
                    Lab Report: Lipid Profile
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                    Ready
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs">
                  <span className="flex items-center gap-2 font-medium text-slate-700">
                    <UserCheck className="h-4 w-4 text-brand-600" />
                    Digital Prescription Active
                  </span>
                  <span className="font-semibold text-slate-500">RX-442</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Trust Metrics */}
        <div className="border-t border-slate-200/80 bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 md:grid-cols-4 lg:px-8">
            {[
              { value: "60+", label: "Verified Specialists" },
              { value: "12k+", label: "Appointments Booked" },
              { value: "24/7", label: "Record Access" },
              { value: "3 Roles", label: "Patient • Doctor • Admin" },
            ].map((item) => (
              <div key={item.label} className="text-center md:text-left">
                <p className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  {item.value}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-500 sm:text-sm">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Specialties */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-brand-600">Departments</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Care across key medical specialties
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Filter specialists or jump directly into a department that fits your needs.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SPECIALTIES.map((dept) => {
            const Icon = SPECIALTY_ICONS[dept.icon] || Stethoscope;
            return (
              <button
                key={dept.id}
                type="button"
                onClick={() => setSearchQuery(dept.name)}
                className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${dept.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {dept.doctors} doctors
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900 group-hover:text-brand-600">
                  {dept.name}
                </h3>
                <p className="mt-1.5 text-sm text-slate-500">
                  {dept.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Doctors */}
      <section
        id="doctors"
        className="border-y border-slate-200 bg-white py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-semibold text-teal-600">
                Featured Specialists
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Meet our top-rated doctors
              </h2>
            </div>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-sm font-medium text-brand-600 hover:underline"
              >
                Clear filter (“{searchQuery}”)
              </button>
            )}
          </div>

          {filteredDoctors.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
              <p className="text-sm font-medium text-slate-700">
                No doctors match “{searchQuery}”.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="mt-3 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
              >
                Show all doctors
              </button>
            </div>
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {filteredDoctors.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50/40 p-5 transition-shadow hover:shadow-md"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${doc.accent} text-sm font-bold text-white`}
                    >
                      {doc.initials}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-900">
                        {doc.name}
                      </h3>
                      <p className="text-xs font-medium text-brand-600">
                        {doc.specialty}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span className="font-semibold text-slate-900">
                        {doc.rating}
                      </span>
                      ({doc.reviews} reviews) • {doc.experience}
                    </p>
                    <p className="flex items-center gap-1.5 truncate">
                      <Hospital className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      {doc.hospital}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                      Next: <span className="font-medium text-slate-800">{doc.nextSlot}</span>
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-200/80 pt-3.5">
                    <span className="text-sm font-bold text-slate-900">
                      {doc.fee}
                    </span>
                    <Link
                      to="/login"
                      className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700"
                    >
                      Book Visit
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-sm font-semibold text-brand-600">How It Works</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Healthcare in three simple steps
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-sm font-bold text-brand-700">
                {item.step}
              </span>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Role Portals Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-r from-brand-700 via-brand-600 to-teal-600 p-8 text-white shadow-lg sm:p-10">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-100">
                Phase 2 Live Dashboard Previews
              </p>
              <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                Ready to explore the Patient and Doctor workspaces?
              </h2>
              <p className="mt-2 text-sm text-blue-100 sm:text-base">
                Preview responsive dashboards for appointments, digital
                prescriptions, lab reports, and interactive doctor queue tokens.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/patient"
                className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-brand-700 shadow-sm transition-colors hover:bg-blue-50"
              >
                Patient Dashboard
              </Link>
              <Link
                to="/doctor"
                className="rounded-xl border border-white/40 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/20"
              >
                Doctor Dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Build & API Status Strip */}
      <section className="border-t border-slate-200 bg-slate-100/70">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <Server className="h-4 w-4 shrink-0 text-slate-400" />
            <span>
              Backend API ({API_BASE_URL}/health):{" "}
              {health.loading ? (
                <strong className="text-slate-700">Checking...</strong>
              ) : health.online ? (
                <strong className="inline-flex items-center gap-1 text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Online (DB: {health.database})
                </strong>
              ) : (
                <strong className="inline-flex items-center gap-1 text-amber-700">
                  <XCircle className="h-3.5 w-3.5" />
                  Offline (static GitHub Pages preview)
                </strong>
              )}
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span>
              Roadmap:{" "}
              <strong className="text-slate-800">
                {ROADMAP_PHASES.filter((p) => p.status === "done").length} /{" "}
                {ROADMAP_PHASES.length} phases complete
              </strong>
            </span>
            <button
              type="button"
              onClick={runHealthCheck}
              disabled={health.loading}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3 w-3 ${health.loading ? "animate-spin" : ""}`}
              />
              Retry
            </button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
