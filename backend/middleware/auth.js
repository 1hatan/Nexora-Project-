const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { pool } = require('../config/db');
const { sendError } = require('../utils/response');

async function requireAuth(req, res, next) {
  try {
    let token = req.cookies ? req.cookies[env.cookie.name] : null;
    if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.slice(7).trim();
    }

    if (!token) {
      return sendError(res, { status: 401, message: 'Authentication required. Please log in.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwt.secret);
    } catch (err) {
      return sendError(res, { status: 401, message: 'Your session has expired. Please log in again.' });
    }

    const [rows] = await pool.execute(
      `SELECT id, full_name, email, role, phone, is_active, last_login_at
       FROM admins WHERE id = ? LIMIT 1`,
      [decoded.sub]
    );

    if (!rows.length || !rows[0].is_active) {
      return sendError(res, { status: 401, message: 'Account is inactive or unavailable.' });
    }

    req.admin = rows[0];
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.admin || !roles.includes(req.admin.role)) {
      return sendError(res, { status: 403, message: 'You do not have permission to perform this action.' });
    }
    return next();
  };
}

module.exports = { requireAuth, requireRole };
