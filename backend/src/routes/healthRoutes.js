const express = require("express");
const os = require("os");
const { getDBStatus } = require("../config/db");
const { getCacheStats } = require("../middleware/performanceMiddleware");
const { getRealtimeStats } = require("../utils/eventBus");
const env = require("../config/env");

const router = express.Router();

router.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    service: "Smart Healthcare Management System API",
    phase: "Phase 19 - Production ready",
    environment: env.NODE_ENV,
    database: getDBStatus(),
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Operational telemetry endpoint for uptime & monitoring probes
router.get("/metrics", (_req, res) => {
  const mem = process.memoryUsage();
  res.status(200).json({
    success: true,
    uptimeSeconds: Math.floor(process.uptime()),
    memoryMb: {
      rss: Math.round(mem.rss / (1024 * 1024)),
      heapUsed: Math.round(mem.heapUsed / (1024 * 1024)),
    },
    cpuLoadAvg: os.loadavg(),
    database: getDBStatus(),
    cache: getCacheStats(),
    realtimeClients: getRealtimeStats().connectedClients,
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
