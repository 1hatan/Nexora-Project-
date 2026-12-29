const { pool } = require('../config/db');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { cleanStr, isValidDate, parsePositiveInt, parseMoney } = require('../utils/validators');
const { enrichProject } = require('./projectController');
const { runDailyRenewalCheck } = require('../services/renewalService');
const { logActivity } = require('../services/activityService');
const { createNotification } = require('../services/notificationService');

async function fetchRenewalProjects(filterClause = '', params = []) {
  const [rows] = await pool.execute(
    `SELECT p.id, p.project_code, p.client_id, p.service_category_id, p.project_name,
            p.description, p.start_date, p.renewal_date, p.renewal_price, p.currency,
            p.service_status, p.last_renewed_at,
            c.client_name, c.organization_name, c.email AS client_email, c.phone AS client_phone,
            sc.name AS service_category,
            (SELECT COALESCE(SUM(pay.amount), 0) FROM payments pay WHERE pay.project_id = p.id AND pay.payment_status IN ('paid', 'partial')) AS paid_amount
     FROM projects p
     INNER JOIN clients c ON c.id = p.client_id
     INNER JOIN service_categories sc ON sc.id = p.service_category_id
     WHERE p.service_status <> 'archived' ${filterClause}
     ORDER BY p.renewal_date ASC`,
    params
  );
  return rows.map(enrichProject);
}

async function listRenewals(req, res, next) {
  try {
    const items = await fetchRenewalProjects();
    const counts = {
      all: items.length,
      upcoming: items.filter((i) => i.display_status === 'upcoming').length,
      due_today: items.filter((i) => i.display_status === 'due_today').length,
      expired: items.filter((i) => i.display_status === 'expired').length,
      renewed: items.filter((i) => i.display_status === 'renewed').length,
      active: items.filter((i) => i.display_status === 'active').length
    };
    return sendSuccess(res, { data: items, meta: { counts } });
  } catch (err) {
    return next(err);
  }
}

async function listUpcomingRenewals(req, res, next) {
  try {
    const days = Math.min(90, Math.max(1, Number.parseInt(req.query.days, 10) || 7));
    const items = await fetchRenewalProjects(
      `AND p.service_status IN ('active', 'renewed', 'due_today')
       AND DATEDIFF(p.renewal_date, CURDATE()) BETWEEN 0 AND ?`,
      [days]
    );
    return sendSuccess(res, { data: items, meta: { windowDays: days } });
  } catch (err) {
    return next(err);
  }
}

async function listExpiredRenewals(req, res, next) {
  try {
    const items = await fetchRenewalProjects(
      `AND (p.service_status = 'expired' OR DATEDIFF(p.renewal_date, CURDATE()) < 0)`
    );
    return sendSuccess(res, { data: items });
  } catch (err) {
    return next(err);
  }
}

async function renewProject(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) throw new AppError('Invalid project ID.', 400);

    const actionType = req.body.action_type === 'extended' ? 'extended' : 'renewed';
    const newStartDate = cleanStr(req.body.new_start_date, 10);
    const newRenewalDate = cleanStr(req.body.new_renewal_date, 10);
    const renewalAmount = parseMoney(req.body.renewal_amount);
    const notes = cleanStr(req.body.notes, 500) || null;

    const errors = {};
    if (!isValidDate(newRenewalDate)) errors.new_renewal_date = 'Please select a valid new renewal date.';
    if (actionType === 'renewed' && !isValidDate(newStartDate)) {
      errors.new_start_date = 'Please select a valid new start date.';
    }
    if (renewalAmount === null) errors.renewal_amount = 'Please enter a valid renewal amount.';

    await conn.beginTransaction();

    const [rows] = await conn.execute(
      `SELECT p.*, c.client_name
       FROM projects p
       INNER JOIN clients c ON c.id = p.client_id
       WHERE p.id = ? LIMIT 1 FOR UPDATE`,
      [id]
    );
    if (!rows.length) {
      await conn.rollback();
      throw new AppError('Project not found.', 404);
    }

    const project = rows[0];
    const effectiveStart = actionType === 'extended' ? project.start_date : newStartDate;

    if (isValidDate(effectiveStart) && isValidDate(newRenewalDate) && newRenewalDate <= effectiveStart) {
      errors.new_renewal_date = 'New renewal date must be after the service start date.';
    }
    if (Object.keys(errors).length) {
      await conn.rollback();
      throw new AppError('Please check the renewal details.', 400, errors);
    }

    await conn.execute(
      `INSERT INTO renewal_history
       (project_id, client_id, action_type, previous_start_date, previous_renewal_date,
        new_start_date, new_renewal_date, previous_amount, renewal_amount, notes, renewed_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        project.id,
        project.client_id,
        actionType,
        project.start_date,
        project.renewal_date,
        effectiveStart,
        newRenewalDate,
        project.renewal_price,
        renewalAmount,
        notes || (actionType === 'extended' ? 'Manual renewal date extension' : 'Admin confirmed service renewal'),
        req.admin.id
      ]
    );

    const nextStatus = actionType === 'renewed' ? 'renewed' : 'active';
    await conn.execute(
      `UPDATE projects
       SET start_date = ?, renewal_date = ?, renewal_price = ?, service_status = ?, last_renewed_at = NOW()
       WHERE id = ?`,
      [effectiveStart, newRenewalDate, renewalAmount, nextStatus, project.id]
    );

    await createNotification(
      {
        projectId: project.id,
        clientId: project.client_id,
        type: 'activity',
        reminderStage: 'none',
        title: actionType === 'extended'
          ? `Service Extended: ${project.project_name}`
          : `Service Renewed: ${project.project_name}`,
        message: `${project.client_name}'s service period is now updated through ${newRenewalDate}.`
      },
      conn
    );

    await logActivity(
      {
        adminId: req.admin.id,
        action: actionType === 'extended' ? 'PROJECT_EXTENDED' : 'PROJECT_RENEWED',
        entityType: 'project',
        entityId: project.id,
        description: `${actionType === 'extended' ? 'Extended' : 'Renewed'} "${project.project_name}" through ${newRenewalDate}.`,
        req
      },
      conn
    );

    await conn.commit();

    const [[updated]] = await pool.execute('SELECT * FROM projects WHERE id = ?', [id]);
    return sendSuccess(res, {
      message: actionType === 'extended' ? 'Renewal date extended successfully.' : 'Service renewal completed.',
      data: updated
    });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
}

async function getProjectRenewalHistory(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) throw new AppError('Invalid project ID.', 400);

    const [rows] = await pool.execute(
      `SELECT rh.*, a.full_name AS renewed_by_name, p.project_name, c.client_name
       FROM renewal_history rh
       INNER JOIN projects p ON p.id = rh.project_id
       INNER JOIN clients c ON c.id = rh.client_id
       LEFT JOIN admins a ON a.id = rh.renewed_by
       WHERE rh.project_id = ?
       ORDER BY rh.created_at DESC, rh.id DESC`,
      [id]
    );
    return sendSuccess(res, { data: rows });
  } catch (err) {
    return next(err);
  }
}

async function triggerRenewalCheck(req, res, next) {
  try {
    const summary = await runDailyRenewalCheck();
    return sendSuccess(res, {
      message: 'Renewal check completed.',
      data: summary
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listRenewals,
  listUpcomingRenewals,
  listExpiredRenewals,
  renewProject,
  getProjectRenewalHistory,
  triggerRenewalCheck
};
