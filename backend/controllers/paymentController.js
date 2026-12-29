const { pool } = require('../config/db');
const AppError = require('../utils/AppError');
const { sendSuccess, generateCode } = require('../utils/response');
const {
  cleanStr,
  isValidDate,
  parsePositiveInt,
  parseMoney,
  sanitizePagination
} = require('../utils/validators');
const { logActivity } = require('../services/activityService');
const { createNotification } = require('../services/notificationService');

const ALLOWED_METHODS = ['bank_transfer', 'upi', 'card', 'cash', 'cheque', 'other'];
const ALLOWED_STATUSES = ['paid', 'pending', 'partial', 'refunded'];

function validatePaymentPayload(body) {
  const client_id = parsePositiveInt(body.client_id);
  const project_id = parsePositiveInt(body.project_id);
  const amount = parseMoney(body.amount);
  const payment_date = cleanStr(body.payment_date, 10);
  const payment_method = ALLOWED_METHODS.includes(body.payment_method) ? body.payment_method : 'bank_transfer';
  const transaction_reference = cleanStr(body.transaction_reference, 120) || null;
  const payment_status = ALLOWED_STATUSES.includes(body.payment_status) ? body.payment_status : 'paid';
  const description = cleanStr(body.description, 500) || null;

  const errors = {};
  if (!client_id) errors.client_id = 'Please select a client.';
  if (!project_id) errors.project_id = 'Please select a project.';
  if (amount === null || amount <= 0) errors.amount = 'Enter a valid payment amount greater than zero.';
  if (!isValidDate(payment_date)) errors.payment_date = 'Please select a valid payment date.';

  if (Object.keys(errors).length) {
    throw new AppError('Please fix the highlighted fields.', 400, errors);
  }

  return {
    client_id,
    project_id,
    amount,
    payment_date,
    payment_method,
    transaction_reference,
    payment_status,
    description
  };
}

