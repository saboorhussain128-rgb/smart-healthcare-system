const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const env = require("./config/env");
const apiRoutes = require("./routes");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");
const {
  sanitizeRequest,
  createRateLimiter,
} = require("./middleware/securityMiddleware");
const { responseTimeHeader } = require("./middleware/performanceMiddleware");

const app = express();

// Trust first reverse proxy (Render, Railway, Nginx)
app.set("trust proxy", 1);
app.disable("x-powered-by");

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// Rate limiting (global + stricter auth limit)
const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: "Too many API requests from this IP. Please try again in 15 minutes.",
});
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: "Too many authentication attempts. Please try again in 15 minutes.",
});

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
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(responseTimeHeader);
app.use(sanitizeRequest);

// Root welcome route
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Smart Healthcare Management System API is running",
    healthCheck: "/api/health",
  });
});

// REST API routes
app.use("/api/auth", authLimiter);
app.use("/api/security/password-reset", authLimiter);
app.use("/api", apiLimiter, apiRoutes);

// 404 and centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
