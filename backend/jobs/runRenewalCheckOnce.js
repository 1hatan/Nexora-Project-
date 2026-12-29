const { runDailyRenewalCheck } = require('../services/renewalService');
const { pool } = require('../config/db');

runDailyRenewalCheck()
  .then((summary) => {
    console.log('Renewal check summary:', summary);
    return pool.end();
  })
  .catch((err) => {
    console.error('Renewal check error:', err.message);
    process.exit(1);
  });
