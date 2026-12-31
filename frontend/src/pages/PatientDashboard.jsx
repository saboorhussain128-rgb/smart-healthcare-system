import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Download,
  FlaskConical,
  Heart,
  LayoutDashboard,
  Pill,
  Plus,
  Save,
  Ticket,
  Trash2,
  Upload,
  User,
  Users,
  Video,
  XCircle,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import StatCard from "../components/StatCard";
import StatusPill from "../components/StatusPill";
import { useAuth } from "../context/AuthContext";
import {
  addFamilyMember,
  addMedicalHistoryEntry,
  cancelAppointment,
  createMedicalRecord,
  deleteFamilyMember,
  deleteMedicalHistoryEntry,
  deleteMedicalRecord,
  downloadMedicalRecordFile,
  getMyAppointments,
  getMyMedicalRecords,
  getMyPatientProfile,
  rescheduleAppointment,
  updateMyPatientProfile,
} from "../services/api";
import {
  FAMILY_PROFILES,
  INITIAL_MEDICAL_HISTORY,
  PATIENT_APPOINTMENTS,
  PATIENT_LAB_REPORTS,
  PATIENT_PRESCRIPTIONS,
  PATIENT_PROFILE,
} from "../data/mockData";

const PATIENT_NAV = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "profile", label: "My Profile", icon: User },
  { id: "history", label: "Medical History", icon: ClipboardList },
  { id: "family", label: "Family Profiles", icon: Users },
  { id: "appointments", label: "Appointments", icon: Calendar },
  { id: "prescriptions", label: "Prescriptions", icon: Pill },
  { id: "reports", label: "Lab Reports", icon: FlaskConical },
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"];
const GENDERS = ["Female", "Male", "Other", "Prefer not to say"];
const HISTORY_TYPES = ["Diagnosis", "Surgery", "Allergy", "Hospitalization", "Vaccination", "Other"];
const HISTORY_STATUSES = ["Active", "Managed", "Resolved"];
const RELATIONS = ["Spouse", "Child", "Parent", "Sibling", "Other"];

function mapApiProfileToState(apiProfile) {
  return {
    fullName: apiProfile.user?.fullName || "",
    email: apiProfile.user?.email || "",
    phone: apiProfile.user?.phone || "",
    patientCode: apiProfile.patientCode || "PT-NEW",
    dateOfBirth: apiProfile.dateOfBirth || "",
    gender: apiProfile.gender || "Prefer not to say",
    bloodGroup: apiProfile.bloodGroup || "Unknown",
    heightCm: apiProfile.heightCm ?? "",
    weightKg: apiProfile.weightKg ?? "",
    address: {
      street: apiProfile.address?.street || "",
      city: apiProfile.address?.city || "",
      state: apiProfile.address?.state || "",
      postalCode: apiProfile.address?.postalCode || "",
    },
    emergencyContact: {
      name: apiProfile.emergencyContact?.name || "",
      relation: apiProfile.emergencyContact?.relation || "",
      phone: apiProfile.emergencyContact?.phone || "",
    },
    allergies: Array.isArray(apiProfile.allergies) ? apiProfile.allergies : [],
    chronicConditions: Array.isArray(apiProfile.chronicConditions)
      ? apiProfile.chronicConditions
      : [],
  };
}

