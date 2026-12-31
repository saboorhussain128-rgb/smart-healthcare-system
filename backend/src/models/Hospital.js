const crypto = require("crypto");
const mongoose = require("mongoose");

function generateHospitalCode() {
  return `HS-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Department name is required"],
      trim: true,
      maxlength: 80,
    },
    headName: { type: String, trim: true, default: "" },
    floor: { type: String, trim: true, default: "" },
    extension: { type: String, trim: true, default: "" },
    activeDoctors: { type: Number, min: 0, default: 0 },
    status: {
      type: String,
      enum: ["Active", "Maintenance"],
      default: "Active",
    },
  },
  { timestamps: true }
);

const staffSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, "Staff member name is required"],
      trim: true,
      maxlength: 80,
    },
    role: {
      type: String,
      enum: ["Doctor", "Nurse", "Receptionist", "Pharmacist", "Lab Technician", "Manager", "Other"],
      default: "Nurse",
    },
    department: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    shift: {
      type: String,
      enum: ["Morning", "Evening", "Night"],
      default: "Morning",
    },
    status: {
      type: String,
      enum: ["Active", "On Leave", "Inactive"],
      default: "Active",
    },
  },
  { timestamps: true }
);

const hospitalSchema = new mongoose.Schema(
  {
    hospitalCode: {
      type: String,
      unique: true,
      default: generateHospitalCode,
    },
    name: {
      type: String,
      required: [true, "Hospital name is required"],
      trim: true,
      maxlength: 120,
    },
    registrationNumber: {
      type: String,
      required: [true, "Registration number is required"],
      unique: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["Multi-Specialty", "Clinic", "Diagnostic Center", "Teaching Hospital", "Other"],
      default: "Multi-Specialty",
    },
    email: { type: String, trim: true, lowercase: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    website: { type: String, trim: true, default: "" },
    address: {
      street: { type: String, trim: true, default: "" },
      city: { type: String, trim: true, default: "" },
      state: { type: String, trim: true, default: "" },
      postalCode: { type: String, trim: true, default: "" },
    },
    totalBeds: { type: Number, min: 0, default: 0 },
    availableBeds: { type: Number, min: 0, default: 0 },
    departments: { type: [departmentSchema], default: [] },
    staff: { type: [staffSchema], default: [] },
    isActive: { type: Boolean, default: true },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Hospital", hospitalSchema);
