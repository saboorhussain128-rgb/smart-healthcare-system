const express = require("express");
const { getDBStatus } = require("../config/db");
const env = require("../config/env");

const router = express.Router();

router.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    service: "Smart Healthcare Management System API",
    phase: "Phase 1 - Project setup",
    environment: env.NODE_ENV,
    database: getDBStatus(),
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
