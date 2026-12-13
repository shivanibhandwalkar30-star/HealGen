import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';

/**
 * Prefer the real client address when the app is behind the Vite proxy and/or
 * a Cloudflare Tunnel. Without this, every remote visitor looks like
 * 127.0.0.1 and would share one rate-limit bucket.
 */
function rateLimitKey(req) {
  const cfConnectingIp = req.headers['cf-connecting-ip'];
  if (typeof cfConnectingIp === 'string' && cfConnectingIp.trim()) {
    return cfConnectingIp.trim();
  }

  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }

  return req.ip || 'unknown';
}

export const helmetMiddleware = helmet({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
});

function isOriginAllowed(origin, req) {
  if (!origin) return true;

  const configuredOrigins = String(config.clientUrl || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  const vercelOrigins = [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]
    .filter(Boolean)
    .map((host) => `https://${host}`);

  const allowedOrigins = [
    ...configuredOrigins,
    ...vercelOrigins,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ];

  if (allowedOrigins.includes(origin)) return true;

  const reqHost = req.headers['x-forwarded-host'] || req.headers.host;
  if (reqHost) {
    try {
      if (new URL(origin).host === reqHost) return true;
    } catch {
      // Ignore malformed origin headers
    }
  }

  if (
    process.env.VERCEL &&
    /^https:\/\/server-d5x2(?:-[a-z0-9-]+)?\.vercel\.app$/i.test(origin)
  ) {
    return true;
  }

  return (
    config.nodeEnv !== 'production' &&
    /^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/i.test(origin)
  );
}

export const corsMiddleware = cors((req, callback) => {
  const origin = req.headers.origin;
  if (isOriginAllowed(origin, req)) {
    return callback(null, {
      origin: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Accept', 'Authorization'],
    });
  }
  const err = new Error('Origin not allowed by CORS policy');
  err.statusCode = 403;
  err.code = 'CORS_FORBIDDEN';
  return callback(err);
});

export const generalRateLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: rateLimitKey,
  skip: (req) => req.method === 'GET' && req.path.startsWith('/consultations'),
  message: {
    error: 'Too many requests from this IP. Please wait a few minutes and try again.',
  },
});

export const otpRequestRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: rateLimitKey,
  message: {
    success: false,
    code: 'OTP_RATE_LIMIT',
    error: 'Too many verification code requests. Please wait a few minutes and try again.',
  },
});

export const otpVerifyRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: rateLimitKey,
  message: {
    success: false,
    code: 'OTP_RATE_LIMIT',
    error: 'Too many verification attempts. Please wait a few minutes and try again.',
  },
});

export const aiRateLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.aiRateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: rateLimitKey,
  message: {
    error: 'AI request rate limit reached. Please pause briefly before sending another AI request.',
  },
});

/**
 * Privacy-preserving request logger: never logs body payloads, report text, or file buffers.
 */
export function privacySafeLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const durationMs = Date.now() - start;
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs}ms)`
    );
  });
  next();
}
