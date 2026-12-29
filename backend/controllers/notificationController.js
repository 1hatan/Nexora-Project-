const { pool } = require('../config/db');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { cleanStr, parsePositiveInt } = require('../utils/validators');

async function listNotifications(req, res, next) {
  try {
    const filter = cleanStr(req.query.filter, 20);
    const type = cleanStr(req.query.type, 30);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 40));

    const where = [];
    const params = [];

    if (filter === 'unread') {
      where.push('n.is_read = 0');
    } else if (filter === 'read') {
      where.push('n.is_read = 1');
    }

    if (type && ['upcoming_renewal', 'due_today', 'expired', 'payment', 'activity', 'system'].includes(type)) {
      where.push('n.type = ?');
      params.push(type);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[unreadRow]] = await pool.execute('SELECT COUNT(*) AS unread_count FROM notifications WHERE is_read = 0');

    const [rows] = await pool.execute(
      `SELECT n.id, n.project_id, n.client_id, n.type, n.reminder_stage, n.target_renewal_date,
              n.title, n.message, n.channel, n.is_read, n.read_at, n.created_at,
              p.project_name, p.project_code,
              c.client_name, c.organization_name
       FROM notifications n
       LEFT JOIN projects p ON p.id = n.project_id
       LEFT JOIN clients c ON c.id = n.client_id
       ${whereSql}
       ORDER BY n.created_at DESC, n.id DESC
       LIMIT ${limit}`,
      params
    );

    return sendSuccess(res, {
      data: rows,
      meta: { unreadCount: Number(unreadRow.unread_count || 0) }
    });
  } catch (err) {
    return next(err);
  }
}

async function markAsRead(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) throw new AppError('Invalid notification ID.', 400);

    const [result] = await pool.execute(
      'UPDATE notifications SET is_read = 1, read_at = NOW() WHERE id = ?',
      [id]
    );
    if (!result.affectedRows) throw new AppError('Notification not found.', 404);

    return sendSuccess(res, { message: 'Notification marked as read.' });
  } catch (err) {
    return next(err);
  }
}

async function markAllAsRead(req, res, next) {
  try {
    await pool.execute('UPDATE notifications SET is_read = 1, read_at = NOW() WHERE is_read = 0');
    return sendSuccess(res, { message: 'All notifications marked as read.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listNotifications, markAsRead, markAllAsRead };
