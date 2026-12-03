import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { isProductionJwtSecret } from './auth/tokenConfig.js';
import { getCmsDatabaseConfig } from './db/databaseConfig.js';

dotenv.config();

if ((process.env.NODE_ENV === 'production' || process.env.VERCEL === '1') &&
  !isProductionJwtSecret(process.env.JWT_SECRET)) {
  throw new Error('Production database mode requires a unique, non-placeholder JWT_SECRET of at least 32 bytes.');
}

getCmsDatabaseConfig();

const { default: apiRoutes } = await import('./routes/api.js');
const { default: pool, assertCmsDatabaseReady } = await import('./db/connection.js');
await assertCmsDatabaseReady(pool);

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors({
  origin: '*',
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health Check
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
  } catch (error) {
    console.error('CMS database health check failed:', error);
    return res.status(503).json({
      status: 'error',
      service: 'Praveen J & Associates CMS API',
      mode: 'database',
      error: 'Configured CMS database is unavailable.'
    });
  }

  res.json({ status: 'ok', service: 'Praveen J & Associates CMS API', timestamp: new Date() });
});

// API Routes
app.use('/api', apiRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ error: 'Internal Server Error', details: err.message });
});

if (process.env.VERCEL !== '1') {
  app.listen(PORT, () => {
    console.log(`🚀 CMS API Server running on port ${PORT}`);
    console.log(`📡 Health Check available at http://localhost:${PORT}/api/health`);
  });
}

export default app;
