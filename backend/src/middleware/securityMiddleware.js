// Lightweight security middleware (zero external dependencies)

function stripDangerousKeys(value) {
  if (Array.isArray(value)) {
    return value.map(stripDangerousKeys);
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
        return;
      }
      clean[key] = stripDangerousKeys(value[key]);
    });
    return clean;
  }
  return value;
}

function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === "object") {
    req.body = stripDangerousKeys(req.body);
  }
  if (req.query && typeof req.query === "object") {
    req.query = stripDangerousKeys(req.query);
  }
  if (req.params && typeof req.params === "object") {
    req.params = stripDangerousKeys(req.params);
  }
  return next();
}

function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 120, message } = {}) {
  const hits = new Map();

  // Periodically prune expired entries so memory stays bounded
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
};
