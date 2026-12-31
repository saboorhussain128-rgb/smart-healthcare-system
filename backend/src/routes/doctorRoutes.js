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

const router = express.Router();

router.use(requireDatabase);

// Public doctor discovery routes (must stay above /:id)
router.get("/", listDoctors);
router.get("/specializations", getSpecializations);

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
