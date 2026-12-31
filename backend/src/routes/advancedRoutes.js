const express = require("express");
const {
  createVideoRoom,
  getNotifications,
  createNotification,
  markNotificationRead,
  markAllNotificationsRead,
  getPayments,
  createSandboxPayment,
  assistantChat,
  getAnalytics,
} = require("../controllers/advancedController");
const {
  requireDatabase,
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// AI Health Assistant works even without DB (stateless informational helper)
router.post("/assistant/chat", assistantChat);

// Authenticated + DB-backed routes
router.use(requireDatabase, protect);

// Video consultation rooms
router.post("/video/room", createVideoRoom);

// Notifications
router.get("/notifications", getNotifications);
router.post("/notifications", createNotification);
router.put("/notifications/read-all", markAllNotificationsRead);
router.put("/notifications/:id/read", markNotificationRead);

// Sandbox payments & invoices
router.get("/payments", getPayments);
router.post("/payments", createSandboxPayment);

// Analytics (Doctor & Admin)
router.get("/analytics", authorizeRoles("doctor", "admin"), getAnalytics);

module.exports = router;
