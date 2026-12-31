const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const DoctorProfile = require("../models/DoctorProfile");
const User = require("../models/User");
const { broadcastEvent } = require("../utils/eventBus");

function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

async function generateNextQueueToken(doctorId, appointmentDate, mode) {
  const last = await Appointment.findOne({
    doctor: doctorId,
    appointmentDate,
  })
    .sort({ tokenNumber: -1 })
    .select("tokenNumber");

  const nextNum = last ? last.tokenNumber + 1 : 1;
  const prefix = mode === "Video" ? "V" : "A";
  return {
    tokenNumber: nextNum,
    queueToken: `${prefix}-${String(nextNum).padStart(2, "0")}`,
  };
}

function populateAppointment(query) {
  return query
    .populate("patient", "fullName email phone role")
    .populate("doctor", "fullName email phone specialty role")
    .populate(
      "doctorProfile",
      "doctorCode specialty hospitalName city consultationFee availabilityStatus"
    );
}

function handleError(error, res, next) {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "That doctor time slot is already booked. Please choose another slot.",
    });
  }
  if (error.name === "ValidationError") {
    const firstMsg = Object.values(error.errors)[0]?.message || "Invalid input.";
    return res.status(400).json({ success: false, message: firstMsg });
  }
  if (error.name === "CastError") {
    return res.status(400).json({ success: false, message: "Invalid identifier." });
  }
  return next(error);
}

