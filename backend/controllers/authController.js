const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { cleanStr, isValidEmail } = require('../utils/validators');
const { logActivity } = require('../services/activityService');

function buildCookieOptions(req) {
  const isHttps =
    env.cookie.secure ||
    req?.secure ||
    req?.headers?.['x-forwarded-proto'] === 'https';
  return {
    httpOnly: true,
    secure: Boolean(isHttps),
    sameSite: isHttps ? 'none' : env.cookie.sameSite,
    maxAge: 8 * 60 * 60 * 1000,
    path: '/'
  };
}

async function login(req, res, next) {
  try {
    const email = cleanStr(req.body.email, 160).toLowerCase();
    const password = String(req.body.password || '');

    const errors = {};
    if (!isValidEmail(email)) errors.email = 'Please enter a valid email address.';
    if (!password) errors.password = 'Please enter your password.';
    if (Object.keys(errors).length) {
      throw new AppError('Please check your login details.', 400, errors);
    }

    const [rows] = await pool.execute(
      `SELECT id, full_name, email, password_hash, role, phone, is_active
       FROM admins WHERE email = ? LIMIT 1`,
      [email]
    );

    if (!rows.length || !rows[0].is_active) {
      throw new AppError('Invalid email or password.', 401);
    }

    const admin = rows[0];
    const match = await bcrypt.compare(password, admin.password_hash);
    if (!match) {
      throw new AppError('Invalid email or password.', 401);
    }

    const token = jwt.sign(
      { sub: admin.id, role: admin.role, email: admin.email },
      env.jwt.secret,
      { expiresIn: env.jwt.expiresIn }
    );

    await pool.execute('UPDATE admins SET last_login_at = NOW() WHERE id = ?', [admin.id]);

    res.cookie(env.cookie.name, token, buildCookieOptions(req));

    await logActivity({
      adminId: admin.id,
      action: 'ADMIN_LOGIN',
      entityType: 'admin',
      entityId: admin.id,
      description: `${admin.full_name} signed in to the admin console.`,
      req
    });

    return sendSuccess(res, {
      message: 'Welcome back to NEXORA.',
      data: {
        token,
        admin: {
          id: admin.id,
          full_name: admin.full_name,
          email: admin.email,
          role: admin.role,
          phone: admin.phone
        }
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    if (req.admin) {
      await logActivity({
        adminId: req.admin.id,
        action: 'ADMIN_LOGOUT',
        entityType: 'admin',
        entityId: req.admin.id,
        description: `${req.admin.full_name} signed out.`,
        req
      });
    }
    const { maxAge: _maxAge, ...clearOptions } = buildCookieOptions(req);
    res.clearCookie(env.cookie.name, clearOptions);
    return sendSuccess(res, { message: 'Logged out successfully.' });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res) {
  return sendSuccess(res, {
    message: 'Session active.',
    data: { admin: req.admin }
  });
}

module.exports = { login, logout, me };
