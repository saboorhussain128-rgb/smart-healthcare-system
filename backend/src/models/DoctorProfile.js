const crypto = require("crypto");
const mongoose = require("mongoose");

function generateDoctorCode() {
  return `DR-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function getDefaultWeeklySchedule() {
  return DAYS.map((day) => ({
    day,
    isAvailable: day !== "Sunday",
    startTime: day === "Saturday" ? "10:00" : "09:30",
    endTime: day === "Saturday" ? "13:00" : "17:00",
    slotDurationMinutes: 20,
    maxPatients: day === "Saturday" ? 8 : 16,
    mode: day === "Saturday" ? "Video" : "Both",
  }));
}

const scheduleSlotSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: DAYS,
      required: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    startTime: {
      type: String,
      trim: true,
      default: "09:30",
    },
    endTime: {
      type: String,
      trim: true,
      default: "17:00",
    },
    slotDurationMinutes: {
      type: Number,
      min: 10,
      max: 120,
      default: 20,
    },
    maxPatients: {
      type: Number,
      min: 1,
      max: 100,
      default: 16,
    },
    mode: {
      type: String,
      enum: ["In-Clinic", "Video", "Both"],
      default: "Both",
    },
  },
  { _id: false }
);

const doctorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    doctorCode: {
      type: String,
      unique: true,
      default: generateDoctorCode,
    },
    specialty: {
      type: String,
      trim: true,
      default: "General Medicine",
      index: true,
    },
    subSpecialties: {
      type: [String],
      default: [],
    },
    licenseId: {
      type: String,
      trim: true,
      default: "",
    },
    qualifications: {
      type: [String],
      default: [],
    },
    experienceYears: {
      type: Number,
      min: 0,
      max: 70,
      default: 0,
    },
    hospitalName: {
      type: String,
      trim: true,
      default: "CityCare Medical Center",
    },
    city: {
      type: String,
      trim: true,
      default: "",
    },
    consultationFee: {
      type: Number,
      min: 0,
      default: 50,
    },
    consultationModes: {
      type: [String],
      enum: ["In-Clinic", "Video"],
      default: ["In-Clinic", "Video"],
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [800, "Bio cannot exceed 800 characters"],
      default: "",
    },
    languages: {
      type: [String],
      default: ["English"],
    },
    availabilityStatus: {
      type: String,
      enum: ["Available", "Busy", "Offline"],
      default: "Available",
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 4.8,
    },
    reviewsCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    weeklySchedule: {
      type: [scheduleSlotSchema],
      default: getDefaultWeeklySchedule,
    },
  },
  { timestamps: true }
);

// Compound indexes for fast specialty/availability/rating directory queries (Phase 16)
doctorProfileSchema.index({ specialty: 1, availabilityStatus: 1, rating: -1 });
doctorProfileSchema.index({ city: 1, specialty: 1 });

module.exports = mongoose.model("DoctorProfile", doctorProfileSchema);
module.exports.DAYS = DAYS;
module.exports.getDefaultWeeklySchedule = getDefaultWeeklySchedule;
