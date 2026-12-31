const express = require("express");
const {
  summarizeReport,
  recommendAppointments,
  recommendDoctors,
  adminAssist,
  getHealthTrends,
} = require("../controllers/aiController");

const router = express.Router();

router.post("/summarize-report", summarizeReport);
router.post("/recommend-appointments", recommendAppointments);
router.post("/recommend-doctors", recommendDoctors);
router.post("/admin-assist", adminAssist);
router.get("/health-trends", getHealthTrends);

module.exports = router;
