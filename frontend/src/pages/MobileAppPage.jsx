import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  Calendar,
  FileText,
  PhoneCall,
  ShieldAlert,
  Smartphone,
  Stethoscope,
  Ticket,
  User,
} from "lucide-react";
import PublicLayout from "../layouts/PublicLayout";

export default function MobileAppPage() {
  const [appMode, setAppMode] = useState("patient"); // "patient" | "doctor"
  const [pushStatus, setPushStatus] = useState(() =>
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );
  const [pushMessage, setPushMessage] = useState("");

  const handleEnablePush = async () => {
    if (typeof Notification === "undefined") {
      setPushMessage("Push notifications are not supported on this browser.");
      return;
    }

    try {
      const perm = await Notification.requestPermission();
      setPushStatus(perm);
      if (perm === "granted") {
        new Notification("SmartCare Reminder", {
          body: "Push notifications are active for appointments & queue tokens!",
          icon: "./icon.svg",
        });
        setPushMessage("Push notifications enabled! Test alert sent.");
      } else {
        setPushMessage("Notification permission was not granted.");
      }
    } catch {
      setPushMessage("Could not enable notifications in this environment.");
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid items-start gap-8 lg:grid-cols-12">
          {/* Info & Emergency Panel */}
          <div className="space-y-6 lg:col-span-6">
            <div>
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600">
                <Smartphone className="h-4 w-4" />
                Phase 15 — Mobile Application (PWA)
              </p>
              <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                SmartCare on Every Phone
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Install SmartCare directly to your Android or iPhone home screen via your browser’s <strong>Add to Home Screen</strong> menu — no App Store build required.
              </p>
            </div>

            {/* Push Notification Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Bell className="h-4 w-4 text-brand-600" />
                  Mobile Push Notifications
                </h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-slate-700">
                  {pushStatus}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Get instant alerts when your queue token is called or a lab report is ready.
              </p>
              <button
                type="button"
                onClick={handleEnablePush}
                className="mt-4 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
              >
                Enable & Send Test Notification
              </button>
              {pushMessage && (
                <p className="mt-2 text-xs font-medium text-emerald-700">{pushMessage}</p>
              )}
            </div>

            {/* Emergency Assistance Card */}
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 shadow-sm">
              <h2 className="flex items-center gap-2 text-base font-bold text-rose-900">
                <ShieldAlert className="h-5 w-5 text-rose-600" />
                Mobile Emergency Assistance
              </h2>
              <p className="mt-1 text-xs text-rose-800">
                One-tap dialing for urgent medical emergencies on mobile devices.
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                {[
                  { label: "Ambulance", number: "108" },
                  { label: "Emergency", number: "112" },
                  { label: "US / Int'l", number: "911" },
                ].map((em) => (
                  <a
                    key={em.number}
                    href={`tel:${em.number}`}
                    className="flex flex-col items-center justify-center rounded-xl bg-rose-600 px-3 py-3 text-white shadow-sm hover:bg-rose-700"
                  >
                    <PhoneCall className="h-4 w-4" />
                    <span className="mt-1 text-sm font-bold">{em.number}</span>
                    <span className="text-[10px] opacity-90">{em.label}</span>
                  </a>
                ))}
              </div>
              <Link
                to="/integrations"
                className="mt-3 inline-flex text-xs font-semibold text-rose-800 underline"
              >
                Open Ambulance Dispatch Adapter →
              </Link>
            </div>
          </div>

          {/* Interactive Phone Preview */}
          <div className="flex flex-col items-center lg:col-span-6">
            <div className="mb-3 inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
              <button
                type="button"
                onClick={() => setAppMode("patient")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                  appMode === "patient" ? "bg-brand-600 text-white" : "text-slate-600"
                }`}
              >
                <User className="h-3.5 w-3.5" />
                Patient App
              </button>
              <button
                type="button"
                onClick={() => setAppMode("doctor")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                  appMode === "doctor" ? "bg-teal-600 text-white" : "text-slate-600"
                }`}
              >
                <Stethoscope className="h-3.5 w-3.5" />
                Doctor App
              </button>
            </div>

            <div className="w-full max-w-[320px] overflow-hidden rounded-[2.25rem] border-[8px] border-slate-900 bg-slate-50 shadow-2xl">
              {/* Notch */}
              <div className="flex justify-center bg-slate-900 pb-2 pt-1">
                <span className="h-1.5 w-20 rounded-full bg-slate-700" />
              </div>

              {/* Screen */}
              <div className="space-y-4 p-4">
                <div
                  className={`rounded-2xl p-4 text-white ${
                    appMode === "patient"
                      ? "bg-gradient-to-br from-brand-600 to-teal-600"
                      : "bg-gradient-to-br from-teal-600 to-slate-800"
                  }`}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wide opacity-80">
                    {appMode === "patient" ? "Patient Mobile" : "Doctor Mobile"}
                  </p>
                  <p className="mt-0.5 text-lg font-bold">
                    {appMode === "patient" ? "Hi, Sarah 👋" : "Dr. Ayesha Khan"}
                  </p>
                  <p className="mt-1 text-[11px] opacity-90">
                    {appMode === "patient"
                      ? "Token A-14 • Next visit at 4:30 PM"
                      : "3 patients waiting in today's queue"}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <Link
                    to={appMode === "patient" ? "/doctors" : "/doctor"}
                    className="rounded-xl border border-slate-200 bg-white p-3 font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Calendar className="h-4 w-4 text-brand-600" />
                    <span className="mt-2 block">
                      {appMode === "patient" ? "Book Visit" : "Today's Queue"}
                    </span>
                  </Link>
                  <Link
                    to={appMode === "patient" ? "/patient" : "/live"}
                    className="rounded-xl border border-slate-200 bg-white p-3 font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <FileText className="h-4 w-4 text-teal-600" />
                    <span className="mt-2 block">
                      {appMode === "patient" ? "Lab Reports" : "Live Status"}
                    </span>
                  </Link>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
                  <p className="flex items-center gap-1.5 font-bold text-slate-900">
                    <Ticket className="h-3.5 w-3.5 text-brand-600" />
                    {appMode === "patient" ? "Active Queue Token" : "Next Patient"}
                  </p>
                  <p className="mt-1 text-slate-500">
                    {appMode === "patient"
                      ? "A-14 • Est. wait 15 min • CityCare"
                      : "A-13 • Arjun Patel • Video Consult"}
                  </p>
                </div>
              </div>

              {/* Bottom Tab Bar */}
              <div className="grid grid-cols-3 border-t border-slate-200 bg-white py-2.5 text-center text-[10px] font-semibold text-slate-500">
                <Link to="/mobile" className="text-brand-600">Home</Link>
                <Link to="/doctors">Book</Link>
                <Link to={appMode === "patient" ? "/patient" : "/doctor"}>Portal</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
