const Appointment = require("../models/Appointment");
const DoctorProfile = require("../models/DoctorProfile");
const Hospital = require("../models/Hospital");
const Payment = require("../models/Payment");
const User = require("../models/User");

// GET /api/analytics/executive (Doctor & Admin)
async function getExecutiveAnalytics(_req, res, next) {
  try {
    const [
      totalAppointments,
      completedAppointments,
      cancelledAppointments,
      hospitals,
      doctorProfiles,
      paymentAgg,
      cancellationReasonsAgg,
      patientMonthlyAgg,
      doctorAptAgg,
    ] = await Promise.all([
      Appointment.countDocuments(),
      Appointment.countDocuments({ status: "Completed" }),
      Appointment.countDocuments({ status: "Cancelled" }),
      Hospital.find(),
      DoctorProfile.find().populate("user", "fullName"),
      Payment.aggregate([
        { $match: { status: "Paid" } },
        {
          $group: {
            _id: "$method",
            revenue: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { revenue: -1 } },
      ]),
      Appointment.aggregate([
        { $match: { status: "Cancelled" } },
        {
          $group: {
            _id: {
              $cond: [
                { $eq: ["$cancellationReason", ""] },
                "No reason provided",
                "$cancellationReason",
              ],
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
      User.aggregate([
        { $match: { role: "patient" } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 6 },
      ]),
      Appointment.aggregate([
        {
          $group: {
            _id: "$doctor",
            total: { $sum: 1 },
            completed: {
              $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] },
            },
            cancelled: {
              $sum: { $cond: [{ $eq: ["$status", "Cancelled"] }, 1, 0] },
            },
          },
        },
        { $sort: { total: -1 } },
        { $limit: 10 },
      ]),
    ]);

    const doctorNameMap = new Map();
    doctorProfiles.forEach((dp) => {
      if (dp.user) {
        doctorNameMap.set(dp.user._id.toString(), {
          name: dp.user.fullName,
          specialty: dp.specialty,
        });
      }
    });

    const totalBeds = hospitals.reduce((s, h) => s + (h.totalBeds || 0), 0);
    const availableBeds = hospitals.reduce((s, h) => s + (h.availableBeds || 0), 0);
    const occupancyRate = totalBeds
      ? Math.round(((totalBeds - availableBeds) / totalBeds) * 100)
      : 0;

    const totalRevenue = paymentAgg.reduce((s, p) => s + p.revenue, 0);
    const completionRate = totalAppointments
      ? Math.round((completedAppointments / totalAppointments) * 100)
      : 0;
    const cancellationRate = totalAppointments
      ? Math.round((cancelledAppointments / totalAppointments) * 100)
      : 0;

    const departmentPerformance = [];
    hospitals.forEach((h) => {
      (h.departments || []).forEach((d) => {
        departmentPerformance.push({
          hospital: h.name,
          department: d.name,
          activeDoctors: d.activeDoctors || 0,
          status: d.status,
        });
      });
    });

    return res.status(200).json({
      success: true,
      analytics: {
        summary: {
          totalAppointments,
          completedAppointments,
          cancelledAppointments,
          completionRate,
          cancellationRate,
          totalRevenue,
          occupancyRate,
          totalBeds,
          availableBeds,
          hospitalCount: hospitals.length,
        },
        doctorStats: doctorAptAgg.map((d) => {
          const info = doctorNameMap.get(String(d._id)) || {
            name: "Doctor",
            specialty: "General Medicine",
          };
          return {
            name: info.name,
            specialty: info.specialty,
            total: d.total,
            completed: d.completed,
            cancelled: d.cancelled,
            completionRate: d.total ? Math.round((d.completed / d.total) * 100) : 0,
          };
        }),
        patientTrends: patientMonthlyAgg.map((p) => ({
          period: p._id,
          count: p.count,
        })),
        revenueByMethod: paymentAgg.map((r) => ({
          method: r._id,
          revenue: r.revenue,
          count: r.count,
        })),
        departmentPerformance,
        cancellationAnalysis: {
          rate: cancellationRate,
          totalCancelled: cancelledAppointments,
          reasons: cancellationReasonsAgg.map((r) => ({
            reason: r._id,
            count: r.count,
          })),
        },
      },
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/analytics/export-csv (Admin)
async function exportSummaryCsv(_req, res, next) {
  try {
    const [patients, doctors, appointments, hospitals] = await Promise.all([
      User.countDocuments({ role: "patient" }),
      User.countDocuments({ role: "doctor" }),
      Appointment.countDocuments(),
      Hospital.countDocuments(),
    ]);

    const rows = [
      ["Metric", "Value"],
      ["Registered Patients", patients],
      ["Registered Doctors", doctors],
      ["Total Appointments", appointments],
      ["Registered Hospitals", hospitals],
      ["Generated At", new Date().toISOString()],
    ];

    const csv = rows.map((row) => row.join(",")).join("\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="smartcare-analytics.csv"');
    return res.status(200).send(csv);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getExecutiveAnalytics,
  exportSummaryCsv,
};
