// Backup & Restoration Integrity Verification Script (Phase 18)
// Verifies JSON snapshot creation, SHA-256 checksum validation, and clean restore parsing.
// For live MongoDB backups, pair this with `mongodump` / `mongorestore` (see DEPLOYMENT.md).

const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");

function main() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "smartcare-backup-test-"));
  const backupFile = path.join(tempDir, "snapshot.json");

  const sampleSnapshot = {
    app: "Smart Healthcare Management System",
    createdAt: new Date().toISOString(),
    collections: {
      users: 2,
      appointments: 3,
      medicalRecords: 1,
      hospitals: 1,
    },
  };

  try {
    const raw = JSON.stringify(sampleSnapshot, null, 2);
    const checksum = crypto.createHash("sha256").update(raw).digest("hex");

    fs.writeFileSync(backupFile, raw, "utf8");
    const restoredRaw = fs.readFileSync(backupFile, "utf8");
    const restoredChecksum = crypto.createHash("sha256").update(restoredRaw).digest("hex");

    if (checksum !== restoredChecksum) {
      throw new Error("Backup checksum mismatch after restore!");
    }

    const parsed = JSON.parse(restoredRaw);
    if (!parsed.collections || parsed.collections.users !== 2) {
      throw new Error("Restored payload failed schema verification!");
    }

    console.log(`[BackupVerify] PASS — SHA-256 matched: ${checksum.slice(0, 16)}...`);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

main();
