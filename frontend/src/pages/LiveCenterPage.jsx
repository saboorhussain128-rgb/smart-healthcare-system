import { useEffect, useState } from "react";
import {
  Activity,
  Bell,
  MessageSquare,
  Radio,
  Send,
  Stethoscope,
  Ticket,
} from "lucide-react";
import PublicLayout from "../layouts/PublicLayout";
import StatusPill from "../components/StatusPill";
import { API_BASE_URL } from "../config/constants";
import { useAuth } from "../context/AuthContext";

const INITIAL_FEED = [
  { id: "EV-1", type: "queue_updated", summary: "Token A-12 moved to In Consult", at: new Date().toISOString() },
  { id: "EV-2", type: "doctor_availability", summary: "Dr. Ayesha Khan is now Available", at: new Date(Date.now() - 120000).toISOString() },
  { id: "EV-3", type: "appointment_updated", summary: "New Video Visit booked (Token V-05)", at: new Date(Date.now() - 300000).toISOString() },
];

const INITIAL_CHAT = [
  {
    id: "MSG-1",
    sender: "SmartCare Support Desk",
    role: "support",
    text: "Welcome to live patient support! Ask about queue times, appointments, or records.",
    at: new Date().toISOString(),
  },
];

export default function LiveCenterPage() {
  const { user } = useAuth();
  const [connectionState, setConnectionState] = useState("connecting"); // "live" | "offline"
  const [events, setEvents] = useState(INITIAL_FEED);
  const [chatMessages, setChatMessages] = useState(INITIAL_CHAT);
  const [chatInput, setChatInput] = useState("");
  const [doctorStatuses, setDoctorStatuses] = useState([
    { name: "Dr. Ayesha Khan", specialty: "Cardiology", status: "Available" },
    { name: "Dr. Rohan Mehta", specialty: "Neurology", status: "Busy" },
    { name: "Dr. Priya Nair", specialty: "Pediatrics", status: "Available" },
  ]);

  useEffect(() => {
    let source;
    try {
      source = new EventSource(`${API_BASE_URL}/realtime/stream`);
      source.addEventListener("connected", () => {
        setConnectionState("live");
      });
      source.addEventListener("appointment_updated", (e) => {
        const evt = JSON.parse(e.data);
        setEvents((prev) => [
          {
            id: evt.id,
            type: "appointment_updated",
            summary: `Appointment ${evt.payload.action}: Token ${evt.payload.queueToken} (${evt.payload.doctorName})`,
            at: evt.at,
          },
          ...prev.slice(0, 19),
        ]);
      });
      source.addEventListener("queue_updated", (e) => {
        const evt = JSON.parse(e.data);
        setEvents((prev) => [
          {
            id: evt.id,
            type: "queue_updated",
            summary: `Token ${evt.payload.queueToken} → ${evt.payload.status}`,
            at: evt.at,
          },
          ...prev.slice(0, 19),
        ]);
      });
      source.addEventListener("doctor_availability", (e) => {
        const evt = JSON.parse(e.data);
        setDoctorStatuses((prev) => {
          const exists = prev.some((d) => d.name === evt.payload.doctorName);
          if (exists) {
            return prev.map((d) =>
              d.name === evt.payload.doctorName
                ? { ...d, status: evt.payload.availabilityStatus }
                : d
            );
          }
          return [
            {
              name: evt.payload.doctorName,
              specialty: evt.payload.specialty,
              status: evt.payload.availabilityStatus,
            },
            ...prev,
          ];
        });
        setEvents((prev) => [
          {
            id: evt.id,
            type: "doctor_availability",
            summary: `${evt.payload.doctorName} is now ${evt.payload.availabilityStatus}`,
            at: evt.at,
          },
          ...prev.slice(0, 19),
        ]);
      });
      source.addEventListener("support_message", (e) => {
        const evt = JSON.parse(e.data);
        setChatMessages((prev) =>
          prev.some((m) => m.id === evt.payload.id) ? prev : [...prev, evt.payload]
        );
      });
      source.onerror = () => {
        setConnectionState("offline");
        source.close();
      };
    } catch {
      setConnectionState("offline");
    }

    return () => {
      if (source) source.close();
    };
  }, []);

  const handleSendChat = async (e) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    setChatInput("");

    const sender = user?.fullName || "Guest Patient";
    const role = user?.role || "patient";

    if (connectionState === "live") {
      try {
        await fetch(`${API_BASE_URL}/realtime/support/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sender, role, text }),
        });
        return;
      } catch {
        // Fallback below
      }
    }

    setChatMessages((prev) => [
      ...prev,
      { id: `MSG-${Date.now()}`, sender, role, text, at: new Date().toISOString() },
      {
        id: `ACK-${Date.now() + 1}`,
        sender: "SmartCare Support Desk",
        role: "support",
        text: "Thanks for reaching out! Live SSE broadcasts automatically once the backend server is connected.",
        at: new Date().toISOString(),
      },
    ]);
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-600">
              <Radio className="h-4 w-4" />
              Phase 14 — Real-Time Operations
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              Live Queue & Support Center
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Powered by Server-Sent Events (SSE) for instant appointment, queue, availability, and chat updates.
            </p>
          </div>
          <span
            className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
              connectionState === "live"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-800"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                connectionState === "live" ? "animate-pulse bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {connectionState === "live" ? "Live SSE Connected" : "Preview Feed (Backend Offline)"}
          </span>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Live Feed + Availability */}
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Activity className="h-4 w-4 text-brand-600" />
                Real-Time Activity Stream
              </h2>
              <div className="mt-4 space-y-2.5">
                {events.map((evt) => (
                  <div
                    key={evt.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs"
                  >
                    <span className="flex items-center gap-2 font-medium text-slate-800">
                      {evt.type === "queue_updated" ? (
                        <Ticket className="h-4 w-4 text-teal-600" />
                      ) : evt.type === "doctor_availability" ? (
                        <Stethoscope className="h-4 w-4 text-brand-600" />
                      ) : (
                        <Bell className="h-4 w-4 text-amber-500" />
                      )}
                      {evt.summary}
                    </span>
                    <span className="shrink-0 text-[10px] text-slate-400">
                      {new Date(evt.at).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-slate-900">
                Live Doctor Availability
              </h2>
              <div className="mt-4 space-y-2.5">
                {doctorStatuses.map((doc) => (
                  <div
                    key={doc.name}
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{doc.name}</p>
                      <p className="text-slate-500">{doc.specialty}</p>
                    </div>
                    <StatusPill status={doc.status} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Live Patient Support Chat */}
          <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <MessageSquare className="h-4 w-4 text-teal-600" />
              Live Patient Support Chat
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Instant messaging across connected sessions.
            </p>

            <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1" style={{ maxHeight: "340px" }}>
              {chatMessages.map((m) => {
                const mine = m.role !== "support";
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                  >
                    <span className="mb-0.5 text-[10px] font-medium text-slate-400">
                      {m.sender}
                    </span>
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                        mine
                          ? "bg-brand-600 text-white"
                          : "bg-slate-100 text-slate-800"
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleSendChat} className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
              >
                <Send className="h-3.5 w-3.5" />
                Send
              </button>
            </form>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
