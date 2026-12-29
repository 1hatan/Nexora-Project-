const { pool } = require('../config/db');
const env = require('../config/env');

// Extensible channel dispatchers for future Email & WhatsApp integration
async function dispatchExternalChannels(notification) {
  if (env.notifications.emailEnabled) {
    // Placeholder adapter: plug in nodemailer / SendGrid / SES here
    console.info('[NotificationChannel:Email] Queued:', notification.title);
  }
  if (env.notifications.whatsappEnabled) {
    // Placeholder adapter: plug in Twilio / Meta WhatsApp Cloud API here
    console.info('[NotificationChannel:WhatsApp] Queued:', notification.title);
  }
}

async function createNotification({
  projectId = null,
  clientId = null,
  type = 'system',
  reminderStage = 'none',
  targetRenewalDate = null,
  title,
  message
}, connection = null) {
  const db = connection || pool;

  if (projectId && reminderStage !== 'none' && targetRenewalDate) {
    const [result] = await db.execute(
      `INSERT IGNORE INTO notifications
       (project_id, client_id, type, reminder_stage, target_renewal_date, title, message, channel)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'in_app')`,
      [projectId, clientId, type, reminderStage, targetRenewalDate, title, message]
    );
    if (result.affectedRows > 0) {
      await dispatchExternalChannels({ id: result.insertId, title, message, type, reminderStage });
      return { created: true, id: result.insertId };
    }
    return { created: false, id: null };
  }

  const [result] = await db.execute(
    `INSERT INTO notifications
     (project_id, client_id, type, reminder_stage, target_renewal_date, title, message, channel)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'in_app')`,
    [projectId, clientId, type, reminderStage, targetRenewalDate, title, message]
  );
  await dispatchExternalChannels({ id: result.insertId, title, message, type, reminderStage });
  return { created: true, id: result.insertId };
}

module.exports = { createNotification };
