const cron = require('node-cron');
const env = require('../config/env');
const { runDailyRenewalCheck } = require('../services/renewalService');

let scheduledTask = null;

function startRenewalScheduler() {
  if (scheduledTask) return scheduledTask;

  if (!cron.validate(env.scheduler.cronExpression)) {
    console.warn(`[Scheduler] Invalid cron expression "${env.scheduler.cronExpression}", defaulting to "0 8 * * *".`);
  }
  const expression = cron.validate(env.scheduler.cronExpression) ? env.scheduler.cronExpression : '0 8 * * *';

  scheduledTask = cron.schedule(expression, async () => {
    try {
      const result = await runDailyRenewalCheck();
      console.info('[Scheduler] Daily renewal check complete:', JSON.stringify(result));
    } catch (err) {
      console.error('[Scheduler] Daily renewal check failed:', err.message);
    }
  });

  console.info(`[Scheduler] Renewal reminder job scheduled (${expression}).`);

  if (env.scheduler.runOnStart) {
    runDailyRenewalCheck()
      .then((res) => console.info('[Scheduler] Startup renewal check complete:', JSON.stringify(res)))
      .catch((err) => console.warn('[Scheduler] Startup renewal check skipped:', err.message));
  }

  return scheduledTask;
}

module.exports = { startRenewalScheduler };
