const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const env = require("../config/env");

let ephemeralDevSecret = null;

function getJwtSecret() {
  if (env.JWT_SECRET) {
    return env.JWT_SECRET;
  }

  if (env.NODE_ENV === "production") {
    const error = new Error("JWT_SECRET must be set in production environment.");
    error.statusCode = 500;
    throw error;
  }

  if (!ephemeralDevSecret) {
    ephemeralDevSecret = crypto.randomBytes(32).toString("hex");
    console.warn(
      "[Auth] JWT_SECRET is missing in backend/.env. Using a temporary random secret for this dev session."
    );
  }

  return ephemeralDevSecret;
}

function signAccessToken(user, tokenId = null) {
  const jti = tokenId || crypto.randomUUID();
  const token = jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      jti,
    },
    getJwtSecret(),
    {
      expiresIn: env.JWT_EXPIRES_IN || "7d",
    }
  );
  return { token, tokenId: jti };
}

function verifyAccessToken(token) {
  return jwt.verify(token, getJwtSecret());
}

module.exports = { signAccessToken, verifyAccessToken };
