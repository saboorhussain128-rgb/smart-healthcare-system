const express = require("express");
const healthRoutes = require("./healthRoutes");
const authRoutes = require("./authRoutes");
const patientRoutes = require("./patientRoutes");
const doctorRoutes = require("./doctorRoutes");
const appointmentRoutes = require("./appointmentRoutes");
const recordRoutes = require("./recordRoutes");

const router = express.Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/patients", patientRoutes);
router.use("/doctors", doctorRoutes);
router.use("/appointments", appointmentRoutes);
router.use("/records", recordRoutes);

// Future phases will register routes here:
// Phase 8: router.use("/hospitals", hospitalRoutes);
// Phase 6: router.use("/appointments", appointmentRoutes);
// Phase 7: router.use("/records", recordRoutes);
// Phase 8: router.use("/hospitals", hospitalRoutes);

module.exports = router;
