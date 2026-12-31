import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, KeyRound, Lock, Mail } from "lucide-react";
import PublicLayout from "../layouts/PublicLayout";
import { confirmPasswordReset, requestPasswordReset } from "../services/api";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState("request"); // "request" | "confirm" | "done"
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [devToken, setDevToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleRequest = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const res = await requestPasswordReset(email.trim());
      setMessage(res.message);
      if (res.devResetToken) {
        setDevToken(res.devResetToken);
        setToken(res.devResetToken);
      }
      setStep("confirm");
    } catch (err) {
      setError(
        err.isNetworkError
          ? "Connect the Express + MongoDB backend to use server-side password resets."
          : err.message
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await confirmPasswordReset(token.trim(), newPassword);
      setMessage(res.message);
      setStep("done");
    } catch (err) {
      setError(err.message || "Could not reset password.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-md items-center justify-center px-4 py-16">
        <div className="w-full rounded-3xl border border-slate-200 bg-white p-7 shadow-lg">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <KeyRound className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            Secure Password Reset
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Tokens are SHA-256 hashed, expire in 15 minutes, and revoke all active sessions.
          </p>

          {error && (
            <p className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}
          {message && (
            <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
              {message}
            </p>
          )}

          {step === "request" && (
            <form onSubmit={handleRequest} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Account Email
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2.5">
                  <Mail className="h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full text-sm focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {busy ? "Requesting..." : "Request Reset Token"}
              </button>
            </form>
          )}

          {step === "confirm" && (
            <form onSubmit={handleConfirm} className="mt-5 space-y-3.5">
              {devToken && (
                <div className="rounded-xl bg-amber-50 p-3 text-[11px] text-amber-900">
                  <strong>Dev mode token:</strong> <code className="break-all">{devToken}</code>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Reset Token
                </label>
                <input
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  New Strong Password
                </label>
                <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2">
                  <Lock className="h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="8+ chars, uppercase, lowercase, number"
                    className="w-full text-sm focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {busy ? "Resetting..." : "Update Password"}
              </button>
            </form>
          )}

          {step === "done" && (
            <div className="mt-5 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <Link
                to="/login"
                className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Return to Sign In
              </Link>
            </div>
          )}

          <Link
            to="/login"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sign in
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
