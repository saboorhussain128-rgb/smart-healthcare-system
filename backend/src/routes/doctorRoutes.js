const express = require("express");
const {
  listDoctors,
  getSpecializations,
  getMyProfile,
  updateMyProfile,
  updateAvailability,
  updateSchedule,
  getDoctorById,
} = require("../controllers/doctorController");
const {
  requireDatabase,
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const { createResponseCache } = require("../middleware/performanceMiddleware");

const router = express.Router();

router.use(requireDatabase);

// Public doctor discovery routes (must stay above /:id) — cached 30s for fast repeat reads
router.get("/", createResponseCache({ ttlMs: 30 * 1000 }), listDoctors);
router.get(
  "/specializations",
  createResponseCache({ ttlMs: 60 * 1000 }),
  getSpecializations
);

// Authenticated doctor self-management routes
router.get("/me", protect, authorizeRoles("doctor", "admin"), getMyProfile);
router.put("/me", protect, authorizeRoles("doctor", "admin"), updateMyProfile);
router.put(
  "/me/availability",
  protect,
  authorizeRoles("doctor", "admin"),
  updateAvailability
);
router.put(
  "/me/schedule",
  protect,
  authorizeRoles("doctor", "admin"),
  updateSchedule
);

// Public single doctor lookup
router.get("/:id", getDoctorById);

module.exports = router;
