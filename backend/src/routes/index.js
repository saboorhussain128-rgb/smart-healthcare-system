const express = require("express");
const healthRoutes = require("./healthRoutes");
const authRoutes = require("./authRoutes");
const patientRoutes = require("./patientRoutes");
const doctorRoutes = require("./doctorRoutes");
const appointmentRoutes = require("./appointmentRoutes");
const recordRoutes = require("./recordRoutes");
const hospitalRoutes = require("./hospitalRoutes");
const advancedRoutes = require("./advancedRoutes");
const securityRoutes = require("./securityRoutes");
const integrationRoutes = require("./integrationRoutes");
const aiRoutes = require("./aiRoutes");
const realtimeRoutes = require("./realtimeRoutes");
const analyticsRoutes = require("./analyticsRoutes");
const feedbackRoutes = require("./feedbackRoutes");

const router = express.Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/patients", patientRoutes);
router.use("/doctors", doctorRoutes);
router.use("/appointments", appointmentRoutes);
router.use("/records", recordRoutes);
router.use("/hospitals", hospitalRoutes);
router.use("/advanced", advancedRoutes);
router.use("/security", securityRoutes);
router.use("/integrations", integrationRoutes);
router.use("/ai", aiRoutes);
router.use("/realtime", realtimeRoutes);
router.use("/analytics", analyticsRoutes);
router.use("/feedback", feedbackRoutes);
// Phase 6: router.use("/appointments", appointmentRoutes);
// Phase 7: router.use("/records", recordRoutes);
// Phase 8: router.use("/hospitals", hospitalRoutes);

module.exports = router;
