import { useEffect, useState } from "react";
import {
  BedDouble,
  Building2,
  CheckCircle2,
  Layers,
  LayoutDashboard,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import StatCard from "../components/StatCard";
import StatusPill from "../components/StatusPill";
import { useAuth } from "../context/AuthContext";
import {
  addHospitalDepartment,
  addHospitalStaff,
  deleteHospital,
  deleteHospitalDepartment,
  deleteHospitalStaff,
  getHospitalOverview,
  listHospitals,
  registerHospital,
  updateHospitalStaff,
} from "../services/api";
import { INITIAL_HOSPITALS } from "../data/mockData";

const ADMIN_NAV = [
  { id: "overview", label: "Hospital Dashboard", icon: LayoutDashboard },
  { id: "hospitals", label: "Hospitals", icon: Building2 },
  { id: "departments", label: "Departments", icon: Layers },
  { id: "staff", label: "Staff Management", icon: Users },
  { id: "rbac", label: "Roles & Access", icon: ShieldCheck },
];

const HOSPITAL_TYPES = [
  "Multi-Specialty",
  "Clinic",
  "Diagnostic Center",
  "Teaching Hospital",
  "Other",
];

const STAFF_ROLES = [
  "Doctor",
  "Nurse",
  "Receptionist",
  "Pharmacist",
  "Lab Technician",
  "Manager",
  "Other",
];

export default function AdminDashboard() {
  const { user, authMode } = useAuth();
  const isLiveApi = authMode === "api";

  const [activeTab, setActiveTab] = useState("overview");
  const [notice, setNotice] = useState({ type: "success", text: "" });
  const [hospitals, setHospitals] = useState(isLiveApi ? [] : INITIAL_HOSPITALS);
  const [selectedHospitalId, setSelectedHospitalId] = useState(
    isLiveApi ? "" : INITIAL_HOSPITALS[0]._id
  );
  const [overview, setOverview] = useState(null);
  const [saving, setSaving] = useState(false);

  const [showHospitalForm, setShowHospitalForm] = useState(false);
  const [hospitalForm, setHospitalForm] = useState({
    name: "",
    registrationNumber: "",
    type: "Multi-Specialty",
    city: "",
    state: "",
    phone: "",
    email: "",
    totalBeds: 50,
    availableBeds: 20,
  });

  const [deptForm, setDeptForm] = useState({
    name: "",
    headName: "",
    floor: "",
    activeDoctors: 2,
    status: "Active",
  });

  const [staffForm, setStaffForm] = useState({
    fullName: "",
    role: "Nurse",
    department: "",
    shift: "Morning",
    phone: "",
    email: "",
  });

  const flashNotice = (text, type = "success") => {
    setNotice({ text, type });
    setTimeout(() => setNotice({ text: "", type: "success" }), 3500);
  };

  useEffect(() => {
    if (!isLiveApi) return;
    let active = true;

    async function load() {
      try {
        const [hospRes, ovRes] = await Promise.all([
          listHospitals(),
          getHospitalOverview(),
        ]);
        if (active && Array.isArray(hospRes.hospitals)) {
          setHospitals(hospRes.hospitals);
          if (hospRes.hospitals.length > 0) {
            setSelectedHospitalId((prev) => prev || hospRes.hospitals[0]._id);
          }
        }
        if (active && ovRes.overview) {
          setOverview(ovRes.overview);
        }
      } catch (err) {
        if (active) {
          flashNotice(err.message || "Could not load hospital data.", "error");
        }
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [isLiveApi]);

  const selectedHospital =
    hospitals.find((h) => h._id === selectedHospitalId) || hospitals[0] || null;

  const totalDepartments = hospitals.reduce(
    (sum, h) => sum + (h.departments?.length || 0),
    0
  );
  const totalStaff = hospitals.reduce((sum, h) => sum + (h.staff?.length || 0), 0);
  const totalBeds = hospitals.reduce((sum, h) => sum + (h.totalBeds || 0), 0);
  const freeBeds = hospitals.reduce((sum, h) => sum + (h.availableBeds || 0), 0);

  const handleRegisterHospital = async (e) => {
    e.preventDefault();
    if (!hospitalForm.name.trim() || !hospitalForm.registrationNumber.trim()) {
      flashNotice("Hospital name and registration number are required.", "error");
      return;
    }

    if (!isLiveApi) {
      const created = {
        _id: `HOSP-${Date.now()}`,
        hospitalCode: `HS-${Math.floor(1000 + Math.random() * 9000)}`,
        name: hospitalForm.name.trim(),
        registrationNumber: hospitalForm.registrationNumber.trim(),
        type: hospitalForm.type,
        email: hospitalForm.email.trim(),
        phone: hospitalForm.phone.trim(),
        address: { city: hospitalForm.city.trim(), state: hospitalForm.state.trim() },
        totalBeds: Number(hospitalForm.totalBeds) || 0,
        availableBeds: Number(hospitalForm.availableBeds) || 0,
        departments: [],
        staff: [],
      };
      setHospitals((prev) => [created, ...prev]);
      setSelectedHospitalId(created._id);
      setHospitalForm({
        name: "",
        registrationNumber: "",
        type: "Multi-Specialty",
        city: "",
        state: "",
        phone: "",
        email: "",
        totalBeds: 50,
        availableBeds: 20,
      });
      setShowHospitalForm(false);
      flashNotice("Hospital registered (demo preview).");
      return;
    }

    setSaving(true);
    try {
      const res = await registerHospital(hospitalForm);
      setHospitals((prev) => [res.hospital, ...prev]);
      setSelectedHospitalId(res.hospital._id);
      setHospitalForm({
        name: "",
        registrationNumber: "",
        type: "Multi-Specialty",
        city: "",
        state: "",
        phone: "",
        email: "",
        totalBeds: 50,
        availableBeds: 20,
      });
      setShowHospitalForm(false);
      flashNotice("Hospital registered in MongoDB!");
    } catch (err) {
      flashNotice(err.message || "Could not register hospital.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteHospital = async (id) => {
    if (!isLiveApi) {
      setHospitals((prev) => prev.filter((h) => h._id !== id));
      flashNotice("Hospital removed (demo preview).");
      return;
    }
    try {
      await deleteHospital(id);
      setHospitals((prev) => prev.filter((h) => h._id !== id));
      flashNotice("Hospital deleted.");
    } catch (err) {
      flashNotice(err.message || "Could not delete hospital.", "error");
    }
  };

  const handleAddDepartment = async (e) => {
    e.preventDefault();
    if (!selectedHospital || !deptForm.name.trim()) {
      flashNotice("Select a hospital and enter department name.", "error");
      return;
    }

    if (!isLiveApi) {
      const newDept = { _id: `D-${Date.now()}`, ...deptForm, name: deptForm.name.trim() };
      setHospitals((prev) =>
        prev.map((h) =>
          h._id === selectedHospital._id
            ? { ...h, departments: [...(h.departments || []), newDept] }
            : h
        )
      );
      setDeptForm({ name: "", headName: "", floor: "", activeDoctors: 2, status: "Active" });
      flashNotice("Department added (demo preview).");
      return;
    }

    try {
      const res = await addHospitalDepartment(selectedHospital._id, deptForm);
      setHospitals((prev) =>
        prev.map((h) => (h._id === selectedHospital._id ? res.hospital : h))
      );
      setDeptForm({ name: "", headName: "", floor: "", activeDoctors: 2, status: "Active" });
      flashNotice("Department saved!");
    } catch (err) {
      flashNotice(err.message || "Could not add department.", "error");
    }
  };

  const handleDeleteDepartment = async (deptId) => {
    if (!selectedHospital) return;
    if (!isLiveApi) {
      setHospitals((prev) =>
        prev.map((h) =>
          h._id === selectedHospital._id
            ? { ...h, departments: h.departments.filter((d) => d._id !== deptId) }
            : h
        )
      );
      flashNotice("Department removed (demo preview).");
      return;
    }
    try {
      const res = await deleteHospitalDepartment(selectedHospital._id, deptId);
      setHospitals((prev) =>
        prev.map((h) => (h._id === selectedHospital._id ? res.hospital : h))
      );
      flashNotice("Department deleted.");
    } catch (err) {
      flashNotice(err.message || "Could not delete department.", "error");
    }
  };

  const handleAddStaff = async (e) => {
    e.preventDefault();
    if (!selectedHospital || !staffForm.fullName.trim()) {
      flashNotice("Select a hospital and enter staff member name.", "error");
      return;
    }

    if (!isLiveApi) {
      const newStaff = {
        _id: `S-${Date.now()}`,
        ...staffForm,
        fullName: staffForm.fullName.trim(),
        status: "Active",
      };
      setHospitals((prev) =>
        prev.map((h) =>
          h._id === selectedHospital._id
            ? { ...h, staff: [...(h.staff || []), newStaff] }
            : h
        )
      );
      setStaffForm({ fullName: "", role: "Nurse", department: "", shift: "Morning", phone: "", email: "" });
      flashNotice("Staff member added (demo preview).");
      return;
    }

    try {
      const res = await addHospitalStaff(selectedHospital._id, staffForm);
      setHospitals((prev) =>
        prev.map((h) => (h._id === selectedHospital._id ? res.hospital : h))
      );
      setStaffForm({ fullName: "", role: "Nurse", department: "", shift: "Morning", phone: "", email: "" });
      flashNotice("Staff member saved!");
    } catch (err) {
      flashNotice(err.message || "Could not add staff member.", "error");
    }
  };

  const handleStaffStatus = async (staffId, status) => {
    if (!selectedHospital) return;
    if (!isLiveApi) {
      setHospitals((prev) =>
        prev.map((h) =>
          h._id === selectedHospital._id
            ? { ...h, staff: h.staff.map((s) => (s._id === staffId ? { ...s, status } : s)) }
            : h
        )
      );
      return;
    }
    try {
      const res = await updateHospitalStaff(selectedHospital._id, staffId, { status });
      setHospitals((prev) =>
        prev.map((h) => (h._id === selectedHospital._id ? res.hospital : h))
      );
      flashNotice(`Staff status set to ${status}.`);
    } catch (err) {
      flashNotice(err.message || "Could not update status.", "error");
    }
  };

  const handleDeleteStaff = async (staffId) => {
    if (!selectedHospital) return;
    if (!isLiveApi) {
      setHospitals((prev) =>
        prev.map((h) =>
          h._id === selectedHospital._id
            ? { ...h, staff: h.staff.filter((s) => s._id !== staffId) }
            : h
        )
      );
      flashNotice("Staff removed (demo preview).");
      return;
    }
    try {
      const res = await deleteHospitalStaff(selectedHospital._id, staffId);
      setHospitals((prev) =>
        prev.map((h) => (h._id === selectedHospital._id ? res.hospital : h))
      );
      flashNotice("Staff member removed.");
    } catch (err) {
      flashNotice(err.message || "Could not remove staff.", "error");
    }
  };

  const renderHospitalSelector = () => (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-semibold text-slate-500">Hospital:</span>
      <select
        value={selectedHospital?._id || ""}
        onChange={(e) => setSelectedHospitalId(e.target.value)}
        className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-brand-500 focus:outline-none"
      >
        {hospitals.map((h) => (
          <option key={h._id} value={h._id}>
            {h.name}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <DashboardLayout
      roleLabel="Hospital Admin Portal"
      userName={user?.fullName || "System Admin"}
      userSubtitle="Administrator"
      userInitials="AD"
      navItems={ADMIN_NAV}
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
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {notice.type === "success" && <CheckCircle2 className="h-4 w-4" />}
          {notice.text}
        </div>
      )}

      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                Hospital Administration Dashboard
              </p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                Welcome, {user?.fullName || "System Admin"}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage hospital registrations, departments, staff shifts, and bed availability.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveTab("hospitals");
                setShowHospitalForm(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" />
              Register Hospital
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Registered Hospitals"
              value={overview?.hospitalCount ?? hospitals.length}
              hint={isLiveApi ? "Synced with MongoDB" : "Demo preview"}
              icon={Building2}
              tone="indigo"
            />
            <StatCard
              label="Departments"
              value={overview?.departmentCount ?? totalDepartments}
              hint="Across active hospitals"
              icon={Layers}
              tone="blue"
            />
            <StatCard
              label="Staff Members"
              value={overview?.staffCount ?? totalStaff}
              hint="Nurses, reception, labs & more"
              icon={Users}
              tone="teal"
            />
            <StatCard
              label="Available Beds"
              value={`${overview?.availableBeds ?? freeBeds} / ${overview?.totalBeds ?? totalBeds}`}
              hint="Real-time bed capacity"
              icon={BedDouble}
              tone="amber"
            />
          </div>

          {overview && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Patients Registered", overview.patientCount],
                ["Doctors Registered", overview.doctorCount],
                ["Total Appointments", overview.appointmentCount],
                ["Medical Records", overview.recordCount],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">{val}</p>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Hospitals Summary</h2>
            <div className="mt-4 space-y-3">
              {hospitals.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No hospitals registered yet. Click <strong>Register Hospital</strong> to add one.
                </p>
              ) : (
                hospitals.map((h) => {
                  const occ = h.totalBeds
                    ? Math.round(((h.totalBeds - h.availableBeds) / h.totalBeds) * 100)
                    : 0;
                  return (
                    <div
                      key={h._id}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{h.name}</p>
                          <p className="text-xs text-slate-500">
                            {h.type} • {h.address?.city || "—"} • {h.departments?.length || 0} depts • {h.staff?.length || 0} staff
                          </p>
                        </div>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
                          {h.availableBeds} / {h.totalBeds} beds free
                        </span>
                      </div>
                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-500 to-teal-500"
                          style={{ width: `${occ}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "hospitals" && (
        <div className="space-y-5">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
            <div>
              <h1 className="text-xl font-bold text-slate-900">Hospital Registration</h1>
              <p className="text-xs text-slate-500">
                Register and manage clinics, multi-specialty hospitals, and diagnostic centers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowHospitalForm((p) => !p)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" />
              {showHospitalForm ? "Close Form" : "Register Hospital"}
            </button>
          </div>

          {showHospitalForm && (
            <form
              onSubmit={handleRegisterHospital}
              className="rounded-2xl border border-brand-200 bg-white p-5 shadow-sm"
            >
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                <input
                  type="text"
                  required
                  value={hospitalForm.name}
                  onChange={(e) => setHospitalForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Hospital Name"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
                <input
                  type="text"
                  required
                  value={hospitalForm.registrationNumber}
                  onChange={(e) =>
                    setHospitalForm((p) => ({ ...p, registrationNumber: e.target.value }))
                  }
                  placeholder="Registration Number"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
                <select
                  value={hospitalForm.type}
                  onChange={(e) => setHospitalForm((p) => ({ ...p, type: e.target.value }))}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                >
                  {HOSPITAL_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={hospitalForm.city}
                  onChange={(e) => setHospitalForm((p) => ({ ...p, city: e.target.value }))}
                  placeholder="City"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={hospitalForm.phone}
                  onChange={(e) => setHospitalForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="Phone"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
                <input
                  type="email"
                  value={hospitalForm.email}
                  onChange={(e) => setHospitalForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="Admin Email"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
                <input
                  type="number"
                  min="0"
                  value={hospitalForm.totalBeds}
                  onChange={(e) => setHospitalForm((p) => ({ ...p, totalBeds: e.target.value }))}
                  placeholder="Total Beds"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
                <input
                  type="number"
                  min="0"
                  value={hospitalForm.availableBeds}
                  onChange={(e) =>
                    setHospitalForm((p) => ({ ...p, availableBeds: e.target.value }))
                  }
                  placeholder="Available Beds"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-brand-600 px-5 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Hospital"}
                </button>
              </div>
            </form>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {hospitals.map((h) => (
              <div key={h._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase text-brand-600">
                      {h.hospitalCode} • {h.type}
                    </span>
                    <h2 className="mt-0.5 text-base font-bold text-slate-900">{h.name}</h2>
                    <p className="text-xs text-slate-500">
                      Reg: {h.registrationNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteHospital(h._id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Delete hospital"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <dt className="text-slate-400">City</dt>
                    <dd className="font-semibold text-slate-800">{h.address?.city || "—"}</dd>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <dt className="text-slate-400">Beds Free</dt>
                    <dd className="font-semibold text-slate-800">{h.availableBeds} / {h.totalBeds}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "departments" && (
        <div className="space-y-5">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
            <div>
              <h1 className="text-xl font-bold text-slate-900">Departments</h1>
              <p className="text-xs text-slate-500">Organize units, heads, floors, and active doctors.</p>
            </div>
            {hospitals.length > 0 && renderHospitalSelector()}
          </div>

          {!selectedHospital ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              Register a hospital first before adding departments.
            </div>
          ) : (
            <>
              <form
                onSubmit={handleAddDepartment}
                className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-5"
              >
                <input
                  type="text"
                  required
                  value={deptForm.name}
                  onChange={(e) => setDeptForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Department Name"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={deptForm.headName}
                  onChange={(e) => setDeptForm((p) => ({ ...p, headName: e.target.value }))}
                  placeholder="Head of Department"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={deptForm.floor}
                  onChange={(e) => setDeptForm((p) => ({ ...p, floor: e.target.value }))}
                  placeholder="Floor (e.g. 3rd)"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                />
                <input
                  type="number"
                  min="0"
                  value={deptForm.activeDoctors}
                  onChange={(e) => setDeptForm((p) => ({ ...p, activeDoctors: e.target.value }))}
                  placeholder="Doctors"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  Add Department
                </button>
              </form>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {(selectedHospital.departments || []).map((d) => (
                  <div key={d._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-start justify-between">
                      <div>
                        <h2 className="text-base font-bold text-slate-900">{d.name}</h2>
                        <p className="text-xs text-slate-500">{d.headName || "No head assigned"}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteDepartment(d._id)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Delete department"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs">
                      <span className="text-slate-600">
                        {d.floor || "—"} • {d.activeDoctors} doctors
                      </span>
                      <StatusPill status={d.status} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === "staff" && (
        <div className="space-y-5">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
            <div>
              <h1 className="text-xl font-bold text-slate-900">Staff Management</h1>
              <p className="text-xs text-slate-500">Track nurses, receptionists, lab technicians, and shifts.</p>
            </div>
            {hospitals.length > 0 && renderHospitalSelector()}
          </div>

          {!selectedHospital ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              Register a hospital first before adding staff.
            </div>
          ) : (
            <>
              <form
                onSubmit={handleAddStaff}
                className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-6"
              >
                <input
                  type="text"
                  required
                  value={staffForm.fullName}
                  onChange={(e) => setStaffForm((p) => ({ ...p, fullName: e.target.value }))}
                  placeholder="Full Name"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                />
                <select
                  value={staffForm.role}
                  onChange={(e) => setStaffForm((p) => ({ ...p, role: e.target.value }))}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                >
                  {STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={staffForm.department}
                  onChange={(e) => setStaffForm((p) => ({ ...p, department: e.target.value }))}
                  placeholder="Department"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <select
                  value={staffForm.shift}
                  onChange={(e) => setStaffForm((p) => ({ ...p, shift: e.target.value }))}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="Morning">Morning</option>
                  <option value="Evening">Evening</option>
                  <option value="Night">Night</option>
                </select>
                <input
                  type="tel"
                  value={staffForm.phone}
                  onChange={(e) => setStaffForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="Phone"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  Add Staff
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                        <th className="py-3 pr-4">Name</th>
                        <th className="py-3 pr-4">Role</th>
                        <th className="py-3 pr-4">Department</th>
                        <th className="py-3 pr-4">Shift</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {(selectedHospital.staff || []).map((s) => (
                        <tr key={s._id}>
                          <td className="py-3 pr-4 font-semibold text-slate-900">{s.fullName}</td>
                          <td className="py-3 pr-4 text-slate-700">{s.role}</td>
                          <td className="py-3 pr-4 text-slate-700">{s.department || "—"}</td>
                          <td className="py-3 pr-4 text-slate-700">{s.shift}</td>
                          <td className="py-3 pr-4">
                            <StatusPill status={s.status} />
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <select
                                value={s.status}
                                onChange={(e) => handleStaffStatus(s._id, e.target.value)}
                                className="rounded-lg border border-slate-200 px-2 py-1 text-[11px]"
                              >
                                <option value="Active">Active</option>
                                <option value="On Leave">On Leave</option>
                                <option value="Inactive">Inactive</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => handleDeleteStaff(s._id)}
                                className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                aria-label="Delete staff"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === "rbac" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Role-Based Access Matrix</h1>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-3 pr-4">Module</th>
                  <th className="py-3 pr-4">Patient</th>
                  <th className="py-3 pr-4">Doctor</th>
                  <th className="py-3">Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {[
                  ["Patient Profile, History & Family", "Own", "Read", "Full"],
                  ["Doctor Profile & Weekly Schedule", "Read", "Own", "Full"],
                  ["Appointments & Queue Tokens", "Book/Own", "Queue/Status", "Full"],
                  ["Medical Records & Prescriptions", "Own/Upload", "Issue/Read", "Full"],
                  ["Hospital, Dept & Staff Admin", "Deny", "Deny", "Full"],
                ].map(([area, p, d, a]) => (
                  <tr key={area}>
                    <td className="py-3 pr-4 font-semibold text-slate-900">{area}</td>
                    <td className="py-3 pr-4 text-slate-700">{p}</td>
                    <td className="py-3 pr-4 text-slate-700">{d}</td>
                    <td className="py-3 text-slate-700">{a}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
