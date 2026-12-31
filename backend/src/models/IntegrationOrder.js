const crypto = require("crypto");
const mongoose = require("mongoose");

function generateOrderCode(prefix = "INT") {
  return `${prefix}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

const integrationOrderSchema = new mongoose.Schema(
  {
    orderCode: {
      type: String,
      unique: true,
      default: () => generateOrderCode("INT"),
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "pharmacy",
        "laboratory",
        "ambulance",
        "insurance",
        "payment_gateway",
        "hms_sync",
      ],
      required: true,
      index: true,
    },
    providerName: { type: String, trim: true, default: "SmartCare Sandbox" },
    externalRef: {
      type: String,
      trim: true,
      default: () => `SBX-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    },
    status: {
      type: String,
      enum: [
        "Pending",
        "Confirmed",
        "Dispatched",
        "In Progress",
        "Approved",
        "Completed",
        "Cancelled",
      ],
      default: "Confirmed",
    },
    estimatedCost: { type: Number, min: 0, default: 0 },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    notes: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("IntegrationOrder", integrationOrderSchema);
