const crypto = require("crypto");
const User = require("../models/User");
const PatientProfile = require("../models/PatientProfile");
const DoctorProfile = require("../models/DoctorProfile");
const Session = require("../models/Session");
const { signAccessToken } = require("../utils/token");
const { verifyTotpCode } = require("../utils/totp");
const { sha256Hex } = require("../utils/encryption");
const { logAuditEvent } = require("../utils/auditLogger");
const { recordSecurityEvent } = require("../middleware/securityMiddleware");

function validatePasswordStrength(password) {
  if (typeof password !== "string" || password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
    return "Password must include uppercase, lowercase letters, and at least one number.";
  }
  return null;
}

async function createSessionForToken(req, userId, tokenId) {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await Session.create({
    user: userId,
    tokenId,
    ipAddress: req.ip || req.socket?.remoteAddress || "",
    userAgent: String(req.headers["user-agent"] || "Unknown Device").slice(0, 200),
    expiresAt,
  }).catch(() => {});
}

async function register(req, res, next) {
  try {
    const { fullName, email, phone, password, role, specialty, licenseId } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Full name, email, and password are required.",
      });
    }

    // Security rule: never allow self-registration as admin
    const safeRole = role === "doctor" ? "doctor" : "patient";

    if (safeRole === "doctor" && (!specialty || !licenseId)) {
      return res.status(400).json({
        success: false,
        message: "Doctors must provide both specialty and medical license ID.",
      });
    }

    const passwordError = validatePasswordStrength(password);
    if (passwordError) {
      return res.status(400).json({
        success: false,
        message: passwordError,
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const user = await User.create({
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      phone: phone ? String(phone).trim() : "",
      password,
      role: safeRole,
      specialty: safeRole === "doctor" ? String(specialty).trim() : "",
      licenseId: safeRole === "doctor" ? String(licenseId).trim() : "",
    });

    if (safeRole === "patient") {
      await PatientProfile.create({ user: user._id });
    } else if (safeRole === "doctor") {
      await DoctorProfile.create({
        user: user._id,
        specialty: user.specialty || "General Medicine",
        licenseId: user.licenseId || "",
      });
    }

    const { token, tokenId } = signAccessToken(user);
    await createSessionForToken(req, user._id, tokenId);

    logAuditEvent({
      req,
      actor: user,
      action: "REGISTER",
      resourceType: "User",
      resourceId: user._id,
      status: "success",
      details: `Registered new ${safeRole} account`,
    });

    return res.status(201).json({
      success: true,
      message: `${safeRole === "doctor" ? "Doctor" : "Patient"} account created successfully.`,
      token,
      user,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstMsg = Object.values(error.errors)[0]?.message || "Invalid input.";
      return res.status(400).json({ success: false, message: firstMsg });
    }
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password, role, totpCode, backupCode } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      "+password +twoFactorSecret +backupCodeHashes"
    );

    if (!user || !(await user.comparePassword(password))) {
      recordSecurityEvent("auth_failure", `Failed login for ${normalizedEmail}`);
      logAuditEvent({
        req,
        actorEmail: normalizedEmail,
        action: "LOGIN_FAILED",
        resourceType: "Auth",
        status: "failure",
        details: "Invalid email or password",
      });
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "This account is deactivated. Please contact support.",
      });
    }

    if (role && ["patient", "doctor", "admin"].includes(role) && user.role !== role) {
      logAuditEvent({
        req,
        actor: user,
        action: "LOGIN_ROLE_MISMATCH",
        resourceType: "Auth",
        status: "denied",
        details: `Requested ${role}, actual ${user.role}`,
      });
      return res.status(403).json({
        success: false,
        message: `This account is registered as "${user.role}", not "${role}". Please select the matching role.`,
      });
    }

    // Phase 11 — Two-Factor Authentication verification
    if (user.twoFactorEnabled) {
      if (!totpCode && !backupCode) {
        return res.status(202).json({
          success: false,
          requiresTwoFactor: true,
          message: "Enter your 6-digit authenticator code or a backup code.",
        });
      }

      let verified = false;
      if (totpCode && verifyTotpCode(user.twoFactorSecret, totpCode)) {
        verified = true;
      } else if (backupCode) {
        const cleanBackup = String(backupCode).trim().toUpperCase();
        const hash = sha256Hex(cleanBackup);
        const idx = (user.backupCodeHashes || []).indexOf(hash);
        if (idx !== -1) {
          user.backupCodeHashes.splice(idx, 1); // One-time use
          verified = true;
        }
      }

      if (!verified) {
        recordSecurityEvent("auth_failure", `Invalid 2FA code for ${normalizedEmail}`);
        logAuditEvent({
          req,
          actor: user,
          action: "LOGIN_2FA_FAILED",
          resourceType: "Auth",
          status: "failure",
        });
        return res.status(401).json({
          success: false,
          requiresTwoFactor: true,
          message: "Invalid 2FA code or backup code.",
        });
      }
    }

    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    const { token, tokenId } = signAccessToken(user);
    await createSessionForToken(req, user._id, tokenId);

    logAuditEvent({
      req,
      actor: user,
      action: "LOGIN_SUCCESS",
      resourceType: "Auth",
      status: "success",
      details: user.twoFactorEnabled ? "Signed in with 2FA" : "Signed in",
    });

    return res.status(200).json({
      success: true,
      message: "Signed in successfully.",
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Current password and new password are required.",
      });
    }

    const passwordError = validatePasswordStrength(newPassword);
    if (passwordError) {
      return res.status(400).json({
        success: false,
        message: passwordError,
      });
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!user || !(await user.comparePassword(currentPassword))) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect.",
      });
    }

    user.password = newPassword;
    await user.save();

    // Revoke other active sessions after password change
    if (req.tokenId) {
      await Session.updateMany(
        { user: user._id, tokenId: { $ne: req.tokenId } },
        { isRevoked: true }
      );
    }

    logAuditEvent({
      req,
      actor: user,
      action: "PASSWORD_CHANGED",
      resourceType: "User",
      resourceId: user._id,
      status: "success",
      details: "Other active sessions revoked",
    });

    return res.status(200).json({
      success: true,
      message: "Password updated securely. Other sessions have been signed out.",
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login, getMe, changePassword, validatePasswordStrength };
