const crypto = require("crypto");
const Notification = require("../models/Notification");
const Payment = require("../models/Payment");
const Appointment = require("../models/Appointment");
const DoctorProfile = require("../models/DoctorProfile");
const MedicalRecord = require("../models/MedicalRecord");
const User = require("../models/User");

const EMERGENCY_KEYWORDS = [
  "chest pain",
  "can't breathe",
  "cannot breathe",
  "shortness of breath",
  "difficulty breathing",
  "stroke",
  "face drooping",
  "unconscious",
  "severe bleeding",
  "overdose",
  "heart attack",
  "suicidal",
];

const SPECIALTY_RULES = [
  { keywords: ["heart", "bp", "blood pressure", "palpitation", "ecg"], specialty: "Cardiology", advice: "A cardiologist can evaluate blood pressure, heart rhythm, and ECG results." },
  { keywords: ["headache", "migraine", "dizzy", "numb", "seizure"], specialty: "Neurology", advice: "Consider scheduling a neurology review if headaches or dizziness recur." },
  { keywords: ["child", "baby", "kid", "infant", "vaccine"], specialty: "Pediatrics", advice: "A pediatrician can help with child symptoms, growth tracking, and vaccinations." },
  { keywords: ["knee", "back pain", "joint", "fracture", "bone", "sprain"], specialty: "Orthopedics", advice: "An orthopedic specialist can assess joint pain, posture, and mobility issues." },
  { keywords: ["skin", "rash", "acne", "itch", "allergy", "hair"], specialty: "Dermatology", advice: "A dermatologist can diagnose skin rashes, allergies, and irritation safely." },
  { keywords: ["fever", "cold", "cough", "flu", "sore throat", "tired"], specialty: "General Medicine", advice: "Rest, stay hydrated, monitor your temperature, and consult General Medicine if symptoms persist over 48 hours." },
];

// POST /api/advanced/video/room
async function createVideoRoom(req, res) {
  const { title = "SmartCare Video Consultation", appointmentId = "" } = req.body || {};
  const roomSlug = `SmartCare-${crypto.randomUUID().slice(0, 12)}`;
  const joinUrl = `https://meet.jit.si/${roomSlug}`;

  await Notification.create({
    recipient: req.user._id,
    title: "Video room created",
    message: `${title} is ready to join.`,
    type: "video",
    link: "/hub",
  }).catch(() => {});

  return res.status(201).json({
    success: true,
    room: {
      roomId: roomSlug,
      title,
      appointmentId,
      joinUrl,
      provider: "Jitsi Meet (No install required)",
      createdBy: req.user.fullName,
      createdAt: new Date().toISOString(),
    },
  });
}

// GET /api/advanced/notifications
async function getNotifications(req, res, next) {
  try {
    const notifications = await Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);
    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return res.status(200).json({
      success: true,
      unreadCount,
      notifications,
    });
  } catch (error) {
    return next(error);
  }
}

// POST /api/advanced/notifications
async function createNotification(req, res, next) {
  try {
    const { title, message, type = "system", recipientId } = req.body;
    if (!title || !message) {
      return res.status(400).json({
        success: false,
        message: "title and message are required.",
      });
    }

    const target =
      req.user.role === "admin" && recipientId ? recipientId : req.user._id;

    const notification = await Notification.create({
      recipient: target,
      title: String(title).trim(),
      message: String(message).trim(),
      type,
    });

    return res.status(201).json({
      success: true,
      notification,
    });
  } catch (error) {
    return next(error);
  }
}

// PUT /api/advanced/notifications/:id/read
async function markNotificationRead(req, res, next) {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notification) {
      return res.status(404).json({ success: false, message: "Notification not found." });
    }
    return res.status(200).json({ success: true, notification });
  } catch (error) {
    return next(error);
  }
}

// PUT /api/advanced/notifications/read-all
async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { isRead: true }
    );
    return res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/advanced/payments
async function getPayments(req, res, next) {
  try {
    const filter = req.user.role === "admin" ? {} : { patient: req.user._id };
    const payments = await Payment.find(filter)
      .populate("patient", "fullName email")
      .populate("doctor", "fullName specialty")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: payments.length,
      payments,
    });
  } catch (error) {
    return next(error);
  }
}

