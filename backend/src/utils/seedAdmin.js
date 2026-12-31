const mongoose = require("mongoose");
const env = require("../config/env");
const User = require("../models/User");

async function seedAdmin() {
  if (!env.MONGO_URI) {
    console.error("[Seed] MONGO_URI is not set in backend/.env.");
    process.exit(1);
  }
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    console.error(
      "[Seed] Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env before running npm run seed:admin."
    );
    process.exit(1);
  }
  if (env.ADMIN_PASSWORD.length < 8) {
    console.error("[Seed] ADMIN_PASSWORD must be at least 8 characters long.");
    process.exit(1);
  }

  try {
    await mongoose.connect(env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    const email = env.ADMIN_EMAIL.trim().toLowerCase();

    let admin = await User.findOne({ email }).select("+password");
    if (admin) {
      admin.role = "admin";
      admin.fullName = env.ADMIN_NAME;
      admin.password = env.ADMIN_PASSWORD;
      admin.isActive = true;
      await admin.save();
      console.log(`[Seed] Updated existing admin account: ${email}`);
    } else {
      admin = await User.create({
        fullName: env.ADMIN_NAME,
        email,
        password: env.ADMIN_PASSWORD,
        role: "admin",
        isActive: true,
      });
      console.log(`[Seed] Created admin account: ${admin.email}`);
    }
  } catch (error) {
    console.error(`[Seed] Failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin();
