import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  Bot,
  CalendarClock,
  ClipboardList,
  FileSearch,
  ShieldAlert,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import PublicLayout from "../layouts/PublicLayout";
import {
  getAiHealthTrends,
  getDoctorRecommendations,
  getSmartAppointmentAdvice,
  runAdminAssistant,
  summarizeMedicalReport,
} from "../services/api";

const TABS = [
  { id: "report", label: "Report Summarizer", icon: FileSearch },
  { id: "appointment", label: "Smart Appointments", icon: CalendarClock },
  { id: "doctor", label: "Doctor Matcher", icon: Stethoscope },
  { id: "admin", label: "Admin Assistant", icon: ClipboardList },
  { id: "trends", label: "Health Trends", icon: Activity },
];

const FALLBACK_TRENDS = {
  labels: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  series: [
    { name: "Systolic BP (mmHg)", unit: "mmHg", target: "< 120", values: [128, 125, 124, 121, 119, 118], color: "bg-rose-500" },
    { name: "Resting Heart Rate", unit: "bpm", target: "60–100", values: [78, 76, 74, 72, 71, 70], color: "bg-brand-600" },
    { name: "Fasting Glucose", unit: "mg/dL", target: "70–99", values: [104, 102, 99, 97, 95, 93], color: "bg-amber-500" },
    { name: "Body Weight", unit: "kg", target: "Steady", values: [63, 62.4, 61.8, 61.2, 60.6, 60.1], color: "bg-teal-600" },
  ],
};

function localSummarize(text) {
  const findings = [];
  const rules = [
    { name: "Hemoglobin", regex: /hemoglobin[:\s]+([\d.]+)/i, unit: "g/dL" },
    { name: "Fasting Glucose", regex: /glucose[:\s]+([\d.]+)/i, unit: "mg/dL" },
    { name: "HbA1c", regex: /hba1c[:\s]+([\d.]+)/i, unit: "%" },
    { name: "LDL Cholesterol", regex: /ldl[:\s]+([\d.]+)/i, unit: "mg/dL" },
    { name: "TSH", regex: /tsh[:\s]+([\d.]+)/i, unit: "mIU/L" },
  ];
  rules.forEach((r) => {
    const m = text.match(r.regex);
    if (m) findings.push({ marker: r.name, value: `${m[1]} ${r.unit}`, note: "Review with your clinician" });
  });
  const bp = text.match(/(\d{2,3})\s*\/\s*(\d{2,3})/);
  if (bp) findings.push({ marker: "Blood Pressure", value: `${bp[1]}/${bp[2]} mmHg`, note: "Compare against target range" });

  return {
    overview: `Extracted ${findings.length} biomarker(s) from your report preview. Please confirm all findings with a qualified physician.`,
    findings,
    suggestedSpecialty: text.toLowerCase().includes("ldl") || bp ? "Cardiology" : "General Medicine",
    questionsForDoctor: [
      "Do any of these values require a repeat test or lifestyle change?",
      "How do these results compare with my previous reports?",
    ],
  };
}

