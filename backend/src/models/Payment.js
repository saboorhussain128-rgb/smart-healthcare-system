const crypto = require("crypto");
const mongoose = require("mongoose");

function generateReceiptCode() {
  return `RCP-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

const paymentSchema = new mongoose.Schema(
  {
    receiptCode: {
      type: String,
      unique: true,
      default: generateReceiptCode,
    },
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
    },
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      default: null,
    },
    description: {
      type: String,
      trim: true,
      default: "Medical Consultation Fee",
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [1, "Amount must be greater than 0"],
    },
    currency: {
      type: String,
      default: "USD",
      uppercase: true,
      trim: true,
    },
    method: {
      type: String,
      enum: ["Sandbox Card", "UPI (Sandbox)", "Insurance", "Cash at Clinic"],
      default: "Sandbox Card",
    },
    gatewayRef: {
      type: String,
      trim: true,
      default: () => `SBX-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    },
    status: {
      type: String,
      enum: ["Pending", "Paid", "Refunded"],
      default: "Paid",
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Payment", paymentSchema);
