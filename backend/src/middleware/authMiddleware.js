const User = require("../models/User");
const Session = require("../models/Session");
const { getDBStatus } = require("../config/db");
const { verifyAccessToken } = require("../utils/token");
const { logAuditEvent } = require("../utils/auditLogger");
const { recordSecurityEvent } = require("./securityMiddleware");

function requireDatabase(_req, res, next) {
  if (getDBStatus() !== "connected") {
    return res.status(503).json({
      success: false,
      message:
        "Database is not connected. Add a valid MONGO_URI in backend/.env and restart the server.",
    });
  }
  return next();
}

async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please sign in.",
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    const payload = verifyAccessToken(token);

    // Phase 11: verify session is not revoked
    if (payload.jti) {
      const session = await Session.findOne({ tokenId: payload.jti });
      if (session && session.isRevoked) {
        recordSecurityEvent("auth_failure", "Revoked session token presented");
        return res.status(401).json({
          success: false,
          message: "This session has been revoked. Please sign in again.",
        });
      }
      if (session) {
        session.lastActiveAt = new Date();
        session.save().catch(() => {});
      }
    }

    const user = await User.findById(payload.sub);

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Account not found or deactivated.",
      });
    }

    req.user = user;
    req.tokenId = payload.jti || null;
    return next();
  } catch {
    recordSecurityEvent("auth_failure", "Invalid or expired JWT presented");
    return res.status(401).json({
      success: false,
      message: "Session expired or token invalid. Please sign in again.",
    });
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      recordSecurityEvent(
        "access_denied",
        `${req.user.role} blocked from ${req.method} ${req.originalUrl}`
      );
      logAuditEvent({
        req,
        action: "ROLE_ACCESS_DENIED",
        resourceType: "Route",
        resourceId: req.originalUrl,
        status: "denied",
        details: `Role ${req.user.role} requires ${allowedRoles.join(" or ")}`,
      });
      return res.status(403).json({
        success: false,
        message: `Access denied. Requires role: ${allowedRoles.join(" or ")}.`,
      });
    }

    return next();
  };
}

module.exports = { requireDatabase, protect, authorizeRoles };
