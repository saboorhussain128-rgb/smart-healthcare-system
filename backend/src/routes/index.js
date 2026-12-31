const express = require("express");
const healthRoutes = require("./healthRoutes");
const authRoutes = require("./authRoutes");
const patientRoutes = require("./patientRoutes");

const router = express.Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/patients", patientRoutes);

// Future phases will register routes here:
// Phase 5: router.use("/doctors", doctorRoutes);
// Phase 6: router.use("/appointments", appointmentRoutes);
// Phase 7: router.use("/records", recordRoutes);
// Phase 8: router.use("/hospitals", hospitalRoutes);

module.exports = router;
