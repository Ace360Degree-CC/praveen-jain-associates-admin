import express from 'express';
import cors from 'cors';
import { loadEnv } from './loadEnv.js';
import { isProductionJwtSecret } from './auth/tokenConfig.js';
import { getCmsDatabaseConfig } from './db/databaseConfig.js';

loadEnv();

const mockMode = process.env.CMS_MOCK_MODE === 'true';
const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';

if (mockMode && isProduction) {
  throw new Error('CMS_MOCK_MODE cannot be enabled in production or on Vercel.');
}

if (!mockMode && isProduction && !isProductionJwtSecret(process.env.JWT_SECRET)) {
  throw new Error('Production database mode requires a unique, non-placeholder JWT_SECRET of at least 32 bytes.');
}

if (mockMode) {
  const requiredMockSettings = [
    'CMS_MOCK_ADMIN_EMAIL',
    'CMS_MOCK_ADMIN_PASSWORD',
    'CMS_MOCK_JWT_SECRET'
  ];
  const missingSettings = requiredMockSettings.filter((key) => !process.env[key]);
  if (missingSettings.length > 0) {
    throw new Error(`CMS mock mode requires local settings: ${missingSettings.join(', ')}`);
  }
  if (process.env.CMS_MOCK_JWT_SECRET.length < 32) {
    throw new Error('CMS_MOCK_JWT_SECRET must be at least 32 characters long.');
  }
}

if (!mockMode) getCmsDatabaseConfig();

const routes = mockMode
  ? await import('./routes/mockApi.js')
  : await import('./routes/api.js');

if (mockMode) await routes.initializeMockApi();
let databasePool;
if (!mockMode) {
  const { default: pool, assertCmsDatabaseReady } = await import('./db/connection.js');
  await assertCmsDatabaseReady(pool);
  databasePool = pool;
}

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
  if (databasePool) {
    try {
      await databasePool.query('SELECT 1');
    } catch (error) {
      console.error('CMS database health check failed:', error);
      return res.status(503).json({
        status: 'error',
        service: 'Praveen J & Associates CMS API',
        mode: 'database',
        error: 'Configured CMS database is unavailable.'
      });
    }
  }

  res.json({
    status: 'ok',
    service: 'Praveen J & Associates CMS API',
    mode: mockMode ? 'local-mock' : 'database',
    timestamp: new Date()
  });
});

// API Routes
app.use('/api', routes.default);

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
