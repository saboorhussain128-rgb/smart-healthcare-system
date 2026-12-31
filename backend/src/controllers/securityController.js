const crypto = require("crypto");
const User = require("../models/User");
const Session = require("../models/Session");
const AuditLog = require("../models/AuditLog");
const {
  generateTotpSecret,
  verifyTotpCode,
  buildOtpAuthUri,
  generateBackupCodes,
} = require("../utils/totp");
const { sha256Hex } = require("../utils/encryption");
const { logAuditEvent } = require("../utils/auditLogger");
const { getSecurityMetrics } = require("../middleware/securityMiddleware");
const { validatePasswordStrength } = require("./authController");
const env = require("../config/env");

// POST /api/security/2fa/setup
async function setupTwoFactor(req, res, next) {
  try {
    const secret = generateTotpSecret();
    const user = await User.findById(req.user._id).select("+twoFactorPendingSecret");
    user.twoFactorPendingSecret = secret;
    await user.save({ validateBeforeSave: false });

    const otpAuthUri = buildOtpAuthUri({
      secret,
      email: user.email,
      issuer: "SmartCare",
    });

    return res.status(200).json({
      success: true,
      secret,
      otpAuthUri,
      message: "Add this key to your authenticator app, then verify a 6-digit code.",
    });
  } catch (error) {
    return next(error);
  }
}

// POST /api/security/2fa/verify
async function verifyAndEnableTwoFactor(req, res, next) {
  try {
    const { code } = req.body;
    const user = await User.findById(req.user._id).select(
      "+twoFactorPendingSecret +twoFactorSecret +backupCodeHashes"
    );

    if (!user.twoFactorPendingSecret) {
      return res.status(400).json({
        success: false,
        message: "Start 2FA setup first before verifying a code.",
      });
    }

    if (!verifyTotpCode(user.twoFactorPendingSecret, code)) {
      return res.status(400).json({
        success: false,
        message: "Invalid 6-digit code. Check your authenticator app time and retry.",
      });
    }

    const backupCodes = generateBackupCodes(6);
    user.twoFactorSecret = user.twoFactorPendingSecret;
    user.twoFactorPendingSecret = "";
    user.twoFactorEnabled = true;
    user.backupCodeHashes = backupCodes.map((c) => sha256Hex(c));
    await user.save({ validateBeforeSave: false });

    logAuditEvent({
      req,
      actor: user,
      action: "TWO_FACTOR_ENABLED",
      resourceType: "Auth",
      resourceId: user._id,
      status: "success",
    });

    return res.status(200).json({
      success: true,
      message: "Two-factor authentication is now enabled. Save your backup codes safely.",
      backupCodes,
    });
  } catch (error) {
    return next(error);
  }
}

// POST /api/security/2fa/disable
async function disableTwoFactor(req, res, next) {
  try {
    const { password, code } = req.body;
    const user = await User.findById(req.user._id).select("+password +twoFactorSecret +backupCodeHashes");

    if (!password || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Current password is required to disable 2FA.",
      });
    }

    if (user.twoFactorEnabled && code && !verifyTotpCode(user.twoFactorSecret, code)) {
      return res.status(400).json({
        success: false,
        message: "Invalid 2FA verification code.",
      });
    }

    user.twoFactorEnabled = false;
    user.twoFactorSecret = "";
    user.twoFactorPendingSecret = "";
    user.backupCodeHashes = [];
    await user.save({ validateBeforeSave: false });

    logAuditEvent({
      req,
      actor: user,
      action: "TWO_FACTOR_DISABLED",
      resourceType: "Auth",
      resourceId: user._id,
      status: "success",
    });

    return res.status(200).json({
      success: true,
      message: "Two-factor authentication has been disabled.",
    });
  } catch (error) {
    return next(error);
  }
}

// POST /api/security/password-reset/request (Public — constant generic response)
async function requestPasswordReset(req, res, next) {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email address is required.",
      });
    }

    const user = await User.findOne({ email }).select(
      "+passwordResetTokenHash +passwordResetExpiresAt"
    );

    let devResetToken = null;
    if (user) {
      const rawToken = crypto.randomBytes(24).toString("hex");
      user.passwordResetTokenHash = sha256Hex(rawToken);
      user.passwordResetExpiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 min
      await user.save({ validateBeforeSave: false });

      if (env.NODE_ENV !== "production") {
        devResetToken = rawToken;
      }

      logAuditEvent({
        req,
        actor: user,
        action: "PASSWORD_RESET_REQUESTED",
        resourceType: "Auth",
        resourceId: user._id,
        status: "success",
      });
    }

    return res.status(200).json({
      success: true,
      message:
        "If an account with that email exists, a secure password reset token has been issued (expires in 15 minutes).",
      ...(devResetToken ? { devResetToken } : {}),
    });
  } catch (error) {
    return next(error);
  }
}

