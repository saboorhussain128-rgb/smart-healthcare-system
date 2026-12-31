import { useEffect, useState } from "react";
import {
  Activity,
  CheckCircle2,
  KeyRound,
  Lock,
  MonitorSmartphone,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import PublicLayout from "../layouts/PublicLayout";
import StatCard from "../components/StatCard";
import { useAuth } from "../context/AuthContext";
import {
  disableTwoFactor,
  getActiveSessions,
  getAuditLogs,
  getSecurityMonitor,
  revokeOtherSessions,
  revokeSession,
  setupTwoFactor,
  verifyTwoFactor,
} from "../services/api";

const TABS = [
  { id: "2fa", label: "Two-Factor Auth", icon: KeyRound },
  { id: "sessions", label: "Active Sessions", icon: MonitorSmartphone },
  { id: "logs", label: "Audit & Access Logs", icon: Activity },
  { id: "monitor", label: "Security Monitor", icon: ShieldAlert },
];

const DEMO_SESSIONS = [
  {
    _id: "S-1",
    userAgent: "Chrome on Windows 11",
    ipAddress: "127.0.0.1",
    lastActiveAt: new Date().toISOString(),
    isCurrent: true,
  },
];

const DEMO_LOGS = [
  {
    _id: "L-1",
    action: "LOGIN_SUCCESS",
    actorRole: "patient",
    resourceType: "Auth",
    status: "success",
    details: "Signed in via secure session",
    createdAt: new Date().toISOString(),
  },
  {
    _id: "L-2",
    action: "RECORD_VIEWED",
    actorRole: "patient",
    resourceType: "MedicalRecord",
    status: "success",
    details: "Viewed personal lab reports",
    createdAt: new Date(Date.now() - 3600 * 1000).toISOString(),
  },
];

export default function SecurityCenterPage() {
  const { user, authMode } = useAuth();
  const isLiveApi = authMode === "api";
  const isAdmin = user?.role === "admin";

  const [activeTab, setActiveTab] = useState("2fa");
  const [notice, setNotice] = useState({ type: "success", text: "" });

  // 2FA state
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(
    Boolean(user?.twoFactorEnabled)
  );
  const [setupData, setSetupData] = useState(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [backupCodes, setBackupCodes] = useState([]);
  const [disablePassword, setDisablePassword] = useState("");

  // Sessions & logs
  const [sessions, setSessions] = useState(isLiveApi ? [] : DEMO_SESSIONS);
  const [logs, setLogs] = useState(isLiveApi ? [] : DEMO_LOGS);
  const [monitor, setMonitor] = useState(null);

  const flash = (text, type = "success") => {
    setNotice({ text, type });
    setTimeout(() => setNotice({ text: "", type: "success" }), 4000);
  };

  useEffect(() => {
    if (!isLiveApi) return;
    let active = true;

    async function load() {
      try {
        const [sessRes, logRes] = await Promise.all([
          getActiveSessions(),
          getAuditLogs(),
        ]);
        if (active) {
          setSessions(sessRes.sessions || []);
          setLogs(logRes.logs || []);
        }
        if (isAdmin) {
          const monRes = await getSecurityMonitor();
          if (active && monRes.monitor) setMonitor(monRes.monitor);
        }
      } catch (err) {
        if (active) flash(err.message || "Could not load security data.", "error");
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [isLiveApi, isAdmin]);

  const handleStart2FA = async () => {
    if (!isLiveApi) {
      setSetupData({
        secret: "JBSWY3DPEHPK3PXP",
        otpAuthUri: "otpauth://totp/SmartCare:demo@example.com?secret=JBSWY3DPEHPK3PXP&issuer=SmartCare",
      });
      flash("Demo 2FA secret generated. Connect backend for real enforcement.", "success");
      return;
    }
    try {
      const res = await setupTwoFactor();
      setSetupData({ secret: res.secret, otpAuthUri: res.otpAuthUri });
      flash(res.message);
    } catch (err) {
      flash(err.message, "error");
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    if (!isLiveApi) {
      setTwoFactorEnabled(true);
      setBackupCodes(["DEMO-1122", "DEMO-3344", "DEMO-5566"]);
      setSetupData(null);
      setVerifyCode("");
      flash("2FA preview enabled!");
      return;
    }
    try {
      const res = await verifyTwoFactor(verifyCode.trim());
      setTwoFactorEnabled(true);
      setBackupCodes(res.backupCodes || []);
      setSetupData(null);
      setVerifyCode("");
      flash(res.message);
    } catch (err) {
      flash(err.message, "error");
    }
  };

  const handleDisable2FA = async (e) => {
    e.preventDefault();
    if (!isLiveApi) {
      setTwoFactorEnabled(false);
      setBackupCodes([]);
      setDisablePassword("");
      flash("2FA preview disabled.");
      return;
    }
    try {
      const res = await disableTwoFactor({ password: disablePassword });
      setTwoFactorEnabled(false);
      setBackupCodes([]);
      setDisablePassword("");
      flash(res.message);
    } catch (err) {
      flash(err.message, "error");
    }
  };

  const handleRevokeSession = async (id) => {
    if (!isLiveApi) {
      setSessions((prev) => prev.filter((s) => s._id !== id));
      return;
    }
    try {
      await revokeSession(id);
      setSessions((prev) => prev.filter((s) => s._id !== id));
      flash("Session revoked.");
    } catch (err) {
      flash(err.message, "error");
    }
  };

  const handleRevokeOthers = async () => {
    if (!isLiveApi) {
      setSessions((prev) => prev.filter((s) => s.isCurrent));
      flash("Signed out other sessions (preview).");
      return;
    }
    try {
      const res = await revokeOtherSessions();
      setSessions((prev) => prev.filter((s) => s.isCurrent));
      flash(res.message);
    } catch (err) {
      flash(err.message, "error");
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
              <ShieldCheck className="h-4 w-4" />
              Phase 11 — Advanced Security Center
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              Account & Platform Security
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Two-factor authentication, session control, AES-256-GCM encryption, audit logs, and monitoring.
            </p>
          </div>
          <span className="inline-flex w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            {isLiveApi ? "Enforced by Backend" : "Preview Mode"}
          </span>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-brand-600 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {notice.text && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
              notice.type === "error"
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {notice.type === "success" && <CheckCircle2 className="h-4 w-4" />}
            {notice.text}
          </div>
        )}

        {/* TAB 1: 2FA */}
        {activeTab === "2fa" && (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">
                  Two-Factor Authentication (TOTP)
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    twoFactorEnabled
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {twoFactorEnabled ? "Enabled" : "Not Enabled"}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Protect your account with RFC 6238 6-digit codes from Google Authenticator, Authy, or 1Password.
              </p>

              {!twoFactorEnabled && !setupData && (
                <button
                  type="button"
                  onClick={handleStart2FA}
                  className="mt-5 rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  Set Up Authenticator 2FA
                </button>
              )}

              {setupData && (
                <form onSubmit={handleVerify2FA} className="mt-5 space-y-3">
                  <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
                    <p className="font-semibold text-slate-700">Manual Setup Key (Base32):</p>
                    <code className="mt-1 block break-all text-sm font-bold text-brand-700">
                      {setupData.secret}
                    </code>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value)}
                    placeholder="Enter 6-digit code to verify"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm tracking-widest focus:border-brand-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Verify & Enable 2FA
                  </button>
                </form>
              )}

              {twoFactorEnabled && (
                <form onSubmit={handleDisable2FA} className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                  <p className="text-xs font-semibold text-slate-700">Disable 2FA</p>
                  <input
                    type="password"
                    required
                    value={disablePassword}
                    onChange={(e) => setDisablePassword(e.target.value)}
                    placeholder="Confirm current password"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    Disable Two-Factor Auth
                  </button>
                </form>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Lock className="h-4 w-4 text-teal-600" />
                Backup Codes & Protection
              </h2>
              {backupCodes.length > 0 ? (
                <div className="mt-4">
                  <p className="text-xs text-amber-800">
                    Save these one-time recovery codes in a safe place:
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {backupCodes.map((code) => (
                      <code
                        key={code}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-center text-xs font-bold text-slate-800"
                      >
                        {code}
                      </code>
                    ))}
                  </div>
                </div>
              ) : (
                <ul className="mt-4 space-y-2.5 text-xs text-slate-600">
                  <li>• Medical record descriptions are encrypted at rest with <strong>AES-256-GCM</strong>.</li>
                  <li>• Passwords use salted <strong>bcrypt (cost 12)</strong> hashing.</li>
                  <li>• Password reset tokens use <strong>SHA-256</strong> hashes and expire in 15 minutes.</li>
                  <li>• Every medical record view, download, upload, and delete is logged.</li>
                </ul>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Sessions */}
        {activeTab === "sessions" && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Active Sessions</h2>
                <p className="text-xs text-slate-500">
                  Revoke any device or sign out everywhere else.
                </p>
              </div>
              {sessions.length > 1 && (
                <button
                  type="button"
                  onClick={handleRevokeOthers}
                  className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  Sign out all other devices
                </button>
              )}
            </div>

            <div className="mt-4 space-y-3">
              {sessions.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No active sessions found.</p>
              ) : (
                sessions.map((s) => (
                  <div
                    key={s._id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {s.userAgent}
                        {s.isCurrent && (
                          <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            Current Device
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        IP: {s.ipAddress || "—"} • Last active:{" "}
                        {new Date(s.lastActiveAt).toLocaleString()}
                      </p>
                    </div>
                    {!s.isCurrent && (
                      <button
                        type="button"
                        onClick={() => handleRevokeSession(s._id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Revoke
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Audit & Record Access Logs */}
        {activeTab === "logs" && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              Audit & Medical Record Access Logs
            </h2>
            <p className="text-xs text-slate-500">
              {isAdmin
                ? "Showing platform-wide security & record access events."
                : "Showing your personal authentication & record access history."}
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 uppercase tracking-wide text-slate-500">
                    <th className="py-2.5 pr-4">Action</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5 pr-4">Resource</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Details</th>
                    <th className="py-2.5">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((l) => (
                    <tr key={l._id}>
                      <td className="py-3 pr-4 font-semibold text-slate-900">{l.action}</td>
                      <td className="py-3 pr-4 capitalize text-slate-600">{l.actorRole}</td>
                      <td className="py-3 pr-4 text-slate-600">{l.resourceType}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-2 py-0.5 font-semibold ${
                            l.status === "success"
                              ? "bg-emerald-50 text-emerald-700"
                              : l.status === "denied"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {l.status}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-slate-500">{l.details || "—"}</td>
                      <td className="py-3 text-slate-400">
                        {new Date(l.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: Security Monitor */}
        {activeTab === "monitor" && (
          <div className="mt-6 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Data Encryption"
                value="AES-256"
                hint="GCM authenticated encryption"
                icon={Lock}
                tone="teal"
              />
              <StatCard
                label="2FA Adoption"
                value={`${monitor?.twoFactorRate ?? (twoFactorEnabled ? 100 : 0)}%`}
                hint={monitor ? `${monitor.twoFactorUsers}/${monitor.totalUsers} users` : "TOTP RFC 6238"}
                icon={KeyRound}
                tone="blue"
              />
              <StatCard
                label="Active Sessions"
                value={monitor?.activeSessions ?? sessions.length}
                hint="Individually revocable"
                icon={MonitorSmartphone}
                tone="indigo"
              />
              <StatCard
                label="Rate Limit Hits"
                value={monitor?.runtime?.rateLimitHits ?? 0}
                hint={`Failed logins (24h): ${monitor?.failedLogins24h ?? 0}`}
                icon={ShieldAlert}
                tone="rose"
              />
            </div>

            {!isAdmin && (
              <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">
                Sign in as an <strong>Admin</strong> with the live backend to view full platform-wide security metrics and blocked-key alerts.
              </p>
            )}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
