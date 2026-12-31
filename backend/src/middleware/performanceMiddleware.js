// Lightweight TTL response cache & pagination helpers (zero external dependencies)

const cacheStore = new Map();

function createResponseCache({ ttlMs = 30 * 1000 } = {}) {
  return (req, res, next) => {
    if (req.method !== "GET") return next();
    const key = req.originalUrl;
    const hit = cacheStore.get(key);

    if (hit && hit.expiresAt > Date.now()) {
      res.setHeader("X-Cache", "HIT");
      return res.status(hit.statusCode).json(hit.body);
    }

    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        cacheStore.set(key, {
          statusCode: res.statusCode,
          body,
          expiresAt: Date.now() + ttlMs,
        });
      }
      res.setHeader("X-Cache", "MISS");
      return originalJson(body);
    };

    return next();
  };
}

function clearCacheByPrefix(prefix) {
  for (const key of cacheStore.keys()) {
    if (key.startsWith(prefix)) cacheStore.delete(key);
  }
}

function getCacheStats() {
  let activeEntries = 0;
  const now = Date.now();
  for (const [k, v] of cacheStore.entries()) {
    if (v.expiresAt > now) activeEntries += 1;
    else cacheStore.delete(k);
  }
  return { activeEntries };
}

function parsePagination(query = {}, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    maxLimit,
    Math.max(1, Number.parseInt(query.limit, 10) || defaultLimit)
  );
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function paginateArray(items, { page, limit }) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  return {
    data: items.slice(start, start + limit),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  };
}

function responseTimeHeader(_req, res, next) {
  const start = process.hrtime.bigint();
  const originalWriteHead = res.writeHead;
  res.writeHead = function writeHeadWithTiming(...args) {
    if (!res.headersSent) {
      const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
      res.setHeader("X-Response-Time", `${durationMs.toFixed(1)}ms`);
    }
    return originalWriteHead.apply(this, args);
  };
  return next();
}

module.exports = {
  createResponseCache,
  clearCacheByPrefix,
  getCacheStats,
  parsePagination,
  paginateArray,
  responseTimeHeader,
};
