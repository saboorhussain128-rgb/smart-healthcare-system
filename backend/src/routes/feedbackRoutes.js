const express = require("express");
const {
  submitFeedback,
  listFeedback,
  updateFeedbackStatus,
} = require("../controllers/feedbackController");
const {
  requireDatabase,
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireDatabase);

router.post("/", submitFeedback);
router.get("/", protect, authorizeRoles("admin"), listFeedback);
router.put("/:id/status", protect, authorizeRoles("admin"), updateFeedbackStatus);

module.exports = router;
