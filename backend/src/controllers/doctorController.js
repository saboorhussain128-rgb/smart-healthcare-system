const mongoose = require("mongoose");
const User = require("../models/User");
const DoctorProfile = require("../models/DoctorProfile");
const { broadcastEvent } = require("../utils/eventBus");

const VALID_AVAILABILITY = ["Available", "Busy", "Offline"];
const VALID_MODES = ["In-Clinic", "Video"];

function normalizeStringList(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

async function getOrCreateDoctorProfile(user) {
  const userId = user._id || user;
  let profile = await DoctorProfile.findOne({ user: userId }).populate(
    "user",
    "fullName email phone role isActive createdAt"
  );

  if (!profile) {
    const userDoc = await User.findById(userId);
    await DoctorProfile.create({
      user: userId,
      specialty: userDoc?.specialty || "General Medicine",
      licenseId: userDoc?.licenseId || "",
    });
    profile = await DoctorProfile.findOne({ user: userId }).populate(
      "user",
      "fullName email phone role isActive createdAt"
    );
  }

  return profile;
}

function handleError(error, res, next) {
  if (error.name === "ValidationError") {
    const firstMsg = Object.values(error.errors)[0]?.message || "Invalid input.";
    return res.status(400).json({ success: false, message: firstMsg });
  }
  if (error.name === "CastError") {
    return res.status(400).json({ success: false, message: "Invalid identifier." });
  }
  return next(error);
}

// GET /api/doctors (Public directory with search & filters)
async function listDoctors(req, res, next) {
  try {
    const search = String(req.query.search || "").trim().toLowerCase();
    const specialty = String(req.query.specialty || "").trim().toLowerCase();
    const availability = String(req.query.availability || "").trim();
    const mode = String(req.query.mode || "").trim();

    const query = {};
    if (availability && VALID_AVAILABILITY.includes(availability)) {
      query.availabilityStatus = availability;
    }
    if (mode && VALID_MODES.includes(mode)) {
      query.consultationModes = mode;
    }

    const profiles = await DoctorProfile.find(query)
      .populate("user", "fullName role isActive")
      .sort({ rating: -1, updatedAt: -1 });

    const filtered = profiles.filter((doc) => {
      if (!doc.user || !doc.user.isActive) return false;
      if (specialty && !doc.specialty.toLowerCase().includes(specialty)) {
        return false;
      }
      if (!search) return true;
      return (
        doc.user.fullName?.toLowerCase().includes(search) ||
        doc.specialty?.toLowerCase().includes(search) ||
        doc.hospitalName?.toLowerCase().includes(search) ||
        doc.city?.toLowerCase().includes(search) ||
        doc.doctorCode?.toLowerCase().includes(search)
      );
    });

    return res.status(200).json({
      success: true,
      count: filtered.length,
      doctors: filtered,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// GET /api/doctors/specializations (Public)
async function getSpecializations(_req, res, next) {
  try {
    const results = await DoctorProfile.aggregate([
      {
        $group: {
          _id: "$specialty",
          doctorCount: { $sum: 1 },
          availableCount: {
            $sum: {
              $cond: [{ $eq: ["$availabilityStatus", "Available"] }, 1, 0],
            },
          },
        },
      },
      { $sort: { doctorCount: -1, _id: 1 } },
    ]);

    return res.status(200).json({
      success: true,
      specializations: results.map((item) => ({
        name: item._id || "General Medicine",
        doctorCount: item.doctorCount,
        availableCount: item.availableCount,
      })),
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// GET /api/doctors/me (Doctor & Admin)
async function getMyProfile(req, res, next) {
  try {
    const profile = await getOrCreateDoctorProfile(req.user);
    return res.status(200).json({
      success: true,
      profile,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// PUT /api/doctors/me (Doctor & Admin)
async function updateMyProfile(req, res, next) {
  try {
    const {
      fullName,
      phone,
      specialty,
      subSpecialties,
      licenseId,
      qualifications,
      experienceYears,
      hospitalName,
      city,
      consultationFee,
      consultationModes,
      bio,
      languages,
    } = req.body;

    const userUpdates = {};
    if (typeof fullName === "string" && fullName.trim().length >= 2) {
      userUpdates.fullName = fullName.trim();
    }
    if (typeof phone === "string") {
      userUpdates.phone = phone.trim();
    }
    if (typeof specialty === "string" && specialty.trim()) {
      userUpdates.specialty = specialty.trim();
    }
    if (typeof licenseId === "string") {
      userUpdates.licenseId = licenseId.trim();
    }
    if (Object.keys(userUpdates).length > 0) {
      await User.findByIdAndUpdate(req.user._id, userUpdates, {
        runValidators: true,
      });
    }

    const profile = await getOrCreateDoctorProfile(req.user);

    if (specialty !== undefined && String(specialty).trim()) {
      profile.specialty = String(specialty).trim();
    }
    if (subSpecialties !== undefined) {
      profile.subSpecialties = normalizeStringList(subSpecialties);
    }
    if (licenseId !== undefined) profile.licenseId = String(licenseId).trim();
    if (qualifications !== undefined) {
      profile.qualifications = normalizeStringList(qualifications);
    }
    if (experienceYears !== undefined) {
      profile.experienceYears = Math.max(0, Number(experienceYears) || 0);
    }
    if (hospitalName !== undefined) {
      profile.hospitalName = String(hospitalName).trim();
    }
    if (city !== undefined) profile.city = String(city).trim();
    if (consultationFee !== undefined) {
      profile.consultationFee = Math.max(0, Number(consultationFee) || 0);
    }
    if (Array.isArray(consultationModes)) {
      const cleanModes = consultationModes.filter((m) => VALID_MODES.includes(m));
      if (cleanModes.length > 0) {
        profile.consultationModes = cleanModes;
      }
    }
    if (bio !== undefined) profile.bio = String(bio).trim();
    if (languages !== undefined) {
      profile.languages = normalizeStringList(languages);
    }

    await profile.save();
    const updated = await getOrCreateDoctorProfile(req.user);

    return res.status(200).json({
      success: true,
      message: "Doctor profile updated successfully.",
      profile: updated,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// PUT /api/doctors/me/availability (Doctor & Admin)
async function updateAvailability(req, res, next) {
  try {
    const { availabilityStatus } = req.body;
    if (!VALID_AVAILABILITY.includes(availabilityStatus)) {
      return res.status(400).json({
        success: false,
        message: `Availability must be one of: ${VALID_AVAILABILITY.join(", ")}.`,
      });
    }

    const profile = await getOrCreateDoctorProfile(req.user);
    profile.availabilityStatus = availabilityStatus;
    await profile.save();

    broadcastEvent("doctor_availability", {
      doctorName: req.user.fullName,
      specialty: profile.specialty,
      availabilityStatus,
    });

    return res.status(200).json({
      success: true,
      message: `Availability updated to ${availabilityStatus}.`,
      availabilityStatus: profile.availabilityStatus,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// PUT /api/doctors/me/schedule (Doctor & Admin)
async function updateSchedule(req, res, next) {
  try {
    const { weeklySchedule } = req.body;
    if (!Array.isArray(weeklySchedule) || weeklySchedule.length === 0) {
      return res.status(400).json({
        success: false,
        message: "weeklySchedule array is required.",
      });
    }

    const validDays = DoctorProfile.DAYS;
    const sanitized = weeklySchedule
      .filter((slot) => slot && validDays.includes(slot.day))
      .map((slot) => ({
        day: slot.day,
        isAvailable: Boolean(slot.isAvailable),
        startTime: String(slot.startTime || "09:30").trim(),
        endTime: String(slot.endTime || "17:00").trim(),
        slotDurationMinutes: Math.min(
          120,
          Math.max(10, Number(slot.slotDurationMinutes) || 20)
        ),
        maxPatients: Math.min(100, Math.max(1, Number(slot.maxPatients) || 16)),
        mode: ["In-Clinic", "Video", "Both"].includes(slot.mode)
          ? slot.mode
          : "Both",
      }));

    if (sanitized.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one valid schedule day.",
      });
    }

    const profile = await getOrCreateDoctorProfile(req.user);
    profile.weeklySchedule = sanitized;
    await profile.save();

    return res.status(200).json({
      success: true,
      message: "Weekly schedule saved successfully.",
      weeklySchedule: profile.weeklySchedule,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// GET /api/doctors/:id (Public — accepts DoctorProfile._id or User._id)
async function getDoctorById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID.",
      });
    }

    let doctor = await DoctorProfile.findById(id).populate(
      "user",
      "fullName role isActive"
    );
    if (!doctor) {
      doctor = await DoctorProfile.findOne({ user: id }).populate(
        "user",
        "fullName role isActive"
      );
    }

    if (!doctor || !doctor.user || !doctor.user.isActive) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

module.exports = {
  getOrCreateDoctorProfile,
  listDoctors,
  getSpecializations,
  getMyProfile,
  updateMyProfile,
  updateAvailability,
  updateSchedule,
  getDoctorById,
};
