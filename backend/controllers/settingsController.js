const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { cleanStr, isValidPhone } = require('../utils/validators');
const { logActivity } = require('../services/activityService');

async function updateProfile(req, res, next) {
  try {
    const fullName = cleanStr(req.body.full_name, 120);
    const phone = cleanStr(req.body.phone, 30) || null;

    if (!fullName || fullName.length < 2) {
      throw new AppError('Full name must be at least 2 characters.', 400, {
        full_name: 'Enter your full name.'
      });
    }
    if (phone && !isValidPhone(phone)) {
      throw new AppError('Please enter a valid phone number.', 400, {
        phone: 'Enter a valid phone number.'
      });
    }

    await pool.execute('UPDATE admins SET full_name = ?, phone = ? WHERE id = ?', [fullName, phone, req.admin.id]);
    const [[updated]] = await pool.execute(
      'SELECT id, full_name, email, role, phone, last_login_at FROM admins WHERE id = ?',
      [req.admin.id]
    );

    await logActivity({
      adminId: req.admin.id,
      action: 'PROFILE_UPDATED',
      entityType: 'admin',
      entityId: req.admin.id,
      description: 'Updated admin profile information.',
      req
    });

    return sendSuccess(res, { message: 'Profile updated successfully.', data: updated });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const currentPassword = String(req.body.current_password || '');
    const newPassword = String(req.body.new_password || '');

    const errors = {};
    if (!currentPassword) errors.current_password = 'Enter your current password.';
    if (newPassword.length < 8) errors.new_password = 'New password must be at least 8 characters.';
    if (Object.keys(errors).length) {
      throw new AppError('Please check the password fields.', 400, errors);
    }

    const [[admin]] = await pool.execute('SELECT id, password_hash FROM admins WHERE id = ?', [req.admin.id]);
    const ok = await bcrypt.compare(currentPassword, admin.password_hash);
    if (!ok) {
      throw new AppError('Current password is incorrect.', 400, {
        current_password: 'Incorrect current password.'
      });
    }

    const hash = await bcrypt.hash(newPassword, 12);
    await pool.execute('UPDATE admins SET password_hash = ? WHERE id = ?', [hash, req.admin.id]);

    await logActivity({
      adminId: req.admin.id,
      action: 'PASSWORD_CHANGED',
      entityType: 'admin',
      entityId: req.admin.id,
      description: 'Changed admin account password.',
      req
    });

    return sendSuccess(res, { message: 'Password changed successfully.' });
  } catch (err) {
    return next(err);
  }
}

async function listActivityLogs(req, res, next) {
  try {
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 40));
    const [rows] = await pool.execute(
      `SELECT al.id, al.action, al.entity_type, al.entity_id, al.description, al.ip_address, al.created_at,
              a.full_name AS admin_name
       FROM activity_logs al
       LEFT JOIN admins a ON a.id = al.admin_id
       ORDER BY al.created_at DESC
       LIMIT ${limit}`
    );
    return sendSuccess(res, { data: rows });
  } catch (err) {
    return next(err);
  }
}

module.exports = { updateProfile, changePassword, listActivityLogs };
