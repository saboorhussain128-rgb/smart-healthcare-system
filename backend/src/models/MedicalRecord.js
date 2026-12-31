const mongoose = require("mongoose");
const { encryptText, decryptText } = require("../utils/encryption");

const medicationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    dosage: { type: String, trim: true, default: "" },
    frequency: { type: String, trim: true, default: "" },
    duration: { type: String, trim: true, default: "" },
    instructions: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const fileMetaSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true, trim: true },
    storedName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true, trim: true },
    sizeBytes: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const medicalRecordSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    recordType: {
      type: String,
      enum: ["Prescription", "Lab Report", "Medical History", "Scan", "Other"],
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Record title is required"],
      trim: true,
      maxlength: [140, "Title cannot exceed 140 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
      default: "",
    },
    recordDate: {
      type: String,
      trim: true,
      default: () => new Date().toISOString().slice(0, 10),
    },
    labName: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["Active", "Ready", "Pending", "Completed", "Archived"],
      default: "Ready",
    },
    medications: {
      type: [medicationSchema],
      default: [],
    },
    file: {
      type: fileMetaSchema,
      default: null,
    },
    isConfidential: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

medicalRecordSchema.pre("save", function encryptSensitiveFields(next) {
  if (this.isModified("description") && this.description) {
    this.description = encryptText(this.description);
  }
  return next();
});

medicalRecordSchema.set("toJSON", {
  transform(_doc, ret) {
    if (ret.description) {
      ret.description = decryptText(ret.description);
    }
    // Never leak internal server-generated disk filename in public JSON
    if (ret.file) {
      ret.file = {
        originalName: ret.file.originalName,
        mimeType: ret.file.mimeType,
        sizeBytes: ret.file.sizeBytes,
        hasFile: true,
      };
    }
    delete ret.__v;
    return ret;
  },
});

// Compound indexes for fast patient timeline queries (Phase 16)
medicalRecordSchema.index({ patient: 1, recordType: 1, recordDate: -1 });
medicalRecordSchema.index({ doctor: 1, createdAt: -1 });

module.exports = mongoose.model("MedicalRecord", medicalRecordSchema);
