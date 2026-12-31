const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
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
      required: true,
      index: true,
    },
    doctorProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DoctorProfile",
      default: null,
    },
    appointmentDate: {
      type: String, // YYYY-MM-DD
      required: [true, "Appointment date is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format"],
      index: true,
    },
    timeSlot: {
      type: String, // e.g. "10:30" or "4:30 PM"
      required: [true, "Time slot is required"],
      trim: true,
    },
    mode: {
      type: String,
      enum: ["In-Clinic", "Video"],
      default: "In-Clinic",
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [300, "Reason cannot exceed 300 characters"],
      default: "",
    },
    familyMemberName: {
      type: String,
      trim: true,
      default: "",
    },
    tokenNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    queueToken: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "In Consult", "Completed", "Cancelled"],
      default: "Confirmed",
      index: true,
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: "",
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

// Prevent double-booking active slots for the same doctor/date/time
appointmentSchema.index(
  { doctor: 1, appointmentDate: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["Pending", "Confirmed", "In Consult"] },
    },
  }
);

module.exports = mongoose.model("Appointment", appointmentSchema);
