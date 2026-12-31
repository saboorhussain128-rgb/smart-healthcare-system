const Feedback = require("../models/Feedback");

// POST /api/feedback (Public or Authenticated)
async function submitFeedback(req, res, next) {
  try {
    const { name, email, category, rating, page, message } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({
        success: false,
        message: "Please share a feedback message.",
      });
    }

    const entry = await Feedback.create({
      submittedBy: req.user?._id || null,
      name: String(name || req.user?.fullName || "Anonymous").trim(),
      email: String(email || req.user?.email || "").trim(),
      category: category || "Pilot Feedback",
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      page: String(page || "/").trim(),
      message: String(message).trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Thank you! Your feedback has been recorded.",
      feedback: entry,
    });
  } catch (error) {
    return next(error);
  }
}

// GET /api/feedback (Admin)
async function listFeedback(_req, res, next) {
  try {
    const entries = await Feedback.find().sort({ createdAt: -1 }).limit(100);
    const avgRating = entries.length
      ? Number(
          (entries.reduce((s, e) => s + (e.rating || 0), 0) / entries.length).toFixed(1)
        )
      : 0;

    return res.status(200).json({
      success: true,
      count: entries.length,
      averageRating: avgRating,
      feedback: entries,
    });
  } catch (error) {
    return next(error);
  }
}

// PUT /api/feedback/:id/status (Admin)
async function updateFeedbackStatus(req, res, next) {
  try {
    const allowed = ["New", "Triaged", "Resolved"];
    if (!allowed.includes(req.body.status)) {
      return res.status(400).json({ success: false, message: "Invalid status." });
    }
    const updated = await Feedback.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: "Feedback not found." });
    }
    return res.status(200).json({ success: true, feedback: updated });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  submitFeedback,
  listFeedback,
  updateFeedbackStatus,
};