async function listPayments(req, res, next) {
  try {
    const search = cleanStr(req.query.search, 120);
    const clientId = parsePositiveInt(req.query.clientId);
    const projectId = parsePositiveInt(req.query.projectId);
    const status = cleanStr(req.query.status, 20);
    const startDate = cleanStr(req.query.startDate, 10);
    const endDate = cleanStr(req.query.endDate, 10);
    const { page, limit, offset } = sanitizePagination(req.query);

    const where = [];
    const params = [];

    if (clientId) {
      where.push('pay.client_id = ?');
      params.push(clientId);
    }
    if (projectId) {
      where.push('pay.project_id = ?');
      params.push(projectId);
    }
    if (status && ALLOWED_STATUSES.includes(status)) {
      where.push('pay.payment_status = ?');
      params.push(status);
    }
    if (startDate && isValidDate(startDate)) {
      where.push('pay.payment_date >= ?');
      params.push(startDate);
    }
    if (endDate && isValidDate(endDate)) {
      where.push('pay.payment_date <= ?');
      params.push(endDate);
    }
    if (search) {
      where.push('(pay.payment_code LIKE ? OR pay.transaction_reference LIKE ? OR c.client_name LIKE ? OR c.organization_name LIKE ? OR p.project_name LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like, like, like);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[summary]] = await pool.execute(
      `SELECT
         COUNT(*) AS total,
         COALESCE(SUM(CASE WHEN pay.payment_status IN ('paid', 'partial') THEN pay.amount ELSE 0 END), 0) AS total_collected,
         COALESCE(SUM(CASE WHEN pay.payment_status = 'pending' THEN pay.amount ELSE 0 END), 0) AS total_pending,
         COALESCE(SUM(CASE WHEN pay.payment_status = 'partial' THEN pay.amount ELSE 0 END), 0) AS total_partial
       FROM payments pay
       INNER JOIN clients c ON c.id = pay.client_id
       INNER JOIN projects p ON p.id = pay.project_id
       ${whereSql}`,
      params
    );

    const [rows] = await pool.execute(
      `SELECT pay.id, pay.payment_code, pay.client_id, pay.project_id, pay.amount,
              pay.payment_date, pay.payment_method, pay.transaction_reference,
              pay.payment_status, pay.description, pay.created_at, pay.updated_at,
              c.client_name, c.organization_name,
              p.project_name, p.renewal_price, p.currency,
              a.full_name AS recorded_by_name
       FROM payments pay
       INNER JOIN clients c ON c.id = pay.client_id
       INNER JOIN projects p ON p.id = pay.project_id
       LEFT JOIN admins a ON a.id = pay.recorded_by
       ${whereSql}
       ORDER BY pay.payment_date DESC, pay.id DESC
       LIMIT ${limit} OFFSET ${offset}`,
      params
    );

    return sendSuccess(res, {
      data: rows,
      meta: {
        total: Number(summary.total || 0),
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(Number(summary.total || 0) / limit)),
        totalCollected: Number(summary.total_collected || 0),
        totalPending: Number(summary.total_pending || 0),
        totalPartial: Number(summary.total_partial || 0)
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function getPaymentById(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) throw new AppError('Invalid payment ID.', 400);

    const [rows] = await pool.execute(
      `SELECT pay.*, c.client_name, c.organization_name, p.project_name, p.renewal_price, p.currency
       FROM payments pay
       INNER JOIN clients c ON c.id = pay.client_id
       INNER JOIN projects p ON p.id = pay.project_id
       WHERE pay.id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) throw new AppError('Payment record not found.', 404);
    return sendSuccess(res, { data: rows[0] });
  } catch (err) {
    return next(err);
  }
}

async function createPayment(req, res, next) {
  try {
    const payload = validatePaymentPayload(req.body);

    const [projRows] = await pool.execute(
      `SELECT p.id, p.client_id, p.project_name, p.currency, c.client_name
       FROM projects p
       INNER JOIN clients c ON c.id = p.client_id
       WHERE p.id = ? LIMIT 1`,
      [payload.project_id]
    );
    if (!projRows.length) throw new AppError('Selected project does not exist.', 400, { project_id: 'Select a valid project.' });
    if (projRows[0].client_id !== payload.client_id) {
      throw new AppError('The selected project does not belong to the selected client.', 400, {
        project_id: 'Choose a project assigned to this client.'
      });
    }

    const paymentCode = generateCode('NX-PAY');

    const [result] = await pool.execute(
      `INSERT INTO payments
       (payment_code, client_id, project_id, amount, payment_date, payment_method, transaction_reference, payment_status, description, recorded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        paymentCode,
        payload.client_id,
        payload.project_id,
        payload.amount,
        payload.payment_date,
        payload.payment_method,
        payload.transaction_reference,
        payload.payment_status,
        payload.description,
        req.admin.id
      ]
    );

    await createNotification({
      projectId: payload.project_id,
      clientId: payload.client_id,
      type: 'payment',
      reminderStage: 'none',
      title: `Payment Recorded: ${projRows[0].project_name}`,
      message: `${projRows[0].currency} ${payload.amount.toFixed(2)} (${payload.payment_status}) recorded for ${projRows[0].client_name}.`
    });

    await logActivity({
      adminId: req.admin.id,
      action: 'PAYMENT_RECORDED',
      entityType: 'payment',
      entityId: result.insertId,
      description: `Recorded ${payload.payment_status} payment of ${projRows[0].currency} ${payload.amount.toFixed(2)} for "${projRows[0].project_name}".`,
      req
    });

    const [[created]] = await pool.execute('SELECT * FROM payments WHERE id = ?', [result.insertId]);

    return sendSuccess(res, {
      status: 201,
      message: 'Payment recorded successfully.',
      data: created
    });
  } catch (err) {
    return next(err);
  }
}

async function updatePayment(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) throw new AppError('Invalid payment ID.', 400);

    const [existing] = await pool.execute('SELECT * FROM payments WHERE id = ? LIMIT 1', [id]);
    if (!existing.length) throw new AppError('Payment record not found.', 404);

    const payload = validatePaymentPayload({ ...existing[0], ...req.body });

    await pool.execute(
      `UPDATE payments
       SET amount = ?, payment_date = ?, payment_method = ?, transaction_reference = ?, payment_status = ?, description = ?
       WHERE id = ?`,
      [
        payload.amount,
        payload.payment_date,
        payload.payment_method,
        payload.transaction_reference,
        payload.payment_status,
        payload.description,
        id
      ]
    );

    await logActivity({
      adminId: req.admin.id,
      action: 'PAYMENT_UPDATED',
      entityType: 'payment',
      entityId: id,
      description: `Updated payment ${existing[0].payment_code} (${payload.payment_status}, ${payload.amount.toFixed(2)}).`,
      req
    });

    const [[updated]] = await pool.execute('SELECT * FROM payments WHERE id = ?', [id]);
    return sendSuccess(res, {
      message: 'Payment updated successfully.',
      data: updated
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listPayments, getPaymentById, createPayment, updatePayment };
