const mongoose = require("mongoose");

const feedbackSchema = new mongoose.Schema(
  {
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    name: { type: String, trim: true, default: "Anonymous" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    category: {
      type: String,
      enum: ["Pilot Feedback", "Bug Report", "Feature Request", "UI/UX", "Other"],
      default: "Pilot Feedback",
    },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    page: { type: String, trim: true, default: "/" },
    message: {
      type: String,
      required: [true, "Feedback message is required"],
      trim: true,
      maxlength: [1000, "Message cannot exceed 1000 characters"],
    },
    status: {
      type: String,
      enum: ["New", "Triaged", "Resolved"],
      default: "New",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Feedback", feedbackSchema);
