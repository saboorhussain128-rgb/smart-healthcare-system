const mongoose = require("mongoose");
const env = require("./config/env");
const { connectDB } = require("./config/db");
const app = require("./app");

async function startServer() {
  await connectDB();

  const server = app.listen(env.PORT, () => {
    console.log(`[Server] Running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
    console.log(`[Server] Health check: http://localhost:${env.PORT}/api/health`);
  });

  function shutdown(signal) {
    console.log(`[Server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      try {
        await mongoose.connection.close(false);
      } catch {
        // Ignore close errors during shutdown
      }
      process.exit(0);
    });
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

startServer();
