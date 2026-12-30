import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  Stethoscope,
  User,
  UserCog,
} from "lucide-react";
import PublicLayout from "../layouts/PublicLayout";

const ROLES = [
  { id: "patient", label: "Patient", icon: User, target: "/patient" },
  { id: "doctor", label: "Doctor", icon: Stethoscope, target: "/doctor" },
  { id: "admin", label: "Admin", icon: UserCog, target: "/doctor" },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState("patient");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter both your email address and password.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitted(true);
    const chosen = ROLES.find((r) => r.id === role);
    setTimeout(() => {
      navigate(chosen ? chosen.target : "/patient");
    }, 650);
  };

  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-5xl items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg md:grid-cols-12">
          {/* Left Branding Panel */}
          <div className="hidden flex-col justify-between bg-gradient-to-br from-brand-700 via-brand-600 to-teal-600 p-8 text-white md:col-span-5 md:flex">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur">
                <ShieldCheck className="h-3.5 w-3.5" />
                Role-Based Access Ready
              </span>
              <h1 className="mt-5 text-2xl font-bold leading-snug">
                Welcome back to SmartCare
              </h1>
              <p className="mt-2 text-sm text-blue-100">
                Sign in to manage appointments, digital prescriptions, lab
                reports, and clinic schedules.
              </p>
            </div>

            <ul className="space-y-3 text-xs text-blue-50">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-200" />
                Dedicated Patient, Doctor & Admin workspaces
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-200" />
                Live queue token tracking & reminders
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-200" />
                JWT & password hashing connect in Phase 3
              </li>
            </ul>
          </div>

          {/* Right Form */}
          <div className="p-6 sm:p-8 md:col-span-7">
            <h2 className="text-2xl font-bold text-slate-900">Sign in</h2>
            <p className="mt-1 text-sm text-slate-500">
              Choose your role to continue to your dashboard.
            </p>

            {/* Role Selector */}
            <div className="mt-5 grid grid-cols-3 gap-2">
              {ROLES.map((item) => {
                const Icon = item.icon;
                const active = role === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRole(item.id)}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                      active
                        ? "border-brand-500 bg-brand-50 text-brand-700 ring-1 ring-brand-500/20"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            {role === "admin" && (
              <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
                The full Hospital Admin dashboard arrives in Phase 8. Signing in
                as Admin previews the staff workspace for now.
              </p>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Email address
                </label>
                <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20">
                  <Mail className="h-4 w-4 text-slate-400" />
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      role === "doctor"
                        ? "doctor@smartcare.com"
                        : role === "admin"
                          ? "admin@smartcare.com"
                          : "you@example.com"
                    }
                    className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20">
                  <Lock className="h-4 w-4 text-slate-400" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-slate-600">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  Remember me
                </label>
                <span className="font-medium text-brand-600">
                  Forgot password?
                </span>
              </div>

              {error && (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              {submitted && (
                <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Preview sign-in successful! Opening your dashboard...
                </p>
              )}

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
              >
                <LogIn className="h-4 w-4" />
                Sign in as {role.charAt(0).toUpperCase() + role.slice(1)}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-slate-500">
              Don’t have an account?{" "}
              <Link
                to="/register"
                className="font-semibold text-brand-600 hover:underline"
              >
                Create one
              </Link>
            </p>
            <p className="mt-2 text-center text-[11px] text-slate-400">
              Phase 2 UI preview — real authentication connects in Phase 3.
            </p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
