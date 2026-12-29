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
const { deriveRenewalState } = require('../utils/dates');
const { logActivity } = require('../services/activityService');

const ALLOWED_STATUSES = ['active', 'due_today', 'expired', 'renewed', 'archived'];

function validateProjectPayload(body) {
  const client_id = parsePositiveInt(body.client_id);
  const service_category_id = parsePositiveInt(body.service_category_id);
  const project_name = cleanStr(body.project_name, 180);
  const description = cleanStr(body.description, 2000) || null;
  const start_date = cleanStr(body.start_date, 10);
  const renewal_date = cleanStr(body.renewal_date, 10);
  const renewal_price = parseMoney(body.renewal_price);
  const currency = cleanStr(body.currency || 'INR', 3).toUpperCase() || 'INR';
  const service_status = ALLOWED_STATUSES.includes(body.service_status) ? body.service_status : 'active';

  const errors = {};
  if (!client_id) errors.client_id = 'Please select a client.';
  if (!service_category_id) errors.service_category_id = 'Please select a service category.';
  if (!project_name || project_name.length < 2) errors.project_name = 'Project name must be at least 2 characters.';
  if (!isValidDate(start_date)) errors.start_date = 'Please select a valid start date.';
  if (!isValidDate(renewal_date)) errors.renewal_date = 'Please select a valid renewal/end date.';
  if (isValidDate(start_date) && isValidDate(renewal_date) && renewal_date < start_date) {
    errors.renewal_date = 'Renewal date must be on or after the start date.';
  }
  if (renewal_price === null) errors.renewal_price = 'Please enter a valid non-negative renewal price.';

  if (Object.keys(errors).length) {
    throw new AppError('Please fix the highlighted fields.', 400, errors);
  }

  return {
    client_id,
    service_category_id,
    project_name,
    description,
    start_date,
    renewal_date,
    renewal_price,
    currency,
    service_status
  };
}

function enrichProject(row) {
  const state = deriveRenewalState(row.service_status, row.renewal_date);
  const paid = Number(row.paid_amount || 0);
  const price = Number(row.renewal_price || 0);
  const balance = Math.max(0, Math.round((price - paid) * 100) / 100);
  let billingStatus = 'unpaid';
  if (paid > 0 && paid < price) billingStatus = 'partial';
  else if (price > 0 && paid >= price) billingStatus = 'paid';
  else if (price === 0 && paid === 0) billingStatus = 'paid';

  return {
    ...row,
    days_remaining: state.daysRemaining,
    display_status: state.displayStatus,
    reminder_stage: state.reminderStage,
    paid_amount: paid,
    balance_due: balance,
    billing_status: billingStatus
  };
}

