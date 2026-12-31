const { subscribeClient, broadcastEvent, getRealtimeStats } = require("../utils/eventBus");

const supportMessages = [
  {
    id: "MSG-WELCOME",
    sender: "SmartCare Support Desk",
    role: "support",
    text: "Welcome to live support! Ask about appointments, queue tokens, or technical help.",
    at: new Date().toISOString(),
  },
];

// GET /api/realtime/stream (SSE endpoint)
function streamEvents(req, res) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no"); // Prevent proxy buffering
  if (res.flushHeaders) res.flushHeaders();

  const unsubscribe = subscribeClient(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(`event: heartbeat\ndata: ${JSON.stringify({ at: Date.now() })}\n\n`);
    } catch {
      clearInterval(heartbeat);
      unsubscribe();
    }
  }, 25000);
  if (heartbeat.unref) heartbeat.unref();

  req.on("close", () => {
    clearInterval(heartbeat);
    unsubscribe();
  });
}

// GET /api/realtime/status
function getStatus(_req, res) {
  return res.status(200).json({
    success: true,
    ...getRealtimeStats(),
  });
}

// GET /api/realtime/support/messages
function getSupportMessages(_req, res) {
  return res.status(200).json({
    success: true,
    messages: supportMessages,
  });
}

// POST /api/realtime/support/messages
function postSupportMessage(req, res) {
  const text = String(req.body?.text || "").trim();
  const sender = String(req.body?.sender || "Guest User").trim().slice(0, 60);
  const role = ["patient", "doctor", "admin", "support"].includes(req.body?.role)
    ? req.body.role
    : "patient";

  if (!text) {
    return res.status(400).json({ success: false, message: "Message text is required." });
  }

  const msg = {
    id: `MSG-${Date.now()}`,
    sender,
    role,
    text: text.slice(0, 500),
    at: new Date().toISOString(),
  };

  supportMessages.push(msg);
  if (supportMessages.length > 80) supportMessages.shift();

  broadcastEvent("support_message", msg);

  return res.status(201).json({ success: true, message: msg });
}

module.exports = {
  streamEvents,
  getStatus,
  getSupportMessages,
  postSupportMessage,
};
