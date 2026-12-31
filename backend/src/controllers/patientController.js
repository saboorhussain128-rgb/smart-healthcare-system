const mongoose = require("mongoose");
const User = require("../models/User");
const PatientProfile = require("../models/PatientProfile");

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

async function getOrCreatePatientProfile(userId) {
  let profile = await PatientProfile.findOne({ user: userId }).populate(
    "user",
    "fullName email phone role isActive createdAt"
  );
  if (!profile) {
    await PatientProfile.create({ user: userId });
    profile = await PatientProfile.findOne({ user: userId }).populate(
      "user",
      "fullName email phone role isActive createdAt"
    );
  }
  return profile;
}

function handleValidationError(error, res, next) {
  if (error.name === "ValidationError") {
    const firstMsg = Object.values(error.errors)[0]?.message || "Invalid input.";
    return res.status(400).json({ success: false, message: firstMsg });
  }
  if (error.name === "CastError") {
    return res.status(400).json({ success: false, message: "Invalid identifier." });
  }
  return next(error);
}

// GET /api/patients/me
async function getMyProfile(req, res, next) {
  try {
    const profile = await getOrCreatePatientProfile(req.user._id);
    return res.status(200).json({
      success: true,
      profile,
    });
  } catch (error) {
    return handleValidationError(error, res, next);
  }
}

// PUT /api/patients/me
async function updateMyProfile(req, res, next) {
  try {
    const {
      fullName,
      phone,
      dateOfBirth,
      gender,
      bloodGroup,
      heightCm,
      weightKg,
      address,
      emergencyContact,
      allergies,
      chronicConditions,
    } = req.body;

    // Update basic user fields when provided
    const userUpdates = {};
    if (typeof fullName === "string" && fullName.trim().length >= 2) {
      userUpdates.fullName = fullName.trim();
    }
    if (typeof phone === "string") {
      userUpdates.phone = phone.trim();
    }
    if (Object.keys(userUpdates).length > 0) {
      await User.findByIdAndUpdate(req.user._id, userUpdates, {
        runValidators: true,
      });
    }

    const profile = await getOrCreatePatientProfile(req.user._id);

    if (dateOfBirth !== undefined) profile.dateOfBirth = String(dateOfBirth).trim();
    if (gender !== undefined) profile.gender = gender;
    if (bloodGroup !== undefined) profile.bloodGroup = bloodGroup;
    if (heightCm !== undefined) {
      profile.heightCm = heightCm === "" || heightCm === null ? null : Number(heightCm);
    }
    if (weightKg !== undefined) {
      profile.weightKg = weightKg === "" || weightKg === null ? null : Number(weightKg);
    }
    if (address && typeof address === "object") {
      profile.address = {
        street: String(address.street ?? profile.address?.street ?? "").trim(),
        city: String(address.city ?? profile.address?.city ?? "").trim(),
        state: String(address.state ?? profile.address?.state ?? "").trim(),
        postalCode: String(
          address.postalCode ?? profile.address?.postalCode ?? ""
        ).trim(),
      };
    }
    if (emergencyContact && typeof emergencyContact === "object") {
      profile.emergencyContact = {
        name: String(
          emergencyContact.name ?? profile.emergencyContact?.name ?? ""
        ).trim(),
        relation: String(
          emergencyContact.relation ?? profile.emergencyContact?.relation ?? ""
        ).trim(),
        phone: String(
          emergencyContact.phone ?? profile.emergencyContact?.phone ?? ""
        ).trim(),
      };
    }
    if (allergies !== undefined) {
      profile.allergies = normalizeStringList(allergies);
    }
    if (chronicConditions !== undefined) {
      profile.chronicConditions = normalizeStringList(chronicConditions);
    }

    await profile.save();
    const updated = await getOrCreatePatientProfile(req.user._id);

    return res.status(200).json({
      success: true,
      message: "Patient profile updated successfully.",
      profile: updated,
    });
  } catch (error) {
    return handleValidationError(error, res, next);
  }
}

// GET /api/patients/me/medical-history
async function getMedicalHistory(req, res, next) {
  try {
    const profile = await getOrCreatePatientProfile(req.user._id);
    return res.status(200).json({
      success: true,
      medicalHistory: [...profile.medicalHistory].reverse(),
    });
  } catch (error) {
    return handleValidationError(error, res, next);
  }
}

// POST /api/patients/me/medical-history
async function addMedicalHistory(req, res, next) {
  try {
    const { condition, type, diagnosedDate, status, doctorName, notes } = req.body;
    if (!condition || !String(condition).trim()) {
      return res.status(400).json({
        success: false,
        message: "Condition or event name is required.",
      });
    }

    const profile = await getOrCreatePatientProfile(req.user._id);
    profile.medicalHistory.push({
      condition: String(condition).trim(),
      type: type || "Diagnosis",
      diagnosedDate: diagnosedDate ? String(diagnosedDate).trim() : "",
      status: status || "Active",
      doctorName: doctorName ? String(doctorName).trim() : "",
      notes: notes ? String(notes).trim() : "",
    });
    await profile.save();

    return res.status(201).json({
      success: true,
      message: "Medical history entry added.",
      medicalHistory: [...profile.medicalHistory].reverse(),
    });
  } catch (error) {
    return handleValidationError(error, res, next);
  }
}

// PUT /api/patients/me/medical-history/:entryId
async function updateMedicalHistory(req, res, next) {
  try {
    const { entryId } = req.params;
    const profile = await getOrCreatePatientProfile(req.user._id);
    const entry = profile.medicalHistory.id(entryId);
    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "Medical history entry not found.",
      });
    }

    const allowed = ["condition", "type", "diagnosedDate", "status", "doctorName", "notes"];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        entry[field] =
          typeof req.body[field] === "string" ? req.body[field].trim() : req.body[field];
      }
    });

    await profile.save();
    return res.status(200).json({
      success: true,
      message: "Medical history entry updated.",
      medicalHistory: [...profile.medicalHistory].reverse(),
    });
  } catch (error) {
    return handleValidationError(error, res, next);
  }
}