export default function PatientDashboard() {
  const { user, authMode } = useAuth();
  const isLiveApi = authMode === "api";

  const [activeTab, setActiveTab] = useState("overview");
  const [notice, setNotice] = useState({ type: "info", text: "" });
  const [loadingProfile, setLoadingProfile] = useState(isLiveApi);
  const [saving, setSaving] = useState(false);

  // Patient profile state
  const [profile, setProfile] = useState(() => ({
    fullName: user?.fullName || PATIENT_PROFILE.fullName,
    email: user?.email || PATIENT_PROFILE.email,
    phone: user?.phone || PATIENT_PROFILE.phone,
    patientCode: user?.patientCode || PATIENT_PROFILE.patientCode,
    dateOfBirth: PATIENT_PROFILE.dateOfBirth,
    gender: PATIENT_PROFILE.gender,
    bloodGroup: PATIENT_PROFILE.bloodGroup,
    heightCm: PATIENT_PROFILE.heightCm,
    weightKg: PATIENT_PROFILE.weightKg,
    address: { ...PATIENT_PROFILE.address },
    emergencyContact: { ...PATIENT_PROFILE.emergencyContact },
    allergies: [...PATIENT_PROFILE.allergies],
    chronicConditions: [...PATIENT_PROFILE.chronicConditions],
  }));

  const [profileForm, setProfileForm] = useState({
    fullName: profile.fullName,
    phone: profile.phone,
    dateOfBirth: profile.dateOfBirth,
    gender: profile.gender,
    bloodGroup: profile.bloodGroup,
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    street: profile.address.street,
    city: profile.address.city,
    state: profile.address.state,
    postalCode: profile.address.postalCode,
    emergencyName: profile.emergencyContact.name,
    emergencyRelation: profile.emergencyContact.relation,
    emergencyPhone: profile.emergencyContact.phone,
    allergiesText: profile.allergies.join(", "),
    chronicText: profile.chronicConditions.join(", "),
  });

  // Medical history state
  const [medicalHistory, setMedicalHistory] = useState(
    isLiveApi ? [] : INITIAL_MEDICAL_HISTORY
  );
  const [historyFilter, setHistoryFilter] = useState("All");
  const [showHistoryForm, setShowHistoryForm] = useState(false);
  const [historyForm, setHistoryForm] = useState({
    condition: "",
    type: "Diagnosis",
    diagnosedDate: "",
    status: "Active",
    doctorName: "",
    notes: "",
  });

  // Family profiles state
  const [familyMembers, setFamilyMembers] = useState(
    isLiveApi ? [] : FAMILY_PROFILES
  );
  const [showFamilyForm, setShowFamilyForm] = useState(false);
  const [familyForm, setFamilyForm] = useState({
    fullName: "",
    relation: "Spouse",
    dateOfBirth: "",
    gender: "Prefer not to say",
    bloodGroup: "Unknown",
    phone: "",
    allergies: "",
  });

  // Appointments state (Phase 6)
  const [appointments, setAppointments] = useState(
    isLiveApi
      ? []
      : PATIENT_APPOINTMENTS.map((a) => ({
          _id: a.id,
          doctorName: a.doctor,
          specialty: a.specialty,
          appointmentDate: a.date === "Dec 31, 2026" ? "2026-12-31" : a.date === "Jan 4, 2027" ? "2027-01-04" : "2026-12-18",
          timeSlot: a.time,
          mode: a.mode,
          queueToken: a.token,
          status: a.status,
        }))
  );
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleForm, setRescheduleForm] = useState({
    appointmentDate: "",
    timeSlot: "10:30",
  });

  // Phase 7 — Digital Prescriptions & Lab Reports state
  const [prescriptions, setPrescriptions] = useState(
    isLiveApi
      ? []
      : PATIENT_PRESCRIPTIONS.map((rx) => ({
          _id: rx.id,
          title: rx.medicine,
          recordDate: rx.issued,
          status: rx.status,
          doctorName: rx.doctor,
          medications: [
            { name: rx.medicine, dosage: rx.dosage, frequency: "", duration: rx.duration },
          ],
          file: null,
        }))
  );
  const [labReports, setLabReports] = useState(
    isLiveApi
      ? []
      : PATIENT_LAB_REPORTS.map((lab) => ({
          _id: lab.id,
          title: lab.name,
          labName: lab.lab,
          recordDate: lab.date,
          status: lab.status,
          file: null,
          canDelete: false,
        }))
  );
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportForm, setReportForm] = useState({
    title: "",
    labName: "",
    recordDate: new Date().toISOString().slice(0, 10),
    description: "",
    file: null,
  });

  const flashNotice = (text, type = "success") => {
    setNotice({ text, type });
    setTimeout(() => setNotice({ text: "", type: "info" }), 3500);
  };

  const syncFormFromProfile = (p) => {
    setProfileForm({
      fullName: p.fullName,
      phone: p.phone,
      dateOfBirth: p.dateOfBirth,
      gender: p.gender,
      bloodGroup: p.bloodGroup,
      heightCm: p.heightCm ?? "",
      weightKg: p.weightKg ?? "",
      street: p.address?.street || "",
      city: p.address?.city || "",
      state: p.address?.state || "",
      postalCode: p.address?.postalCode || "",
      emergencyName: p.emergencyContact?.name || "",
      emergencyRelation: p.emergencyContact?.relation || "",
      emergencyPhone: p.emergencyContact?.phone || "",
      allergiesText: (p.allergies || []).join(", "),
      chronicText: (p.chronicConditions || []).join(", "),
    });
  };

  // Load real profile from MongoDB when logged in via JWT
  useEffect(() => {
    if (!isLiveApi) return;
    let active = true;

    async function load() {
      setLoadingProfile(true);
      try {
        const res = await getMyPatientProfile();
        if (active && res.profile) {
          const mapped = mapApiProfileToState(res.profile);
          setProfile(mapped);
          syncFormFromProfile(mapped);
          setMedicalHistory([...(res.profile.medicalHistory || [])].reverse());
          setFamilyMembers(res.profile.familyMembers || []);
        }
        const aptRes = await getMyAppointments();
        if (active && Array.isArray(aptRes.appointments)) {
          setAppointments(
            aptRes.appointments.map((a) => ({
              _id: a._id,
              doctorName: a.doctor?.fullName || "Doctor",
              specialty: a.doctorProfile?.specialty || a.doctor?.specialty || "General Medicine",
              appointmentDate: a.appointmentDate,
              timeSlot: a.timeSlot,
              mode: a.mode,
              queueToken: a.queueToken,
              status: a.status,
              familyMemberName: a.familyMemberName,
            }))
          );
        }
        const recRes = await getMyMedicalRecords();
        if (active && Array.isArray(recRes.records)) {
          setPrescriptions(
            recRes.records
              .filter((r) => r.recordType === "Prescription")
              .map((r) => ({
                _id: r._id,
                title: r.title,
                recordDate: r.recordDate,
                status: r.status,
                doctorName: r.doctor?.fullName || "Doctor",
                medications: r.medications || [],
                description: r.description,
                file: r.file || null,
              }))
          );
          setLabReports(
            recRes.records
              .filter((r) => r.recordType === "Lab Report" || r.recordType === "Scan" || r.recordType === "Other")
              .map((r) => ({
                _id: r._id,
                title: r.title,
                labName: r.labName || "Uploaded Document",
                recordDate: r.recordDate,
                status: r.status,
                file: r.file || null,
                canDelete: r.uploadedBy?._id === user?._id || user?.role === "admin",
              }))
          );
        }
      } catch (err) {
        if (active) {
          flashNotice(err.message || "Could not load patient profile.", "error");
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

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const payload = {
      fullName: profileForm.fullName.trim(),
      phone: profileForm.phone.trim(),
      dateOfBirth: profileForm.dateOfBirth,
      gender: profileForm.gender,
      bloodGroup: profileForm.bloodGroup,
      heightCm: profileForm.heightCm === "" ? null : Number(profileForm.heightCm),
      weightKg: profileForm.weightKg === "" ? null : Number(profileForm.weightKg),
      address: {
        street: profileForm.street.trim(),
        city: profileForm.city.trim(),
        state: profileForm.state.trim(),
        postalCode: profileForm.postalCode.trim(),
      },
      emergencyContact: {
        name: profileForm.emergencyName.trim(),
        relation: profileForm.emergencyRelation.trim(),
        phone: profileForm.emergencyPhone.trim(),
      },
      allergies: profileForm.allergiesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      chronicConditions: profileForm.chronicText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    if (!isLiveApi) {
      const updated = {
        ...profile,
        ...payload,
      };
      setProfile(updated);
      flashNotice("Profile updated in demo preview.");
      return;
    }

    setSaving(true);
    try {
      const res = await updateMyPatientProfile(payload);
      const mapped = mapApiProfileToState(res.profile);
      setProfile(mapped);
      syncFormFromProfile(mapped);
      flashNotice("Profile saved to MongoDB!");
    } catch (err) {
      flashNotice(err.message || "Failed to update profile.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleAddHistory = async (e) => {
    e.preventDefault();
    if (!historyForm.condition.trim()) {
      flashNotice("Please enter a condition or event name.", "error");
      return;
    }

    if (!isLiveApi) {
      setMedicalHistory((prev) => [
        { _id: `MH-${Date.now()}`, ...historyForm, condition: historyForm.condition.trim() },
        ...prev,
      ]);
      setHistoryForm({
        condition: "",
        type: "Diagnosis",
        diagnosedDate: "",
        status: "Active",
        doctorName: "",
        notes: "",
      });
      setShowHistoryForm(false);
      flashNotice("Medical history entry added (demo preview).");
      return;
    }

    setSaving(true);
    try {
      const res = await addMedicalHistoryEntry(historyForm);
      setMedicalHistory(res.medicalHistory || []);
      setHistoryForm({
        condition: "",
        type: "Diagnosis",
        diagnosedDate: "",
        status: "Active",
        doctorName: "",
        notes: "",
      });
      setShowHistoryForm(false);
      flashNotice("Medical history entry saved!");
    } catch (err) {
      flashNotice(err.message || "Could not add medical history entry.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteHistory = async (entryId) => {
    if (!isLiveApi) {
      setMedicalHistory((prev) => prev.filter((item) => item._id !== entryId));
      flashNotice("Entry removed (demo preview).");
      return;
    }

    try {
      const res = await deleteMedicalHistoryEntry(entryId);
      setMedicalHistory(res.medicalHistory || []);
      flashNotice("Medical history entry deleted.");
    } catch (err) {
      flashNotice(err.message || "Could not delete entry.", "error");
    }
  };

  const handleAddFamily = async (e) => {
    e.preventDefault();
    if (!familyForm.fullName.trim()) {
      flashNotice("Please enter the family member's full name.", "error");
      return;
    }

    if (!isLiveApi) {
      setFamilyMembers((prev) => [
        ...prev,
        { _id: `FAM-${Date.now()}`, ...familyForm, fullName: familyForm.fullName.trim() },
      ]);
      setFamilyForm({
        fullName: "",
        relation: "Spouse",
        dateOfBirth: "",
        gender: "Prefer not to say",
        bloodGroup: "Unknown",
        phone: "",
        allergies: "",
      });
      setShowFamilyForm(false);
      flashNotice("Family member added (demo preview).");
      return;
    }

    setSaving(true);
    try {
      const res = await addFamilyMember(familyForm);
      setFamilyMembers(res.familyMembers || []);
      setFamilyForm({
        fullName: "",
        relation: "Spouse",
        dateOfBirth: "",
        gender: "Prefer not to say",
        bloodGroup: "Unknown",
        phone: "",
        allergies: "",
      });
      setShowFamilyForm(false);
      flashNotice("Family member saved!");
    } catch (err) {
      flashNotice(err.message || "Could not add family member.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFamily = async (memberId) => {
    if (!isLiveApi) {
      setFamilyMembers((prev) => prev.filter((m) => m._id !== memberId));
      flashNotice("Family member removed (demo preview).");
      return;
    }

    try {
      const res = await deleteFamilyMember(memberId);
      setFamilyMembers(res.familyMembers || []);
      flashNotice("Family member removed.");
    } catch (err) {
      flashNotice(err.message || "Could not remove family member.", "error");
    }
  };

  const handleCancelAppointment = async (id) => {
    if (!isLiveApi) {
      setAppointments((prev) =>
        prev.map((a) => (a._id === id ? { ...a, status: "Cancelled" } : a))
      );
      flashNotice("Appointment cancelled (demo preview).");
      return;
    }

    try {
      await cancelAppointment(id, "Cancelled by patient");
      setAppointments((prev) =>
        prev.map((a) => (a._id === id ? { ...a, status: "Cancelled" } : a))
      );
      flashNotice("Appointment cancelled.");
    } catch (err) {
      flashNotice(err.message || "Could not cancel appointment.", "error");
    }
  };

  const openReschedule = (apt) => {
    setRescheduleTarget(apt._id);
    setRescheduleForm({
      appointmentDate: apt.appointmentDate,
      timeSlot: apt.timeSlot || "10:30",
    });
  };

  const handleConfirmReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget) return;

    if (!isLiveApi) {
      setAppointments((prev) =>
        prev.map((a) =>
          a._id === rescheduleTarget
            ? {
                ...a,
                appointmentDate: rescheduleForm.appointmentDate,
                timeSlot: rescheduleForm.timeSlot,
                status: "Confirmed",
              }
            : a
        )
      );
      setRescheduleTarget(null);
      flashNotice("Appointment rescheduled (demo preview).");
      return;
    }

    try {
      const res = await rescheduleAppointment(rescheduleTarget, rescheduleForm);
      const updated = res.appointment;
      setAppointments((prev) =>
        prev.map((a) =>
          a._id === rescheduleTarget
            ? {
                ...a,
                appointmentDate: updated.appointmentDate,
                timeSlot: updated.timeSlot,
                queueToken: updated.queueToken,
                status: updated.status,
              }
            : a
        )
      );
      setRescheduleTarget(null);
      flashNotice(`Rescheduled! Queue token: ${updated.queueToken}`);
    } catch (err) {
      flashNotice(err.message || "Could not reschedule appointment.", "error");
    }
  };

  const handleUploadLabReport = async (e) => {
    e.preventDefault();
    if (!reportForm.title.trim()) {
      flashNotice("Please enter a report title.", "error");
      return;
    }

    if (!isLiveApi) {
      setLabReports((prev) => [
        {
          _id: `LAB-${Date.now()}`,
          title: reportForm.title.trim(),
          labName: reportForm.labName.trim() || "Self-uploaded",
          recordDate: reportForm.recordDate,
          status: "Ready",
          file: reportForm.file ? { originalName: reportForm.file.name, hasFile: true } : null,
          canDelete: true,
        },
        ...prev,
      ]);
      setReportForm({
        title: "",
        labName: "",
        recordDate: new Date().toISOString().slice(0, 10),
        description: "",
        file: null,
      });
      setShowReportForm(false);
      flashNotice("Lab report added (demo preview).");
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("recordType", "Lab Report");
      formData.append("title", reportForm.title.trim());
      formData.append("labName", reportForm.labName.trim());
      formData.append("recordDate", reportForm.recordDate);
      formData.append("description", reportForm.description.trim());
      if (reportForm.file) {
        formData.append("file", reportForm.file);
      }
      const res = await createMedicalRecord(formData);
      const r = res.record;
      setLabReports((prev) => [
        {
          _id: r._id,
          title: r.title,
          labName: r.labName || "Uploaded Document",
          recordDate: r.recordDate,
          status: r.status,
          file: r.file || null,
          canDelete: true,
        },
        ...prev,
      ]);
      setReportForm({
        title: "",
        labName: "",
        recordDate: new Date().toISOString().slice(0, 10),
        description: "",
        file: null,
      });
      setShowReportForm(false);
      flashNotice("Lab report uploaded securely!");
    } catch (err) {
      flashNotice(err.message || "Could not upload report.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadFile = async (record) => {
    if (!isLiveApi || !record.file?.hasFile) {
      flashNotice("Connect backend + attach a real file to download.", "info");
      return;
    }
    try {
      await downloadMedicalRecordFile(record._id, record.file.originalName || "report");
    } catch (err) {
      flashNotice(err.message || "Download failed.", "error");
    }
  };

  const handleDeleteReport = async (id) => {
    if (!isLiveApi) {
      setLabReports((prev) => prev.filter((r) => r._id !== id));
      flashNotice("Report removed (demo preview).");
      return;
    }
    try {
      await deleteMedicalRecord(id);
      setLabReports((prev) => prev.filter((r) => r._id !== id));
      flashNotice("Medical report deleted.");
    } catch (err) {
      flashNotice(err.message || "Could not delete report.", "error");
    }
  };

  const nextActiveApt = appointments.find((a) =>
    ["Confirmed", "Upcoming", "In Consult"].includes(a.status)
  );

  const filteredHistory = medicalHistory.filter((item) =>
    historyFilter === "All" ? true : item.status === historyFilter
  );

  const firstName = (profile.fullName || "Patient").split(" ")[0];

  return (
    <DashboardLayout
      roleLabel="Patient Portal"
      userName={profile.fullName || "Patient"}
      userSubtitle={`ID: ${profile.patientCode}`}
      userInitials="PT"
      navItems={PATIENT_NAV}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      switchRoleTo="/doctor"
      switchRoleLabel="Doctor Portal"
    >
      {notice.text && (
        <div
          className={`mb-4 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            notice.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : notice.type === "info"
                ? "border-brand-200 bg-brand-50 text-brand-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {notice.type === "success" && <CheckCircle2 className="h-4 w-4" />}
          {notice.text}
        </div>
      )}

      {loadingProfile ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading your patient profile...
        </div>
      ) : (
        <>
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
                    Patient Dashboard • {profile.patientCode}
                  </p>
                  <h1 className="mt-1 text-2xl font-bold text-slate-900">
                    Good afternoon, {firstName}
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">
                    Manage your profile, medical history, family members, and upcoming visits.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("profile")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
                >
                  <User className="h-4 w-4" />
                  Edit Profile
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Blood Group"
                  value={profile.bloodGroup || "Unknown"}
                  hint={`${profile.allergies.length} known allerg${profile.allergies.length === 1 ? "y" : "ies"}`}
                  icon={Heart}
                  tone="rose"
                />
                <StatCard
                  label="Medical History"
                  value={medicalHistory.length}
                  hint={`${medicalHistory.filter((m) => m.status === "Active").length} active record(s)`}
                  icon={ClipboardList}
                  tone="blue"
                />
                <StatCard
                  label="Family Profiles"
                  value={familyMembers.length}
                  hint="Linked dependents"
                  icon={Users}
                  tone="teal"
                />
                <StatCard
                  label="Active Queue Token"
                  value={nextActiveApt ? nextActiveApt.queueToken : "—"}
                  hint={
                    nextActiveApt
                      ? `${nextActiveApt.appointmentDate} • ${nextActiveApt.timeSlot}`
                      : "No active appointments"
                  }
                  icon={Ticket}
                  tone="indigo"
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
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
                    {appointments.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">
                        No appointments yet.{" "}
                        <Link to="/doctors" className="font-semibold text-brand-600 underline">
                          Find a doctor
                        </Link>{" "}
                        to book your first visit.
                      </p>
                    ) : (
                      appointments.slice(0, 3).map((apt) => (
                        <div
                          key={apt._id}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900">
                              {apt.doctorName}
                            </p>
                            <p className="text-xs text-slate-500">
                              {apt.specialty} • {apt.appointmentDate} at {apt.timeSlot}
                            </p>
                            <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                              {apt.mode === "Video" ? (
                                <Video className="h-3.5 w-3.5 text-brand-600" />
                              ) : (
                                <Ticket className="h-3.5 w-3.5 text-teal-600" />
                              )}
                              {apt.mode} • Token {apt.queueToken}
                            </p>
                          </div>
                          <StatusPill status={apt.status} />
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="space-y-6 lg:col-span-5">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-bold text-slate-900">
                        Health Snapshot
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab("history")}
                        className="text-xs font-semibold text-brand-600 hover:underline"
                      >
                        History
                      </button>
                    </div>
                    <div className="mt-4 space-y-3 text-sm">
                      <div className="rounded-xl bg-rose-50/70 p-3">
                        <p className="text-xs text-rose-600">Known Allergies</p>
                        <p className="mt-0.5 font-semibold text-rose-900">
                          {profile.allergies.length > 0
                            ? profile.allergies.join(", ")
                            : "None listed"}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs text-slate-500">Chronic Conditions</p>
                        <p className="mt-0.5 font-semibold text-slate-800">
                          {profile.chronicConditions.length > 0
                            ? profile.chronicConditions.join(", ")
                            : "None listed"}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl bg-slate-50 p-3">
                          <p className="text-xs text-slate-500">Height</p>
                          <p className="mt-0.5 font-bold text-slate-900">
                            {profile.heightCm ? `${profile.heightCm} cm` : "—"}
                          </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3">
                          <p className="text-xs text-slate-500">Weight</p>
                          <p className="mt-0.5 font-bold text-slate-900">
                            {profile.weightKg ? `${profile.weightKg} kg` : "—"}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "profile" && (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">My Patient Profile</h1>
                  <p className="text-xs text-slate-500">
                    Patient ID: <span className="font-semibold text-slate-700">{profile.patientCode}</span> •{" "}
                    {isLiveApi ? "Synced with MongoDB" : "Offline demo preview"}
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
                  <label className="block text-xs font-semibold text-slate-700">Full Name</label>
                  <input
                    type="text"
                    value={profileForm.fullName}
                    onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Email (read-only)</label>
                  <input
                    type="email"
                    value={profile.email}
                    disabled
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Phone</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Date of Birth</label>
                  <input
                    type="date"
                    value={profileForm.dateOfBirth}
                    onChange={(e) => setProfileForm((p) => ({ ...p, dateOfBirth: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Gender</label>
                  <select
                    value={profileForm.gender}
                    onChange={(e) => setProfileForm((p) => ({ ...p, gender: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  >
                    {GENDERS.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Blood Group</label>
                  <select
                    value={profileForm.bloodGroup}
                    onChange={(e) => setProfileForm((p) => ({ ...p, bloodGroup: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Height (cm)</label>
                  <input
                    type="number"
                    min="0"
                    max="300"
                    value={profileForm.heightCm}
                    onChange={(e) => setProfileForm((p) => ({ ...p, heightCm: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Weight (kg)</label>
                  <input
                    type="number"
                    min="0"
                    max="500"
                    value={profileForm.weightKg}
                    onChange={(e) => setProfileForm((p) => ({ ...p, weightKg: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">City</label>
                  <input
                    type="text"
                    value={profileForm.city}
                    onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Allergies (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={profileForm.allergiesText}
                    onChange={(e) => setProfileForm((p) => ({ ...p, allergiesText: e.target.value }))}
                    placeholder="e.g. Penicillin, Dust"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Chronic Conditions (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={profileForm.chronicText}
                    onChange={(e) => setProfileForm((p) => ({ ...p, chronicText: e.target.value }))}
                    placeholder="e.g. Asthma, Diabetes"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <h2 className="mt-6 border-t border-slate-100 pt-5 text-sm font-bold text-slate-900">
                Emergency Contact
              </h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Contact Name</label>
                  <input
                    type="text"
                    value={profileForm.emergencyName}
                    onChange={(e) => setProfileForm((p) => ({ ...p, emergencyName: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Relation</label>
                  <input
                    type="text"
                    value={profileForm.emergencyRelation}
                    onChange={(e) => setProfileForm((p) => ({ ...p, emergencyRelation: e.target.value }))}
                    placeholder="e.g. Spouse, Parent"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Phone</label>
                  <input
                    type="tel"
                    value={profileForm.emergencyPhone}
                    onChange={(e) => setProfileForm((p) => ({ ...p, emergencyPhone: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>
            </form>
          )}

          {activeTab === "history" && (
            <div className="space-y-5">
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">Medical History</h1>
                  <p className="text-xs text-slate-500">
                    Log past diagnoses, allergies, surgeries, and vaccinations.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHistoryForm((prev) => !prev)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  <Plus className="h-4 w-4" />
                  {showHistoryForm ? "Close Form" : "Add Entry"}
                </button>
              </div>

              {showHistoryForm && (
                <form
                  onSubmit={handleAddHistory}
                  className="rounded-2xl border border-brand-200 bg-white p-5 shadow-sm"
                >
                  <h2 className="text-sm font-bold text-slate-900">
                    New Medical History Entry
                  </h2>
                  <div className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    <input
                      type="text"
                      required
                      value={historyForm.condition}
                      onChange={(e) => setHistoryForm((p) => ({ ...p, condition: e.target.value }))}
                      placeholder="Condition / Event (e.g. Asthma)"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    />
                    <select
                      value={historyForm.type}
                      onChange={(e) => setHistoryForm((p) => ({ ...p, type: e.target.value }))}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    >
                      {HISTORY_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    <select
                      value={historyForm.status}
                      onChange={(e) => setHistoryForm((p) => ({ ...p, status: e.target.value }))}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    >
                      {HISTORY_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={historyForm.diagnosedDate}
                      onChange={(e) => setHistoryForm((p) => ({ ...p, diagnosedDate: e.target.value }))}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={historyForm.doctorName}
                      onChange={(e) => setHistoryForm((p) => ({ ...p, doctorName: e.target.value }))}
                      placeholder="Doctor or Clinic (optional)"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={historyForm.notes}
                      onChange={(e) => setHistoryForm((p) => ({ ...p, notes: e.target.value }))}
                      placeholder="Short notes (optional)"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                  <div className="mt-4 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowHistoryForm(false)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                    >
                      Save Entry
                    </button>
                  </div>
                </form>
              )}

              <div className="flex flex-wrap gap-2">
                {["All", ...HISTORY_STATUSES].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setHistoryFilter(status)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      historyFilter === status
                        ? "bg-brand-600 text-white"
                        : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              {filteredHistory.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                  No medical history entries found. Click <strong>Add Entry</strong> to record one.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {filteredHistory.map((item) => (
                    <div
                      key={item._id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                            {item.type}
                          </span>
                          <h2 className="mt-0.5 text-base font-bold text-slate-900">
                            {item.condition}
                          </h2>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusPill status={item.status} />
                          <button
                            type="button"
                            onClick={() => handleDeleteHistory(item._id)}
                            aria-label="Delete entry"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      {item.notes && (
                        <p className="mt-2 text-xs leading-relaxed text-slate-600">
                          {item.notes}
                        </p>
                      )}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span>{item.doctorName || "Self-reported"}</span>
                        <span>{item.diagnosedDate || "Date not specified"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "family" && (
            <div className="space-y-5">
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">Family Profiles</h1>
                  <p className="text-xs text-slate-500">
                    Manage linked profiles for your spouse, children, or parents.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFamilyForm((prev) => !prev)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  <Plus className="h-4 w-4" />
                  {showFamilyForm ? "Close Form" : "Add Family Member"}
                </button>
              </div>

              {showFamilyForm && (
                <form
                  onSubmit={handleAddFamily}
                  className="rounded-2xl border border-brand-200 bg-white p-5 shadow-sm"
                >
                  <h2 className="text-sm font-bold text-slate-900">
                    Add Family Member
                  </h2>
                  <div className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    <input
                      type="text"
                      required
                      value={familyForm.fullName}
                      onChange={(e) => setFamilyForm((p) => ({ ...p, fullName: e.target.value }))}
                      placeholder="Full Name"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    />
                    <select
                      value={familyForm.relation}
                      onChange={(e) => setFamilyForm((p) => ({ ...p, relation: e.target.value }))}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    >
                      {RELATIONS.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                    <select
                      value={familyForm.bloodGroup}
                      onChange={(e) => setFamilyForm((p) => ({ ...p, bloodGroup: e.target.value }))}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    >
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={familyForm.dateOfBirth}
                      onChange={(e) => setFamilyForm((p) => ({ ...p, dateOfBirth: e.target.value }))}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    />
                    <select
                      value={familyForm.gender}
                      onChange={(e) => setFamilyForm((p) => ({ ...p, gender: e.target.value }))}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    >
                      {GENDERS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                    <input
                      type="tel"
                      value={familyForm.phone}
                      onChange={(e) => setFamilyForm((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="Phone (optional)"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={familyForm.allergies}
                      onChange={(e) => setFamilyForm((p) => ({ ...p, allergies: e.target.value }))}
                      placeholder="Known allergies (optional)"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none sm:col-span-2 lg:col-span-3"
                    />
                  </div>
                  <div className="mt-4 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowFamilyForm(false)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                    >
                      Save Member
                    </button>
                  </div>
                </form>
              )}

              {familyMembers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                  No family members added yet.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {familyMembers.map((member) => (
                    <div
                      key={member._id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-flex rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
                            {member.relation}
                          </span>
                          <h2 className="mt-2 text-base font-bold text-slate-900">
                            {member.fullName}
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteFamily(member._id)}
                          aria-label="Remove family member"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <dl className="mt-4 space-y-1.5 text-xs text-slate-600">
                        <div className="flex justify-between">
                          <dt className="text-slate-400">Blood Group</dt>
                          <dd className="font-bold text-rose-600">{member.bloodGroup}</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-slate-400">Gender</dt>
                          <dd className="font-medium text-slate-800">{member.gender}</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-slate-400">DOB</dt>
                          <dd className="font-medium text-slate-800">{member.dateOfBirth || "—"}</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt className="text-slate-400">Allergies</dt>
                          <dd className="font-medium text-slate-800">{member.allergies || "None"}</dd>
                        </div>
                        {member.phone && (
                          <div className="flex justify-between">
                            <dt className="text-slate-400">Phone</dt>
                            <dd className="font-medium text-slate-800">{member.phone}</dd>
                          </div>
                        )}
                      </dl>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "appointments" && (
            <div className="space-y-5">
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">My Appointments</h1>
                  <p className="text-xs text-slate-500">
                    Book new visits, reschedule slots, cancel appointments, and track queue tokens.
                  </p>
                </div>
                <Link
                  to="/doctors"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  <Plus className="h-4 w-4" />
                  Book New Visit
                </Link>
              </div>

              {rescheduleTarget && (
                <form
                  onSubmit={handleConfirmReschedule}
                  className="flex flex-col gap-3 rounded-2xl border border-brand-200 bg-brand-50/40 p-4 sm:flex-row sm:items-end"
                >
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      New Date
                    </label>
                    <input
                      type="date"
                      required
                      value={rescheduleForm.appointmentDate}
                      onChange={(e) =>
                        setRescheduleForm((p) => ({
                          ...p,
                          appointmentDate: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      New Time Slot
                    </label>
                    <select
                      value={rescheduleForm.timeSlot}
                      onChange={(e) =>
                        setRescheduleForm((p) => ({ ...p, timeSlot: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                    >
                      {["09:30", "10:00", "10:30", "11:00", "11:30", "14:00", "16:00", "16:30", "17:00"].map(
                        (slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setRescheduleTarget(null)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"
                    >
                      Close
                    </button>
                  </div>
                </form>
              )}

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                {appointments.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    No appointments booked yet. Click <strong>Book New Visit</strong> to search doctors.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                          <th className="py-3 pr-4">Doctor</th>
                          <th className="py-3 pr-4">Date & Time</th>
                          <th className="py-3 pr-4">Mode</th>
                          <th className="py-3 pr-4">Token</th>
                          <th className="py-3 pr-4">Status</th>
                          <th className="py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {appointments.map((apt) => (
                          <tr key={apt._id} className="hover:bg-slate-50/60">
                            <td className="py-3.5 pr-4">
                              <p className="font-semibold text-slate-900">{apt.doctorName}</p>
                              <p className="text-xs text-slate-500">{apt.specialty}</p>
                            </td>
                            <td className="py-3.5 pr-4 text-xs text-slate-700">
                              {apt.appointmentDate}
                              <span className="block text-slate-500">{apt.timeSlot}</span>
                            </td>
                            <td className="py-3.5 pr-4 text-xs text-slate-700">{apt.mode}</td>
                            <td className="py-3.5 pr-4 text-xs font-bold text-brand-700">
                              {apt.queueToken}
                            </td>
                            <td className="py-3.5 pr-4">
                              <StatusPill status={apt.status} />
                            </td>
                            <td className="py-3.5 text-right">
                              {["Confirmed", "Upcoming", "Pending"].includes(apt.status) ? (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openReschedule(apt)}
                                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                  >
                                    Reschedule
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleCancelAppointment(apt._id)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                                  >
                                    <XCircle className="h-3.5 w-3.5" />
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "prescriptions" && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold text-slate-900">Digital Prescriptions</h1>
                <p className="text-xs text-slate-500">
                  {isLiveApi
                    ? "Secure prescriptions issued by your doctors."
                    : "Preview digital prescriptions (demo data)."}
                </p>
              </div>
              {prescriptions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                  No digital prescriptions issued yet.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {prescriptions.map((rx) => (
                    <div
                      key={rx._id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-medium text-slate-400">
                            {rx.recordDate}
                          </p>
                          <h2 className="mt-0.5 text-base font-bold text-slate-900">
                            {rx.title}
                          </h2>
                        </div>
                        <StatusPill status={rx.status} />
                      </div>
                      {rx.description && (
                        <p className="mt-2 text-xs text-slate-600">{rx.description}</p>
                      )}
                      {rx.medications && rx.medications.length > 0 && (
                        <ul className="mt-3 space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs">
                          {rx.medications.map((m, idx) => (
                            <li key={`${rx._id}-${idx}`} className="text-slate-700">
                              <strong className="text-slate-900">{m.name}</strong>
                              {m.dosage ? ` — ${m.dosage}` : ""}
                              {m.frequency ? ` (${m.frequency})` : ""}
                              {m.duration ? ` • ${m.duration}` : ""}
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span>{rx.doctorName}</span>
                        {rx.file?.hasFile && (
                          <button
                            type="button"
                            onClick={() => handleDownloadFile(rx)}
                            className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download File
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "reports" && (
            <div className="space-y-5">
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">Lab Reports & Files</h1>
                  <p className="text-xs text-slate-500">
                    Upload PDF or image reports (max 5 MB). Protected by authenticated downloads.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowReportForm((p) => !p)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  <Upload className="h-4 w-4" />
                  {showReportForm ? "Close Form" : "Upload Report"}
                </button>
              </div>

              {showReportForm && (
                <form
                  onSubmit={handleUploadLabReport}
                  className="rounded-2xl border border-brand-200 bg-white p-5 shadow-sm"
                >
                  <h2 className="text-sm font-bold text-slate-900">
                    Upload Lab Report / Document
                  </h2>
                  <div className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    <input
                      type="text"
                      required
                      value={reportForm.title}
                      onChange={(e) => setReportForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder="Report Title (e.g. Blood Test CBC)"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={reportForm.labName}
                      onChange={(e) => setReportForm((p) => ({ ...p, labName: e.target.value }))}
                      placeholder="Lab / Diagnostic Center"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    />
                    <input
                      type="date"
                      value={reportForm.recordDate}
                      onChange={(e) => setReportForm((p) => ({ ...p, recordDate: e.target.value }))}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={reportForm.description}
                      onChange={(e) => setReportForm((p) => ({ ...p, description: e.target.value }))}
                      placeholder="Notes (optional)"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none sm:col-span-2"
                    />
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.webp"
                      onChange={(e) =>
                        setReportForm((p) => ({ ...p, file: e.target.files?.[0] || null }))
                      }
                      className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-600"
                    />
                  </div>
                  <div className="mt-4 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowReportForm(false)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                    >
                      {saving ? "Uploading..." : "Save Report"}
                    </button>
                  </div>
                </form>
              )}

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                {labReports.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    No lab reports uploaded yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {labReports.map((lab) => (
                      <div
                        key={lab._id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{lab.title}</p>
                          <p className="text-xs text-slate-500">
                            {lab.labName} • {lab.recordDate}
                            {lab.file?.originalName ? ` • ${lab.file.originalName}` : ""}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusPill status={lab.status} />
                          <button
                            type="button"
                            onClick={() => handleDownloadFile(lab)}
                            disabled={!lab.file?.hasFile}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download
                          </button>
                          {lab.canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteReport(lab._id)}
                              aria-label="Delete report"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
