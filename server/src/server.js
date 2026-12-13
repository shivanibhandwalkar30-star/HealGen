import express from 'express';
import multer from 'multer';
import { config, isEmailConfigured, isGeminiConfigured } from './config/env.js';
import {
  helmetMiddleware,
  corsMiddleware,
  generalRateLimiter,
  privacySafeLogger,
} from './middleware/securityMiddleware.js';
import healthRoutes from './routes/healthRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import dictionaryRoutes from './routes/dictionaryRoutes.js';
import authRoutes from './routes/authRoutes.js';
import doctorRoutes from './routes/doctorRoutes.js';
import medicineRoutes from './routes/medicineRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import consultationRoutes from './routes/consultationRoutes.js';

const app = express();

// Behind the Vite dev proxy and Cloudflare Tunnel; use X-Forwarded-For only
// from the single trusted local hop.
app.set('trust proxy', 1);

// Security & privacy middleware
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(express.json({ limit: '1mb' }));
app.use(privacySafeLogger);
app.use('/api', generalRateLimiter);

// API Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/medicines', medicineRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/consultations', consultationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/dictionary', dictionaryRoutes);

// 404 Handler for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({
    success: false,
    error: 'API endpoint not found.',
  });
});

// Centralized Error Handler (never leaks sensitive payloads or internal stacks in production)
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        success: false,
        error: `Uploaded file exceeds the maximum allowed size of ${config.maxFileSizeMb} MB.`,
      });
    }
    return res.status(400).json({
      success: false,
      error: `File upload error: ${err.message}`,
    });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode >= 500 && config.nodeEnv === 'production'
      ? 'An internal server error occurred while processing your request.'
      : err.message || 'An unexpected error occurred.';

  if (statusCode >= 500) {
    console.error(`[HEALGEN ERROR] ${statusCode}: ${err.message}`);
  }

  return res.status(statusCode).json({
    success: false,
    code: err.code || 'SERVER_ERROR',
    error: message,
  });
});

if (!process.env.VERCEL) {
  app.listen(config.port, () => {
    console.log(`HEALGEN API server listening on http://localhost:${config.port}`);
    console.log(
      `AI service status: ${isGeminiConfigured() ? 'Configured' : 'NOT CONFIGURED (set the AI API key in server/.env)'}`
    );
    console.log(
      `Email OTP status: ${
        isEmailConfigured()
          ? `Configured (${config.smtpHost}:${config.smtpPort})`
          : 'NOT CONFIGURED (set SMTP_USER and SMTP_PASS in server/.env; dev codes print here)'
      }`
    );
  });
}

export default app;
