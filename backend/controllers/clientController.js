const { pool } = require('../config/db');
const AppError = require('../utils/AppError');
const { sendSuccess, generateCode } = require('../utils/response');
const {
  cleanStr,
  isValidEmail,
  isValidPhone,
  parsePositiveInt,
  sanitizePagination
} = require('../utils/validators');
const { logActivity } = require('../services/activityService');

function validateClientPayload(body, isUpdate = false) {
  const client_name = cleanStr(body.client_name, 150);
  const organization_name = cleanStr(body.organization_name, 180) || null;
  const phone = cleanStr(body.phone, 40);
  const email = cleanStr(body.email, 160).toLowerCase();
  const description = cleanStr(body.description, 2000) || null;
  const status = body.status === 'archived' ? 'archived' : 'active';

  const errors = {};
  if (!client_name || client_name.length < 2) errors.client_name = 'Client name must be at least 2 characters.';
  if (!phone || !isValidPhone(phone)) errors.phone = 'Please enter a valid phone number.';
  if (!email || !isValidEmail(email)) errors.email = 'Please enter a valid email address.';

  if (Object.keys(errors).length) {
    throw new AppError('Please fix the highlighted fields.', 400, errors);
  }

  return isUpdate
    ? { client_name, organization_name, phone, email, description, status }
    : { client_name, organization_name, phone, email, description, status: 'active' };
}

async function listClients(req, res, next) {
  try {
    const search = cleanStr(req.query.search, 120);
    const status = cleanStr(req.query.status, 20);
    const sortByMap = {
      name: 'c.client_name',
      org: 'c.organization_name',
      created_at: 'c.created_at',
      projects: 'project_count'
    };
    const sortCol = sortByMap[req.query.sortBy] || 'c.created_at';
    const sortDir = String(req.query.sortDir).toLowerCase() === 'asc' ? 'ASC' : 'DESC';
    const { page, limit, offset } = sanitizePagination(req.query);

    const where = [];
    const params = [];

    if (status && ['active', 'archived'].includes(status)) {
      where.push('c.status = ?');
      params.push(status);
    }

    if (search) {
      where.push('(c.client_name LIKE ? OR c.organization_name LIKE ? OR c.email LIKE ? OR c.phone LIKE ? OR c.client_code LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like, like, like);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[countRow]] = await pool.execute(
      `SELECT COUNT(*) AS total FROM clients c ${whereSql}`,
      params
    );

    const [rows] = await pool.execute(
      `SELECT c.id, c.client_code, c.client_name, c.organization_name, c.phone, c.email,
              c.description, c.status, c.created_at, c.updated_at,
              (SELECT COUNT(*) FROM projects p WHERE p.client_id = c.id AND p.service_status <> 'archived') AS project_count,
              (SELECT COALESCE(SUM(pay.amount), 0) FROM payments pay WHERE pay.client_id = c.id AND pay.payment_status IN ('paid', 'partial')) AS total_paid
       FROM clients c
       ${whereSql}
       ORDER BY ${sortCol} ${sortDir}
       LIMIT ${limit} OFFSET ${offset}`,
      params
    );

    return sendSuccess(res, {
      data: rows,
      meta: {
        total: Number(countRow.total || 0),
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(Number(countRow.total || 0) / limit))
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function getClientById(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) throw new AppError('Invalid client ID.', 400);

    const [clients] = await pool.execute(
      `SELECT id, client_code, client_name, organization_name, phone, email, description, status, created_at, updated_at
       FROM clients WHERE id = ? LIMIT 1`,
      [id]
    );
    if (!clients.length) throw new AppError('Client not found.', 404);

    const [projects] = await pool.execute(
      `SELECT p.id, p.project_code, p.project_name, p.start_date, p.renewal_date,
              p.renewal_price, p.currency, p.service_status, p.created_at,
              sc.name AS service_category,
              (SELECT COALESCE(SUM(pay.amount), 0) FROM payments pay WHERE pay.project_id = p.id AND pay.payment_status IN ('paid', 'partial')) AS paid_amount
       FROM projects p
       INNER JOIN service_categories sc ON sc.id = p.service_category_id
       WHERE p.client_id = ?
       ORDER BY p.created_at DESC`,
      [id]
    );

    const [payments] = await pool.execute(
      `SELECT pay.id, pay.payment_code, pay.project_id, pay.amount, pay.payment_date,
              pay.payment_method, pay.transaction_reference, pay.payment_status, pay.description,
              p.project_name
       FROM payments pay
       INNER JOIN projects p ON p.id = pay.project_id
       WHERE pay.client_id = ?
       ORDER BY pay.payment_date DESC, pay.id DESC`,
      [id]
    );

    return sendSuccess(res, {
      data: {
        client: clients[0],
        projects,
        payments
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function createClient(req, res, next) {
  try {
    const payload = validateClientPayload(req.body, false);
    const clientCode = generateCode('NX-C');

    const [result] = await pool.execute(
      `INSERT INTO clients (client_code, client_name, organization_name, phone, email, description, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        clientCode,
        payload.client_name,
        payload.organization_name,
        payload.phone,
        payload.email,
        payload.description,
        payload.status,
        req.admin.id
      ]
    );

    const [[created]] = await pool.execute('SELECT * FROM clients WHERE id = ?', [result.insertId]);

    await logActivity({
      adminId: req.admin.id,
      action: 'CLIENT_CREATED',
      entityType: 'client',
      entityId: result.insertId,
      description: `Added client ${payload.client_name}${payload.organization_name ? ` (${payload.organization_name})` : ''}.`,
      req
    });

    return sendSuccess(res, {
      status: 201,
      message: 'Client added successfully.',
      data: created
    });
  } catch (err) {
    return next(err);
  }
}

async function updateClient(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) throw new AppError('Invalid client ID.', 400);

    const [existing] = await pool.execute('SELECT id, client_name FROM clients WHERE id = ? LIMIT 1', [id]);
    if (!existing.length) throw new AppError('Client not found.', 404);

    const payload = validateClientPayload(req.body, true);

    await pool.execute(
      `UPDATE clients
       SET client_name = ?, organization_name = ?, phone = ?, email = ?, description = ?, status = ?
       WHERE id = ?`,
      [payload.client_name, payload.organization_name, payload.phone, payload.email, payload.description, payload.status, id]
    );

    const [[updated]] = await pool.execute('SELECT * FROM clients WHERE id = ?', [id]);

    await logActivity({
      adminId: req.admin.id,
      action: 'CLIENT_UPDATED',
      entityType: 'client',
      entityId: id,
      description: `Updated client ${payload.client_name}.`,
      req
    });

    return sendSuccess(res, {
      message: 'Client updated successfully.',
      data: updated
    });
  } catch (err) {
    return next(err);
  }
}

async function archiveClient(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) throw new AppError('Invalid client ID.', 400);

    const [existing] = await pool.execute('SELECT id, client_name, status FROM clients WHERE id = ? LIMIT 1', [id]);
    if (!existing.length) throw new AppError('Client not found.', 404);

    // Non-destructive archive preserves projects, payments, and renewal history
    await pool.execute(`UPDATE clients SET status = 'archived' WHERE id = ?`, [id]);

    await logActivity({
      adminId: req.admin.id,
      action: 'CLIENT_ARCHIVED',
      entityType: 'client',
      entityId: id,
      description: `Archived client ${existing[0].client_name}.`,
      req
    });

    return sendSuccess(res, {
      message: 'Client archived successfully. Financial and project history are preserved.'
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listClients, getClientById, createClient, updateClient, archiveClient };
