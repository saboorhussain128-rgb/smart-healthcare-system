import { useState } from "react";
import {
  Calendar,
  CalendarCheck,
  Download,
  FlaskConical,
  Heart,
  LayoutDashboard,
  Pill,
  Plus,
  Ticket,
  User,
  Users,
  Video,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import StatCard from "../components/StatCard";
import StatusPill from "../components/StatusPill";
import {
  FAMILY_PROFILES,
  PATIENT_APPOINTMENTS,
  PATIENT_LAB_REPORTS,
  PATIENT_PRESCRIPTIONS,
  PATIENT_PROFILE,
} from "../data/mockData";

const PATIENT_NAV = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "appointments", label: "Appointments", icon: Calendar },
  { id: "prescriptions", label: "Prescriptions", icon: Pill },
  { id: "reports", label: "Lab Reports", icon: FlaskConical },
  { id: "profile", label: "Profile & Family", icon: Users },
];

export default function PatientDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [notice, setNotice] = useState("");

  const showPreviewNotice = (action) => {
    setNotice(`${action} will connect to the backend API in Phases 4–7.`);
    setTimeout(() => setNotice(""), 3200);
  };

  return (
    <DashboardLayout
      roleLabel="Patient Portal"
      userName={PATIENT_PROFILE.name}
      userSubtitle={`ID: ${PATIENT_PROFILE.id}`}
      userInitials="SA"
      navItems={PATIENT_NAV}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      switchRoleTo="/doctor"
      switchRoleLabel="Doctor Portal"
    >
      {notice && (
        <div className="mb-4 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-xs font-medium text-brand-700">
          {notice}
        </div>
      )}

      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Welcome Banner */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
                Patient Dashboard
              </p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                Good afternoon, {PATIENT_PROFILE.name.split(" ")[0]}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Here’s a snapshot of your upcoming visits, queue token, and health records.
              </p>
            </div>
            <button
              type="button"
              onClick={() => showPreviewNotice("Appointment booking")}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" />
              Book Appointment
            </button>
          </div>

          {/* KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Upcoming Visits"
              value={PATIENT_APPOINTMENTS.filter((a) => a.status === "Confirmed" || a.status === "Upcoming").length}
              hint="Next: Dec 31, 4:30 PM"
              icon={CalendarCheck}
              tone="blue"
            />
            <StatCard
              label="Active Queue Token"
              value="A-14"
              hint="Dr. Ayesha Khan • Est. 15 min"
              icon={Ticket}
              tone="teal"
            />
            <StatCard
              label="Active Prescriptions"
              value={PATIENT_PRESCRIPTIONS.filter((r) => r.status === "Active").length}
              hint="1 reminder set today"
              icon={Pill}
              tone="indigo"
            />
            <StatCard
              label="Lab Reports Ready"
              value={PATIENT_LAB_REPORTS.filter((l) => l.status === "Ready").length}
              hint="1 report pending review"
              icon={FlaskConical}
              tone="amber"
            />
          </div>

          {/* Content Grid */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Upcoming Appointments */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Upcoming Appointments
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("appointments")}
                  className="text-xs font-semibold text-brand-600 hover:underline"
                >
                  View all
                </button>
              </div>
              <div className="mt-4 space-y-3">
                {PATIENT_APPOINTMENTS.slice(0, 3).map((apt) => (
                  <div
                    key={apt.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {apt.doctor}
                      </p>
                      <p className="text-xs text-slate-500">
                        {apt.specialty} • {apt.date} at {apt.time}
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                        {apt.mode === "Video" ? (
                          <Video className="h-3.5 w-3.5 text-brand-600" />
                        ) : (
                          <Ticket className="h-3.5 w-3.5 text-teal-600" />
                        )}
                        {apt.mode} • Token {apt.token}
                      </p>
                    </div>
                    <StatusPill status={apt.status} />
                  </div>
                ))}
              </div>
            </div>

            {/* Health Snapshot + Recent Lab */}
            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Heart className="h-4 w-4 text-rose-500" />
                  Health Snapshot
                </h2>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Blood Group</p>
                    <p className="mt-1 font-bold text-slate-900">
                      {PATIENT_PROFILE.bloodGroup}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Age</p>
                    <p className="mt-1 font-bold text-slate-900">
                      {PATIENT_PROFILE.age} yrs
                    </p>
                  </div>
                  <div className="col-span-2 rounded-xl bg-rose-50/70 p-3">
                    <p className="text-xs text-rose-600">Known Allergies</p>
                    <p className="mt-0.5 text-sm font-semibold text-rose-800">
                      {PATIENT_PROFILE.allergies}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">
                    Recent Lab Reports
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab("reports")}
                    className="text-xs font-semibold text-brand-600 hover:underline"
                  >
                    View all
                  </button>
                </div>
                <div className="mt-3 space-y-2.5">
                  {PATIENT_LAB_REPORTS.map((lab) => (
                    <div
                      key={lab.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {lab.name}
                        </p>
                        <p className="text-[11px] text-slate-500">{lab.date}</p>
                      </div>
                      <StatusPill status={lab.status} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "appointments" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-xl font-bold text-slate-900">My Appointments</h1>
              <p className="text-xs text-slate-500">
                Track upcoming, completed, and cancelled visits.
              </p>
            </div>
            <button
              type="button"
              onClick={() => showPreviewNotice("New appointment booking")}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" />
              New Visit
            </button>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-3 pr-4">Doctor</th>
                  <th className="py-3 pr-4">Date & Time</th>
                  <th className="py-3 pr-4">Mode</th>
                  <th className="py-3 pr-4">Token</th>
                  <th className="py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {PATIENT_APPOINTMENTS.map((apt) => (
                  <tr key={apt.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 pr-4">
                      <p className="font-semibold text-slate-900">{apt.doctor}</p>
                      <p className="text-xs text-slate-500">{apt.specialty}</p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-slate-700">
                      {apt.date}
                      <span className="block text-slate-500">{apt.time}</span>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-slate-700">{apt.mode}</td>
                    <td className="py-3.5 pr-4 text-xs font-semibold text-brand-700">
                      {apt.token}
                    </td>
                    <td className="py-3.5">
                      <StatusPill status={apt.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "prescriptions" && (
        <div className="space-y-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Digital Prescriptions</h1>
            <p className="text-xs text-slate-500">
              Medications prescribed by your SmartCare doctors.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {PATIENT_PRESCRIPTIONS.map((rx) => (
              <div
                key={rx.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-slate-400">{rx.id}</p>
                    <h2 className="mt-0.5 text-base font-bold text-slate-900">
                      {rx.medicine}
                    </h2>
                  </div>
                  <StatusPill status={rx.status} />
                </div>
                <p className="mt-3 text-sm text-slate-700">{rx.dosage}</p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>{rx.doctor} • {rx.duration}</span>
                  <span>Issued {rx.issued}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "reports" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h1 className="text-xl font-bold text-slate-900">Lab Reports</h1>
          <p className="text-xs text-slate-500">
            View and download diagnostic test results.
          </p>
          <div className="mt-5 space-y-3">
            {PATIENT_LAB_REPORTS.map((lab) => (
              <div
                key={lab.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{lab.name}</p>
                  <p className="text-xs text-slate-500">
                    {lab.lab} • {lab.date} • {lab.id}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusPill status={lab.status} />
                  <button
                    type="button"
                    onClick={() => showPreviewNotice(`Download for ${lab.name}`)}
                    disabled={lab.status !== "Ready"}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PDF
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "profile" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <h1 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <User className="h-5 w-5 text-brand-600" />
              Personal Profile
            </h1>
            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              {[
                ["Full Name", PATIENT_PROFILE.name],
                ["Patient ID", PATIENT_PROFILE.id],
                ["Email", PATIENT_PROFILE.email],
                ["Phone", PATIENT_PROFILE.phone],
                ["Blood Group", PATIENT_PROFILE.bloodGroup],
                ["City", PATIENT_PROFILE.city],
                ["Allergies", PATIENT_PROFILE.allergies],
                ["Emergency Contact", PATIENT_PROFILE.emergencyContact],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-slate-50 p-3">
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Family Profiles</h2>
              <button
                type="button"
                onClick={() => showPreviewNotice("Adding family members")}
                className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {FAMILY_PROFILES.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {member.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {member.relation} • {member.age} yrs
                    </p>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-rose-600 ring-1 ring-slate-200">
                    {member.bloodGroup}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
