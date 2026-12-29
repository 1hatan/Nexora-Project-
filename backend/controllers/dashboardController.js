const { pool } = require('../config/db');
const { sendSuccess } = require('../utils/response');
const { deriveRenewalState, parseDateOnly, getTodayDateString } = require('../utils/dates');

function calculateElapsedPercent(startDateStr, endDateStr) {
  const start = parseDateOnly(startDateStr);
  const end = parseDateOnly(endDateStr);
  const today = parseDateOnly(getTodayDateString());
  if (!start || !end || !today) return 0;
  const totalMs = end.getTime() - start.getTime();
  if (totalMs <= 0) return 100;
  const elapsedMs = today.getTime() - start.getTime();
  return Math.max(8, Math.min(100, Math.round((elapsedMs / totalMs) * 100)));
}

async function getDashboard(req, res, next) {
  try {
    const [[kpiClients]] = await pool.execute(
      `SELECT
         SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_clients,
         COUNT(*) AS total_clients
       FROM clients`
    );

    const [[kpiProjects]] = await pool.execute(
      `SELECT
         COUNT(*) AS total_projects,
         SUM(CASE WHEN service_status IN ('active', 'renewed', 'due_today') THEN 1 ELSE 0 END) AS active_services,
         SUM(CASE WHEN service_status = 'expired' THEN 1 ELSE 0 END) AS expired_services,
         SUM(CASE WHEN service_status = 'renewed' THEN 1 ELSE 0 END) AS renewed_services,
         SUM(CASE WHEN service_status IN ('active', 'renewed', 'due_today')
                   AND DATEDIFF(renewal_date, CURDATE()) BETWEEN 0 AND 7 THEN 1 ELSE 0 END) AS upcoming_renewals
       FROM projects
       WHERE service_status <> 'archived'`
    );

    const [[kpiRevenue]] = await pool.execute(
      `SELECT
         COALESCE(SUM(CASE WHEN payment_status IN ('paid', 'partial') THEN amount ELSE 0 END), 0) AS total_revenue,
         COALESCE(SUM(CASE WHEN payment_status = 'pending' THEN amount ELSE 0 END), 0) AS pending_amount
       FROM payments`
    );

    const [[kpiContracted]] = await pool.execute(
      `SELECT COALESCE(SUM(renewal_price), 0) AS total_contracted
       FROM projects
       WHERE service_status <> 'archived'`
    );

    const [revenueMonthly] = await pool.execute(
      `SELECT DATE_FORMAT(payment_date, '%Y-%m') AS month_key,
              DATE_FORMAT(payment_date, '%b %Y') AS month_label,
              COALESCE(SUM(CASE WHEN payment_status IN ('paid', 'partial') THEN amount ELSE 0 END), 0) AS revenue,
              COALESCE(SUM(CASE WHEN payment_status = 'pending' THEN amount ELSE 0 END), 0) AS pending
       FROM payments
       WHERE payment_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
       GROUP BY month_key, month_label
       ORDER BY month_key ASC`
    );

    const [serviceDistribution] = await pool.execute(
      `SELECT sc.name AS category,
              COUNT(p.id) AS count,
              COALESCE(SUM(p.renewal_price), 0) AS value
       FROM service_categories sc
       LEFT JOIN projects p ON p.service_category_id = sc.id AND p.service_status <> 'archived'
       GROUP BY sc.id, sc.name
       HAVING count > 0
       ORDER BY count DESC`
    );

    const [allProjectsRaw] = await pool.execute(
      `SELECT p.id, p.project_code, p.project_name, p.start_date, p.renewal_date,
              p.renewal_price, p.currency, p.service_status,
              c.id AS client_id, c.client_name, c.organization_name,
              sc.name AS service_category,
              (SELECT COALESCE(SUM(pay.amount), 0)
               FROM payments pay
               WHERE pay.project_id = p.id AND pay.payment_status IN ('paid', 'partial')) AS paid_amount
       FROM projects p
       INNER JOIN clients c ON c.id = p.client_id
       INNER JOIN service_categories sc ON sc.id = p.service_category_id
       WHERE p.service_status <> 'archived'
       ORDER BY p.renewal_date ASC`
    );

    const projectsBoard = allProjectsRaw.map((item) => {
      const state = deriveRenewalState(item.service_status, item.renewal_date);
      const price = Number(item.renewal_price || 0);
      const paid = Number(item.paid_amount || 0);
      const billingPct = price > 0 ? Math.min(100, Math.round((paid / price) * 100)) : 100;
      return {
        ...item,
        days_remaining: state.daysRemaining,
        display_status: state.displayStatus,
        reminder_stage: state.reminderStage,
        elapsed_pct: calculateElapsedPercent(item.start_date, item.renewal_date),
        billing_pct: billingPct
      };
    });

    const upcomingRenewals = projectsBoard
      .filter((item) => item.days_remaining !== null && item.days_remaining <= 30)
      .slice(0, 8);

    const [recentPayments] = await pool.execute(
      `SELECT pay.id, pay.payment_code, pay.amount, pay.payment_date, pay.payment_method,
              pay.payment_status, pay.transaction_reference,
              c.id AS client_id, c.client_name, c.organization_name,
              p.id AS project_id, p.project_name
       FROM payments pay
       INNER JOIN clients c ON c.id = pay.client_id
       INNER JOIN projects p ON p.id = pay.project_id
       ORDER BY pay.payment_date DESC, pay.id DESC
       LIMIT 6`
    );

    const [recentActivities] = await pool.execute(
      `SELECT al.id, al.action, al.entity_type, al.entity_id, al.description, al.created_at,
              a.full_name AS admin_name
       FROM activity_logs al
       LEFT JOIN admins a ON a.id = al.admin_id
       ORDER BY al.created_at DESC
       LIMIT 8`
    );

    const [[unread]] = await pool.execute(
      'SELECT COUNT(*) AS unread_count FROM notifications WHERE is_read = 0'
    );

    const totalProjects = Number(kpiProjects.total_projects || 0);
    const activeServices = Number(kpiProjects.active_services || 0);
    const expiredServices = Number(kpiProjects.expired_services || 0);
    const renewedServices = Number(kpiProjects.renewed_services || 0);
    const totalRevenue = Number(kpiRevenue.total_revenue || 0);
    const totalContracted = Number(kpiContracted.total_contracted || 0);
    const fullyPaidCount = projectsBoard.filter((p) => p.billing_pct >= 100).length;

    const efficiency = {
      activePct: totalProjects > 0 ? Math.round((activeServices / totalProjects) * 100) : 0,
      collectionPct: totalContracted > 0 ? Math.min(100, Math.round((totalRevenue / totalContracted) * 100)) : 0,
      onTimePct: totalProjects > 0 ? Math.round(((totalProjects - expiredServices) / totalProjects) * 100) : 0,
      paidProjectsPct: totalProjects > 0 ? Math.round((fullyPaidCount / totalProjects) * 100) : 0
    };

    return sendSuccess(res, {
      data: {
        kpis: {
          totalClients: Number(kpiClients.active_clients || 0),
          totalClientsAll: Number(kpiClients.total_clients || 0),
          totalProjects,
          activeServices,
          upcomingRenewals: Number(kpiProjects.upcoming_renewals || 0),
          expiredServices,
          renewedServices,
          totalRevenue,
          totalContracted,
          pendingAmount: Number(kpiRevenue.pending_amount || 0),
          unreadNotifications: Number(unread.unread_count || 0)
        },
        efficiency,
        projectsBoard,
        revenueOverview: revenueMonthly,
        serviceDistribution,
        upcomingRenewals,
        recentPayments,
        recentActivities
      }
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getDashboard };
