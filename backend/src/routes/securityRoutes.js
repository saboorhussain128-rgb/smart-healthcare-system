const express = require("express");
const {
  setupTwoFactor,
  verifyAndEnableTwoFactor,
  disableTwoFactor,
  requestPasswordReset,
  confirmPasswordReset,
  getSessions,
  revokeSession,
  revokeOtherSessions,
  getAuditLogs,
  getSecurityMonitor,
} = require("../controllers/securityController");
const {
  requireDatabase,
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireDatabase);

// Public secure password reset routes
router.post("/password-reset/request", requestPasswordReset);
router.post("/password-reset/confirm", confirmPasswordReset);

// Authenticated security center routes
router.use(protect);

// 2FA management
router.post("/2fa/setup", setupTwoFactor);
router.post("/2fa/verify", verifyAndEnableTwoFactor);
router.post("/2fa/disable", disableTwoFactor);

// Session management
router.get("/sessions", getSessions);
router.post("/sessions/revoke-others", revokeOtherSessions);
router.delete("/sessions/:id", revokeSession);

// Audit & medical record access logs
router.get("/audit-logs", getAuditLogs);

// Admin security monitoring dashboard
router.get("/monitor", authorizeRoles("admin"), getSecurityMonitor);

module.exports = router;