// POST /api/security/password-reset/confirm (Public)
async function confirmPasswordReset(req, res, next) {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Reset token and new password are required.",
      });
    }

    const passwordError = validatePasswordStrength(newPassword);
    if (passwordError) {
      return res.status(400).json({ success: false, message: passwordError });
    }

    const tokenHash = sha256Hex(String(token).trim());
    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: new Date() },
    }).select("+password +passwordResetTokenHash +passwordResetExpiresAt");

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Reset token is invalid or has expired.",
      });
    }

    user.password = newPassword;
    user.passwordResetTokenHash = "";
    user.passwordResetExpiresAt = null;
    await user.save();

    // Revoke ALL existing sessions after password reset
    await Session.updateMany({ user: user._id }, { isRevoked: true });

    logAuditEvent({
      req,
      actor: user,
      action: "PASSWORD_RESET_COMPLETED",
      resourceType: "Auth",
      resourceId: user._id,
      status: "success",
      details: "All previous sessions revoked",
    });

    return res.status(200).json({
      success: true,
      message: "Password reset successful. Please sign in with your new password.",
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/security/sessions
async function getSessions(req, res, next) {
  try {
    const sessions = await Session.find({
      user: req.user._id,
      isRevoked: false,
      expiresAt: { $gt: new Date() },
    }).sort({ lastActiveAt: -1 });

    return res.status(200).json({
      success: true,
      sessions: sessions.map((s) => ({
        _id: s._id,
        ipAddress: s.ipAddress,
        userAgent: s.userAgent,
        lastActiveAt: s.lastActiveAt,
        createdAt: s.createdAt,
        expiresAt: s.expiresAt,
        isCurrent: Boolean(req.tokenId && s.tokenId === req.tokenId),
      })),
    });
  } catch (error) {
    return next(error);
  }
}

// DELETE /api/security/sessions/:id
async function revokeSession(req, res, next) {
  try {
    const session = await Session.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRevoked: true },
      { new: true }
    );
    if (!session) {
      return res.status(404).json({ success: false, message: "Session not found." });
    }

    logAuditEvent({
      req,
      action: "SESSION_REVOKED",
      resourceType: "Session",
      resourceId: session._id,
      status: "success",
    });

    return res.status(200).json({ success: true, message: "Session revoked." });
  } catch (error) {
    return next(error);
  }
}

// POST /api/security/sessions/revoke-others
async function revokeOtherSessions(req, res, next) {
  try {
    const filter = { user: req.user._id, isRevoked: false };
    if (req.tokenId) filter.tokenId = { $ne: req.tokenId };

    const result = await Session.updateMany(filter, { isRevoked: true });

    logAuditEvent({
      req,
      action: "SESSIONS_REVOKED_OTHERS",
      resourceType: "Session",
      status: "success",
      details: `Revoked ${result.modifiedCount} session(s)`,
    });

    return res.status(200).json({
      success: true,
      message: `Signed out ${result.modifiedCount} other session(s).`,
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/security/audit-logs (Admin sees all; users see their own)
async function getAuditLogs(req, res, next) {
  try {
    const filter = req.user.role === "admin" ? {} : { actor: req.user._id };
    if (req.query.action) {
      filter.action = String(req.query.action).trim();
    }
    if (req.query.status) {
      filter.status = String(req.query.status).trim();
    }

    const logs = await AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .limit(100);

    return res.status(200).json({
      success: true,
      count: logs.length,
      logs,
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/security/monitor (Admin only)
async function getSecurityMonitor(_req, res, next) {
  try {
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [
      totalUsers,
      twoFactorUsers,
      activeSessions,
      failedLogins24h,
      recordAccess24h,
      deniedCount24h,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ twoFactorEnabled: true }),
      Session.countDocuments({ isRevoked: false, expiresAt: { $gt: new Date() } }),
      AuditLog.countDocuments({
        action: { $in: ["LOGIN_FAILED", "LOGIN_2FA_FAILED"] },
        createdAt: { $gte: last24h },
      }),
      AuditLog.countDocuments({
        action: { $in: ["RECORD_VIEWED", "RECORD_DOWNLOADED", "RECORD_CREATED", "RECORD_DELETED"] },
        createdAt: { $gte: last24h },
      }),
      AuditLog.countDocuments({
        status: "denied",
        createdAt: { $gte: last24h },
      }),
    ]);

    return res.status(200).json({
      success: true,
      monitor: {
        encryption: "AES-256-GCM (active)",
        passwordHashing: "bcrypt (cost 12)",
        twoFactorRate: totalUsers ? Math.round((twoFactorUsers / totalUsers) * 100) : 0,
        twoFactorUsers,
        totalUsers,
        activeSessions,
        failedLogins24h,
        recordAccess24h,
        deniedCount24h,
        runtime: getSecurityMetrics(),
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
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
};
