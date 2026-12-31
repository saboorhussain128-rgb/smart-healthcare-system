# Production Infrastructure & Disaster Recovery Plan (Phase 19)

## 1. Hosting & Architecture
- **Frontend:** GitHub Pages (current) or Nginx container (`frontend/Dockerfile`) behind Cloudflare/Let's Encrypt HTTPS.
- **Backend API:** Render (`render.yaml`) or Docker (`backend/Dockerfile` / `docker-compose.yml`).
- **Database:** MongoDB Atlas (M2+ recommended for continuous backups & point-in-time recovery).
- **File Storage (production upgrade):** Replace local `backend/uploads/records/` with encrypted S3 / GCS object storage for multi-instance scaling.

## 2. Domain & HTTPS Setup
1. Point your custom domain DNS (`A`/`CNAME`) to your frontend & API hosts (e.g., `app.yourdomain.com`, `api.yourdomain.com`).
2. Enable automatic TLS / HTTPS (built into GitHub Pages, Render, and Cloudflare) and turn on **Enforce HTTPS**.
3. Set `CLIENT_URL=https://app.yourdomain.com` on the backend and `VITE_API_URL=https://api.yourdomain.com/api` on the frontend.

## 3. Environment Secrets Checklist
Never commit real secrets. Configure these in Render / your production host:
- `NODE_ENV=production`
- `MONGO_URI` (MongoDB Atlas SRV URI with least-privilege DB user)
- `JWT_SECRET` (32+ random bytes; auto-generated in `render.yaml`)
- `DATA_ENCRYPTION_KEY` (32+ random bytes for AES-256-GCM; auto-generated in `render.yaml`)
- `CLIENT_URL` (exact allowed HTTPS frontend origin)

## 4. Monitoring & Error Tracking
- **Uptime Probe:** Poll `GET /api/health` every 60 seconds (UptimeRobot / Better Stack / Render health check).
- **Runtime Metrics:** Inspect `GET /api/health/metrics` (memory, CPU load avg, DB state, cache entries, SSE clients).
- **Structured Logs:** `backend/src/utils/logger.js` emits single-line JSON logs for Datadog, Grafana Loki, or Render Logs.
- **Security Alerts:** Admins monitor `GET /api/security/monitor` for rate-limit hits, failed logins, and blocked injection keys.

## 5. Automated Backups & Disaster Recovery (DR)
- **Target RPO (Recovery Point Objective):** ≤ 24 hours (daily snapshots; ≤ 1 min with Atlas PITR).
- **Target RTO (Recovery Time Objective):** ≤ 60 minutes.
- **Automated Daily Verification:** `.github/workflows/backup-schedule.yml` runs `npm run verify:backup` daily at `03:00 UTC`.
- **DR Failover Steps:**
  1. Confirm outage via `/api/health` and host status page.
  2. Roll back latest faulty deploy in Render / GitHub Actions or redeploy previous Docker image tag.
  3. Restore latest verified MongoDB Atlas snapshot if data corruption occurred.
  4. Verify login, `/api/health`, appointments, and record downloads before announcing recovery.