// POST /api/appointments (Patient or Admin)
async function createAppointment(req, res, next) {
  try {
    const {
      doctorId,
      appointmentDate,
      timeSlot,
      mode = "In-Clinic",
      reason = "",
      familyMemberName = "",
    } = req.body;

    if (!doctorId || !appointmentDate || !timeSlot) {
      return res.status(400).json({
        success: false,
        message: "doctorId, appointmentDate, and timeSlot are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(doctorId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctorId.",
      });
    }

    // Allow either DoctorProfile._id or Doctor User._id
    let doctorProfile = await DoctorProfile.findById(doctorId);
    let doctorUserId = doctorProfile ? doctorProfile.user : doctorId;

    const doctorUser = await User.findOne({
      _id: doctorUserId,
      role: "doctor",
      isActive: true,
    });
    if (!doctorUser) {
      return res.status(404).json({
        success: false,
        message: "Selected doctor was not found or is inactive.",
      });
    }

    if (!doctorProfile) {
      doctorProfile = await DoctorProfile.findOne({ user: doctorUser._id });
    }

    const safeMode = mode === "Video" ? "Video" : "In-Clinic";
    const cleanSlot = String(timeSlot).trim();

    const conflict = await Appointment.findOne({
      doctor: doctorUser._id,
      appointmentDate: String(appointmentDate).trim(),
      timeSlot: cleanSlot,
      status: { $in: ["Pending", "Confirmed", "In Consult"] },
    });

    if (conflict) {
      return res.status(409).json({
        success: false,
        message: "This slot is already booked. Please pick another time.",
      });
    }

    const { tokenNumber, queueToken } = await generateNextQueueToken(
      doctorUser._id,
      String(appointmentDate).trim(),
      safeMode
    );

    const created = await Appointment.create({
      patient: req.user._id,
      doctor: doctorUser._id,
      doctorProfile: doctorProfile ? doctorProfile._id : null,
      appointmentDate: String(appointmentDate).trim(),
      timeSlot: cleanSlot,
      mode: safeMode,
      reason: String(reason).trim(),
      familyMemberName: String(familyMemberName).trim(),
      tokenNumber,
      queueToken,
      status: "Confirmed",
    });

    const appointment = await populateAppointment(
      Appointment.findById(created._id)
    );

    broadcastEvent("appointment_updated", {
      action: "booked",
      queueToken: appointment.queueToken,
      status: appointment.status,
      doctorName: appointment.doctor?.fullName || "Doctor",
      date: appointment.appointmentDate,
    });

    return res.status(201).json({
      success: true,
      message: `Appointment confirmed! Your queue token is ${queueToken}.`,
      appointment,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// GET /api/appointments/my
async function getMyAppointments(req, res, next) {
  try {
    const filter = {};
    if (req.user.role === "patient") {
      filter.patient = req.user._id;
    } else if (req.user.role === "doctor") {
      filter.doctor = req.user._id;
    }

    if (req.query.date) {
      filter.appointmentDate = String(req.query.date).trim();
    }
    if (req.query.status) {
      filter.status = String(req.query.status).trim();
    }

    const appointments = await populateAppointment(
      Appointment.find(filter).sort({ appointmentDate: 1, tokenNumber: 1 })
    );

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// GET /api/appointments/queue?date=YYYY-MM-DD (Doctor & Admin)
async function getDoctorQueue(req, res, next) {
  try {
    const targetDate = req.query.date
      ? String(req.query.date).trim()
      : getTodayDateString();

    const filter = { appointmentDate: targetDate };
    if (req.user.role === "doctor") {
      filter.doctor = req.user._id;
    } else if (req.query.doctorId && mongoose.Types.ObjectId.isValid(req.query.doctorId)) {
      filter.doctor = req.query.doctorId;
    }

    const queue = await populateAppointment(
      Appointment.find(filter).sort({ tokenNumber: 1 })
    );

    return res.status(200).json({
      success: true,
      date: targetDate,
      count: queue.length,
      queue,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// PUT /api/appointments/:id/reschedule (Owning Patient or Admin)
async function rescheduleAppointment(req, res, next) {
  try {
    const { id } = req.params;
    const { appointmentDate, timeSlot, mode } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid appointment ID." });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found." });
    }

    const isOwner = appointment.patient.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Only the patient or admin can reschedule this appointment.",
      });
    }

    if (appointment.status === "Completed") {
      return res.status(400).json({
        success: false,
        message: "Completed appointments cannot be rescheduled.",
      });
    }

    const nextDate = appointmentDate
      ? String(appointmentDate).trim()
      : appointment.appointmentDate;
    const nextSlot = timeSlot ? String(timeSlot).trim() : appointment.timeSlot;
    const nextMode = mode === "Video" ? "Video" : mode === "In-Clinic" ? "In-Clinic" : appointment.mode;

    const conflict = await Appointment.findOne({
      _id: { $ne: appointment._id },
      doctor: appointment.doctor,
      appointmentDate: nextDate,
      timeSlot: nextSlot,
      status: { $in: ["Pending", "Confirmed", "In Consult"] },
    });

    if (conflict) {
      return res.status(409).json({
        success: false,
        message: "That new slot is already taken. Please select another time.",
      });
    }

    if (nextDate !== appointment.appointmentDate || nextMode !== appointment.mode) {
      const { tokenNumber, queueToken } = await generateNextQueueToken(
        appointment.doctor,
        nextDate,
        nextMode
      );
      appointment.tokenNumber = tokenNumber;
      appointment.queueToken = queueToken;
    }

    appointment.appointmentDate = nextDate;
    appointment.timeSlot = nextSlot;
    appointment.mode = nextMode;
    appointment.status = "Confirmed";
    appointment.cancellationReason = "";
    await appointment.save();

    const updated = await populateAppointment(Appointment.findById(appointment._id));

    return res.status(200).json({
      success: true,
      message: `Appointment rescheduled! Queue token: ${updated.queueToken}.`,
      appointment: updated,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// PUT /api/appointments/:id/cancel (Owning Patient, Assigned Doctor, or Admin)
async function cancelAppointment(req, res, next) {
  try {
    const { id } = req.params;
    const { reason = "" } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid appointment ID." });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found." });
    }

    const isPatient = appointment.patient.toString() === req.user._id.toString();
    const isDoctor = appointment.doctor.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "admin";
    if (!isPatient && !isDoctor && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You cannot cancel this appointment.",
      });
    }

    if (appointment.status === "Completed") {
      return res.status(400).json({
        success: false,
        message: "Completed appointments cannot be cancelled.",
      });
    }

    appointment.status = "Cancelled";
    appointment.cancellationReason = String(reason).trim();
    await appointment.save();

    const updated = await populateAppointment(Appointment.findById(appointment._id));

    return res.status(200).json({
      success: true,
      message: "Appointment cancelled.",
      appointment: updated,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

// PUT /api/appointments/:id/status (Assigned Doctor or Admin)
async function updateAppointmentStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    const allowed = ["Confirmed", "In Consult", "Completed", "Cancelled"];

    if (!allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${allowed.join(", ")}.`,
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid appointment ID." });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found." });
    }

    const isDoctor = appointment.doctor.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "admin";
    if (!isDoctor && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Only the assigned doctor or admin can update appointment status.",
      });
    }

    appointment.status = status;
    if (notes !== undefined) {
      appointment.notes = String(notes).trim();
    }
    await appointment.save();

    const updated = await populateAppointment(Appointment.findById(appointment._id));

    broadcastEvent("queue_updated", {
      action: "status_changed",
      queueToken: updated.queueToken,
      status: updated.status,
      date: updated.appointmentDate,
    });

    return res.status(200).json({
      success: true,
      message: `Appointment status updated to ${status}.`,
      appointment: updated,
    });
  } catch (error) {
    return handleError(error, res, next);
  }
}

module.exports = {
  createAppointment,
  getMyAppointments,
  getDoctorQueue,
  rescheduleAppointment,
  cancelAppointment,
  updateAppointmentStatus,
};
