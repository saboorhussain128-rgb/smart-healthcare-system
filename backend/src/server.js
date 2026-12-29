const env = require("./config/env");
const { connectDB } = require("./config/db");
const app = require("./app");

async function startServer() {
  await connectDB();

  app.listen(env.PORT, () => {
    console.log(`[Server] Running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
    console.log(`[Server] Health check: http://localhost:${env.PORT}/api/health`);
  });
}

startServer();
