import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  PlayCircle,
  ShieldCheck,
  Stethoscope,
  User,
  UserCog,
} from "lucide-react";
import PublicLayout from "../layouts/PublicLayout";
import { getDashboardPathForRole, useAuth } from "../context/AuthContext";

const ROLES = [
  { id: "patient", label: "Patient", icon: User },
  { id: "doctor", label: "Doctor", icon: Stethoscope },
  { id: "admin", label: "Admin", icon: UserCog },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, enterDemoMode } = useAuth();

  const initialRole =
    location.state?.from === "/doctor"
      ? "doctor"
      : location.state?.from === "/admin"
        ? "admin"
        : "patient";

  const [role, setRole] = useState(initialRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [needsTwoFactor, setNeedsTwoFactor] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email.trim() || !password) {
      setError("Please enter both your email address and password.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await login({
        email: email.trim(),
        password,
        role,
        totpCode: needsTwoFactor ? totpCode.trim() : undefined,
        remember,
      });
      if (result.requiresTwoFactor) {
        setNeedsTwoFactor(true);
        setError(result.message || "Enter your 6-digit authenticator code.");
        return;
      }
      const { user, mode } = result;
      setSuccess(
        mode === "local"
          ? "Signed in (local browser mode)! Opening dashboard..."
          : "Signed in! Opening your dashboard..."
      );
      navigate(getDashboardPathForRole(user.role), { replace: true });
    } catch (err) {
      setError(err.message || "Sign in failed. Please check your credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoAccess = () => {
    const demoUser = enterDemoMode(role);
    navigate(getDashboardPathForRole(demoUser.role), { replace: true });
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
                JWT & RBAC Security
              </span>
              <h1 className="mt-5 text-2xl font-bold leading-snug">
                Welcome back to SmartCare
              </h1>
              <p className="mt-2 text-sm text-blue-100">
                Sign in with your role to securely access appointments, digital
                prescriptions, lab reports, and clinic workflows.
              </p>
            </div>

            <ul className="space-y-3 text-xs text-blue-50">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-200" />
                Separate Patient, Doctor & Admin permissions
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-200" />
                Salted bcrypt password hashing (cost 12)
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-200" />
                Protected routes with 403 role guards
              </li>
            </ul>
          </div>

          {/* Right Form */}
          <div className="p-6 sm:p-8 md:col-span-7">
            <h2 className="text-2xl font-bold text-slate-900">Sign in</h2>
            <p className="mt-1 text-sm text-slate-500">
              Select your account role to sign in.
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
                    onClick={() => {
                      setRole(item.id);
                      setError("");
                    }}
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

              {needsTwoFactor && (
                <div>
                  <label
                    htmlFor="login-totp"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Authenticator 6-Digit Code (or Backup Code)
                  </label>
                  <input
                    id="login-totp"
                    type="text"
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    placeholder="123456"
                    className="mt-1.5 w-full rounded-xl border border-brand-400 bg-brand-50/30 px-3 py-2.5 text-sm tracking-widest text-slate-900 focus:border-brand-500 focus:outline-none"
                  />
                </div>
              )}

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
                <Link
                  to="/forgot-password"
                  className="font-semibold text-brand-600 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>

              {error && (
                <p className="rounded-xl bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              {success && (
                <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {success}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" />
                {submitting
                  ? "Signing in..."
                  : `Sign in as ${role.charAt(0).toUpperCase() + role.slice(1)}`}
              </button>
            </form>

            {/* Offline Static Preview Option for GitHub Pages */}
            <div className="mt-4 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={handleDemoAccess}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
              >
                <PlayCircle className="h-4 w-4 text-teal-600" />
                Preview {role.charAt(0).toUpperCase() + role.slice(1)} Dashboard (Offline Demo)
              </button>
            </div>

            <p className="mt-4 text-center text-xs text-slate-500">
              Don’t have an account?{" "}
              <Link
                to="/register"
                className="font-semibold text-brand-600 hover:underline"
              >
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
