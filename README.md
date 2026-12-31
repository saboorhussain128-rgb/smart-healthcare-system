# Smart Healthcare Management System

A full-stack healthcare platform built phase by phase with separate `frontend/` and `backend/` applications.

## Tech Stack

- **Frontend:** HTML5, CSS3, JavaScript (ES6+), React.js (Vite), Tailwind CSS, React Router (`HashRouter`)
- **Backend:** Node.js, Express.js, REST APIs, Helmet, CORS, Morgan, dotenv
- **Database:** MongoDB, Mongoose ODM (MongoDB Atlas ready)
- **Hosting (for now):** GitHub Pages (frontend static build via GitHub Actions)

## Folder Structure

```text
Smart healthcare management system/
├── .github/workflows/
│   └── deploy-frontend.yml      # Auto-deploys frontend/dist to GitHub Pages
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js            # Mongoose connection + health status
│   │   │   └── env.js           # Environment variable loader
│   │   ├── controllers/         # Route controllers (Phase 3+)
│   │   ├── middleware/
│   │   │   └── errorHandler.js  # 404 + centralized error handler
│   │   ├── models/              # Mongoose models (Phase 3+)
│   │   ├── routes/
│   │   │   ├── healthRoutes.js  # GET /api/health
│   │   │   └── index.js         # API router
│   │   ├── app.js               # Express app configuration
│   │   └── server.js            # Server entry point
│   ├── uploads/                 # Local uploads (ignored by git)
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/          # Shared UI components (Phase 2+)
│   │   ├── config/
│   │   │   └── constants.js     # App config & roadmap data
│   │   ├── context/             # React context providers (Phase 3+)
│   │   ├── layouts/             # Page & dashboard layouts (Phase 2+)
│   │   ├── pages/               # Route pages (Phase 2+)
│   │   ├── services/
│   │   │   └── api.js           # API fetch wrapper + health check
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Quick Start (Local Development)

### 1. Backend
```bash
cd backend
cp .env.example .env      # On Windows PowerShell: Copy-Item .env.example .env
# Edit backend/.env and add your MongoDB Atlas URI (or local MongoDB URI)
npm install
npm run dev
```
Health check: `http://localhost:5000/api/health`

### 2. Frontend
```bash
cd frontend
cp .env.example .env      # On Windows PowerShell: Copy-Item .env.example .env
npm install
npm run dev
```
App URL: `http://localhost:5173`

> Note: GitHub Pages hosts the static **frontend** only. When viewing the deployed GitHub Pages site before the backend is hosted (Phase 10), the health card will display *Offline (static preview)*.

## GitHub Pages Setup
1. Push this repository to GitHub (`main` branch).
2. In your GitHub repo, open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. The workflow `.github/workflows/deploy-frontend.yml` will build `frontend/` and publish it automatically.

## Development Roadmap

- [x] **Phase 1 – Project setup** (folders, Node.js, Express, MongoDB, env vars, GitHub Pages workflow)
- [x] **Phase 2 – Website frontend** (homepage, login/register, navigation, responsive dashboards)
- [x] **Phase 3 – Authentication and permissions** (patient/doctor/admin login, RBAC, password security)
- [x] **Phase 4 – Patient management** (registration, profiles, medical history, family profiles)
- [x] **Phase 5 – Doctor management** (profiles, specializations, schedules, availability)
- [x] **Phase 6 – Appointment management** (search doctors, book/reschedule/cancel, status, queue tokens)
- [x] **Phase 7 – Medical records** (digital prescriptions, lab reports, medical history, secure files)
- [x] **Phase 8 – Hospital administration** (hospital registration, staff, departments, dashboard)
- [x] **Phase 9 – Advanced features** (video consultations, notifications, payments, AI assistant, analytics)
- [x] **Phase 10 – Testing and deployment** (security, functional & responsive testing, production deploy)
- [x] **Phase 11 – Advanced security** (TOTP 2FA, secure password reset, AES-256-GCM encryption, audit & record access logs, session management, security monitoring)
- [x] **Phase 12 – Advanced healthcare integrations** (pharmacy, lab, ambulance, insurance, payment gateway, HL7 FHIR R4)
- [x] **Phase 13 – AI-powered healthcare features** (report summarizer, smart booking, doctor matcher, admin drafts, health trends)
- [x] **Phase 14 – Real-time functionality** (SSE live stream for appointments, queue, doctor availability & support chat)
- [x] **Phase 15 – Mobile application** (installable PWA, Patient & Doctor mobile views, push alerts, emergency dialer)
- [x] **Phase 16 – Performance optimization** (compound DB indexes, TTL cache, pagination, lazy loading, image compression, load test)
- [x] **Phase 17 – Advanced analytics** (executive hospital reports, doctor stats, patient trends, revenue, cancellations, CSV export)
- [x] **Phase 18 – Automated testing and quality assurance** (unit, API, security, integration, frontend smoke, UAT & backup verification)
- [x] **Phase 19 – Production infrastructure** (Docker Compose, Nginx, metrics endpoint, JSON logger, daily backup schedule & DR plan)
- [x] **Phase 20 – Launch and maintenance** (in-app feedback collector, clinic pilot kit, staff training, onboarding & maintenance playbook)

See [LAUNCH_AND_MAINTENANCE.md](./LAUNCH_AND_MAINTENANCE.md), [PRODUCTION_INFRASTRUCTURE.md](./PRODUCTION_INFRASTRUCTURE.md), and [QA_TESTING_PLAN.md](./QA_TESTING_PLAN.md) for operational guides.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the full-stack production deployment guide, CI checks, and security/QA checklists.
