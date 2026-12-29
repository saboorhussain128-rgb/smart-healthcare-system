const express = require("express");
const healthRoutes = require("./healthRoutes");

const router = express.Router();

router.use("/health", healthRoutes);

// Future phases will register routes here:
// Phase 3: router.use("/auth", authRoutes);
// Phase 4: router.use("/patients", patientRoutes);
// Phase 5: router.use("/doctors", doctorRoutes);
// Phase 6: router.use("/appointments", appointmentRoutes);
// Phase 7: router.use("/records", recordRoutes);
// Phase 8: router.use("/hospitals", hospitalRoutes);

module.exports = router;
