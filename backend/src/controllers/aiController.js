const DoctorProfile = require("../models/DoctorProfile");
const { getDBStatus } = require("../config/db");

const CLINICAL_DISCLAIMER =
  "AI-generated information is for educational and workflow support only. All clinical decisions and report interpretations must be reviewed by a qualified healthcare professional.";

const SPECIALTY_KEYWORDS = [
  { specialty: "Cardiology", words: ["heart", "blood pressure", "bp", "ecg", "cholesterol", "ldl", "palpitation"] },
  { specialty: "Neurology", words: ["migraine", "headache", "dizzy", "numb", "nerve", "memory"] },
  { specialty: "Pediatrics", words: ["child", "baby", "infant", "kid", "growth", "vaccine"] },
  { specialty: "Orthopedics", words: ["knee", "back", "joint", "bone", "shoulder", "sprain", "fracture"] },
  { specialty: "Dermatology", words: ["skin", "rash", "acne", "itch", "eczema", "hair"] },
  { specialty: "General Medicine", words: ["fever", "cold", "cough", "flu", "fatigue", "glucose", "sugar", "tsh"] },
];

function detectSpecialty(text) {
  const lower = String(text || "").toLowerCase();
  const match = SPECIALTY_KEYWORDS.find((s) => s.words.some((w) => lower.includes(w)));
  return match ? match.specialty : "General Medicine";
}

// POST /api/ai/summarize-report
function summarizeReport(req, res) {
  const text = String(req.body?.text || "").trim();
  if (!text || text.length < 10) {
    return res.status(400).json({
      success: false,
      message: "Please paste at least 10 characters of lab report or clinical text.",
    });
  }

  const findings = [];
  const lower = text.toLowerCase();

  const patterns = [
    { name: "Hemoglobin", regex: /hemoglobin[:\s]+([\d.]+)/i, unit: "g/dL", check: (v) => (v < 12 ? "Below typical adult range" : v > 17.5 ? "Above typical adult range" : "Within typical range") },
    { name: "Fasting Glucose", regex: /glucose[:\s]+([\d.]+)/i, unit: "mg/dL", check: (v) => (v > 125 ? "Elevated — discuss with doctor" : v >= 100 ? "Borderline elevated" : "Within typical range") },
    { name: "HbA1c", regex: /hba1c[:\s]+([\d.]+)/i, unit: "%", check: (v) => (v >= 6.5 ? "Elevated — clinical review advised" : v >= 5.7 ? "Borderline range" : "Within typical range") },
    { name: "LDL Cholesterol", regex: /ldl[:\s]+([\d.]+)/i, unit: "mg/dL", check: (v) => (v >= 130 ? "Above optimal range" : "Optimal / near optimal") },
    { name: "TSH", regex: /tsh[:\s]+([\d.]+)/i, unit: "mIU/L", check: (v) => (v > 4.5 || v < 0.4 ? "Outside typical reference range" : "Within typical range") },
  ];

  patterns.forEach((p) => {
    const m = text.match(p.regex);
    if (m) {
      const value = Number(m[1]);
      findings.push({
        marker: p.name,
        value: `${value} ${p.unit}`,
        note: p.check(value),
      });
    }
  });

  const bpMatch = text.match(/(\d{2,3})\s*\/\s*(\d{2,3})\s*(?:mmhg)?/i);
  if (bpMatch) {
    const sys = Number(bpMatch[1]);
    const dia = Number(bpMatch[2]);
    findings.push({
      marker: "Blood Pressure",
      value: `${sys}/${dia} mmHg`,
      note: sys >= 140 || dia >= 90 ? "Elevated — discuss with clinician" : sys >= 120 ? "Slightly elevated" : "Within normal range",
    });
  }

  const suggestedSpecialty = detectSpecialty(lower);
  const wordCount = text.split(/\s+/).length;

  return res.status(200).json({
    success: true,
    summary: {
      overview:
        findings.length > 0
          ? `Extracted ${findings.length} key marker(s) from your ${wordCount}-word report. Review the highlights below with a ${suggestedSpecialty} clinician.`
          : `Processed your ${wordCount}-word note. No standard numeric markers were auto-matched — share the full PDF with your ${suggestedSpecialty} clinician for review.`,
      findings,
      suggestedSpecialty,
      questionsForDoctor: [
        "Do any of these values require a repeat test or lifestyle change?",
        "How do these results compare with my previous reports?",
        "What target range should I aim for before my next follow-up?",
      ],
      disclaimer: CLINICAL_DISCLAIMER,
    },
  });
}

