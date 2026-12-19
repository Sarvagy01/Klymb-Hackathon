import { pool } from "../config/db.js";

export async function logAuditEvent({
  actorUserId = null,
  action,
  entityType,
  entityId = null,
  metadata = null,
  ipAddress = null,
  connection = null,
}) {
  const executor = connection || pool;
  try {
    await executor.query(
      `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, metadata_json, ip_address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        actorUserId,
        action,
        entityType,
        entityId,
        metadata ? JSON.stringify(metadata) : null,
        ipAddress,
      ]
    );
  } catch (error) {
    // Keep operational requests from crashing if audit write encounters a transient issue
    console.error("[AuditLog Error]", error.message);
  }
}
