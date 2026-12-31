const express = require("express");
const {
  register,
  login,
  getMe,
  changePassword,
} = require("../controllers/authController");
const {
  requireDatabase,
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Public auth endpoints (require MongoDB connection)
router.post("/register", requireDatabase, register);
router.post("/login", requireDatabase, login);

// Authenticated endpoints
router.get("/me", requireDatabase, protect, getMe);
router.post("/change-password", requireDatabase, protect, changePassword);

// Role-based access verification endpoints
router.get(
  "/rbac-check/patient",
  requireDatabase,
  protect,
  authorizeRoles("patient", "admin"),
  (req, res) => {
    res.json({
      success: true,
      message: "Patient RBAC access granted.",
      role: req.user.role,
    });
  }
);

router.get(
  "/rbac-check/doctor",
  requireDatabase,
  protect,
  authorizeRoles("doctor", "admin"),
  (req, res) => {
    res.json({
      success: true,
      message: "Doctor RBAC access granted.",
      role: req.user.role,
    });
  }
);

router.get(
  "/rbac-check/admin",
  requireDatabase,
  protect,
  authorizeRoles("admin"),
  (req, res) => {
    res.json({
      success: true,
      message: "Admin RBAC access granted.",
      role: req.user.role,
    });
  }
);

module.exports = router;