// POST /api/ai/recommend-appointments
function recommendAppointments(req, res) {
  const symptoms = String(req.body?.symptoms || "").trim();
  const preferVideo = Boolean(req.body?.preferVideo);
  if (!symptoms) {
    return res.status(400).json({
      success: false,
      message: "Please describe your reason for visit or symptoms.",
    });
  }

  const lower = symptoms.toLowerCase();
  const urgent = ["chest pain", "trouble breathing", "stroke", "faint", "severe"].some((w) =>
    lower.includes(w)
  );
  const specialty = detectSpecialty(lower);
  const needsInPerson = ["ecg", "fracture", "sprain", "blood", "rash", "swelling"].some((w) =>
    lower.includes(w)
  );

  return res.status(200).json({
    success: true,
    recommendation: {
      specialty,
      urgency: urgent ? "Urgent Care Recommended" : "Routine / Soon",
      recommendedMode: needsInPerson ? "In-Clinic" : preferVideo ? "Video" : "In-Clinic or Video",
      suggestedWindow: urgent ? "Today / Seek immediate care" : "Within the next 2–5 days",
      rationale: urgent
        ? "Keywords indicate symptoms that warrant prompt clinical evaluation."
        : `Based on your description, a ${specialty} consultation is the best starting point.`,
      prepTips: [
        "Bring your recent prescriptions and lab reports.",
        "Note when the symptoms started and anything that triggers them.",
      ],
      disclaimer: CLINICAL_DISCLAIMER,
    },
  });
}

// POST /api/ai/recommend-doctors
async function recommendDoctors(req, res, next) {
  try {
    const query = String(req.body?.query || "").trim();
    const targetSpecialty = detectSpecialty(query);

    if (getDBStatus() !== "connected") {
      return res.status(200).json({
        success: true,
        targetSpecialty,
        recommendations: [],
        source: "offline",
        disclaimer: CLINICAL_DISCLAIMER,
      });
    }

    const docs = await DoctorProfile.find()
      .populate("user", "fullName isActive")
      .sort({ rating: -1 })
      .limit(20);

    const scored = docs
      .filter((d) => d.user && d.user.isActive)
      .map((d) => {
        let score = 0;
        if (d.specialty?.toLowerCase() === targetSpecialty.toLowerCase()) score += 50;
        if (d.availabilityStatus === "Available") score += 20;
        score += (Number(d.rating) || 4.5) * 5;
        score += Math.min(10, Number(d.experienceYears) || 0);
        return {
          _id: d._id,
          name: d.user.fullName,
          specialty: d.specialty,
          hospitalName: d.hospitalName,
          availabilityStatus: d.availabilityStatus,
          rating: d.rating,
          consultationFee: d.consultationFee,
          matchScore: Math.min(99, Math.round(score)),
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 4);

    return res.status(200).json({
      success: true,
      targetSpecialty,
      recommendations: scored,
      source: "mongodb",
      disclaimer: CLINICAL_DISCLAIMER,
    });
  } catch (error) {
    return next(error);
  }
}

// POST /api/ai/admin-assist
function adminAssist(req, res) {
  const { taskType = "noshow_reminder", context = "" } = req.body || {};
  const templates = {
    noshow_reminder:
      `Subject: Missed Appointment Follow-Up\n\nHello${context ? ` ${context}` : ""}, we noticed you missed your scheduled SmartCare visit. You can easily reschedule to the next available slot from your Patient Portal or reply to our front desk.`,
    shift_brief:
      `Daily Shift Handoff Summary${context ? ` — ${context}` : ""}\n• Verify active doctor availability on the Queue Board.\n• Confirm pending lab reports are attached to patient records.\n• Escalate any overdue queue tokens (>25 min wait).`,
    capacity_summary:
      `Clinic Capacity Action Plan${context ? ` — ${context}` : ""}\n• Shift routine follow-ups to Video Consult slots during peak hours.\n• Balance walk-in tokens across available General Medicine doctors.\n• Notify patients automatically when clinic wait times exceed 20 minutes.`,
    patient_prep:
      `Pre-Visit Preparation Checklist${context ? ` (${context})` : ""}\n• Arrive 10 minutes before your token time.\n• Keep current medications and allergies updated in your Profile.\n• Upload recent PDF lab reports before your consultation.`,
  };

  return res.status(200).json({
    success: true,
    draft: templates[taskType] || templates.noshow_reminder,
    disclaimer: "Review and customize before sending to patients or staff.",
  });
}

// GET /api/ai/health-trends
function getHealthTrends(_req, res) {
  return res.status(200).json({
    success: true,
    trends: {
      labels: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      series: [
        { name: "Systolic BP (mmHg)", unit: "mmHg", target: "< 120", values: [128, 125, 124, 121, 119, 118], color: "bg-rose-500" },
        { name: "Resting Heart Rate", unit: "bpm", target: "60–100", values: [78, 76, 74, 72, 71, 70], color: "bg-brand-600" },
        { name: "Fasting Glucose", unit: "mg/dL", target: "70–99", values: [104, 102, 99, 97, 95, 93], color: "bg-amber-500" },
        { name: "Body Weight", unit: "kg", target: "Steady", values: [63, 62.4, 61.8, 61.2, 60.6, 60.1], color: "bg-teal-600" },
      ],
      disclaimer: CLINICAL_DISCLAIMER,
    },
  });
}

module.exports = {
  summarizeReport,
  recommendAppointments,
  recommendDoctors,
  adminAssist,
  getHealthTrends,
};