// POST /api/advanced/payments (Sandbox Checkout — never stores real card numbers)
async function createSandboxPayment(req, res, next) {
  try {
    const {
      amount,
      description = "Medical Consultation Fee",
      method = "Sandbox Card",
      appointmentId,
    } = req.body;

    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Payment amount must be greater than zero.",
      });
    }

    const payment = await Payment.create({
      patient: req.user._id,
      appointment: appointmentId || null,
      description: String(description).trim(),
      amount: numericAmount,
      method,
      status: "Paid",
    });

    await Notification.create({
      recipient: req.user._id,
      title: "Payment receipt ready",
      message: `Sandbox payment of $${numericAmount.toFixed(2)} confirmed (${payment.receiptCode}).`,
      type: "payment",
      link: "/hub",
    }).catch(() => {});

    return res.status(201).json({
      success: true,
      message: `Sandbox payment recorded (${payment.receiptCode}).`,
      payment,
    });
  } catch (error) {
    return next(error);
  }
}

// POST /api/advanced/assistant/chat (Informational triage helper — not a diagnosis)
async function assistantChat(req, res) {
  const message = String(req.body?.message || "").trim();
  if (!message) {
    return res.status(400).json({
      success: false,
      message: "Please enter a question or symptom description.",
    });
  }

  const lower = message.toLowerCase();
  const isEmergency = EMERGENCY_KEYWORDS.some((kw) => lower.includes(kw));

  if (isEmergency) {
    return res.status(200).json({
      success: true,
      reply: {
        urgency: "emergency",
        suggestedSpecialty: "Emergency Care",
        text: "Your message mentions symptoms that may be urgent. Please seek immediate medical attention or call your local emergency number right away rather than relying on an online assistant.",
        disclaimer:
          "Informational guidance only — not a medical diagnosis.",
      },
    });
  }

  const match = SPECIALTY_RULES.find((rule) =>
    rule.keywords.some((kw) => lower.includes(kw))
  );

  const text = match
    ? `${match.advice} You can browse available ${match.specialty} specialists from Find Doctors and book an in-clinic or video slot.`
    : "I can help point you to the right department, prepare questions for your doctor, or explain how SmartCare works. For symptoms, try mentioning keywords like fever, headache, skin rash, joint pain, or blood pressure.";

  return res.status(200).json({
    success: true,
    reply: {
      urgency: match ? "routine" : "info",
      suggestedSpecialty: match ? match.specialty : "General Medicine",
      text,
      disclaimer:
        "Informational triage helper only — not a substitute for professional medical advice or diagnosis.",
    },
  });
}

// GET /api/advanced/analytics (Doctor & Admin)
async function getAnalytics(_req, res, next) {
  try {
    const [
      statusAgg,
      specialtyAgg,
      paymentAgg,
      totalUsers,
      totalRecords,
      totalAppointments,
    ] = await Promise.all([
      Appointment.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      DoctorProfile.aggregate([
        { $group: { _id: "$specialty", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
      Payment.aggregate([
        { $match: { status: "Paid" } },
        { $group: { _id: null, totalRevenue: { $sum: "$amount" }, count: { $sum: 1 } } },
      ]),
      User.countDocuments(),
      MedicalRecord.countDocuments(),
      Appointment.countDocuments(),
    ]);

    return res.status(200).json({
      success: true,
      analytics: {
        totals: {
          users: totalUsers,
          appointments: totalAppointments,
          records: totalRecords,
          revenue: paymentAgg[0]?.totalRevenue || 0,
          paidInvoices: paymentAgg[0]?.count || 0,
        },
        appointmentsByStatus: statusAgg.map((i) => ({
          label: i._id,
          count: i.count,
        })),
        doctorsBySpecialty: specialtyAgg.map((i) => ({
          label: i._id || "General Medicine",
          count: i.count,
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createVideoRoom,
  getNotifications,
  createNotification,
  markNotificationRead,
  markAllNotificationsRead,
  getPayments,
  createSandboxPayment,
  assistantChat,
  getAnalytics,
};
