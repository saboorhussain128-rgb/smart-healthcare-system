// Lightweight security middleware + live security metrics (zero external dependencies)

const securityMetrics = {
  startedAt: new Date().toISOString(),
  totalRequests: 0,
  rateLimitHits: 0,
  blockedKeysCount: 0,
  authFailures: 0,
  accessDenied: 0,
  recentAlerts: [],
};

function recordSecurityEvent(type, detail = "") {
  if (type === "rate_limit") securityMetrics.rateLimitHits += 1;
  if (type === "blocked_key") securityMetrics.blockedKeysCount += 1;
  if (type === "auth_failure") securityMetrics.authFailures += 1;
  if (type === "access_denied") securityMetrics.accessDenied += 1;

  securityMetrics.recentAlerts.unshift({
    type,
    detail: String(detail || "").slice(0, 160),
    at: new Date().toISOString(),
  });
  if (securityMetrics.recentAlerts.length > 25) {
    securityMetrics.recentAlerts.length = 25;
  }
}

function getSecurityMetrics() {
  return {
    ...securityMetrics,
    recentAlerts: [...securityMetrics.recentAlerts],
  };
}

function stripDangerousKeys(value, onBlocked) {
  if (Array.isArray(value)) {
    return value.map((item) => stripDangerousKeys(item, onBlocked));
  }
  if (value && typeof value === "object") {
    const clean = {};
    Object.keys(value).forEach((key) => {
      // Block MongoDB operator injection ($gt, $ne, etc.) and prototype pollution keys
      if (
        key.startsWith("$") ||
        key.includes(".") ||
        key === "__proto__" ||
        key === "constructor" ||
        key === "prototype"
      ) {
        if (onBlocked) onBlocked(key);
        return;
      }
      clean[key] = stripDangerousKeys(value[key], onBlocked);
    });
    return clean;
  }
  return value;
}

function sanitizeRequest(req, _res, next) {
  securityMetrics.totalRequests += 1;
  const onBlocked = (key) =>
    recordSecurityEvent("blocked_key", `Stripped key "${key}" on ${req.method} ${req.path}`);

  if (req.body && typeof req.body === "object") {
    req.body = stripDangerousKeys(req.body, onBlocked);
  }
  if (req.query && typeof req.query === "object") {
    req.query = stripDangerousKeys(req.query, onBlocked);
  }
  if (req.params && typeof req.params === "object") {
    req.params = stripDangerousKeys(req.params, onBlocked);
  }
  return next();
}

function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 120, message } = {}) {
  const hits = new Map();

  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [ip, record] of hits.entries()) {
      if (record.resetAt <= now) hits.delete(ip);
    }
  }, windowMs);
  if (cleanup.unref) cleanup.unref();

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    let entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    entry.count += 1;
    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(Math.max(0, max - entry.count)));

    if (entry.count > max) {
      recordSecurityEvent("rate_limit", `Rate limit hit on ${req.method} ${req.path}`);
      return res.status(429).json({
        success: false,
        message: message || "Too many requests. Please try again later.",
      });
    }

    return next();
  };
}

module.exports = {
  sanitizeRequest,
  stripDangerousKeys,
  createRateLimiter,
  recordSecurityEvent,
  getSecurityMetrics,
};
