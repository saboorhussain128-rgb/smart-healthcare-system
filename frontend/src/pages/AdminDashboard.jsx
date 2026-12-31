import { useState } from "react";
import {
  Building2,
  CheckCircle2,
  LayoutDashboard,
  ShieldCheck,
  UserCog,
  Users,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import StatCard from "../components/StatCard";
import StatusPill from "../components/StatusPill";
import { useAuth } from "../context/AuthContext";

const ADMIN_NAV = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "rbac", label: "Roles & Access", icon: ShieldCheck },
  { id: "hospitals", label: "Hospitals (Phase 8)", icon: Building2 },
];

export default function AdminDashboard() {
  const { user, authMode } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");

  return (
    <DashboardLayout
      roleLabel="Admin Portal"
      userName={user?.fullName || "System Admin"}
      userSubtitle="Role: Administrator"
      userInitials="AD"
      navItems={ADMIN_NAV}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      switchRoleTo="/doctor"
      switchRoleLabel="Doctor Portal"
    >
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                Admin Access Verified
              </p>
              <StatusPill status={authMode === "api" ? "Active" : "Pending"} />
            </div>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Welcome, {user?.fullName || "System Admin"}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Phase 3 Admin Login & RBAC protection are active. Full hospital,
              staff, and department administration arrives in Phase 8.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Auth Mode"
              value={authMode === "api" ? "Live JWT" : "Demo"}
              hint={
                authMode === "api"
                  ? "Verified via Express & MongoDB"
                  : "Offline preview mode"
              }
              icon={ShieldCheck}
              tone="indigo"
            />
            <StatCard
              label="Access Roles"
              value="3"
              hint="Patient, Doctor & Admin"
              icon={UserCog}
              tone="blue"
            />
            <StatCard
              label="Password Security"
              value="bcrypt"
              hint="Salted hashing (cost 12)"
              icon={Users}
              tone="teal"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">
              Protected RBAC Endpoints
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Test these with your JWT Bearer token in Postman or curl.
            </p>
            <div className="mt-4 space-y-2.5 text-xs">
              {[
                ["GET /api/auth/me", "Any authenticated user"],
                ["GET /api/auth/rbac-check/patient", "patient or admin"],
                ["GET /api/auth/rbac-check/doctor", "doctor or admin"],
                ["GET /api/auth/rbac-check/admin", "admin only"],
              ].map(([endpoint, rule]) => (
                <div
                  key={endpoint}
                  className="flex flex-col justify-between gap-1 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center"
                >
                  <code className="font-semibold text-slate-800">{endpoint}</code>
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {rule}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "rbac" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">
            Role-Based Access Matrix
          </h1>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-3 pr-4">Route / Area</th>
                  <th className="py-3 pr-4">Patient</th>
                  <th className="py-3 pr-4">Doctor</th>
                  <th className="py-3">Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {[
                  ["Patient Dashboard (/patient)", "Allow", "Deny", "Allow"],
                  ["Doctor Dashboard (/doctor)", "Deny", "Allow", "Allow"],
                  ["Admin Portal (/admin)", "Deny", "Deny", "Allow"],
                  ["Self-Registration", "Allow", "Allow", "Blocked (seed only)"],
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

      {activeTab === "hospitals" && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Building2 className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            Hospital Administration — Coming in Phase 8
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Hospital registration, staff management, departments, and analytics
            will live here.
          </p>
        </div>
      )}
    </DashboardLayout>
  );
}