export default function AiHealthcarePage() {
  const [activeTab, setActiveTab] = useState("report");

  // Report Summarizer
  const [reportText, setReportText] = useState(
    "Hemoglobin: 13.4 g/dL, Glucose: 112 mg/dL, LDL: 145 mg/dL, Blood Pressure 132/84 mmHg"
  );
  const [summary, setSummary] = useState(null);

  // Smart Appointments
  const [symptoms, setSymptoms] = useState("");
  const [preferVideo, setPreferVideo] = useState(false);
  const [aptAdvice, setAptAdvice] = useState(null);

  // Doctor Matcher
  const [docQuery, setDocQuery] = useState("");
  const [docMatches, setDocMatches] = useState(null);

  // Admin Assistant
  const [taskType, setTaskType] = useState("noshow_reminder");
  const [taskContext, setTaskContext] = useState("");
  const [adminDraft, setAdminDraft] = useState("");

  // Health Trends
  const [trends, setTrends] = useState(FALLBACK_TRENDS);

  useEffect(() => {
    getAiHealthTrends()
      .then((res) => {
        if (res.trends) setTrends(res.trends);
      })
      .catch(() => {});
  }, []);

  const handleSummarize = async (e) => {
    e.preventDefault();
    try {
      const res = await summarizeMedicalReport(reportText);
      setSummary(res.summary);
    } catch {
      setSummary(localSummarize(reportText));
    }
  };

  const handleAptAdvice = async (e) => {
    e.preventDefault();
    try {
      const res = await getSmartAppointmentAdvice({ symptoms, preferVideo });
      setAptAdvice(res.recommendation);
    } catch {
      const lower = symptoms.toLowerCase();
      const spec = lower.includes("heart") || lower.includes("bp") ? "Cardiology" : lower.includes("skin") ? "Dermatology" : "General Medicine";
      setAptAdvice({
        specialty: spec,
        urgency: lower.includes("chest pain") ? "Urgent Care Recommended" : "Routine / Soon",
        recommendedMode: preferVideo ? "Video" : "In-Clinic or Video",
        suggestedWindow: "Within the next 2–5 days",
        rationale: `Based on your input, a ${spec} consultation is recommended.`,
      });
    }
  };

  const handleMatchDoctors = async (e) => {
    e.preventDefault();
    try {
      const res = await getDoctorRecommendations(docQuery);
      setDocMatches(res);
    } catch {
      setDocMatches({
        targetSpecialty: docQuery.toLowerCase().includes("heart") ? "Cardiology" : "General Medicine",
        recommendations: [],
        source: "offline",
      });
    }
  };

  const handleAdminAssist = async (e) => {
    e.preventDefault();
    try {
      const res = await runAdminAssistant({ taskType, context: taskContext });
      setAdminDraft(res.draft);
    } catch {
      setAdminDraft(
        `Draft (${taskType.replace("_", " ")})${taskContext ? ` — ${taskContext}` : ""}: Please follow up via the SmartCare portal and confirm your next available slot or action item.`
      );
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div>
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600">
            <Sparkles className="h-4 w-4" />
            Phase 13 — AI-Powered Healthcare
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            Intelligent Care Tools
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Report summarization, smart scheduling, doctor matching, admin drafts, and vital trends.
          </p>
        </div>

        {/* Clinical Review Safety Banner */}
        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>
            <strong>Clinical Safety Notice:</strong> AI outputs are for informational and workflow assistance only and <strong>must be reviewed by qualified healthcare professionals</strong> where clinically relevant.
          </p>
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

        {activeTab === "report" && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <form onSubmit={handleSummarize} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-6">
              <h2 className="text-lg font-bold text-slate-900">Medical Report Summarizer</h2>
              <p className="mt-1 text-xs text-slate-500">
                Paste lab values (e.g. Hemoglobin, Glucose, HbA1c, LDL, TSH, Blood Pressure).
              </p>
              <textarea
                rows={6}
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                className="mt-4 w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-brand-500 focus:outline-none"
              />
              <button
                type="submit"
                className="mt-4 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Summarize Report
              </button>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-6">
              <h2 className="text-lg font-bold text-slate-900">Structured Summary</h2>
              {!summary ? (
                <p className="mt-6 text-sm text-slate-400">Click <strong>Summarize Report</strong> to extract markers.</p>
              ) : (
                <div className="mt-4 space-y-4 text-xs">
                  <p className="text-slate-700">{summary.overview}</p>
                  {summary.findings?.length > 0 && (
                    <div className="space-y-2">
                      {summary.findings.map((f) => (
                        <div key={f.marker} className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                          <div>
                            <p className="font-bold text-slate-900">{f.marker}</p>
                            <p className="text-slate-500">{f.note}</p>
                          </div>
                          <span className="font-bold text-brand-700">{f.value}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="rounded-xl bg-brand-50 p-3 text-brand-900">
                    Suggested department: <strong>{summary.suggestedSpecialty}</strong>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "appointment" && (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <form onSubmit={handleAptAdvice} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-slate-900">Smart Appointment Advisor</h2>
              <textarea
                rows={4}
                required
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="Describe symptoms or visit goal (e.g. recurring headache for 3 days)..."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-brand-500 focus:outline-none"
              />
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={preferVideo}
                  onChange={(e) => setPreferVideo(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600"
                />
                Prefer video consultation if appropriate
              </label>
              <button type="submit" className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
                Get Recommendation
              </button>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Recommendation</h2>
              {!aptAdvice ? (
                <p className="mt-6 text-sm text-slate-400">Describe your visit to receive booking guidance.</p>
              ) : (
                <div className="mt-4 space-y-3 text-xs">
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-slate-500">Recommended Specialty</p>
                    <p className="text-base font-bold text-brand-700">{aptAdvice.specialty}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-slate-500">Urgency</p>
                      <p className="font-bold text-slate-900">{aptAdvice.urgency}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-slate-500">Mode</p>
                      <p className="font-bold text-slate-900">{aptAdvice.recommendedMode}</p>
                    </div>
                  </div>
                  <p className="text-slate-600">{aptAdvice.rationale}</p>
                  <Link to="/doctors" className="inline-flex font-semibold text-brand-600 hover:underline">
                    Browse {aptAdvice.specialty} Doctors →
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "doctor" && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">AI Doctor Search Recommendations</h2>
            <form onSubmit={handleMatchDoctors} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                required
                value={docQuery}
                onChange={(e) => setDocQuery(e.target.value)}
                placeholder="e.g. heart checkup, child fever, skin allergy..."
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
              />
              <button type="submit" className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
                Match Doctors
              </button>
            </form>

            {docMatches && (
              <div className="mt-5 space-y-3">
                <p className="text-xs font-semibold text-slate-600">
                  Best matching department:{" "}
                  <span className="text-brand-700">{docMatches.targetSpecialty}</span>
                </p>
                {docMatches.recommendations?.length > 0 ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {docMatches.recommendations.map((d) => (
                      <div key={d._id} className="rounded-xl border border-slate-200 p-4 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{d.name}</span>
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">
                            {d.matchScore}% match
                          </span>
                        </div>
                        <p className="mt-1 text-slate-500">{d.specialty} • {d.hospitalName}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <Link
                    to="/doctors"
                    className="inline-flex rounded-xl bg-brand-50 px-4 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                  >
                    Open Find Doctors to view {docMatches.targetSpecialty} specialists →
                  </Link>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "admin" && (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <form onSubmit={handleAdminAssist} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Bot className="h-5 w-5 text-brand-600" />
                Automated Admin Assistant
              </h2>
              <select
                value={taskType}
                onChange={(e) => setTaskType(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="noshow_reminder">Missed Appointment Follow-up</option>
                <option value="shift_brief">Daily Shift Handoff Brief</option>
                <option value="capacity_summary">Clinic Capacity Action Plan</option>
                <option value="patient_prep">Pre-Visit Patient Checklist</option>
              </select>
              <input
                type="text"
                value={taskContext}
                onChange={(e) => setTaskContext(e.target.value)}
                placeholder="Optional name / department / shift context"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button type="submit" className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
                Generate Draft
              </button>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Generated Draft</h2>
              {adminDraft ? (
                <pre className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-sans text-xs leading-relaxed text-slate-700">
                  {adminDraft}
                </pre>
              ) : (
                <p className="mt-6 text-sm text-slate-400">Choose a template and click <strong>Generate Draft</strong>.</p>
              )}
            </div>
          </div>
        )}

        {activeTab === "trends" && (
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {trends.series.map((s) => {
              const maxVal = Math.max(...s.values, 1);
              return (
                <div key={s.name} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">{s.name}</h2>
                      <p className="text-xs text-slate-500">Target: {s.target}</p>
                    </div>
                    <span className="text-lg font-bold text-slate-900">
                      {s.values[s.values.length - 1]} {s.unit}
                    </span>
                  </div>
                  <div className="mt-5 flex h-32 items-end gap-3">
                    {s.values.map((val, idx) => {
                      const heightPct = Math.max(18, Math.round((val / maxVal) * 100));
                      return (
                        <div key={trends.labels[idx]} className="flex flex-1 flex-col items-center gap-1.5">
                          <span className="text-[10px] font-semibold text-slate-600">{val}</span>
                          <div className="flex h-24 w-full items-end rounded-lg bg-slate-100 p-1">
                            <div
                              className={`w-full rounded-md ${s.color}`}
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-slate-400">{trends.labels[idx]}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
