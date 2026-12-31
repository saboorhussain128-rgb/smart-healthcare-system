const express = require("express");
const {
  streamEvents,
  getStatus,
  getSupportMessages,
  postSupportMessage,
} = require("../controllers/realtimeController");

const router = express.Router();

router.get("/stream", streamEvents);
router.get("/status", getStatus);
router.get("/support/messages", getSupportMessages);
router.post("/support/messages", postSupportMessage);

module.exports = router;
