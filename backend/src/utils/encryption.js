const crypto = require("crypto");
const env = require("../config/env");

let ephemeralDevKey = null;

function getEncryptionKey() {
  if (env.DATA_ENCRYPTION_KEY) {
    // Derive a strict 32-byte key from any strong passphrase/hex string
    return crypto.createHash("sha256").update(env.DATA_ENCRYPTION_KEY).digest();
  }

  if (env.NODE_ENV === "production") {
    throw new Error("DATA_ENCRYPTION_KEY must be set in production environment.");
  }

  if (!ephemeralDevKey) {
    ephemeralDevKey = crypto.randomBytes(32);
    console.warn(
      "[Crypto] DATA_ENCRYPTION_KEY is not set in backend/.env. Using a temporary key for this dev session."
    );
  }
  return ephemeralDevKey;
}

const ENC_PREFIX = "enc:v1:";

function encryptText(plainText) {
  if (typeof plainText !== "string" || !plainText) return plainText || "";
  if (plainText.startsWith(ENC_PREFIX)) return plainText;

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12); // Recommended nonce size for AES-256-GCM
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${ENC_PREFIX}${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

function decryptText(value) {
  if (typeof value !== "string" || !value.startsWith(ENC_PREFIX)) {
    return value || "";
  }

  try {
    const payload = value.slice(ENC_PREFIX.length);
    const [ivB64, tagB64, dataB64] = payload.split(":");
    if (!ivB64 || !tagB64 || !dataB64) return "[Encrypted content]";

    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(ivB64, "base64")
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataB64, "base64")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return "[Encrypted content — key unavailable]";
  }
}

function sha256Hex(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}

module.exports = {
  encryptText,
  decryptText,
  sha256Hex,
  ENC_PREFIX,
};
