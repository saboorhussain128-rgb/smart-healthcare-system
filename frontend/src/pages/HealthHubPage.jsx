import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Bot,
  CheckCheck,
  CreditCard,
  ExternalLink,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  Sparkles,
  Video,
  VideoOff,
} from "lucide-react";
import PublicLayout from "../layouts/PublicLayout";
import StatusPill from "../components/StatusPill";
import StatCard from "../components/StatCard";
import { useAuth } from "../context/AuthContext";
import {
  askHealthAssistant,
  createSandboxPayment,
  createVideoRoom,
  getNotifications,
  getPayments,
  getPlatformAnalytics,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/api";

const TABS = [
  { id: "video", label: "Video Consult", icon: Video },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "assistant", label: "AI Assistant", icon: Bot },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
];

const DEMO_NOTIFICATIONS = [
  {
    _id: "N-1",
    title: "Appointment confirmed",
    message: "Your Cardiology visit with Dr. Ayesha Khan is confirmed (Token A-14).",
    type: "appointment",
    isRead: false,
    createdAt: "2026-12-31T09:15:00Z",
  },
  {
    _id: "N-2",
    title: "Lab report ready",
    message: "Your Lipid Profile Panel PDF is ready to review.",
    type: "record",
    isRead: false,
    createdAt: "2026-12-30T14:20:00Z",
  },
  {
    _id: "N-3",
    title: "Welcome to SmartCare",
    message: "All Phase 9 features are available in preview mode.",
    type: "system",
    isRead: true,
    createdAt: "2026-12-29T10:00:00Z",
  },
];

const DEMO_PAYMENTS = [
  {
    _id: "PAY-1",
    receiptCode: "RCP-8A41C2",
    description: "Cardiology Consultation (Dr. Ayesha Khan)",
    amount: 65,
    method: "Sandbox Card",
    status: "Paid",
    createdAt: "2026-12-30T10:00:00Z",
  },
  {
    _id: "PAY-2",
    receiptCode: "RCP-3F90D1",
    description: "Lipid Profile Lab Panel",
    amount: 40,
    method: "UPI (Sandbox)",
    status: "Paid",
    createdAt: "2026-12-20T08:30:00Z",
  },
];

const DEMO_ANALYTICS = {
  totals: { users: 148, appointments: 312, records: 204, revenue: 18450, paidInvoices: 274 },
  appointmentsByStatus: [
    { label: "Completed", count: 184 },
    { label: "Confirmed", count: 76 },
    { label: "In Consult", count: 12 },
    { label: "Cancelled", count: 40 },
  ],
  doctorsBySpecialty: [
    { label: "General Medicine", count: 16 },
    { label: "Cardiology", count: 12 },
    { label: "Pediatrics", count: 10 },
    { label: "Orthopedics", count: 9 },
    { label: "Neurology", count: 8 },
  ],
};

function localAssistantReply(message) {
  const lower = message.toLowerCase();
  const urgent = ["chest pain", "can't breathe", "cannot breathe", "stroke", "severe bleeding", "unconscious"].some((k) =>
    lower.includes(k)
  );
  if (urgent) {
    return {
      urgency: "emergency",
      suggestedSpecialty: "Emergency Care",
      text: "Your message mentions symptoms that may be urgent. Please seek immediate medical attention or call your local emergency number right away.",
    };
  }
  if (lower.includes("heart") || lower.includes("bp") || lower.includes("blood pressure")) {
    return {
      urgency: "routine",
      suggestedSpecialty: "Cardiology",
      text: "A cardiologist can evaluate blood pressure, heart rhythm, and ECG results. You can browse Cardiology doctors in Find Doctors.",
    };
  }
  if (lower.includes("fever") || lower.includes("cold") || lower.includes("cough")) {
    return {
      urgency: "routine",
      suggestedSpecialty: "General Medicine",
      text: "Rest, stay hydrated, monitor your temperature, and consult General Medicine if symptoms last more than 48 hours.",
    };
  }
  return {
    urgency: "info",
    suggestedSpecialty: "General Medicine",
    text: "I can help suggest the right specialty or prepare questions for your visit. Try asking about fever, headache, skin rash, joint pain, or blood pressure.",
  };
}

