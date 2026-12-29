const { pool } = require('../config/db');
const { getTodayDateString, calculateDaysRemaining } = require('../utils/dates');
const { createNotification } = require('./notificationService');
const { logActivity } = require('./activityService');

async function runDailyRenewalCheck() {
  const today = getTodayDateString();
  const summary = {
    checked: 0,
    upcomingReminders: 0,
    finalReminders: 0,
    dueTodayReminders: 0,
    expiredMarked: 0,
    runAt: new Date().toISOString()
  };

  const [projects] = await pool.execute(
    `SELECT p.id, p.client_id, p.project_name, p.start_date, p.renewal_date,
            p.renewal_price, p.currency, p.service_status,
            c.client_name, c.organization_name, sc.name AS service_category
     FROM projects p
     INNER JOIN clients c ON c.id = p.client_id
     INNER JOIN service_categories sc ON sc.id = p.service_category_id
     WHERE p.service_status IN ('active', 'renewed', 'due_today')`
  );

  summary.checked = projects.length;

  for (const project of projects) {
    const daysRemaining = calculateDaysRemaining(project.renewal_date, today);
    if (daysRemaining === null) continue;

    const clientLabel = project.organization_name
      ? `${project.organization_name} (${project.client_name})`
      : project.client_name;

    if (daysRemaining < 0) {
      // Never auto-extend. Mark expired and retain history.
      await pool.execute(
        `UPDATE projects SET service_status = 'expired' WHERE id = ? AND service_status <> 'expired'`,
        [project.id]
      );
      await pool.execute(
        `INSERT INTO renewal_history
         (project_id, client_id, action_type, previous_start_date, previous_renewal_date,
          new_start_date, new_renewal_date, previous_amount, renewal_amount, notes, renewed_by)
         VALUES (?, ?, 'expired', ?, ?, ?, ?, ?, ?, 'Automatically marked expired after end date without renewal', NULL)`,
        [
          project.id,
          project.client_id,
          project.start_date,
          project.renewal_date,
          project.start_date,
          project.renewal_date,
          project.renewal_price,
          project.renewal_price
        ]
      );

      const notif = await createNotification({
        projectId: project.id,
        clientId: project.client_id,
        type: 'expired',
        reminderStage: 'expired',
        targetRenewalDate: project.renewal_date,
        title: `Service Expired: ${project.project_name}`,
        message: `${project.service_category} for ${clientLabel} expired on ${project.renewal_date}. Manual renewal is required.`
      });
      if (notif.created) summary.expiredMarked += 1;
    } else if (daysRemaining === 0) {
      if (project.service_status !== 'due_today') {
        await pool.execute(
          `UPDATE projects SET service_status = 'due_today' WHERE id = ?`,
          [project.id]
        );
      }
      const notif = await createNotification({
        projectId: project.id,
        clientId: project.client_id,
        type: 'due_today',
        reminderStage: 'due_today',
        targetRenewalDate: project.renewal_date,
        title: `Renewal Due Today: ${project.project_name}`,
        message: `${project.service_category} for ${clientLabel} is due for renewal today (${project.renewal_date}).`
      });
      if (notif.created) summary.dueTodayReminders += 1;
    } else if (daysRemaining === 1) {
      const notif = await createNotification({
        projectId: project.id,
        clientId: project.client_id,
        type: 'upcoming_renewal',
        reminderStage: 'final_1d',
        targetRenewalDate: project.renewal_date,
        title: `Final Reminder (1 day left): ${project.project_name}`,
        message: `${project.service_category} for ${clientLabel} renews tomorrow (${project.renewal_date}).`
      });
      if (notif.created) summary.finalReminders += 1;
    } else if (daysRemaining <= 7) {
      const notif = await createNotification({
        projectId: project.id,
        clientId: project.client_id,
        type: 'upcoming_renewal',
        reminderStage: 'upcoming_7d',
        targetRenewalDate: project.renewal_date,
        title: `Upcoming Renewal (${daysRemaining} days): ${project.project_name}`,
        message: `${project.service_category} for ${clientLabel} is scheduled for renewal on ${project.renewal_date}.`
      });
      if (notif.created) summary.upcomingReminders += 1;
    }
  }

  const totalCreated =
    summary.upcomingReminders + summary.finalReminders + summary.dueTodayReminders + summary.expiredMarked;
  if (totalCreated > 0) {
    await logActivity({
      action: 'RENEWAL_CHECK_COMPLETED',
      entityType: 'renewal',
      description: `Automated renewal check created ${totalCreated} reminder(s) across ${summary.checked} project(s).`,
      metadata: summary
    });
  }

  return summary;
}

module.exports = { runDailyRenewalCheck };
