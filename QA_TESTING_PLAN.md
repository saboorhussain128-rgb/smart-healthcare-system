# QA, Testing & User Acceptance Plan (Phase 18)

## Automated Test Commands
```powershell
# Backend unit, API, security, and integration tests
cd backend
npm test

# Backup & restoration checksum integrity verification
npm run verify:backup

# Frontend build + smoke test
cd ..\frontend
npm run build
npm run test:smoke
```

## User Acceptance Testing (UAT) Matrix

| Flow | Steps | Expected Result | Status |
| --- | --- | --- | --- |
| **Patient Onboarding** | Register new patient → login → update profile, allergy & family member | Persists cleanly with unique `PT-` ID | Ready |
| **Doctor Setup** | Register new doctor → set specialization, availability & weekly hours | Appears in `/doctors` directory | Ready |
| **Appointment Lifecycle** | Search doctor → book slot → verify queue token → reschedule → cancel | Double-booking blocked; live token updates | Ready |
| **Medical Records** | Doctor issues prescription → patient uploads PDF lab report → download → delete | Encrypted description; secure authenticated download | Ready |
| **Hospital Admin** | Admin registers hospital → adds department & staff → checks KPIs | Updates bed occupancy & overview stats | Ready |
| **Advanced Security** | Enable TOTP 2FA → login with 6-digit code → revoke session → inspect audit logs | Unauthorized roles return `403`; actions logged | Ready |
| **Integrations** | Create pharmacy/lab/ambulance/insurance/payment sandbox order → export FHIR R4 | Valid `orderCode` and FHIR `Bundle` JSON | Ready |
| **AI Tools** | Summarize sample lab note → request doctor match → check urgent warning | Displays biomarkers & clinical review notice | Ready |
| **Real-Time SSE** | Open `/live` → update queue token or availability → send support message | Updates stream immediately without refresh | Ready |
| **Mobile PWA** | Open `/mobile` on phone → Add to Home Screen → test emergency dial links | Installs standalone; dials `108/112/911` | Ready |

## Backup Restoration Drill Procedure
1. Run `npm run verify:backup` locally and in CI to verify snapshot checksum logic.
2. In production MongoDB Atlas, enable daily automated snapshots (M2+) or schedule `mongodump --uri="$MONGO_URI" --archive=backup.gz --gzip`.
3. Quarterly, restore into an isolated staging database (`mongorestore --gzip --archive=backup.gz`) and verify record counts match production totals before sign-off.
