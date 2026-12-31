const express = require("express");
const {
  getMyProfile,
  updateMyProfile,
  getMedicalHistory,
  addMedicalHistory,
  updateMedicalHistory,
  deleteMedicalHistory,
  getFamilyMembers,
  addFamilyMember,
  updateFamilyMember,
  deleteFamilyMember,
  listPatients,
  getPatientByUserId,
} = require("../controllers/patientController");
const {
  requireDatabase,
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// All patient endpoints require MongoDB and a valid JWT
router.use(requireDatabase, protect);

// Authenticated patient self-management routes
router.get("/me", authorizeRoles("patient", "admin"), getMyProfile);
router.put("/me", authorizeRoles("patient", "admin"), updateMyProfile);

router.get(
  "/me/medical-history",
  authorizeRoles("patient", "admin"),
  getMedicalHistory
);
router.post(
  "/me/medical-history",
  authorizeRoles("patient", "admin"),
  addMedicalHistory
);
router.put(
  "/me/medical-history/:entryId",
  authorizeRoles("patient", "admin"),
  updateMedicalHistory
);
router.delete(
  "/me/medical-history/:entryId",
  authorizeRoles("patient", "admin"),
  deleteMedicalHistory
);

router.get("/me/family", authorizeRoles("patient", "admin"), getFamilyMembers);
router.post("/me/family", authorizeRoles("patient", "admin"), addFamilyMember);
router.put(
  "/me/family/:memberId",
  authorizeRoles("patient", "admin"),
  updateFamilyMember
);
router.delete(
  "/me/family/:memberId",
  authorizeRoles("patient", "admin"),
  deleteFamilyMember
);

// Doctor & Admin directory routes
router.get("/", authorizeRoles("doctor", "admin"), listPatients);
router.get("/:userId", getPatientByUserId);

module.exports = router;
