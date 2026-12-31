const express = require("express");
const {
  getOverview,
  listHospitals,
  createHospital,
  updateHospital,
  deleteHospital,
  addDepartment,
  deleteDepartment,
  addStaff,
  updateStaff,
  deleteStaff,
} = require("../controllers/hospitalController");
const {
  requireDatabase,
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireDatabase);

// Public hospital directory
router.get("/", listHospitals);

// Admin-only management routes
router.use(protect, authorizeRoles("admin"));

router.get("/overview", getOverview);
router.post("/", createHospital);
router.put("/:id", updateHospital);
router.delete("/:id", deleteHospital);

router.post("/:id/departments", addDepartment);
router.delete("/:id/departments/:deptId", deleteDepartment);

router.post("/:id/staff", addStaff);
router.put("/:id/staff/:staffId", updateStaff);
router.delete("/:id/staff/:staffId", deleteStaff);

module.exports = router;
