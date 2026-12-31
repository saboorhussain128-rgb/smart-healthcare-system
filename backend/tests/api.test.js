const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

process.env.NODE_ENV = "test";
const app = require("../src/app");
const { stripDangerousKeys } = require("../src/middleware/securityMiddleware");

let server;
let baseUrl;

before(
  () =>
    new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    })
);

after(
  () =>
    new Promise((resolve) => {
      server.close(resolve);
    })
);

describe("Core API & Health", () => {
  it("GET / returns 200 welcome message", async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
  });

  it("GET /api/health returns 200 and security headers", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-powered-by"), null);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    const data = await res.json();
    assert.equal(data.success, true);
    assert.ok(data.database);
  });

  it("GET /api/does-not-exist returns 404 JSON", async () => {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(res.status, 404);
    const data = await res.json();
    assert.equal(data.success, false);
  });
});

describe("Security Controls", () => {
  it("blocks disallowed CORS origins with 403", async () => {
    const res = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: "https://untrusted-origin.example.com" },
    });
    assert.equal(res.status, 403);
  });

  it("strips MongoDB operator and prototype pollution keys", () => {
    const payload = {
      email: "user@example.com",
      $gt: "",
      nested: { $ne: "hack", "a.b": 1, safe: "ok" },
      __proto__: { polluted: true },
    };
    const cleaned = stripDangerousKeys(payload);
    assert.equal(cleaned.email, "user@example.com");
    assert.equal("$gt" in cleaned, false);
    assert.equal("$ne" in cleaned.nested, false);
    assert.equal("a.b" in cleaned.nested, false);
    assert.equal(cleaned.nested.safe, "ok");
  });

  it("protected routes reject unauthenticated access (401 or 503 when DB offline)", async () => {
    const res = await fetch(`${baseUrl}/api/auth/me`);
    assert.ok([401, 503].includes(res.status), `Expected 401 or 503, got ${res.status}`);
  });
});

describe("AI Health Assistant Triage", () => {
  it("rejects empty message with 400", async () => {
    const res = await fetch(`${baseUrl}/api/advanced/assistant/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "   " }),
    });
    assert.equal(res.status, 400);
  });

  it("detects urgent symptoms and returns emergency warning", async () => {
    const res = await fetch(`${baseUrl}/api/advanced/assistant/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "I have sudden chest pain and difficulty breathing" }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.reply.urgency, "emergency");
    assert.equal(data.reply.suggestedSpecialty, "Emergency Care");
  });

  it("routes blood pressure query to Cardiology", async () => {
    const res = await fetch(`${baseUrl}/api/advanced/assistant/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "My blood pressure has been high lately" }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.reply.suggestedSpecialty, "Cardiology");
  });
});

describe("Phase 11 Advanced Security", () => {
  it("encrypts and decrypts medical data with AES-256-GCM", () => {
    const { encryptText, decryptText, ENC_PREFIX } = require("../src/utils/encryption");
    const secretNote = "Patient shows mild arrhythmia; follow-up ECG scheduled.";
    const encrypted = encryptText(secretNote);
    assert.ok(encrypted.startsWith(ENC_PREFIX));
    assert.notEqual(encrypted, secretNote);
    assert.equal(decryptText(encrypted), secretNote);
  });

  it("generates and verifies RFC 6238 TOTP 2FA codes", () => {
    const {
      generateTotpSecret,
      generateTotpCode,
      verifyTotpCode,
    } = require("../src/utils/totp");
    const secret = generateTotpSecret();
    const validCode = generateTotpCode(secret);
    assert.match(validCode, /^\d{6}$/);
    assert.equal(verifyTotpCode(secret, validCode), true);
    assert.equal(verifyTotpCode(secret, "000000"), false || validCode === "000000");
    assert.equal(verifyTotpCode(secret, "abc123"), false);
  });

  it("protects /api/security/audit-logs from anonymous access", async () => {
    const res = await fetch(`${baseUrl}/api/security/audit-logs`);
    assert.ok([401, 503].includes(res.status));
  });
});

describe("Phase 12 Healthcare Integrations", () => {
  it("GET /api/integrations/catalog returns all 6 adapters", async () => {
    const res = await fetch(`${baseUrl}/api/integrations/catalog`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.catalog.length, 6);
  });
});

describe("Phase 13 AI-Powered Healthcare", () => {
  it("POST /api/ai/summarize-report extracts biomarkers and includes disclaimer", async () => {
    const res = await fetch(`${baseUrl}/api/ai/summarize-report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "Hemoglobin: 13.4 g/dL, Glucose: 112 mg/dL, LDL: 145 mg/dL, Blood Pressure 132/84 mmHg",
      }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.summary.findings.length >= 3);
    assert.ok(data.summary.disclaimer);
  });

  it("GET /api/ai/health-trends returns 4 trend series", async () => {
    const res = await fetch(`${baseUrl}/api/ai/health-trends`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.trends.series.length, 4);
  });
});

describe("Phase 14 Real-Time SSE & Support Chat", () => {
  it("GET /api/realtime/status reports SSE transport", async () => {
    const res = await fetch(`${baseUrl}/api/realtime/status`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.transport, "Server-Sent Events (SSE)");
  });

  it("POST /api/realtime/support/messages broadcasts message", async () => {
    const res = await fetch(`${baseUrl}/api/realtime/support/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sender: "Test Patient", text: "Checking live queue!" }),
    });
    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.message.text, "Checking live queue!");
  });
});

describe("Phase 16 Performance Utilities", () => {
  it("paginates arrays accurately", () => {
    const { parsePagination, paginateArray } = require("../src/middleware/performanceMiddleware");
    const items = Array.from({ length: 25 }, (_, i) => i + 1);
    const opts = parsePagination({ page: "2", limit: "10" });
    const result = paginateArray(items, opts);
    assert.equal(result.data.length, 10);
    assert.equal(result.data[0], 11);
    assert.equal(result.pagination.totalPages, 3);
    assert.equal(result.pagination.hasNext, true);
    assert.equal(result.pagination.hasPrev, true);
  });
});
