# Production Deployment & Testing Guide

## 1. Automated CI Checks
Every push and pull request to `main` automatically runs:
- **Backend Tests** (`npm test` inside `backend/` using Node's built-in test runner)
- **Frontend Production Build** (`npm run build` inside `frontend/`)
- **GitHub Pages Deploy** (`.github/workflows/deploy-frontend.yml`)

Run tests locally anytime:
```powershell
cd backend
npm test
```

## 2. Production Deployment Architecture

| Layer | Host | URL / Config |
| --- | --- | --- |
| **Frontend** | GitHub Pages | `https://saboorhussain128-rgb.github.io/smart-healthcare-system/` |
| **Backend API** | Render (via `render.yaml`) or Railway/Docker | `https://your-api.onrender.com/api` |
| **Database** | MongoDB Atlas (M0 Free Tier or higher) | Set `MONGO_URI` in backend host env vars |

### Steps to Go Live Full-Stack
1. **MongoDB Atlas:** Create a cluster, add a database user, allow network access (`0.0.0.0/0` for Render or specific egress IPs), copy the `mongodb+srv://...` connection string.
2. **Deploy Backend on Render:**
   - Sign in at https://render.com → **New → Blueprint** → select `smart-healthcare-system`.
   - Render detects `render.yaml` automatically.
   - Paste your `MONGO_URI` when prompted. `JWT_SECRET` is auto-generated securely.
   - Note your live backend URL (e.g. `https://smart-healthcare-api.onrender.com`).
3. **Seed Initial Admin:** Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in your local `.env` pointing to the Atlas URI and run `npm run seed:admin` inside `backend/`.
4. **Point GitHub Pages Frontend to Live Backend:**
   - In GitHub repo **Settings → Secrets and variables → Actions → Variables**, add `VITE_API_URL` = `https://your-api.onrender.com/api`.
   - Update `.github/workflows/deploy-frontend.yml` build step with `env: VITE_API_URL: ${{ vars.VITE_API_URL }}`.

## 3. Security Testing Checklist
- [x] Passwords salted & hashed with `bcryptjs` (cost 12) and hidden from JSON responses
- [x] Self-registration restricted to `patient` / `doctor` (`admin` blocked)
- [x] JWT Bearer authentication + role-based `403` enforcement on all protected routes
- [x] Helmet security headers & `x-powered-by` disabled
- [x] Rate limiting (`200 req / 15 min` global API, `25 req / 15 min` on `/api/auth`)
- [x] NoSQL operator injection & prototype-pollution key sanitization
- [x] Strict CORS origin allowlist (`CLIENT_URL`)
- [x] Upload allowlist (PDF/JPG/PNG/WebP), 5 MB limit, UUID filenames, authenticated downloads with path-traversal protection
- [ ] Run `npm audit` and review dependencies before handling real patient data
- [ ] Replace Sandbox Payments with Stripe/Razorpay webhooks & TLS-only hosting

> **Compliance note:** For real clinical production deployments, add HIPAA/local healthcare compliance controls, encrypted cloud object storage (S3/GCS instead of local disk), audit logging, email verification, and MFA.

## 4. Functional Testing Checklist
- [ ] Homepage search filters doctors cleanly
- [ ] Patient registers, logs in, edits profile, adds medical history & family member
- [ ] Doctor registers, logs in, toggles availability, saves weekly schedule
- [ ] Patient searches doctor, books slot (gets queue token), reschedules, cancels
- [ ] Doctor updates queue token status (`Waiting` → `In Consult` → `Completed`)
- [ ] Doctor issues digital prescription; patient views it and downloads attached file
- [ ] Patient uploads PDF/image lab report and deletes it cleanly
- [ ] Admin logs in, registers hospital, adds department & staff, checks KPI overview
- [ ] Health Hub creates video room, marks notifications read, records sandbox payment, flags urgent AI triage message

## 5. Responsive Testing Matrix
Test key pages (`/`, `/doctors`, `/hub`, `/login`, `/register`, `/patient`, `/doctor`, `/admin`) at:
- **Mobile (`360px × 800px`):** hamburger menu, slide-over dashboard drawer, horizontal table scroll
- **Tablet (`768px × 1024px`):** 2-column grids, readable forms & modals
- **Desktop (`1280px × 800px`):** sticky sidebar, full KPI rows, balanced whitespace
- **Wide (`1440px+`):** centered `max-w-7xl` containers with zero awkward stretching
