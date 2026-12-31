import { useEffect, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  LayoutDashboard,
  Pill,
  Plus,
  Save,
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
import { useAuth } from "../context/AuthContext";
import {
  createMedicalRecord,
  getDoctorQueue,
  getMyDoctorProfile,
  listPatients,
  updateAppointmentStatus,
  updateMyAvailability,
  updateMyDoctorProfile,
  updateMySchedule,
} from "../services/api";
import { getLocalPatients } from "../services/localStore";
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
  { id: "prescriptions", label: "Issue Prescription", icon: Pill },
  { id: "profile", label: "Doctor Profile", icon: Stethoscope },
];

const SPECIALTY_OPTIONS = [
  "General Medicine",
  "Cardiology",
  "Neurology",
  "Pediatrics",
  "Orthopedics",
  "Dermatology",
  "Gynecology",
  "ENT",
  "Ophthalmology",
  "Psychiatry",
];

function mapApiDoctorProfile(p) {
  return {
    fullName: p.user?.fullName || "",
    email: p.user?.email || "",
    phone: p.user?.phone || "",
    doctorCode: p.doctorCode || "DR-NEW",
    specialty: p.specialty || "General Medicine",
    licenseId: p.licenseId || "",
    qualifications: Array.isArray(p.qualifications) ? p.qualifications : [],
    experienceYears: p.experienceYears ?? 0,
    hospitalName: p.hospitalName || "",
    city: p.city || "",
    consultationFee: p.consultationFee ?? 50,
    consultationModes: Array.isArray(p.consultationModes)
      ? p.consultationModes
      : ["In-Clinic", "Video"],
    languages: Array.isArray(p.languages) ? p.languages : ["English"],
    bio: p.bio || "",
    availabilityStatus: p.availabilityStatus || "Available",
  };
}

