import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Stethoscope,
  User,
  UserPlus,
} from "lucide-react";
import PublicLayout from "../layouts/PublicLayout";
import { getDashboardPathForRole, useAuth } from "../context/AuthContext";

function getStrength(password) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [role, setRole] = useState("patient");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    specialty: "",
    licenseId: "",
    password: "",
    confirmPassword: "",
    accepted: false,
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const strength = getStrength(form.password);
  const strengthLabels = ["Too weak", "Weak", "Fair", "Good", "Strong"];
  const strengthColors = [
    "bg-slate-200",
    "bg-rose-500",
    "bg-amber-500",
    "bg-blue-500",
    "bg-emerald-500",
  ];

  const updateField = (key) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (!form.fullName.trim() || !form.email.trim() || !form.password) {
      setError("Please fill in your name, email address, and password.");
      return;
    }
    if (role === "doctor" && (!form.specialty.trim() || !form.licenseId.trim())) {
      setError("Doctors must provide a specialty and medical license ID.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (
      !/[A-Z]/.test(form.password) ||
      !/[a-z]/.test(form.password) ||
      !/\d/.test(form.password)
    ) {
      setError(
        "Password must include uppercase, lowercase letters, and at least one number."
      );
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!form.accepted) {
      setError("Please agree to the privacy and terms notice to continue.");
      return;
    }

    setSubmitting(true);
    try {
      const { user, mode } = await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        role,
        specialty: role === "doctor" ? form.specialty.trim() : "",
        licenseId: role === "doctor" ? form.licenseId.trim() : "",
      });
      setSuccess(
        mode === "local"
          ? "Account created in Local Browser Mode! You can create multiple doctors and patients on this device. Redirecting..."
          : "Account created & saved to MongoDB! Redirecting to your dashboard..."
      );
      setTimeout(() => {
        navigate(getDashboardPathForRole(user.role), { replace: true });
      }, 900);
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-5xl items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg md:grid-cols-12">
          {/* Left Panel */}
          <div className="hidden flex-col justify-between bg-gradient-to-br from-teal-600 via-brand-600 to-brand-700 p-8 text-white md:col-span-5 md:flex">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
                <ShieldCheck className="h-3.5 w-3.5" />
                Protected Registration
              </span>
              <h1 className="mt-5 text-2xl font-bold leading-snug">
                Join the SmartCare platform
              </h1>
              <p className="mt-2 text-sm text-blue-100">
                Create a patient profile for yourself and your family, or
                register as a doctor to manage schedules and consultations.
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4 text-xs text-blue-50 backdrop-blur">
              <p className="font-semibold text-white">Security Enabled</p>
              <p className="mt-1">
                Passwords are salted and hashed with bcrypt (cost 12) before
                saving to MongoDB. Admin accounts can only be seeded by server
                administrators.
              </p>
            </div>
          </div>

          {/* Right Form */}
          <div className="p-6 sm:p-8 md:col-span-7">
            <h2 className="text-2xl font-bold text-slate-900">
              Create your account
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Select whether you are registering as a patient or a doctor.
            </p>

            {/* Role Toggle */}
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {[
                { id: "patient", label: "Patient", icon: User },
                { id: "doctor", label: "Doctor", icon: Stethoscope },
              ].map((item) => {
                const Icon = item.icon;
                const active = role === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRole(item.id)}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-all ${
                      active
                        ? "border-brand-500 bg-brand-50 text-brand-700"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5" noValidate>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Full name
                  </label>
                  <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 focus-within:border-brand-500">
                    <User className="h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={form.fullName}
                      onChange={updateField("fullName")}
                      placeholder={role === "doctor" ? "Dr. Ayesha Khan" : "Sarah Ahmed"}
                      className="w-full text-sm focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Phone number
                  </label>
                  <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 focus-within:border-brand-500">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={updateField("phone")}
                      placeholder="+91 98765 43210"
                      className="w-full text-sm focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Email address
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 focus-within:border-brand-500">
                  <Mail className="h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    value={form.email}
                    onChange={updateField("email")}
                    placeholder="you@example.com"
                    className="w-full text-sm focus:outline-none"
                  />
                </div>
              </div>

              {role === "doctor" && (
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Specialization
                    </label>
                    <input
                      type="text"
                      value={form.specialty}
                      onChange={updateField("specialty")}
                      placeholder="e.g. Cardiology"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Medical License ID
                    </label>
                    <input
                      type="text"
                      value={form.licenseId}
                      onChange={updateField("licenseId")}
                      placeholder="e.g. MCI-458921"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Password
                  </label>
                  <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 focus-within:border-brand-500">
                    <Lock className="h-4 w-4 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={updateField("password")}
                      placeholder="8+ chars, Aa1"
                      className="w-full text-sm focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="text-slate-400 hover:text-slate-600"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Confirm password
                  </label>
                  <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 focus-within:border-brand-500">
                    <Lock className="h-4 w-4 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={form.confirmPassword}
                      onChange={updateField("confirmPassword")}
                      placeholder="Repeat password"
                      className="w-full text-sm focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {form.password && (
                <div className="space-y-1">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`h-1.5 flex-1 rounded-full ${
                          strength >= level ? strengthColors[strength] : "bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Password strength:{" "}
                    <span className="font-semibold text-slate-700">
                      {strengthLabels[strength]}
                    </span>
                  </p>
                </div>
              )}

              <label className="flex items-start gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={form.accepted}
                  onChange={updateField("accepted")}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span>
                  I agree to the SmartCare terms & privacy notice.
                </span>
              </label>

              {error && (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              {success && (
                <p className="flex items-center gap-1.5 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {success}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" />
                {submitting
                  ? "Creating account..."
                  : `Create ${role === "doctor" ? "Doctor" : "Patient"} Account`}
              </button>
            </form>

            <p className="mt-4 text-center text-xs text-slate-500">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-semibold text-brand-600 hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