async function listProjects(req, res, next) {
  try {
    const search = cleanStr(req.query.search, 120);
    const status = cleanStr(req.query.status, 30);
    const clientId = parsePositiveInt(req.query.clientId);
    const categoryId = parsePositiveInt(req.query.categoryId);
    const { page, limit, offset } = sanitizePagination(req.query);

    const where = [];
    const params = [];

    if (status && ALLOWED_STATUSES.includes(status)) {
      where.push('p.service_status = ?');
      params.push(status);
    } else if (req.query.includeArchived !== 'true') {
      where.push("p.service_status <> 'archived'");
    }

    if (clientId) {
      where.push('p.client_id = ?');
      params.push(clientId);
    }

    if (categoryId) {
      where.push('p.service_category_id = ?');
      params.push(categoryId);
    }

    if (search) {
      where.push('(p.project_name LIKE ? OR p.project_code LIKE ? OR c.client_name LIKE ? OR c.organization_name LIKE ? OR sc.name LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like, like, like);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [[countRow]] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM projects p
       INNER JOIN clients c ON c.id = p.client_id
       INNER JOIN service_categories sc ON sc.id = p.service_category_id
       ${whereSql}`,
      params
    );

    const [rows] = await pool.execute(
      `SELECT p.id, p.project_code, p.client_id, p.service_category_id, p.project_name,
              p.description, p.start_date, p.renewal_date, p.renewal_price, p.currency,
              p.service_status, p.last_renewed_at, p.created_at, p.updated_at,
              c.client_name, c.organization_name, c.email AS client_email,
              sc.name AS service_category,
              (SELECT COALESCE(SUM(pay.amount), 0) FROM payments pay WHERE pay.project_id = p.id AND pay.payment_status IN ('paid', 'partial')) AS paid_amount
       FROM projects p
       INNER JOIN clients c ON c.id = p.client_id
       INNER JOIN service_categories sc ON sc.id = p.service_category_id
       ${whereSql}
       ORDER BY p.renewal_date ASC, p.id DESC
       LIMIT ${limit} OFFSET ${offset}`,
      params
    );

    return sendSuccess(res, {
      data: rows.map(enrichProject),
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

async function getProjectById(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) throw new AppError('Invalid project ID.', 400);

    const [rows] = await pool.execute(
      `SELECT p.*, c.client_name, c.organization_name, c.email AS client_email, c.phone AS client_phone,
              sc.name AS service_category,
              (SELECT COALESCE(SUM(pay.amount), 0) FROM payments pay WHERE pay.project_id = p.id AND pay.payment_status IN ('paid', 'partial')) AS paid_amount
       FROM projects p
       INNER JOIN clients c ON c.id = p.client_id
       INNER JOIN service_categories sc ON sc.id = p.service_category_id
       WHERE p.id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) throw new AppError('Project not found.', 404);

    const [payments] = await pool.execute(
      `SELECT id, payment_code, amount, payment_date, payment_method, transaction_reference, payment_status, description, created_at
       FROM payments WHERE project_id = ? ORDER BY payment_date DESC, id DESC`,
      [id]
    );

    const [renewalHistory] = await pool.execute(
      `SELECT rh.*, a.full_name AS renewed_by_name
       FROM renewal_history rh
       LEFT JOIN admins a ON a.id = rh.renewed_by
       WHERE rh.project_id = ?
       ORDER BY rh.created_at DESC, rh.id DESC`,
      [id]
    );

    return sendSuccess(res, {
      data: {
        project: enrichProject(rows[0]),
        payments,
        renewalHistory
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function createProject(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const payload = validateProjectPayload(req.body);

    const [clientRows] = await conn.execute('SELECT id, client_name FROM clients WHERE id = ? LIMIT 1', [payload.client_id]);
    if (!clientRows.length) throw new AppError('Selected client does not exist.', 400, { client_id: 'Please select a valid client.' });

    const [catRows] = await conn.execute('SELECT id, name FROM service_categories WHERE id = ? LIMIT 1', [payload.service_category_id]);
    if (!catRows.length) throw new AppError('Selected service category does not exist.', 400, { service_category_id: 'Please select a valid category.' });

    const projectCode = generateCode('NX-P');

    await conn.beginTransaction();

    const [result] = await conn.execute(
      `INSERT INTO projects
       (project_code, client_id, service_category_id, project_name, description, start_date, renewal_date, renewal_price, currency, service_status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        projectCode,
        payload.client_id,
        payload.service_category_id,
        payload.project_name,
        payload.description,
        payload.start_date,
        payload.renewal_date,
        payload.renewal_price,
        payload.currency,
        payload.service_status,
        req.admin.id
      ]
    );

    await conn.execute(
      `INSERT INTO renewal_history
       (project_id, client_id, action_type, previous_start_date, previous_renewal_date,
        new_start_date, new_renewal_date, previous_amount, renewal_amount, notes, renewed_by)
       VALUES (?, ?, 'initial', ?, ?, ?, ?, ?, ?, 'Initial agreed service period', ?)`,
      [
        result.insertId,
        payload.client_id,
        payload.start_date,
        payload.renewal_date,
        payload.start_date,
        payload.renewal_date,
        payload.renewal_price,
        payload.renewal_price,
        req.admin.id
      ]
    );

    await logActivity(
      {
        adminId: req.admin.id,
        action: 'PROJECT_CREATED',
        entityType: 'project',
        entityId: result.insertId,
        description: `Created project "${payload.project_name}" for ${clientRows[0].client_name}.`,
        req
      },
      conn
    );

    await conn.commit();

    const [[created]] = await pool.execute('SELECT * FROM projects WHERE id = ?', [result.insertId]);

    return sendSuccess(res, {
      status: 201,
      message: 'Project created successfully.',
      data: created
    });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
}

async function updateProject(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) throw new AppError('Invalid project ID.', 400);

    const [existing] = await pool.execute('SELECT id, project_name FROM projects WHERE id = ? LIMIT 1', [id]);
    if (!existing.length) throw new AppError('Project not found.', 404);

    const payload = validateProjectPayload(req.body);

    await pool.execute(
      `UPDATE projects
       SET client_id = ?, service_category_id = ?, project_name = ?, description = ?,
           start_date = ?, renewal_date = ?, renewal_price = ?, currency = ?, service_status = ?
       WHERE id = ?`,
      [
        payload.client_id,
        payload.service_category_id,
        payload.project_name,
        payload.description,
        payload.start_date,
        payload.renewal_date,
        payload.renewal_price,
        payload.currency,
        payload.service_status,
        id
      ]
    );

    await logActivity({
      adminId: req.admin.id,
      action: 'PROJECT_UPDATED',
      entityType: 'project',
      entityId: id,
      description: `Updated project "${payload.project_name}".`,
      req
    });

    const [[updated]] = await pool.execute('SELECT * FROM projects WHERE id = ?', [id]);
    return sendSuccess(res, {
      message: 'Project updated successfully.',
      data: updated
    });
  } catch (err) {
    return next(err);
  }
}

async function archiveProject(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) throw new AppError('Invalid project ID.', 400);

    const [existing] = await pool.execute('SELECT id, project_name FROM projects WHERE id = ? LIMIT 1', [id]);
    if (!existing.length) throw new AppError('Project not found.', 404);

    await pool.execute(`UPDATE projects SET service_status = 'archived' WHERE id = ?`, [id]);

    await logActivity({
      adminId: req.admin.id,
      action: 'PROJECT_ARCHIVED',
      entityType: 'project',
      entityId: id,
      description: `Archived project "${existing[0].project_name}".`,
      req
    });

    return sendSuccess(res, {
      message: 'Project archived successfully. Renewal and payment records remain intact.'
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listProjects, getProjectById, createProject, updateProject, archiveProject, enrichProject };
