import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = require('./backend/app.js');
const { checkDatabaseConnection } = require('./backend/config/db.js');
const { startRenewalScheduler } = require('./backend/jobs/renewalScheduler.js');

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';
const isProd = process.env.NODE_ENV === 'production';

async function start() {
  try {
    await checkDatabaseConnection();
    startRenewalScheduler();
  } catch (err) {
    console.warn('[DB] Startup check warning:', err.message);
  }

  const distDir = path.resolve(__dirname, 'dist');
  const hasDist = fs.existsSync(path.join(distDir, 'index.html'));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true
      },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else if (hasDist) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      return res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.info(`[NEXORA] Server running on http://${HOST}:${PORT} (${isProd ? 'production' : 'development'})`);
  });
}

start().catch((err) => {
  console.error('[NEXORA] Failed to start server:', err);
  process.exit(1);
});
