const express = require("express");
const {
  createAppointment,
  getMyAppointments,
  getDoctorQueue,
  rescheduleAppointment,
  cancelAppointment,
  updateAppointmentStatus,
} = require("../controllers/appointmentController");
const {
  requireDatabase,
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireDatabase, protect);

router.post("/", authorizeRoles("patient", "admin"), createAppointment);
router.get("/my", getMyAppointments);
router.get("/queue", authorizeRoles("doctor", "admin"), getDoctorQueue);
router.put("/:id/reschedule", rescheduleAppointment);
router.put("/:id/cancel", cancelAppointment);
router.put(
  "/:id/status",
  authorizeRoles("doctor", "admin"),
  updateAppointmentStatus
);

module.exports = router;
