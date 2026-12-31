import { useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  MessageSquarePlus,
  Rocket,
  ShieldCheck,
  Star,
} from "lucide-react";
import PublicLayout from "../layouts/PublicLayout";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";

const LOCAL_FEEDBACK_KEY = "smartcare_feedback_v1";

const TRAINING_ITEMS = [
  "Doctors trained on availability toggle, live queue tokens & digital prescriptions",
  "Front desk trained on patient registration, rescheduling & cancellations",
  "Lab team trained on PDF/image uploads & secure file management",
  "Admins trained on 2FA setup, audit logs, hospital setup & CSV exports",
  "Emergency escalation numbers verified with clinic leadership",
];

export default function FeedbackLaunchPage() {
  const { user, authMode } = useAuth();
  const [category, setCategory] = useState("Pilot Feedback");
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [page, setPage] = useState("/");
  const [submittedMsg, setSubmittedMsg] = useState("");
  const [error, setError] = useState("");
  const [checked, setChecked] = useState({});

  const toggleTraining = (idx) => {
    setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmittedMsg("");
    if (!message.trim()) {
      setError("Please enter your feedback before submitting.");
      return;
    }

    const payload = {
      name: user?.fullName || "Pilot User",
      email: user?.email || "",
      category,
      rating,
      page,
      message: message.trim(),
    };

    if (authMode === "api") {
      try {
        const res = await apiRequest("/feedback", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSubmittedMsg(res.message);
        setMessage("");
        return;
      } catch (err) {
        if (!err.isNetworkError) {
          setError(err.message);
          return;
        }
      }
    }

    // Save locally on static GitHub Pages
    try {
      const existing = JSON.parse(localStorage.getItem(LOCAL_FEEDBACK_KEY) || "[]");
      existing.unshift({ ...payload, id: Date.now(), createdAt: new Date().toISOString() });
      localStorage.setItem(LOCAL_FEEDBACK_KEY, JSON.stringify(existing));
      setSubmittedMsg("Thank you! Feedback saved locally in this browser (connect backend to sync with Admin).");
      setMessage("");
    } catch {
      setError("Could not save feedback.");
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div>
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
            <Rocket className="h-4 w-4" />
            Phase 20 — Launch & Maintenance (All 20 Phases Complete!)
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            Clinic Launch Kit & Feedback
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Share pilot feedback, report bugs, track clinic staff training, and guide patient onboarding.
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Feedback Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7"
          >
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <MessageSquarePlus className="h-5 w-5 text-brand-600" />
              Submit Feedback / Bug Report
            </h2>

            <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option>Pilot Feedback</option>
                  <option>Bug Report</option>
                  <option>Feature Request</option>
                  <option>UI/UX</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Page / Module</label>
                <input
                  type="text"
                  value={page}
                  onChange={(e) => setPage(e.target.value)}
                  placeholder="/patient, /doctor, /doctors..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700">Rating</label>
              <div className="mt-1.5 flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="rounded-lg p-1 hover:bg-amber-50"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`h-6 w-6 ${
                        star <= rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700">Message</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share what works well, any bugs spotted, or feature ideas..."
                className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>

            {error && (
              <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </p>
            )}
            {submittedMsg && (
              <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {submittedMsg}
              </p>
            )}

            <button
              type="submit"
              className="mt-4 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Submit Feedback
            </button>
          </form>

          {/* Right Column: Training & Maintenance */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <ClipboardCheck className="h-4 w-4 text-teal-600" />
                Clinic Staff Training Checklist
              </h2>
              <div className="mt-4 space-y-2.5">
                {TRAINING_ITEMS.map((item, idx) => (
                  <label
                    key={item}
                    className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(checked[idx])}
                      onChange={() => toggleTraining(idx)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600"
                    />
                    <span className={checked[idx] ? "line-through opacity-60" : ""}>
                      {item}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Ongoing Maintenance Cadence
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-slate-600">
                <li><strong>Daily:</strong> Automated backup verification & health checks</li>
                <li><strong>Weekly:</strong> Review pilot feedback & triage bug reports</li>
                <li><strong>Monthly:</strong> Run <code>npm audit</code> & patch security updates</li>
                <li><strong>Quarterly:</strong> MongoDB restore drill & staff refresher</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
