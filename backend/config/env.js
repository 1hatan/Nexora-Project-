const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 3000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'nexora_db',
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10)
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'nexora_insecure_dev_secret_change_me',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h'
  },
  cookie: {
    name: process.env.COOKIE_NAME || 'nexora_token',
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: process.env.COOKIE_SAME_SITE || 'lax'
  },
  scheduler: {
    cronExpression: process.env.RENEWAL_CRON_SCHEDULE || '0 8 * * *',
    runOnStart: process.env.RUN_RENEWAL_CHECK_ON_START !== 'false'
  },
  notifications: {
    emailEnabled: process.env.ENABLE_EMAIL_NOTIFICATIONS === 'true',
    whatsappEnabled: process.env.ENABLE_WHATSAPP_NOTIFICATIONS === 'true'
  }
};

module.exports = env;
