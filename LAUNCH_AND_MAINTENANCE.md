# Launch & Maintenance Playbook (Phase 20)

## 1. Clinic Pilot Rollout (Weeks 1–2)
1. Select 1 pilot clinic or department (5–10 doctors, 1–2 front-desk coordinators).
2. Seed the initial Admin account (`npm run seed:admin`), register the hospital, departments, and staff.
3. Verify live HTTPS connectivity between GitHub Pages/Nginx frontend and Render/Docker API + MongoDB Atlas.
4. Collect daily pilot feedback via `/feedback`.

## 2. Hospital Staff Training Curriculum
- **Doctors (30 min):** Profile setup, weekly schedule, availability toggle, live queue board, issuing encrypted digital prescriptions, reviewing AI summaries.
- **Front Desk / Nurses (30 min):** Patient check-in, token tracking, rescheduling/cancelling visits, live support chat (`/live`).
- **Administrators (45 min):** Enabling TOTP 2FA (`/security`), reviewing audit & record access logs, managing staff/departments, exporting analytics CSVs (`/analytics`).

## 3. Patient Onboarding Script
1. Visit SmartCare → tap **Add to Home Screen** on mobile (`/mobile`) to install the PWA.
2. Register an account, complete **My Profile** (blood group, allergies, emergency contact), and link family members.
3. Search specialists (`/doctors`), book a slot, save your queue token, and upload previous PDF lab reports.

## 4. Bug Triage & Feature Improvement SLA
- **Critical (auth outage / security / data loss):** Immediate fix & rollback within 1 hour.
- **High (booking / queue / record upload bug):** Fix within 24 hours.
- **Medium / Low (UI polish / new feature request):** Batch into bi-weekly release cycles.

## 5. Regular Security & Maintenance Schedule
- **Daily:** Automated backup verification workflow (`03:00 UTC`) + `/api/health` uptime probe.
- **Weekly:** Review `/feedback` submissions and audit logs for failed login spikes.
- **Monthly:** Run `npm audit` in `frontend/` and `backend/`, update dependencies carefully, rotate secrets if personnel change.
- **Quarterly:** Execute MongoDB backup restoration drill and access-permission review.
