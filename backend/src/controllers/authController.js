const User = require("../models/User");
const PatientProfile = require("../models/PatientProfile");
const DoctorProfile = require("../models/DoctorProfile");
const { signAccessToken } = require("../utils/token");

function validatePasswordStrength(password) {
  if (typeof password !== "string" || password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
    return "Password must include uppercase, lowercase letters, and at least one number.";
  }
  return null;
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

    const token = signAccessToken(user);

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
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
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

    // Optional role check when logging in from a specific role tab
    if (role && ["patient", "doctor", "admin"].includes(role) && user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `This account is registered as "${user.role}", not "${role}". Please select the matching role.`,
      });
    }

    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    if (safeRole === "patient") {
      await PatientProfile.create({ user: user._id });
    } else if (safeRole === "doctor") {
      await DoctorProfile.create({
        user: user._id,
        specialty: user.specialty || "General Medicine",
        licenseId: user.licenseId || "",
      });
    }

    const token = signAccessToken(user);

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

    return res.status(200).json({
      success: true,
      message: "Password updated securely.",
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login, getMe, changePassword };
