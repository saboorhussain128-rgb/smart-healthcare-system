import fs from "node:fs";
import path from "node:path";

const requiredFiles = [
  "index.html",
  "public/manifest.webmanifest",
  "public/sw.js",
  "public/icon.svg",
  "src/App.jsx",
  "src/pages/HomePage.jsx",
  "src/pages/FindDoctorsPage.jsx",
  "src/pages/LoginPage.jsx",
  "src/pages/RegisterPage.jsx",
  "src/pages/ForgotPasswordPage.jsx",
  "src/pages/SecurityCenterPage.jsx",
  "src/pages/IntegrationsPage.jsx",
  "src/pages/AiHealthcarePage.jsx",
  "src/pages/LiveCenterPage.jsx",
  "src/pages/MobileAppPage.jsx",
  "src/pages/AnalyticsPage.jsx",
  "src/pages/PatientDashboard.jsx",
  "src/pages/DoctorDashboard.jsx",
  "src/pages/AdminDashboard.jsx",
];

let missing = 0;
for (const file of requiredFiles) {
  const fullPath = path.resolve(process.cwd(), file);
  if (!fs.existsSync(fullPath)) {
    console.error(`[SmokeTest] MISSING: ${file}`);
    missing += 1;
  }
}

const distIndex = path.resolve(process.cwd(), "dist/index.html");
if (fs.existsSync(distIndex)) {
  const html = fs.readFileSync(distIndex, "utf8");
  if (!html.includes("Smart Healthcare Management System")) {
    console.error("[SmokeTest] dist/index.html missing expected title!");
    process.exit(1);
  }
  console.log("[SmokeTest] dist/index.html verified.");
}

if (missing > 0) {
  console.error(`[SmokeTest] FAIL — ${missing} required file(s) missing.`);
  process.exit(1);
}

console.log(`[SmokeTest] PASS — all ${requiredFiles.length} frontend files verified.`);
