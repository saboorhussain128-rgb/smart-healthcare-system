const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    actorEmail: { type: String, trim: true, default: "" },
    actorRole: { type: String, trim: true, default: "anonymous" },
    action: {
      type: String,
      required: true,
      index: true,
    },
    resourceType: {
      type: String,
      trim: true,
      default: "System",
    },
    resourceId: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["success", "failure", "denied"],
      default: "success",
      index: true,
    },
    ipAddress: { type: String, trim: true, default: "" },
    userAgent: { type: String, trim: true, default: "" },
    details: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model("AuditLog", auditLogSchema);
