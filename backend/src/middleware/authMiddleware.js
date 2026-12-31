const User = require("../models/User");
const { getDBStatus } = require("../config/db");
const { verifyAccessToken } = require("../utils/token");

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
    const user = await User.findById(payload.sub);

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Account not found or deactivated.",
      });
    }

    req.user = user;
    return next();
  } catch (error) {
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
      return res.status(403).json({
        success: false,
        message: `Access denied. Requires role: ${allowedRoles.join(" or ")}.`,
      });
    }

    return next();
  };
}

module.exports = { requireDatabase, protect, authorizeRoles };
