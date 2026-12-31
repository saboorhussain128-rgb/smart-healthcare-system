const crypto = require("crypto");
const mongoose = require("mongoose");

function generatePatientCode() {
  return `PT-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

const medicalHistoryEntrySchema = new mongoose.Schema(
  {
    condition: {
      type: String,
      required: [true, "Condition or event name is required"],
      trim: true,
      maxlength: [120, "Condition cannot exceed 120 characters"],
    },
    type: {
      type: String,
      enum: ["Diagnosis", "Surgery", "Allergy", "Hospitalization", "Vaccination", "Other"],
      default: "Diagnosis",
    },
    diagnosedDate: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["Active", "Managed", "Resolved"],
      default: "Active",
    },
    doctorName: {
      type: String,
      trim: true,
      default: "",
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, "Notes cannot exceed 500 characters"],
      default: "",
    },
  },
  { timestamps: true }
);

const familyMemberSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, "Family member name is required"],
      trim: true,
      maxlength: [80, "Name cannot exceed 80 characters"],
    },
    relation: {
      type: String,
      enum: ["Spouse", "Child", "Parent", "Sibling", "Other"],
      default: "Other",
    },
    dateOfBirth: {
      type: String,
      trim: true,
      default: "",
    },
    gender: {
      type: String,
      enum: ["Male", "Female", "Other", "Prefer not to say"],
      default: "Prefer not to say",
    },
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"],
      default: "Unknown",
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    allergies: {
      type: String,
      trim: true,
      default: "",
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [300, "Notes cannot exceed 300 characters"],
      default: "",
    },
  },
  { timestamps: true }
);

const patientProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    patientCode: {
      type: String,
      unique: true,
      default: generatePatientCode,
    },
    dateOfBirth: {
      type: String,
      trim: true,
      default: "",
    },
    gender: {
      type: String,
      enum: ["Male", "Female", "Other", "Prefer not to say"],
      default: "Prefer not to say",
    },
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"],
      default: "Unknown",
    },
    heightCm: {
      type: Number,
      min: 0,
      max: 300,
      default: null,
    },
    weightKg: {
      type: Number,
      min: 0,
      max: 500,
      default: null,
    },
    address: {
      street: { type: String, trim: true, default: "" },
      city: { type: String, trim: true, default: "" },
      state: { type: String, trim: true, default: "" },
      postalCode: { type: String, trim: true, default: "" },
    },
    emergencyContact: {
      name: { type: String, trim: true, default: "" },
      relation: { type: String, trim: true, default: "" },
      phone: { type: String, trim: true, default: "" },
    },
    allergies: {
      type: [String],
      default: [],
    },
    chronicConditions: {
      type: [String],
      default: [],
    },
    medicalHistory: {
      type: [medicalHistoryEntrySchema],
      default: [],
    },
    familyMembers: {
      type: [familyMemberSchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PatientProfile", patientProfileSchema);
