import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { isProductionJwtSecret } from './auth/tokenConfig.js';
import apiRoutes from './routes/api.js';

dotenv.config();

if ((process.env.NODE_ENV === 'production' || process.env.VERCEL === '1') &&
  !isProductionJwtSecret(process.env.JWT_SECRET)) {
  throw new Error('Production database mode requires a unique, non-placeholder JWT_SECRET of at least 32 bytes.');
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
app.get('/api/health', (req, res) => {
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