export default function HealthHubPage() {
  const { user, authMode } = useAuth();
  const isLiveApi = authMode === "api";

  const [activeTab, setActiveTab] = useState("video");
  const [notice, setNotice] = useState("");

  // Video Consultation state
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [roomTitle, setRoomTitle] = useState("Follow-up Consultation");
  const [activeRoom, setActiveRoom] = useState(null);

  // Notifications state
  const [notifications, setNotifications] = useState(
    isLiveApi ? [] : DEMO_NOTIFICATIONS
  );

  // Payments state
  const [payments, setPayments] = useState(isLiveApi ? [] : DEMO_PAYMENTS);
  const [payForm, setPayForm] = useState({
    description: "Video Consultation Fee",
    amount: 50,
    method: "Sandbox Card",
  });

  // AI Assistant state
  const [chatInput, setChatInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      urgency: "info",
      suggestedSpecialty: "",
      text: "Hi! I’m the SmartCare Health Assistant (informational triage helper). Tell me your symptoms or ask which specialty to visit.",
    },
  ]);

  // Analytics state
  const [analytics, setAnalytics] = useState(isLiveApi ? null : DEMO_ANALYTICS);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3200);
  };

  useEffect(() => {
    if (!isLiveApi) return;
    let active = true;

    async function load() {
      try {
        const [nRes, pRes] = await Promise.all([getNotifications(), getPayments()]);
        if (active) {
          setNotifications(nRes.notifications || []);
          setPayments(pRes.payments || []);
        }
        if (user && ["doctor", "admin"].includes(user.role)) {
          const aRes = await getPlatformAnalytics();
          if (active && aRes.analytics) setAnalytics(aRes.analytics);
        } else if (active) {
          setAnalytics(DEMO_ANALYTICS);
        }
      } catch {
        // Keep friendly state if backend isn't running
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [isLiveApi, user]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleCreateRoom = async () => {
    if (!isLiveApi) {
      const slug = `SmartCare-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
      setActiveRoom({
        roomId: slug,
        title: roomTitle,
        joinUrl: `https://meet.jit.si/${slug}`,
        provider: "Jitsi Meet (No install required)",
      });
      flash("Video room created!");
      return;
    }
    try {
      const res = await createVideoRoom({ title: roomTitle });
      setActiveRoom(res.room);
      flash("Secure video consultation room created!");
    } catch (err) {
      flash(err.message || "Could not create room.");
    }
  };

  const handleMarkRead = async (id) => {
    if (!isLiveApi) {
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      return;
    }
    try {
      await markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    } catch (err) {
      flash(err.message);
    }
  };

  const handleMarkAllRead = async () => {
    if (!isLiveApi) {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      flash("All notifications marked as read.");
      return;
    }
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      flash("All notifications marked as read.");
    } catch (err) {
      flash(err.message);
    }
  };

  const handleSandboxPay = async (e) => {
    e.preventDefault();
    const amount = Number(payForm.amount);
    if (!amount || amount <= 0) return;

    if (!isLiveApi) {
      const newPay = {
        _id: `PAY-${Date.now()}`,
        receiptCode: `RCP-${Math.floor(100000 + Math.random() * 900000)}`,
        description: payForm.description,
        amount,
        method: payForm.method,
        status: "Paid",
        createdAt: new Date().toISOString(),
      };
      setPayments((prev) => [newPay, ...prev]);
      flash(`Sandbox payment confirmed (${newPay.receiptCode}).`);
      return;
    }
    try {
      const res = await createSandboxPayment({ ...payForm, amount });
      setPayments((prev) => [res.payment, ...prev]);
      flash(res.message);
    } catch (err) {
      flash(err.message || "Payment failed.");
    }
  };

  const handleAskAssistant = async (e, presetText = "") => {
    if (e) e.preventDefault();
    const text = (presetText || chatInput).trim();
    if (!text) return;

    setMessages((prev) => [...prev, { role: "user", text }]);
    setChatInput("");
    setChatBusy(true);

    try {
      const res = await askHealthAssistant(text);
      setMessages((prev) => [...prev, { role: "assistant", ...res.reply }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", ...localAssistantReply(text) }]);
    } finally {
      setChatBusy(false);
    }
  };

  const maxStatusCount = Math.max(
    1,
    ...(analytics?.appointmentsByStatus || []).map((i) => i.count)
  );
  const maxSpecCount = Math.max(
    1,
    ...(analytics?.doctorsBySpecialty || []).map((i) => i.count)
  );

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-600">
              <Sparkles className="h-4 w-4" />
              Phase 9 — Advanced Health Hub
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              Smart Healthcare Tools
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Video consultations, notifications, sandbox payments, AI health assistant, and analytics.
            </p>
          </div>
          <span className="inline-flex w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {isLiveApi ? "Connected to MongoDB API" : "Interactive preview mode"}
          </span>
        </div>

        {/* Tabs */}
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
                {tab.id === "notifications" && unreadCount > 0 && (
                  <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {notice && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
            {notice}
          </div>
        )}

        {/* TAB 1: Video Consultations */}
        {activeTab === "video" && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="rounded-3xl bg-slate-900 p-6 text-white shadow-lg lg:col-span-7">
              <div className="flex aspect-video flex-col items-center justify-center rounded-2xl border border-slate-700 bg-slate-800/80 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-600/20 text-brand-400">
                  {camOn ? <Video className="h-8 w-8" /> : <VideoOff className="h-8 w-8 text-rose-400" />}
                </div>
                <p className="mt-3 text-sm font-semibold">
                  {camOn ? "Camera Preview Ready" : "Camera Off"}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Mic is {micOn ? "enabled" : "muted"} • Secure Jitsi Meet room
                </p>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setMicOn((p) => !p)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold ${
                    micOn ? "bg-slate-800 text-white" : "bg-rose-600 text-white"
                  }`}
                >
                  {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                  {micOn ? "Mute" : "Unmute"}
                </button>
                <button
                  type="button"
                  onClick={() => setCamOn((p) => !p)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold ${
                    camOn ? "bg-slate-800 text-white" : "bg-rose-600 text-white"
                  }`}
                >
                  {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                  {camOn ? "Stop Video" : "Start Video"}
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
              <h2 className="text-lg font-bold text-slate-900">Start Consultation Room</h2>
              <p className="mt-1 text-xs text-slate-500">
                Generate a unique encrypted video room link with zero app installation.
              </p>
              <label className="mt-5 block text-xs font-semibold text-slate-700">
                Session Title
              </label>
              <input
                type="text"
                value={roomTitle}
                onChange={(e) => setRoomTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCreateRoom}
                className="mt-4 w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Create Secure Video Room
              </button>

              {activeRoom && (
                <div className="mt-5 space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
                  <p className="font-bold text-emerald-900">{activeRoom.title}</p>
                  <p className="text-emerald-800">
                    Room ID: <code>{activeRoom.roomId}</code>
                  </p>
                  <a
                    href={activeRoom.joinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 font-semibold text-white hover:bg-emerald-700"
                  >
                    Join Video Call
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Notifications */}
        {activeTab === "notifications" && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Notifications Center</h2>
                <p className="text-xs text-slate-500">
                  {unreadCount} unread notification{unreadCount === 1 ? "" : "s"}
                </p>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <CheckCheck className="h-4 w-4" />
                  Mark all read
                </button>
              )}
            </div>

            <div className="mt-4 space-y-3">
              {notifications.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  No notifications yet.
                </p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n._id}
                    className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
                      n.isRead
                        ? "border-slate-100 bg-white"
                        : "border-brand-200 bg-brand-50/40"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                      <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                    </div>
                    {!n.isRead ? (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(n._id)}
                        className="shrink-0 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
                      >
                        Mark read
                      </button>
                    ) : (
                      <span className="text-[11px] font-medium text-slate-400">Read</span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Sandbox Payments */}
        {activeTab === "payments" && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSandboxPay}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-teal-600" />
                <h2 className="text-lg font-bold text-slate-900">Sandbox Checkout</h2>
              </div>
              <p className="mt-1 rounded-lg bg-amber-50 p-2.5 text-[11px] text-amber-800">
                Demo billing only — never enter real card numbers. Ready to connect Stripe or Razorpay in production.
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Description
                  </label>
                  <input
                    type="text"
                    required
                    value={payForm.description}
                    onChange={(e) => setPayForm((p) => ({ ...p, description: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Amount (USD)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={payForm.amount}
                    onChange={(e) => setPayForm((p) => ({ ...p, amount: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Method
                  </label>
                  <select
                    value={payForm.method}
                    onChange={(e) => setPayForm((p) => ({ ...p, method: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="Sandbox Card">Sandbox Card</option>
                    <option value="UPI (Sandbox)">UPI (Sandbox)</option>
                    <option value="Insurance">Insurance</option>
                    <option value="Cash at Clinic">Cash at Clinic</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Simulate Payment (${Number(payForm.amount || 0).toFixed(2)})
                </button>
              </div>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
              <h2 className="text-lg font-bold text-slate-900">Receipts & Invoices</h2>
              <div className="mt-4 space-y-3">
                {payments.map((p) => (
                  <div
                    key={p._id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{p.description}</p>
                      <p className="text-xs text-slate-500">
                        {p.receiptCode} • {p.method}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-slate-900">
                        ${Number(p.amount).toFixed(2)}
                      </span>
                      <StatusPill status={p.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: AI Health Assistant */}
        {activeTab === "assistant" && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <Bot className="h-5 w-5 text-brand-600" />
                  AI Health Assistant
                </h2>
                <p className="text-xs text-slate-500">
                  Informational triage helper — not a medical diagnosis.
                </p>
              </div>
              <Link
                to="/doctors"
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                Find a Specialist →
              </Link>
            </div>

            <div className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed sm:max-w-[70%] ${
                      m.role === "user"
                        ? "bg-brand-600 text-white"
                        : m.urgency === "emergency"
                          ? "border border-rose-200 bg-rose-50 text-rose-900"
                          : "bg-slate-100 text-slate-800"
                    }`}
                  >
                    {m.urgency === "emergency" && (
                      <p className="mb-1 flex items-center gap-1 font-bold text-rose-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Urgent Care Warning
                      </p>
                    )}
                    <p>{m.text}</p>
                    {m.suggestedSpecialty && m.role === "assistant" && (
                      <p className="mt-2 font-semibold text-brand-700">
                        Suggested department: {m.suggestedSpecialty}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {["Fever and cough", "Recurring headache", "High blood pressure check", "Skin rash"].map(
                (chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleAskAssistant(null, chip)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-brand-50 hover:text-brand-700"
                  >
                    {chip}
                  </button>
                )
              )}
            </div>

            <form onSubmit={handleAskAssistant} className="mt-4 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Describe symptoms or ask which specialist to visit..."
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={chatBusy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                Send
              </button>
            </form>
          </div>
        )}

        {/* TAB 5: Analytics */}
        {activeTab === "analytics" && analytics && (
          <div className="mt-6 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Total Users" value={analytics.totals.users} icon={Sparkles} tone="blue" />
              <StatCard label="Appointments" value={analytics.totals.appointments} icon={BarChart3} tone="teal" />
              <StatCard label="Medical Records" value={analytics.totals.records} icon={ShieldCheck} tone="indigo" />
              <StatCard
                label="Sandbox Revenue"
                value={`$${Number(analytics.totals.revenue || 0).toLocaleString()}`}
                hint={`${analytics.totals.paidInvoices} paid invoices`}
                icon={CreditCard}
                tone="amber"
              />
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold text-slate-900">Appointments by Status</h2>
                <div className="mt-4 space-y-3">
                  {analytics.appointmentsByStatus.map((item) => {
                    const pct = Math.round((item.count / maxStatusCount) * 100);
                    return (
                      <div key={item.label} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-800">{item.label}</span>
                          <span className="text-slate-500">{item.count}</span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-brand-600"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold text-slate-900">Doctors by Specialty</h2>
                <div className="mt-4 space-y-3">
                  {analytics.doctorsBySpecialty.map((item) => {
                    const pct = Math.round((item.count / maxSpecCount) * 100);
                    return (
                      <div key={item.label} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-800">{item.label}</span>
                          <span className="text-slate-500">{item.count}</span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-teal-600"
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
      </div>
    </PublicLayout>
  );
}
