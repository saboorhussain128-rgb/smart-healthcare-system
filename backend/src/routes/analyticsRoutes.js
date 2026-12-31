const express = require("express");
const {
  getExecutiveAnalytics,
  exportSummaryCsv,
} = require("../controllers/analyticsController");
const {
  requireDatabase,
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireDatabase, protect);
router.get("/executive", authorizeRoles("doctor", "admin"), getExecutiveAnalytics);
router.get("/export-csv", authorizeRoles("admin"), exportSummaryCsv);

module.exports = router;
