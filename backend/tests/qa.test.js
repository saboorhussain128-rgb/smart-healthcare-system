const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

const { signAccessToken, verifyAccessToken } = require("../src/utils/token");
const { encryptText, decryptText, sha256Hex } = require("../src/utils/encryption");
const { generateTotpSecret, generateTotpCode, verifyTotpCode, generateBackupCodes } = require("../src/utils/totp");
const { broadcastEvent, getRealtimeStats } = require("../src/utils/eventBus");
const { stripDangerousKeys } = require("../src/middleware/securityMiddleware");
const { parsePagination, paginateArray } = require("../src/middleware/performanceMiddleware");

describe("Phase 18 Unit Tests — Auth & Tokens", () => {
  it("signs and verifies JWT with embedded jti session ID", () => {
    const mockUser = { _id: "507f1f77bcf86cd799439011", role: "doctor" };
    const { token, tokenId } = signAccessToken(mockUser);
    const decoded = verifyAccessToken(token);
    assert.equal(decoded.sub, mockUser._id);
    assert.equal(decoded.role, "doctor");
    assert.equal(decoded.jti, tokenId);
  });

  it("generates unique 2FA backup codes and hashes deterministically", () => {
    const codes = generateBackupCodes(6);
    assert.equal(codes.length, 6);
    assert.equal(new Set(codes).size, 6);
    assert.equal(sha256Hex(codes[0]), sha256Hex(codes[0]));
  });
});

describe("Phase 18 Security QA Tests", () => {
  it("blocks nested MongoDB operators and constructor/prototype pollution", () => {
    const dirty = {
      $where: "this.password == ''",
      "user.role": "admin",
      nested: { constructor: "bad", prototype: "bad", valid: 42 },
    };
    const clean = stripDangerousKeys(dirty);
    assert.equal(Object.hasOwn(clean, "$where"), false);
    assert.equal(Object.hasOwn(clean, "user.role"), false);
    assert.equal(Object.hasOwn(clean.nested, "constructor"), false);
    assert.equal(Object.hasOwn(clean.nested, "prototype"), false);
    assert.equal(clean.nested.valid, 42);
  });

  it("handles tampered AES-256-GCM ciphertext safely", () => {
    const encrypted = encryptText("Sensitive diagnostic note");
    const tampered = `${encrypted.slice(0, -4)}XXXX`;
    const result = decryptText(tampered);
    assert.ok(result.includes("Encrypted content"));
  });

  it("rejects malformed TOTP tokens cleanly", () => {
    const secret = generateTotpSecret();
    assert.equal(verifyTotpCode(secret, ""), false);
    assert.equal(verifyTotpCode(secret, "12345"), false);
    assert.equal(verifyTotpCode(secret, "1234567"), false);
    assert.equal(verifyTotpCode(secret, generateTotpCode(secret)), true);
  });
});

describe("Phase 18 Integration & Backup Integrity Tests", () => {
  it("eventBus records broadcast events for live SSE stream", () => {
    const evt = broadcastEvent("queue_updated", { queueToken: "QA-01", status: "Completed" });
    assert.equal(evt.type, "queue_updated");
    const stats = getRealtimeStats();
    assert.ok(stats.recentEventsCount >= 1);
  });

  it("backup payload serializes and restores with matching SHA-256 checksum", () => {
    const snapshot = {
      collection: "patients",
      exportedAt: "2027-01-01T00:00:00.000Z",
      records: [
        { code: "PT-1001", bloodGroup: "O+" },
        { code: "PT-1002", bloodGroup: "A+" },
      ],
    };
    const serialized = JSON.stringify(snapshot);
    const originalChecksum = crypto.createHash("sha256").update(serialized).digest("hex");

    const restored = JSON.parse(serialized);
    const restoredChecksum = crypto
      .createHash("sha256")
      .update(JSON.stringify(restored))
      .digest("hex");

    assert.equal(restoredChecksum, originalChecksum);
    assert.equal(restored.records.length, 2);
  });

  it("clamps excessive pagination limits safely", () => {
    const opts = parsePagination({ page: "0", limit: "9999" });
    assert.equal(opts.page, 1);
    assert.equal(opts.limit, 100);
    const paged = paginateArray([1, 2, 3], opts);
    assert.equal(paged.pagination.total, 3);
  });
});
