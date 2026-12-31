const AuditLog = require("../models/AuditLog");

async function logAuditEvent({
  req = null,
  actor = null,
  actorEmail = "",
  actorRole = "",
  action,
  resourceType = "System",
  resourceId = "",
  status = "success",
  details = "",
}) {
  try {
    const resolvedActor = actor || req?.user || null;
    await AuditLog.create({
      actor: resolvedActor?._id || null,
      actorEmail: actorEmail || resolvedActor?.email || "",
      actorRole: actorRole || resolvedActor?.role || "anonymous",
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : "",
      status,
      ipAddress: req?.ip || req?.socket?.remoteAddress || "",
      userAgent: String(req?.headers?.["user-agent"] || "").slice(0, 200),
      details: String(details || "").slice(0, 400),
    });
  } catch {
    // Audit logging must never crash the primary request flow
  }
}

module.exports = { logAuditEvent };
