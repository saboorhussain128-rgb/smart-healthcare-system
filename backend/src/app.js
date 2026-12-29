const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const env = require("./config/env");
const apiRoutes = require("./routes");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

const app = express();

// Security headers
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser clients (curl, Postman) and configured origins
      if (!origin || env.CLIENT_URLS.includes(origin)) {
        return callback(null, true);
      }
      const corsError = new Error(`CORS blocked origin: ${origin}`);
      corsError.statusCode = 403;
      return callback(corsError);
    },
    credentials: true,
  })
);

// Request logging and body parsing
if (env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Root welcome route
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Smart Healthcare Management System API is running",
    healthCheck: "/api/health",
  });
});

// REST API routes
app.use("/api", apiRoutes);

// 404 and centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