export default function DoctorDashboard() {
  const { user, authMode } = useAuth();
  const isLiveApi = authMode === "api";

  const [activeTab, setActiveTab] = useState("overview");
  const [notice, setNotice] = useState({ type: "success", text: "" });
  const [loadingProfile, setLoadingProfile] = useState(isLiveApi);
  const [saving, setSaving] = useState(false);

  const [profile, setProfile] = useState(() => ({
    fullName: user?.fullName || DOCTOR_PROFILE.fullName,
    email: user?.email || DOCTOR_PROFILE.email,
    phone: user?.phone || DOCTOR_PROFILE.phone,
    doctorCode: user?.doctorCode || DOCTOR_PROFILE.doctorCode,
    specialty: user?.specialty || DOCTOR_PROFILE.specialty,
    licenseId: user?.licenseId || DOCTOR_PROFILE.licenseId,
    qualifications: [...DOCTOR_PROFILE.qualifications],
    experienceYears: DOCTOR_PROFILE.experienceYears,
    hospitalName: DOCTOR_PROFILE.hospitalName,
    city: DOCTOR_PROFILE.city,
    consultationFee: DOCTOR_PROFILE.consultationFee,
    consultationModes: [...DOCTOR_PROFILE.consultationModes],
    languages: [...DOCTOR_PROFILE.languages],
    bio: DOCTOR_PROFILE.bio,
    availabilityStatus: DOCTOR_PROFILE.availabilityStatus,
  }));

  const [profileForm, setProfileForm] = useState({
    fullName: profile.fullName,
    phone: profile.phone,
    specialty: profile.specialty,
    licenseId: profile.licenseId,
    qualificationsText: profile.qualifications.join(", "),
    experienceYears: profile.experienceYears,
    hospitalName: profile.hospitalName,
    city: profile.city,
    consultationFee: profile.consultationFee,
    consultationModes: [...profile.consultationModes],
    languagesText: profile.languages.join(", "),
    bio: profile.bio,
  });

  const [schedule, setSchedule] = useState(DOCTOR_SCHEDULE);
  const [queueDate, setQueueDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [queue, setQueue] = useState(isLiveApi ? [] : INITIAL_DOCTOR_QUEUE);
  const [patients, setPatients] = useState(() =>
    isLiveApi ? [] : [...getLocalPatients(), ...DOCTOR_PATIENTS]
  );
  const [patientQuery, setPatientQuery] = useState("");
  const [rxForm, setRxForm] = useState({
    patientId: "",
    title: "",
    medicineName: "",
    dosage: "",
    frequency: "Twice daily",
    duration: "7 days",
    description: "",
  });
  const [rxFile, setRxFile] = useState(null);
  const [issuedRx, setIssuedRx] = useState([]);

  const flashNotice = (text, type = "success") => {
    setNotice({ text, type });
    setTimeout(() => setNotice({ text: "", type: "success" }), 3500);
  };

  const syncForm = (p) => {
    setProfileForm({
      fullName: p.fullName,
      phone: p.phone,
      specialty: p.specialty,
      licenseId: p.licenseId,
      qualificationsText: (p.qualifications || []).join(", "),
      experienceYears: p.experienceYears ?? 0,
      hospitalName: p.hospitalName,
      city: p.city,
      consultationFee: p.consultationFee ?? 50,
      consultationModes: [...(p.consultationModes || ["In-Clinic", "Video"])],
      languagesText: (p.languages || []).join(", "),
      bio: p.bio,
    });
  };

  useEffect(() => {
    if (!isLiveApi) return;
    let active = true;

    async function load() {
      setLoadingProfile(true);
      try {
        const res = await getMyDoctorProfile();
        if (active && res.profile) {
          const mapped = mapApiDoctorProfile(res.profile);
          setProfile(mapped);
          syncForm(mapped);
          if (Array.isArray(res.profile.weeklySchedule) && res.profile.weeklySchedule.length > 0) {
            setSchedule(res.profile.weeklySchedule);
          }
        }
        const patientRes = await listPatients();
        if (active && Array.isArray(patientRes.patients)) {
          setPatients(
            patientRes.patients.map((p) => ({
              id: p.patientCode || p._id,
              userId: p.user?._id || "",
              name: p.user?.fullName || "Unnamed Patient",
              lastVisit: new Date(p.updatedAt).toLocaleDateString(),
              condition:
                (p.chronicConditions || []).join(", ") ||
                ((p.allergies || []).length > 0
                  ? `Allergies: ${p.allergies.join(", ")}`
                  : "General"),
              status: "Active",
            }))
          );
        }
      } catch (err) {
        if (active) {
          flashNotice(err.message || "Could not load doctor data.", "error");
        }
      } finally {
        if (active) setLoadingProfile(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [isLiveApi]);

  const handleAvailabilityChange = async (newStatus) => {
    if (!isLiveApi) {
      setProfile((prev) => ({ ...prev, availabilityStatus: newStatus }));
      flashNotice(`Availability set to ${newStatus} (demo preview).`);
      return;
    }

    try {
      await updateMyAvailability(newStatus);
      setProfile((prev) => ({ ...prev, availabilityStatus: newStatus }));
      flashNotice(`Availability updated to ${newStatus}.`);
    } catch (err) {
      flashNotice(err.message || "Could not update availability.", "error");
    }
  };

  const handleModeToggle = (mode) => {
    setProfileForm((prev) => {
      const exists = prev.consultationModes.includes(mode);
      if (exists && prev.consultationModes.length === 1) {
        return prev; // Keep at least one mode active
      }
      return {
        ...prev,
        consultationModes: exists
          ? prev.consultationModes.filter((m) => m !== mode)
          : [...prev.consultationModes, mode],
      };
    });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const payload = {
      fullName: profileForm.fullName.trim(),
      phone: profileForm.phone.trim(),
      specialty: profileForm.specialty.trim(),
      licenseId: profileForm.licenseId.trim(),
      qualifications: profileForm.qualificationsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      experienceYears: Number(profileForm.experienceYears) || 0,
      hospitalName: profileForm.hospitalName.trim(),
      city: profileForm.city.trim(),
      consultationFee: Number(profileForm.consultationFee) || 0,
      consultationModes: profileForm.consultationModes,
      languages: profileForm.languagesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      bio: profileForm.bio.trim(),
    };

    if (!isLiveApi) {
      setProfile((prev) => ({ ...prev, ...payload }));
      flashNotice("Doctor profile updated in demo preview.");
      return;
    }

    setSaving(true);
    try {
      const res = await updateMyDoctorProfile(payload);
      const mapped = mapApiDoctorProfile(res.profile);
      setProfile(mapped);
      syncForm(mapped);
      flashNotice("Doctor profile saved to MongoDB!");
    } catch (err) {
      flashNotice(err.message || "Failed to save profile.", "error");
    } finally {
      setSaving(false);
    }
  };

  const updateDaySlot = (day, field, value) => {
    setSchedule((prev) =>
      prev.map((slot) => (slot.day === day ? { ...slot, [field]: value } : slot))
    );
  };

  const handleSaveSchedule = async () => {
    if (!isLiveApi) {
      flashNotice("Weekly schedule saved in demo preview.");
      return;
    }

    setSaving(true);
    try {
      const res = await updateMySchedule(schedule);
      setSchedule(res.weeklySchedule || schedule);
      flashNotice("Weekly schedule saved to MongoDB!");
    } catch (err) {
      flashNotice(err.message || "Could not save schedule.", "error");
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (!isLiveApi) return;
    let active = true;

    async function loadQueue() {
      try {
        const res = await getDoctorQueue(queueDate);
        if (active && Array.isArray(res.queue)) {
          setQueue(
            res.queue.map((item) => ({
              id: item._id,
              token: item.queueToken,
              patient: item.familyMemberName
                ? `${item.familyMemberName} (via ${item.patient?.fullName || "Patient"})`
                : item.patient?.fullName || "Patient",
              reason: item.reason || "Consultation",
              time: item.timeSlot,
              mode: item.mode,
              status: item.status === "Confirmed" ? "Waiting" : item.status,
              rawStatus: item.status,
            }))
          );
        }
      } catch {
        // Keep queue empty silently if no appointments exist yet
      }
    }

    loadQueue();
    return () => {
      active = false;
    };
  }, [isLiveApi, queueDate]);

  const updateQueueStatus = async (id, status) => {
    if (!isLiveApi) {
      setQueue((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      );
      return;
    }

    try {
      await updateAppointmentStatus(id, status);
      setQueue((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status, rawStatus: status } : item
        )
      );
      flashNotice(`Token status updated to ${status}.`);
    } catch (err) {
      flashNotice(err.message || "Could not update appointment status.", "error");
    }
  };

  const handleIssuePrescription = async (e) => {
    e.preventDefault();
    if (!rxForm.title.trim() || !rxForm.medicineName.trim()) {
      flashNotice("Enter both a prescription title and medicine name.", "error");
      return;
    }

    const medications = [
      {
        name: rxForm.medicineName.trim(),
        dosage: rxForm.dosage.trim(),
        frequency: rxForm.frequency.trim(),
        duration: rxForm.duration.trim(),
      },
    ];

    if (!isLiveApi) {
      setIssuedRx((prev) => [
        {
          id: `RX-${Date.now()}`,
          patientName: rxForm.patientId || "Demo Patient",
          title: rxForm.title.trim(),
          medicine: rxForm.medicineName.trim(),
          dosage: rxForm.dosage.trim(),
          date: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ]);
      setRxForm({
        patientId: "",
        title: "",
        medicineName: "",
        dosage: "",
        frequency: "Twice daily",
        duration: "7 days",
        description: "",
      });
      setRxFile(null);
      flashNotice("Digital prescription created (demo preview).");
      return;
    }

    if (!rxForm.patientId) {
      flashNotice("Select a patient from the dropdown.", "error");
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("patientId", rxForm.patientId);
      formData.append("recordType", "Prescription");
      formData.append("title", rxForm.title.trim());
      formData.append("description", rxForm.description.trim());
      formData.append("medications", JSON.stringify(medications));
      if (rxFile) formData.append("file", rxFile);
      const res = await createMedicalRecord(formData);
      setIssuedRx((prev) => [
        {
          id: res.record._id,
          patientName: res.record.patient?.fullName || "Patient",
          title: res.record.title,
          medicine: rxForm.medicineName.trim(),
          dosage: rxForm.dosage.trim(),
          date: res.record.recordDate,
        },
        ...prev,
      ]);
      setRxForm({
        patientId: "",
        title: "",
        medicineName: "",
        dosage: "",
        frequency: "Twice daily",
        duration: "7 days",
        description: "",
      });
      setRxFile(null);
      flashNotice("Digital prescription issued & saved to MongoDB!");
    } catch (err) {
      flashNotice(err.message || "Could not issue prescription.", "error");
    } finally {
      setSaving(false);
    }
  };

  const waitingCount = queue.filter((q) => q.status === "Waiting").length;
  const completedCount = queue.filter((q) => q.status === "Completed").length;
  const currentPatient = queue.find((q) => q.status === "In Consult");
  const nextWaiting = queue.find((q) => q.status === "Waiting");
  const openDaysCount = schedule.filter((s) => s.isAvailable).length;

  const filteredPatients = patients.filter((p) => {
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
      userName={profile.fullName || "Doctor"}
      userSubtitle={profile.specialty}
      userInitials="DR"
      navItems={DOCTOR_NAV}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      switchRoleTo="/patient"
      switchRoleLabel="Patient Portal"
    >
      {notice.text && (
        <div
          className={`mb-4 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            notice.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {notice.type === "success" && <CheckCircle2 className="h-4 w-4" />}
          {notice.text}
        </div>
      )}

      {loadingProfile ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading your doctor workspace...
        </div>
      ) : (
        <>
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-teal-600">
                      Doctor Workspace • {profile.doctorCode}
                    </p>
                    <StatusPill status={profile.availabilityStatus} />
                  </div>
                  <h1 className="mt-1 text-2xl font-bold text-slate-900">
                    Welcome, {profile.fullName}
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">
                    {profile.specialty} • {profile.hospitalName}
                  </p>
                </div>

                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                  {["Available", "Busy", "Offline"].map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => handleAvailabilityChange(status)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        profile.availabilityStatus === status
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Active Clinic Days"
                  value={`${openDaysCount} / 7`}
                  hint="Editable in Weekly Schedule"
                  icon={CalendarClock}
                  tone="blue"
                />
                <StatCard
                  label="Waiting in Queue"
                  value={waitingCount}
                  hint={
                    nextWaiting
                      ? `Next: ${nextWaiting.token} (${nextWaiting.patient})`
                      : "Queue is clear"
                  }
                  icon={Ticket}
                  tone="amber"
                />
                <StatCard
                  label="Completed Today"
                  value={completedCount}
                  hint={`Consultation fee: $${profile.consultationFee}`}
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

              <div className="grid gap-6 lg:grid-cols-12">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Today’s Queue Board
                      </h2>
                      <p className="text-xs text-slate-500">
                        Real-time booking & token queue connect in Phase 6.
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
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">
                      Clinic Hours
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab("schedule")}
                      className="text-xs font-semibold text-brand-600 hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="mt-4 space-y-2.5">
                    {schedule.map((item) => (
                      <div
                        key={item.day}
                        className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                      >
                        <span className="font-semibold text-slate-800">
                          {item.day.slice(0, 3)}
                        </span>
                        {item.isAvailable ? (
                          <span className="text-slate-600">
                            {item.startTime} – {item.endTime} ({item.mode})
                          </span>
                        ) : (
                          <span className="font-medium text-slate-400">Day Off</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "queue" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">
                    Live Queue Management
                  </h1>
                  <p className="text-xs text-slate-500">
                    {isLiveApi
                      ? "Showing MongoDB queue tokens for selected date."
                      : "Interactive demo queue tokens."}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="date"
                    value={queueDate}
                    onChange={(e) => setQueueDate(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                  />
                  {!isLiveApi && (
                    <button
                      type="button"
                      onClick={() => setQueue(INITIAL_DOCTOR_QUEUE)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Reset Demo Queue
                    </button>
                  )}
                </div>
              </div>
              {queue.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                  No appointments scheduled for {queueDate}.
                </div>
              ) : (
                renderQueueRows()
              )}
            </div>
          )}

          {activeTab === "schedule" && (
            <div className="space-y-5">
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">
                    Weekly Schedule & Slots
                  </h1>
                  <p className="text-xs text-slate-500">
                    Set available days, clinic hours, slot duration, and patient capacity.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveSchedule}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Schedule"}
                </button>
              </div>

              <div className="space-y-3">
                {schedule.map((slot) => (
                  <div
                    key={slot.day}
                    className={`rounded-2xl border p-4 shadow-sm transition-colors ${
                      slot.isAvailable
                        ? "border-slate-200 bg-white"
                        : "border-slate-200 bg-slate-50/70"
                    }`}
                  >
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <label className="flex w-36 items-center gap-2.5 text-sm font-bold text-slate-900">
                        <input
                          type="checkbox"
                          checked={slot.isAvailable}
                          onChange={(e) =>
                            updateDaySlot(slot.day, "isAvailable", e.target.checked)
                          }
                          className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                        />
                        {slot.day}
                      </label>

                      {slot.isAvailable ? (
                        <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                          <div>
                            <span className="block text-[10px] font-semibold uppercase text-slate-400">
                              Start
                            </span>
                            <input
                              type="time"
                              value={slot.startTime}
                              onChange={(e) =>
                                updateDaySlot(slot.day, "startTime", e.target.value)
                              }
                              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                            />
                          </div>
                          <div>
                            <span className="block text-[10px] font-semibold uppercase text-slate-400">
                              End
                            </span>
                            <input
                              type="time"
                              value={slot.endTime}
                              onChange={(e) =>
                                updateDaySlot(slot.day, "endTime", e.target.value)
                              }
                              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                            />
                          </div>
                          <div>
                            <span className="block text-[10px] font-semibold uppercase text-slate-400">
                              Slot (min)
                            </span>
                            <input
                              type="number"
                              min="10"
                              max="120"
                              value={slot.slotDurationMinutes}
                              onChange={(e) =>
                                updateDaySlot(
                                  slot.day,
                                  "slotDurationMinutes",
                                  Number(e.target.value)
                                )
                              }
                              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                            />
                          </div>
                          <div>
                            <span className="block text-[10px] font-semibold uppercase text-slate-400">
                              Max Patients
                            </span>
                            <input
                              type="number"
                              min="1"
                              max="100"
                              value={slot.maxPatients}
                              onChange={(e) =>
                                updateDaySlot(
                                  slot.day,
                                  "maxPatients",
                                  Number(e.target.value)
                                )
                              }
                              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                            />
                          </div>
                          <div>
                            <span className="block text-[10px] font-semibold uppercase text-slate-400">
                              Mode
                            </span>
                            <select
                              value={slot.mode}
                              onChange={(e) =>
                                updateDaySlot(slot.day, "mode", e.target.value)
                              }
                              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                            >
                              <option value="Both">In-Clinic & Video</option>
                              <option value="In-Clinic">In-Clinic Only</option>
                              <option value="Video">Video Only</option>
                            </select>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs font-medium text-slate-400">
                          Unavailable — toggle on to configure slots.
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "patients" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">
                    Patient Directory
                  </h1>
                  <p className="text-xs text-slate-500">
                    {isLiveApi
                      ? "Live directory loaded from MongoDB (/api/patients)."
                      : "Search patients assigned to your clinic (demo data)."}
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

              {filteredPatients.length === 0 ? (
                <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                  No matching patients found.
                </div>
              ) : (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                        <th className="py-3 pr-4">Patient</th>
                        <th className="py-3 pr-4">ID</th>
                        <th className="py-3 pr-4">Updated / Last Visit</th>
                        <th className="py-3 pr-4">Notes</th>
                        <th className="py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPatients.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/60">
                          <td className="py-3.5 pr-4 font-semibold text-slate-900">
                            {p.name}
                          </td>
                          <td className="py-3.5 pr-4 text-xs text-slate-500">
                            {p.id}
                          </td>
                          <td className="py-3.5 pr-4 text-xs text-slate-700">
                            {p.lastVisit}
                          </td>
                          <td className="py-3.5 pr-4 text-xs text-slate-700">
                            {p.condition}
                          </td>
                          <td className="py-3.5">
                            <StatusPill status={p.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === "prescriptions" && (
            <div className="space-y-5">
              <form
                onSubmit={handleIssuePrescription}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900">
                  <Pill className="h-5 w-5 text-brand-600" />
                  Issue Digital Prescription
                </h1>
                <p className="mt-1 text-xs text-slate-500">
                  Prescriptions are saved directly to the patient’s secure medical records.
                </p>

                <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
                  <select
                    value={rxForm.patientId}
                    onChange={(e) => setRxForm((p) => ({ ...p, patientId: e.target.value }))}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  >
                    <option value="">Select Patient...</option>
                    {patients.map((pt) => (
                      <option key={pt.id} value={isLiveApi ? pt.userId : pt.name}>
                        {pt.name} ({pt.id})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={rxForm.title}
                    onChange={(e) => setRxForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="Prescription Title (e.g. Cardiac Follow-up Rx)"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={rxForm.medicineName}
                    onChange={(e) => setRxForm((p) => ({ ...p, medicineName: e.target.value }))}
                    placeholder="Medicine Name (e.g. Atorvastatin 10mg)"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={rxForm.dosage}
                    onChange={(e) => setRxForm((p) => ({ ...p, dosage: e.target.value }))}
                    placeholder="Dosage (e.g. 1 tablet after dinner)"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={rxForm.frequency}
                    onChange={(e) => setRxForm((p) => ({ ...p, frequency: e.target.value }))}
                    placeholder="Frequency"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={rxForm.duration}
                    onChange={(e) => setRxForm((p) => ({ ...p, duration: e.target.value }))}
                    placeholder="Duration (e.g. 30 days)"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={rxForm.description}
                    onChange={(e) => setRxForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Doctor instructions / notes (optional)"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp"
                    onChange={(e) => setRxFile(e.target.files?.[0] || null)}
                    className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-600"
                  />
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                  >
                    <Plus className="h-4 w-4" />
                    {saving ? "Issuing..." : "Issue Prescription"}
                  </button>
                </div>
              </form>

              {issuedRx.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="text-sm font-bold text-slate-900">
                    Issued This Session
                  </h2>
                  <div className="mt-3 space-y-2.5">
                    {issuedRx.map((rx) => (
                      <div
                        key={rx.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            {rx.title} — {rx.medicine}
                          </p>
                          <p className="text-slate-500">
                            Patient: {rx.patientName} • {rx.dosage || "As directed"}
                          </p>
                        </div>
                        <span className="text-slate-400">{rx.date}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "profile" && (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">
                    Doctor Profile & Specialization
                  </h1>
                  <p className="text-xs text-slate-500">
                    Doctor ID:{" "}
                    <span className="font-semibold text-slate-700">
                      {profile.doctorCode}
                    </span>{" "}
                    • {isLiveApi ? "Synced with MongoDB" : "Offline demo preview"}
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Profile"}
                </button>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={profileForm.fullName}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, fullName: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Specialization
                  </label>
                  <select
                    value={profileForm.specialty}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, specialty: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  >
                    {SPECIALTY_OPTIONS.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Medical License ID
                  </label>
                  <input
                    type="text"
                    value={profileForm.licenseId}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, licenseId: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Hospital / Clinic Name
                  </label>
                  <input
                    type="text"
                    value={profileForm.hospitalName}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, hospitalName: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    City
                  </label>
                  <input
                    type="text"
                    value={profileForm.city}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, city: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, phone: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Experience (Years)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="70"
                    value={profileForm.experienceYears}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        experienceYears: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Consultation Fee ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={profileForm.consultationFee}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        consultationFee: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Consultation Modes
                  </label>
                  <div className="mt-2 flex gap-2">
                    {["In-Clinic", "Video"].map((mode) => {
                      const active = profileForm.consultationModes.includes(mode);
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => handleModeToggle(mode)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                            active
                              ? "border-brand-500 bg-brand-50 text-brand-700"
                              : "border-slate-200 text-slate-500 hover:bg-slate-50"
                          }`}
                        >
                          {mode}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Qualifications (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={profileForm.qualificationsText}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        qualificationsText: e.target.value,
                      }))
                    }
                    placeholder="MBBS, MD Cardiology"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Languages Spoken (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={profileForm.languagesText}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        languagesText: e.target.value,
                      }))
                    }
                    placeholder="English, Hindi"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-xs font-semibold text-slate-700">
                  Professional Bio
                </label>
                <textarea
                  rows={3}
                  value={profileForm.bio}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, bio: e.target.value }))
                  }
                  placeholder="Briefly describe your experience and areas of care..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
            </form>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