// DELETE /api/patients/me/medical-history/:entryId
async function deleteMedicalHistory(req, res, next) {
  try {
    const { entryId } = req.params;
    const profile = await getOrCreatePatientProfile(req.user._id);
    const entry = profile.medicalHistory.id(entryId);
    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "Medical history entry not found.",
      });
    }

    profile.medicalHistory.pull({ _id: entryId });
    await profile.save();

    return res.status(200).json({
      success: true,
      message: "Medical history entry removed.",
      medicalHistory: [...profile.medicalHistory].reverse(),
    });
  } catch (error) {
    return handleValidationError(error, res, next);
  }
}

// GET /api/patients/me/family
async function getFamilyMembers(req, res, next) {
  try {
    const profile = await getOrCreatePatientProfile(req.user._id);
    return res.status(200).json({
      success: true,
      familyMembers: profile.familyMembers,
    });
  } catch (error) {
    return handleValidationError(error, res, next);
  }
}

// POST /api/patients/me/family
async function addFamilyMember(req, res, next) {
  try {
    const {
      fullName,
      relation,
      dateOfBirth,
      gender,
      bloodGroup,
      phone,
      allergies,
      notes,
    } = req.body;

    if (!fullName || !String(fullName).trim()) {
      return res.status(400).json({
        success: false,
        message: "Family member name is required.",
      });
    }

    const profile = await getOrCreatePatientProfile(req.user._id);
    profile.familyMembers.push({
      fullName: String(fullName).trim(),
      relation: relation || "Other",
      dateOfBirth: dateOfBirth ? String(dateOfBirth).trim() : "",
      gender: gender || "Prefer not to say",
      bloodGroup: bloodGroup || "Unknown",
      phone: phone ? String(phone).trim() : "",
      allergies: allergies ? String(allergies).trim() : "",
      notes: notes ? String(notes).trim() : "",
    });
    await profile.save();

    return res.status(201).json({
      success: true,
      message: "Family member added.",
      familyMembers: profile.familyMembers,
    });
  } catch (error) {
    return handleValidationError(error, res, next);
  }
}

// PUT /api/patients/me/family/:memberId
async function updateFamilyMember(req, res, next) {
  try {
    const { memberId } = req.params;
    const profile = await getOrCreatePatientProfile(req.user._id);
    const member = profile.familyMembers.id(memberId);
    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Family member not found.",
      });
    }

    const allowed = [
      "fullName",
      "relation",
      "dateOfBirth",
      "gender",
      "bloodGroup",
      "phone",
      "allergies",
      "notes",
    ];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        member[field] =
          typeof req.body[field] === "string" ? req.body[field].trim() : req.body[field];
      }
    });

    await profile.save();
    return res.status(200).json({
      success: true,
      message: "Family member updated.",
      familyMembers: profile.familyMembers,
    });
  } catch (error) {
    return handleValidationError(error, res, next);
  }
}

// DELETE /api/patients/me/family/:memberId
async function deleteFamilyMember(req, res, next) {
  try {
    const { memberId } = req.params;
    const profile = await getOrCreatePatientProfile(req.user._id);
    const member = profile.familyMembers.id(memberId);
    if (!member) {
      return res.status(404).json({
        success: false,
        message: "Family member not found.",
      });
    }

    profile.familyMembers.pull({ _id: memberId });
    await profile.save();

    return res.status(200).json({
      success: true,
      message: "Family member removed.",
      familyMembers: profile.familyMembers,
    });
  } catch (error) {
    return handleValidationError(error, res, next);
  }
}

// GET /api/patients (Doctor & Admin)
async function listPatients(req, res, next) {
  try {
    const search = String(req.query.search || "").trim().toLowerCase();
    const profiles = await PatientProfile.find()
      .populate("user", "fullName email phone role isActive createdAt")
      .sort({ updatedAt: -1 });

    const filtered = profiles.filter((p) => {
      if (!p.user) return false;
      if (!search) return true;
      return (
        p.user.fullName?.toLowerCase().includes(search) ||
        p.user.email?.toLowerCase().includes(search) ||
        p.patientCode?.toLowerCase().includes(search)
      );
    });

    return res.status(200).json({
      success: true,
      count: filtered.length,
      patients: filtered,
    });
  } catch (error) {
    return handleValidationError(error, res, next);
  }
}

// GET /api/patients/:userId (Doctor, Admin, or owning Patient)
async function getPatientByUserId(req, res, next) {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid patient user ID.",
      });
    }

    const isOwner = req.user._id.toString() === userId;
    const isStaff = ["doctor", "admin"].includes(req.user.role);
    if (!isOwner && !isStaff) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You cannot view another patient's record.",
      });
    }

    const profile = await PatientProfile.findOne({ user: userId }).populate(
      "user",
      "fullName email phone role isActive createdAt"
    );
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Patient profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      profile,
    });
  } catch (error) {
    return handleValidationError(error, res, next);
  }
}

module.exports = {
  getOrCreatePatientProfile,
  getMyProfile,
  updateMyProfile,
  getMedicalHistory,
  addMedicalHistory,
  updateMedicalHistory,
  deleteMedicalHistory,
  getFamilyMembers,
  addFamilyMember,
  updateFamilyMember,
  deleteFamilyMember,
  listPatients,
  getPatientByUserId,
};
