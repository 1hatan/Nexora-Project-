const { pool } = require('../config/db');
const { sendSuccess } = require('../utils/response');
const { cleanStr, isValidDate } = require('../utils/validators');
const { deriveRenewalState } = require('../utils/dates');

async function revenueReport(req, res, next) {
  try {
    const startDate = cleanStr(req.query.startDate, 10);
    const endDate = cleanStr(req.query.endDate, 10);

    const where = [];
    const params = [];
    if (startDate && isValidDate(startDate)) {
      where.push('pay.payment_date >= ?');
      params.push(startDate);
    }
    if (endDate && isValidDate(endDate)) {
      where.push('pay.payment_date <= ?');
      params.push(endDate);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [monthly] = await pool.execute(
      `SELECT DATE_FORMAT(pay.payment_date, '%Y-%m') AS period,
              DATE_FORMAT(pay.payment_date, '%b %Y') AS label,
              COALESCE(SUM(CASE WHEN pay.payment_status IN ('paid', 'partial') THEN pay.amount ELSE 0 END), 0) AS collected,
              COALESCE(SUM(CASE WHEN pay.payment_status = 'pending' THEN pay.amount ELSE 0 END), 0) AS pending,
              COALESCE(SUM(CASE WHEN pay.payment_status = 'refunded' THEN pay.amount ELSE 0 END), 0) AS refunded,
              COUNT(*) AS transactions
       FROM payments pay
       ${whereSql}
       GROUP BY period, label
       ORDER BY period ASC`,
      params
    );

    const [payments] = await pool.execute(
      `SELECT pay.payment_code, pay.payment_date, pay.amount, pay.payment_method, pay.payment_status,
              pay.transaction_reference, c.client_name, c.organization_name, p.project_name
       FROM payments pay
       INNER JOIN clients c ON c.id = pay.client_id
       INNER JOIN projects p ON p.id = pay.project_id
       ${whereSql}
       ORDER BY pay.payment_date DESC`,
      params
    );

    const [[totals]] = await pool.execute(
      `SELECT
         COALESCE(SUM(CASE WHEN pay.payment_status IN ('paid', 'partial') THEN pay.amount ELSE 0 END), 0) AS totalCollected,
         COALESCE(SUM(CASE WHEN pay.payment_status = 'pending' THEN pay.amount ELSE 0 END), 0) AS totalPending,
         COUNT(*) AS totalTransactions
       FROM payments pay
       ${whereSql}`,
      params
    );

    return sendSuccess(res, { data: { totals, monthly, payments } });
  } catch (err) {
    return next(err);
  }
}

async function servicesReport(req, res, next) {
  try {
    const [categories] = await pool.execute(
      `SELECT sc.id, sc.name AS category,
              COUNT(p.id) AS total_projects,
              SUM(CASE WHEN p.service_status IN ('active', 'renewed', 'due_today') THEN 1 ELSE 0 END) AS active_projects,
              SUM(CASE WHEN p.service_status = 'expired' THEN 1 ELSE 0 END) AS expired_projects,
              COALESCE(SUM(p.renewal_price), 0) AS contracted_value
       FROM service_categories sc
       LEFT JOIN projects p ON p.service_category_id = sc.id AND p.service_status <> 'archived'
       GROUP BY sc.id, sc.name
       ORDER BY total_projects DESC, sc.name ASC`
    );

    const [clients] = await pool.execute(
      `SELECT c.client_code, c.client_name, c.organization_name, c.email, c.phone, c.status, c.created_at,
              COUNT(DISTINCT p.id) AS project_count,
              COALESCE((SELECT SUM(pay.amount) FROM payments pay WHERE pay.client_id = c.id AND pay.payment_status IN ('paid', 'partial')), 0) AS total_paid
       FROM clients c
       LEFT JOIN projects p ON p.client_id = c.id AND p.service_status <> 'archived'
       GROUP BY c.id
       ORDER BY total_paid DESC, c.client_name ASC`
    );

    const [projects] = await pool.execute(
      `SELECT p.project_code, p.project_name, p.start_date, p.renewal_date, p.renewal_price, p.currency, p.service_status,
              c.client_name, c.organization_name, sc.name AS service_category
       FROM projects p
       INNER JOIN clients c ON c.id = p.client_id
       INNER JOIN service_categories sc ON sc.id = p.service_category_id
       WHERE p.service_status <> 'archived'
       ORDER BY p.created_at DESC`
    );

    return sendSuccess(res, { data: { categories, clients, projects } });
  } catch (err) {
    return next(err);
  }
}

async function renewalsReport(req, res, next) {
  try {
    const startDate = cleanStr(req.query.startDate, 10);
    const endDate = cleanStr(req.query.endDate, 10);

    const where = ["p.service_status <> 'archived'"];
    const params = [];
    if (startDate && isValidDate(startDate)) {
      where.push('p.renewal_date >= ?');
      params.push(startDate);
    }
    if (endDate && isValidDate(endDate)) {
      where.push('p.renewal_date <= ?');
      params.push(endDate);
    }

    const [rows] = await pool.execute(
      `SELECT p.id, p.project_code, p.project_name, p.start_date, p.renewal_date, p.renewal_price, p.currency, p.service_status,
              c.client_name, c.organization_name, sc.name AS service_category
       FROM projects p
       INNER JOIN clients c ON c.id = p.client_id
       INNER JOIN service_categories sc ON sc.id = p.service_category_id
       WHERE ${where.join(' AND ')}
       ORDER BY p.renewal_date ASC`,
      params
    );

    const enriched = rows.map((r) => {
      const state = deriveRenewalState(r.service_status, r.renewal_date);
      return { ...r, days_remaining: state.daysRemaining, display_status: state.displayStatus };
    });

    const upcoming = enriched.filter((r) => r.display_status === 'upcoming' || r.display_status === 'due_today');
    const expired = enriched.filter((r) => r.display_status === 'expired');

    return sendSuccess(res, {
      data: {
        all: enriched,
        upcoming,
        expired,
        summary: {
          totalTracked: enriched.length,
          upcomingCount: upcoming.length,
          expiredCount: expired.length,
          upcomingValue: upcoming.reduce((s, r) => s + Number(r.renewal_price || 0), 0),
          expiredValue: expired.reduce((s, r) => s + Number(r.renewal_price || 0), 0)
        }
      }
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { revenueReport, servicesReport, renewalsReport };
