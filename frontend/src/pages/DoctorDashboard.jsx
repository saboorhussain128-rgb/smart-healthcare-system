import { useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  LayoutDashboard,
  Search,
  Stethoscope,
  Ticket,
  UserCheck,
  Users,
  Video,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import StatCard from "../components/StatCard";
import StatusPill from "../components/StatusPill";
import {
  DOCTOR_PATIENTS,
  DOCTOR_PROFILE,
  DOCTOR_SCHEDULE,
  INITIAL_DOCTOR_QUEUE,
} from "../data/mockData";

const DOCTOR_NAV = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "queue", label: "Live Queue", icon: Ticket },
  { id: "schedule", label: "Weekly Schedule", icon: CalendarClock },
  { id: "patients", label: "Patients", icon: Users },
  { id: "profile", label: "Doctor Profile", icon: Stethoscope },
];

export default function DoctorDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [availability, setAvailability] = useState("Available");
  const [queue, setQueue] = useState(INITIAL_DOCTOR_QUEUE);
  const [patientQuery, setPatientQuery] = useState("");

  const updateQueueStatus = (id, status) => {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
  };

  const waitingCount = queue.filter((q) => q.status === "Waiting").length;
  const completedCount = queue.filter((q) => q.status === "Completed").length;
  const currentPatient = queue.find((q) => q.status === "In Consult");
  const nextWaiting = queue.find((q) => q.status === "Waiting");

  const filteredPatients = DOCTOR_PATIENTS.filter((p) => {
    const q = patientQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.condition.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q)
    );
  });

  const renderQueueRows = () => (
    <div className="space-y-3">
      {queue.map((item) => (
        <div
          key={item.id}
          className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-white text-center ring-1 ring-slate-200">
              <span className="text-[10px] font-medium text-slate-400">TOKEN</span>
              <span className="text-xs font-bold text-brand-700">{item.token}</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">{item.patient}</p>
              <p className="text-xs text-slate-500">{item.reason}</p>
              <p className="mt-1 flex items-center gap-2 text-[11px] font-medium text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3 text-slate-400" />
                  {item.time}
                </span>
                <span className="inline-flex items-center gap-1">
                  {item.mode === "Video" ? (
                    <Video className="h-3 w-3 text-brand-600" />
                  ) : (
                    <UserCheck className="h-3 w-3 text-teal-600" />
                  )}
                  {item.mode}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={item.status} />
            {item.status === "Waiting" && (
              <button
                type="button"
                onClick={() => updateQueueStatus(item.id, "In Consult")}
                className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
              >
                Start Consult
              </button>
            )}
            {item.status === "In Consult" && (
              <button
                type="button"
                onClick={() => updateQueueStatus(item.id, "Completed")}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Mark Done
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <DashboardLayout
      roleLabel="Doctor Portal"
      userName={DOCTOR_PROFILE.name}
      userSubtitle={DOCTOR_PROFILE.specialty}
      userInitials="AK"
      navItems={DOCTOR_NAV}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      switchRoleTo="/patient"
      switchRoleLabel="Patient Portal"
    >
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Header with Availability Toggle */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-teal-600">
                  Doctor Workspace
                </p>
                <StatusPill status={availability} />
              </div>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                Welcome, {DOCTOR_PROFILE.name}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                {DOCTOR_PROFILE.hospital} • Manage today’s live queue and consultations.
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              {["Available", "Busy", "Offline"].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setAvailability(status)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    availability === status
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {/* KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Today's Patients"
              value={queue.length}
              hint="In-clinic & video slots"
              icon={Users}
              tone="blue"
            />
            <StatCard
              label="Waiting in Queue"
              value={waitingCount}
              hint={nextWaiting ? `Next: ${nextWaiting.token} (${nextWaiting.patient})` : "Queue is clear"}
              icon={Ticket}
              tone="amber"
            />
            <StatCard
              label="Completed Today"
              value={completedCount}
              hint="Prescriptions sync in Phase 7"
              icon={CheckCircle2}
              tone="teal"
            />
            <StatCard
              label="Current Consult"
              value={currentPatient ? currentPatient.token : "—"}
              hint={currentPatient ? currentPatient.patient : "Ready for next patient"}
              icon={ClipboardList}
              tone="indigo"
            />
          </div>

          {/* Queue & Schedule Snapshot */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Today’s Queue Board
                  </h2>
                  <p className="text-xs text-slate-500">
                    Interactive preview — click Start Consult or Mark Done.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("queue")}
                  className="text-xs font-semibold text-brand-600 hover:underline"
                >
                  Full queue
                </button>
              </div>
              {renderQueueRows()}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4">
              <h2 className="text-base font-bold text-slate-900">
                Clinic Hours
              </h2>
              <p className="text-xs text-slate-500">
                Weekly slot utilization overview.
              </p>
              <div className="mt-4 space-y-3">
                {DOCTOR_SCHEDULE.slice(0, 5).map((item) => {
                  const pct = Math.round((item.booked / item.capacity) * 100);
                  return (
                    <div key={item.day} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">{item.day}</span>
                        <span className="text-slate-500">
                          {item.booked}/{item.capacity} booked
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-500 to-teal-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "queue" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-xl font-bold text-slate-900">Live Queue Management</h1>
              <p className="text-xs text-slate-500">
                Real-time Socket/API updates connect in Phase 6.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setQueue(INITIAL_DOCTOR_QUEUE)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reset Demo Queue
            </button>
          </div>
          {renderQueueRows()}
        </div>
      )}

      {activeTab === "schedule" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h1 className="text-xl font-bold text-slate-900">Weekly Schedule</h1>
          <p className="text-xs text-slate-500">
            Configure availability and slot capacities (editable in Phase 5).
          </p>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {DOCTOR_SCHEDULE.map((item) => (
              <div
                key={item.day}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">{item.day}</h2>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-brand-700 ring-1 ring-slate-200">
                    {item.booked}/{item.capacity} slots
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-600">{item.slots}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "patients" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-xl font-bold text-slate-900">Recent Patients</h1>
              <p className="text-xs text-slate-500">
                Search patients assigned to your clinic.
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={patientQuery}
                onChange={(e) => setPatientQuery(e.target.value)}
                placeholder="Search by name, ID, or condition..."
                className="w-48 text-xs focus:outline-none sm:w-60"
              />
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-3 pr-4">Patient</th>
                  <th className="py-3 pr-4">ID</th>
                  <th className="py-3 pr-4">Last Visit</th>
                  <th className="py-3 pr-4">Focus</th>
                  <th className="py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPatients.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 pr-4 font-semibold text-slate-900">{p.name}</td>
                    <td className="py-3.5 pr-4 text-xs text-slate-500">{p.id}</td>
                    <td className="py-3.5 pr-4 text-xs text-slate-700">{p.lastVisit}</td>
                    <td className="py-3.5 pr-4 text-xs text-slate-700">{p.condition}</td>
                    <td className="py-3.5">
                      <StatusPill status={p.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "profile" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Stethoscope className="h-5 w-5 text-teal-600" />
            Doctor Profile
          </h1>
          <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Name", DOCTOR_PROFILE.name],
              ["Doctor ID", DOCTOR_PROFILE.id],
              ["Specialty", DOCTOR_PROFILE.specialty],
              ["Hospital", DOCTOR_PROFILE.hospital],
              ["Email", DOCTOR_PROFILE.email],
              ["Experience", DOCTOR_PROFILE.experience],
              ["Consultation Fee", DOCTOR_PROFILE.fee],
              ["License ID", DOCTOR_PROFILE.license],
              ["Modes", DOCTOR_PROFILE.consultationModes],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-slate-50 p-3.5">
                <dt className="text-xs text-slate-500">{label}</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </DashboardLayout>
  );
}
