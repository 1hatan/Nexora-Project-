const { pool } = require('../config/db');

async function logActivity({ adminId = null, action, entityType, entityId = null, description, metadata = null, req = null }, connection = null) {
  try {
    const db = connection || pool;
    const ipAddress = req ? (req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || null) : null;
    await db.execute(
      `INSERT INTO activity_logs (admin_id, action, entity_type, entity_id, description, metadata, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        adminId,
        action,
        entityType,
        entityId,
        description,
        metadata ? JSON.stringify(metadata) : null,
        ipAddress
      ]
    );
  } catch (err) {
    // Activity logging should never break primary business transactions
    console.warn('[ActivityLog] Failed to record activity:', err.message);
  }
}

module.exports = { logActivity };
