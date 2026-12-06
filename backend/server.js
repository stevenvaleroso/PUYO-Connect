// backend/server.js
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import db from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import financialRoutes from './routes/financialRoutes.js';
import documentRoutes, { SECRETARIAT_UPLOAD_DIR } from './routes/documentRoutes.js';
import organizationRoutes, {
  OFFICER_PHOTO_UPLOAD_DIR,
} from './routes/organizationRoutes.js';
import {
  EVIDENCE_UPLOAD_DIR,
  LEGACY_EVIDENCE_UPLOAD_DIR,
} from './middleware/evidenceUpload.js';
import { serveDocumentFile } from './controllers/documentController.js';
import { serveOfficerPhoto } from './controllers/organizationController.js';
import { serveFinancialEvidence } from './controllers/financialController.js';
import { requireAuth, requireRoles } from './middleware/authMiddleware.js';

const app = express();

const allowedOrigins = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'https://puyo-connect.vercel.app',
  ...(process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(',')
        .map((s) => s.trim().replace(/\/+$/, ''))
        .filter(Boolean)
    : []),
]);

function isOriginAllowed(origin) {
  if (!origin) return true;

  const normalized = origin.replace(/\/+$/, '');
  if (allowedOrigins.has(normalized)) {
    return true;
  }

  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)) {
    return true;
  }

  if (/^https:\/\/puyo-connect(?:-[a-z0-9-]+)?-steven-5098\.vercel\.app$/i.test(normalized)) {
    return true;
  }

  return false;
}

const corsOptions = {
  origin(origin, callback) {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
};

app.use(cors(corsOptions));

app.use(express.json());
app.use('/uploads/financialevidence', express.static(EVIDENCE_UPLOAD_DIR));
app.use('/uploads/financial-evidence', express.static(LEGACY_EVIDENCE_UPLOAD_DIR));
app.use('/uploads/secretariat', express.static(SECRETARIAT_UPLOAD_DIR));
app.use('/uploads/officers', express.static(OFFICER_PHOTO_UPLOAD_DIR));
app.get('/uploads/secretariat/:filename', serveDocumentFile);
app.get('/uploads/officers/:filename', serveOfficerPhoto);
app.get('/uploads/financialevidence/:filename', serveFinancialEvidence);
app.get('/uploads/financial-evidence/:filename', serveFinancialEvidence);

app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to PUYO Connect API!',
  });
});

app.get('/api/health', async (req, res) => {
  try {
    const [result] = await db.query('SELECT 1 AS connected');
    res.json({
      status: 'success',
      message: 'PUYO Connect API and MySQL are connected!',
      database: result[0].connected,
    });
  } catch (error) {
    console.error('Healthcheck DB error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Database connection failed.',
    });
  }
});

// Public authentication route
app.use('/api/auth', authRoutes);

// Role-protected module routes
app.use('/api/inventory', requireAuth, requireRoles('OPERATIONS', 'OVERALL'), inventoryRoutes);
app.use('/api/financial', requireAuth, requireRoles('FINANCIAL', 'OVERALL'), financialRoutes);
app.use('/api/documents', requireAuth, requireRoles('SECRETARIAT', 'OVERALL'), documentRoutes);
app.use('/api/organization', requireAuth, requireRoles('OVERALL'), organizationRoutes);

app.use((req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

app.use((err, req, res, next) => {
  console.error('Unhandled API error:', err);
  const status = err.message?.startsWith('CORS blocked') ? 403 : err.status || 500;
  res.status(status).json({
    message: err?.sqlMessage || err?.message || 'Internal server error',
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`PUYO Connect API running on port ${PORT}`);
});