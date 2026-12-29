const app = require('./app');
const env = require('./config/env');
const { checkDatabaseConnection } = require('./config/db');
const { startRenewalScheduler } = require('./jobs/renewalScheduler');

async function startServer() {
  try {
    await checkDatabaseConnection();
    console.info(`[DB] Connected to MySQL database "${env.db.database}" at ${env.db.host}:${env.db.port}.`);
    startRenewalScheduler();
  } catch (err) {
    console.warn(`[DB] Warning: Could not connect to MySQL on startup (${err.message}).`);
    console.warn('[DB] Server will still start; verify backend/.env and run schema.sql + npm run seed.');
  }

  app.listen(env.port, '0.0.0.0', () => {
    console.info(`[NEXORA] API server running on http://0.0.0.0:${env.port} (${env.nodeEnv})`);
  });
}

startServer();
