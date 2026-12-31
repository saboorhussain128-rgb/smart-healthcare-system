export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const APP_INFO = {
  name: "Smart Healthcare Management System",
  shortName: "SmartCare",
  currentPhase: "Phase 3 – Authentication & permissions",
};

export const ROADMAP_PHASES = [
  { id: 1, title: "Project setup", status: "done", summary: "Folders, Node.js, Express, MongoDB, env vars & GitHub Pages workflow" },
  { id: 2, title: "Website frontend", status: "done", summary: "Homepage, login/register, navigation, responsive dashboards" },
  { id: 3, title: "Authentication & permissions", status: "done", summary: "Patient, doctor & admin login, RBAC, password security" },
  { id: 4, title: "Patient management", status: "next", summary: "Registration, profiles, medical history & family profiles" },
  { id: 5, title: "Doctor management", status: "pending", summary: "Profiles, specializations, schedules & availability" },
  { id: 6, title: "Appointment management", status: "pending", summary: "Search doctors, booking, reschedule/cancel & queue tokens" },
  { id: 7, title: "Medical records", status: "pending", summary: "Digital prescriptions, lab reports & secure file management" },
  { id: 8, title: "Hospital administration", status: "pending", summary: "Registration, staff management, departments & dashboard" },
  { id: 9, title: "Advanced features", status: "pending", summary: "Video consultations, notifications, payments, AI & analytics" },
  { id: 10, title: "Testing & deployment", status: "pending", summary: "Security, functional & responsive testing, production deploy" },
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
