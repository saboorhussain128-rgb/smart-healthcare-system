const mongoose = require("mongoose");
const env = require("./env");

async function connectDB() {
  if (!env.MONGO_URI) {
    console.warn(
      "[MongoDB] MONGO_URI is not set in backend/.env. Server running without database connection."
    );
    return false;
  }

  try {
    const conn = await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[MongoDB] Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`[MongoDB] Connection failed: ${error.message}`);
    console.warn("[MongoDB] Continuing in offline mode until MONGO_URI is reachable.");
    return false;
  }
}

function getDBStatus() {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return states[mongoose.connection.readyState] || "unknown";
}

module.exports = { connectDB, getDBStatus };
