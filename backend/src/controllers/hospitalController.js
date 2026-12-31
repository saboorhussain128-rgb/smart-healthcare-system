const mongoose = require("mongoose");
const Hospital = require("../models/Hospital");
const User = require("../models/User");
const Appointment = require("../models/Appointment");
const MedicalRecord = require("../models/MedicalRecord");

function handleError(error, res, next) {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A hospital with that registration number already exists.",
    });
  }
  if (error.name === "ValidationError") {
    const firstMsg = Object.values(error.errors)[0]?.message || "Invalid input.";
    return res.status(400).json({ success: false, message: firstMsg });
  }
  if (error.name === "CastError") {
    return res.status(400).json({ success: false, message: "Invalid identifier." });
  }
  return next(error);
}

// GET /api/hospitals/overview (Admin)
async function getOverview(_req, res, next) {
  try {
    const [hospitals, patientCount, doctorCount, appointmentCount, recordCount] =
      await Promise.all([
        Hospital.find(),
        User.countDocuments({ role: "patient" }),
        User.countDocuments({ role: "doctor" }),
        Appointment.countDocuments(),
        MedicalRecord.countDocuments(),
      ]);

    const departmentCount = hospitals.reduce(
      (sum, h) => sum + (h.departments?.length || 0),
      0
    );
    const staffCount = hospitals.reduce((sum, h) => sum + (h.staff?.length || 0), 0);
    const totalBeds = hospitals.reduce((sum, h) => sum + (h.totalBeds || 0), 0);
    const availableBeds = hospitals.reduce(
      (sum, h) => sum + (h.availableBeds || 0),
      0
    );

    return res.status(200).json({
      success: true,
      overview: {
        hospitalCount: hospitals.length,
        departmentCount,
        staffCount,
        totalBeds,
        availableBeds,
        patientCount,
        doctorCount,
        appointmentCount,
        recordCount,
      },
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// GET /api/hospitals (Public directory)
async function listHospitals(_req, res, next) {
  try {
    const hospitals = await Hospital.find({ isActive: true }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: hospitals.length,
      hospitals,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// POST /api/hospitals (Admin)
async function createHospital(req, res, next) {
  try {
    const {
      name,
      registrationNumber,
      type,
      email,
      phone,
      website,
      address,
      city,
      state,
      totalBeds,
      availableBeds,
    } = req.body;

    if (!name || !registrationNumber) {
      return res.status(400).json({
        success: false,
        message: "Hospital name and registrationNumber are required.",
      });
    }

    const beds = Math.max(0, Number(totalBeds) || 0);
    const freeBeds = Math.min(
      beds,
      Math.max(0, availableBeds !== undefined ? Number(availableBeds) || 0 : beds)
    );

    const hospital = await Hospital.create({
      name: String(name).trim(),
      registrationNumber: String(registrationNumber).trim(),
      type: type || "Multi-Specialty",
      email: email ? String(email).trim() : "",
      phone: phone ? String(phone).trim() : "",
      website: website ? String(website).trim() : "",
      address: {
        street: address?.street ? String(address.street).trim() : "",
        city: address?.city ? String(address.city).trim() : String(city || "").trim(),
        state: address?.state ? String(address.state).trim() : String(state || "").trim(),
        postalCode: address?.postalCode ? String(address.postalCode).trim() : "",
      },
      totalBeds: beds,
      availableBeds: freeBeds,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Hospital registered successfully.",
      hospital,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// PUT /api/hospitals/:id (Admin)
async function updateHospital(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid hospital ID." });
    }

    const hospital = await Hospital.findById(id);
    if (!hospital) {
      return res.status(404).json({ success: false, message: "Hospital not found." });
    }

    const fields = ["name", "type", "email", "phone", "website", "totalBeds", "availableBeds"];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) hospital[f] = req.body[f];
    });
    if (req.body.address && typeof req.body.address === "object") {
      hospital.address = { ...hospital.address.toObject(), ...req.body.address };
    }

    await hospital.save();
    return res.status(200).json({
      success: true,
      message: "Hospital updated.",
      hospital,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// DELETE /api/hospitals/:id (Admin)
async function deleteHospital(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid hospital ID." });
    }
    const deleted = await Hospital.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Hospital not found." });
    }
    return res.status(200).json({
      success: true,
      message: "Hospital removed.",
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// POST /api/hospitals/:id/departments (Admin)
async function addDepartment(req, res, next) {
  try {
    const { id } = req.params;
    const { name, headName, floor, extension, activeDoctors, status } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: "Department name is required." });
    }

    const hospital = await Hospital.findById(id);
    if (!hospital) {
      return res.status(404).json({ success: false, message: "Hospital not found." });
    }

    hospital.departments.push({
      name: String(name).trim(),
      headName: headName ? String(headName).trim() : "",
      floor: floor ? String(floor).trim() : "",
      extension: extension ? String(extension).trim() : "",
      activeDoctors: Math.max(0, Number(activeDoctors) || 0),
      status: status === "Maintenance" ? "Maintenance" : "Active",
    });

    await hospital.save();
    return res.status(201).json({
      success: true,
      message: "Department added.",
      hospital,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// DELETE /api/hospitals/:id/departments/:deptId (Admin)
async function deleteDepartment(req, res, next) {
  try {
    const { id, deptId } = req.params;
    const hospital = await Hospital.findById(id);
    if (!hospital) {
      return res.status(404).json({ success: false, message: "Hospital not found." });
    }
    hospital.departments.pull({ _id: deptId });
    await hospital.save();
    return res.status(200).json({
      success: true,
      message: "Department removed.",
      hospital,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// POST /api/hospitals/:id/staff (Admin)
async function addStaff(req, res, next) {
  try {
    const { id } = req.params;
    const { fullName, role, department, email, phone, shift, status } = req.body;
    if (!fullName || !String(fullName).trim()) {
      return res.status(400).json({ success: false, message: "Staff name is required." });
    }

    const hospital = await Hospital.findById(id);
    if (!hospital) {
      return res.status(404).json({ success: false, message: "Hospital not found." });
    }

    hospital.staff.push({
      fullName: String(fullName).trim(),
      role: role || "Nurse",
      department: department ? String(department).trim() : "",
      email: email ? String(email).trim() : "",
      phone: phone ? String(phone).trim() : "",
      shift: shift || "Morning",
      status: status || "Active",
    });

    await hospital.save();
    return res.status(201).json({
      success: true,
      message: "Staff member added.",
      hospital,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// PUT /api/hospitals/:id/staff/:staffId (Admin)
async function updateStaff(req, res, next) {
  try {
    const { id, staffId } = req.params;
    const hospital = await Hospital.findById(id);
    if (!hospital) {
      return res.status(404).json({ success: false, message: "Hospital not found." });
    }
    const member = hospital.staff.id(staffId);
    if (!member) {
      return res.status(404).json({ success: false, message: "Staff member not found." });
    }

    ["fullName", "role", "department", "email", "phone", "shift", "status"].forEach((f) => {
      if (req.body[f] !== undefined) member[f] = req.body[f];
    });

    await hospital.save();
    return res.status(200).json({
      success: true,
      message: "Staff member updated.",
      hospital,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// DELETE /api/hospitals/:id/staff/:staffId (Admin)
async function deleteStaff(req, res, next) {
  try {
    const { id, staffId } = req.params;
    const hospital = await Hospital.findById(id);
    if (!hospital) {
      return res.status(404).json({ success: false, message: "Hospital not found." });
    }
    hospital.staff.pull({ _id: staffId });
    await hospital.save();
    return res.status(200).json({
      success: true,
      message: "Staff member removed.",
      hospital,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

module.exports = {
  getOverview,
  listHospitals,
  createHospital,
  updateHospital,
  deleteHospital,
  addDepartment,
  deleteDepartment,
  addStaff,
  updateStaff,
  deleteStaff,
};
