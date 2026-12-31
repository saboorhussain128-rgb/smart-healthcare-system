export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const APP_INFO = {
  name: "Smart Healthcare Management System",
  shortName: "SmartCare",
  currentPhase: "Phase 12 – Healthcare integrations",
};

export const ROADMAP_PHASES = [
  { id: 1, title: "Project setup", status: "done", summary: "Folders, Node.js, Express, MongoDB, env vars & GitHub Pages workflow" },
  { id: 2, title: "Website frontend", status: "done", summary: "Homepage, login/register, navigation, responsive dashboards" },
  { id: 3, title: "Authentication & permissions", status: "done", summary: "Patient, doctor & admin login, RBAC, password security" },
  { id: 4, title: "Patient management", status: "done", summary: "Registration, profiles, medical history & family profiles" },
  { id: 5, title: "Doctor management", status: "done", summary: "Profiles, specializations, schedules & availability" },
  { id: 6, title: "Appointment management", status: "done", summary: "Search doctors, booking, reschedule/cancel & queue tokens" },
  { id: 7, title: "Medical records", status: "done", summary: "Digital prescriptions, lab reports & secure file management" },
  { id: 8, title: "Hospital administration", status: "done", summary: "Registration, staff management, departments & dashboard" },
  { id: 9, title: "Advanced features", status: "done", summary: "Video consultations, notifications, payments, AI & analytics" },
  { id: 10, title: "Testing & deployment", status: "done", summary: "Security, functional & responsive testing, production deploy" },
  { id: 11, title: "Advanced security", status: "done", summary: "2FA (TOTP), password reset, AES-256-GCM encryption, audit logs & sessions" },
  { id: 12, title: "Healthcare integrations", status: "done", summary: "Pharmacy, lab, ambulance, insurance, payment gateway & hospital APIs" },
  { id: 13, title: "AI-powered healthcare", status: "next", summary: "Report summarization, smart recommendations & health trends" },
  { id: 14, title: "Real-time functionality", status: "pending", summary: "Live appointments, queue status, instant alerts & support chat" },
  { id: 15, title: "Mobile application", status: "pending", summary: "Patient & doctor mobile apps, push alerts & emergency access" },
  { id: 16, title: "Performance optimization", status: "pending", summary: "Indexing, caching, pagination, lazy loading & load testing" },
  { id: 17, title: "Advanced analytics", status: "pending", summary: "Hospital KPIs, trends, revenue, departments & cancellations" },
  { id: 18, title: "Automated testing & QA", status: "pending", summary: "Unit, API, integration, frontend, security & restore testing" },
  { id: 19, title: "Production infrastructure", status: "pending", summary: "HTTPS domain, cloud DB, backups, monitoring & DR plan" },
  { id: 20, title: "Launch & maintenance", status: "pending", summary: "Clinic pilot, training, onboarding, feedback & security updates" },
];

export const TECH_STACK = [
  {
    layer: "Frontend",
    items: ["HTML5", "CSS3", "JavaScript (ES6+)", "React.js + Vite", "Tailwind CSS"],
  },
  {
    layer: "Backend",
    items: ["Node.js", "Express.js", "REST APIs", "Helmet & CORS", "dotenv"],
  },
  {
    layer: "Database",
    items: ["MongoDB", "Mongoose ODM", "MongoDB Atlas ready"],
  },
];
