const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const MedicalRecord = require("../models/MedicalRecord");
const User = require("../models/User");
const { RECORDS_UPLOAD_DIR } = require("../middleware/uploadMiddleware");
const { logAuditEvent } = require("../utils/auditLogger");

function safeDeleteDiskFile(storedName) {
  if (!storedName) return;
  const resolved = path.resolve(RECORDS_UPLOAD_DIR, path.basename(storedName));
  if (!resolved.startsWith(RECORDS_UPLOAD_DIR + path.sep)) return;
  fs.unlink(resolved, () => {});
}

function parseMedications(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function populateRecord(query) {
  return query
    .populate("patient", "fullName email role")
    .populate("doctor", "fullName specialty role")
    .populate("uploadedBy", "fullName role");
}

function canAccessRecord(record, user) {
  if (user.role === "admin") return true;
  if (record.patient.toString() === user._id.toString()) return true;
  if (record.doctor && record.doctor.toString() === user._id.toString()) return true;
  if (record.uploadedBy.toString() === user._id.toString()) return true;
  return false;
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

// GET /api/records/my?type=Prescription|Lab Report|...
async function getMyRecords(req, res, next) {
  try {
    const filter = {};
    if (req.user.role === "patient") {
      filter.patient = req.user._id;
    } else if (req.user.role === "doctor") {
      filter.$or = [{ doctor: req.user._id }, { uploadedBy: req.user._id }];
    }

    if (req.query.type) {
      filter.recordType = String(req.query.type).trim();
    }

    const records = await populateRecord(
      MedicalRecord.find(filter).sort({ recordDate: -1, createdAt: -1 })
    );

    logAuditEvent({
      req,
      action: "RECORD_VIEWED",
      resourceType: "MedicalRecord",
      resourceId: patientId,
      status: "success",
      details: `Viewed ${records.length} record(s) for patient`,
    });

    return res.status(200).json({
      success: true,
      count: records.length,
      records,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// GET /api/records/patient/:patientId
async function getRecordsByPatient(req, res, next) {
  try {
    const { patientId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      return res.status(400).json({ success: false, message: "Invalid patient ID." });
    }

    const isOwner = req.user._id.toString() === patientId;
    const isStaff = ["doctor", "admin"].includes(req.user.role);
    if (!isOwner && !isStaff) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You cannot view another patient's medical records.",
      });
    }

    const filter = { patient: patientId };
    if (req.query.type) {
      filter.recordType = String(req.query.type).trim();
    }

    const records = await populateRecord(
      MedicalRecord.find(filter).sort({ recordDate: -1, createdAt: -1 })
    );

    logAuditEvent({
      req,
      action: "RECORD_VIEWED",
      resourceType: "MedicalRecord",
      resourceId: patientId,
      status: "success",
      details: `Viewed ${records.length} record(s) for patient`,
    });

    return res.status(200).json({
      success: true,
      count: records.length,
      records,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// POST /api/records (supports JSON or multipart/form-data with optional file)
async function createRecord(req, res, next) {
  try {
    const {
      patientId,
      recordType,
      title,
      description = "",
      recordDate,
      labName = "",
      status,
      medications,
    } = req.body;

    if (!title || !recordType) {
      if (req.file) safeDeleteDiskFile(req.file.filename);
      return res.status(400).json({
        success: false,
        message: "recordType and title are required.",
      });
    }

    let targetPatientId = req.user._id;
    let doctorId = null;

    if (req.user.role === "patient") {
      // Patients can only upload records for themselves
      targetPatientId = req.user._id;
    } else {
      if (!patientId || !mongoose.Types.ObjectId.isValid(patientId)) {
        if (req.file) safeDeleteDiskFile(req.file.filename);
        return res.status(400).json({
          success: false,
          message: "Valid patientId is required for doctor/admin records.",
        });
      }
      const patientUser = await User.findById(patientId);
      if (!patientUser) {
        if (req.file) safeDeleteDiskFile(req.file.filename);
        return res.status(404).json({
          success: false,
          message: "Target patient account not found.",
        });
      }
      targetPatientId = patientUser._id;
      doctorId = req.user._id;
    }

    const parsedMeds = parseMedications(medications).filter(
      (m) => m && String(m.name || "").trim()
    );

    const fileMeta = req.file
      ? {
          originalName: req.file.originalname,
          storedName: req.file.filename,
          mimeType: req.file.mimetype,
          sizeBytes: req.file.size,
        }
      : null;

    const defaultStatus = recordType === "Prescription" ? "Active" : "Ready";

    const created = await MedicalRecord.create({
      patient: targetPatientId,
      doctor: doctorId,
      uploadedBy: req.user._id,
      recordType,
      title: String(title).trim(),
      description: String(description).trim(),
      recordDate: recordDate || new Date().toISOString().slice(0, 10),
      labName: String(labName).trim(),
      status: status || defaultStatus,
      medications: parsedMeds.map((m) => ({
        name: String(m.name).trim(),
        dosage: String(m.dosage || "").trim(),
        frequency: String(m.frequency || "").trim(),
        duration: String(m.duration || "").trim(),
        instructions: String(m.instructions || "").trim(),
      })),
      file: fileMeta,
    });

    const record = await populateRecord(MedicalRecord.findById(created._id));

    logAuditEvent({
      req,
      action: "RECORD_CREATED",
      resourceType: "MedicalRecord",
      resourceId: created._id,
      status: "success",
      details: `Created ${recordType}: ${title}`,
    });

    return res.status(201).json({
      success: true,
      message: `${recordType} saved securely.`,
      record,
    });
  } catch (error) {
    if (req.file) safeDeleteDiskFile(req.file.filename);
    return handleError(error, res, next);
  }
}

// GET /api/records/:id/download (Authenticated, ownership-checked)
async function downloadRecordFile(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid record ID." });
    }

    const record = await MedicalRecord.findById(id);
    if (!record) {
      return res.status(404).json({ success: false, message: "Record not found." });
    }

    if (!canAccessRecord(record, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You do not have permission to download this file.",
      });
    }

    if (!record.file || !record.file.storedName) {
      return res.status(404).json({
        success: false,
        message: "No file attached to this medical record.",
      });
    }

    const filePath = path.resolve(
      RECORDS_UPLOAD_DIR,
      path.basename(record.file.storedName)
    );
    if (!filePath.startsWith(RECORDS_UPLOAD_DIR + path.sep) || !fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: "Stored file could not be found.",
      });
    }

    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Type", record.file.mimeType || "application/octet-stream");
    const safeName = record.file.originalName.replace(/["\r\n]/g, "_");
    res.setHeader("Content-Disposition", `attachment; filename="${safeName}"`);

    logAuditEvent({
      req,
      action: "RECORD_DOWNLOADED",
      resourceType: "MedicalRecord",
      resourceId: record._id,
      status: "success",
      details: `Downloaded file: ${safeName}`,
    });

    return res.sendFile(filePath);
  } catch (error) {
    return handleError(error, res, next);
  }
}

// DELETE /api/records/:id
async function deleteRecord(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid record ID." });
    }

    const record = await MedicalRecord.findById(id);
    if (!record) {
      return res.status(404).json({ success: false, message: "Record not found." });
    }

    const isUploader = record.uploadedBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "admin";
    if (!isUploader && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Only the uploader or an admin can delete this medical record.",
      });
    }

    if (record.file?.storedName) {
      safeDeleteDiskFile(record.file.storedName);
    }

    await record.deleteOne();

    logAuditEvent({
      req,
      action: "RECORD_DELETED",
      resourceType: "MedicalRecord",
      resourceId: id,
      status: "success",
      details: `Deleted ${record.recordType}: ${record.title}`,
    });

    return res.status(200).json({
      success: true,
      message: "Medical record deleted.",
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

module.exports = {
  getMyRecords,
  getRecordsByPatient,
  createRecord,
  downloadRecordFile,
  deleteRecord,
};
