import fs from 'fs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SERVER_ENV_PATH = path.resolve(__dirname, '../../.env');
const ROOT_ENV_PATH = path.resolve(__dirname, '../../../.env');
const PLACEHOLDER_KEYS = new Set(['', 'your_gemini_api_key_here', 'your_actual_gemini_api_key']);
const EXTERNAL_GEMINI_KEY = (
  process.env.GEMINI_API_KEY ||
  process.env.GOOGLE_API_KEY ||
  ''
).trim();

function readKeyFromFile(envPath) {
  try {
    if (!fs.existsSync(envPath)) return '';
    const parsed = dotenv.parse(fs.readFileSync(envPath, 'utf8'));
    const raw = (parsed.GEMINI_API_KEY || parsed.GOOGLE_API_KEY || '').trim();
    return PLACEHOLDER_KEYS.has(raw) ? '' : raw;
  } catch {
    return '';
  }
}

dotenv.config({ path: SERVER_ENV_PATH });
if (!process.env.GEMINI_API_KEY || PLACEHOLDER_KEYS.has(process.env.GEMINI_API_KEY.trim())) {
  dotenv.config({ path: ROOT_ENV_PATH });
}

const maxFileSizeMb = Number(process.env.MAX_FILE_SIZE_MB) || 10;
const jwtSecret =
  (process.env.JWT_SECRET || '').trim() ||
  'healgen-local-development-secret-change-me';
const smtpPort = Number(process.env.SMTP_PORT) || 587;
const smtpUser = (
  process.env.SMTP_USER ||
  process.env.EMAIL_USER ||
  process.env.GMAIL_USER ||
  ''
).trim();
const smtpPass = (
  process.env.SMTP_PASS ||
  process.env.EMAIL_PASS ||
  process.env.GMAIL_APP_PASSWORD ||
  ''
)
  .trim()
  .replace(/\s+/g, '');
const smtpSecure =
  String(process.env.SMTP_SECURE || '').trim().toLowerCase() === 'true' ||
  smtpPort === 465;

export const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  geminiApiKey: '',
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.5-flash').trim(),
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').trim(),
  jwtSecret,
  dbPath: (process.env.DB_PATH || '').trim(),
  maxFileSizeMb,
  maxFileSizeBytes: maxFileSizeMb * 1024 * 1024,
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  rateLimitMaxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  aiRateLimitMaxRequests: Number(process.env.AI_RATE_LIMIT_MAX_REQUESTS) || 30,

  // Transactional email (Gmail SMTP by default)
  smtpHost: (process.env.SMTP_HOST || 'smtp.gmail.com').trim(),
  smtpPort,
  smtpSecure,
  smtpUser,
  smtpPass,
  mailFrom: (process.env.MAIL_FROM || '').trim() || (smtpUser ? `HEALGEN <${smtpUser}>` : ''),

  // Email OTP settings
  otpSecret: (process.env.OTP_SECRET || '').trim() || jwtSecret,
  otpExpiryMinutes: Math.min(Math.max(Number(process.env.OTP_EXPIRY_MINUTES) || 10, 3), 30),
  otpResendSeconds: Math.min(Math.max(Number(process.env.OTP_RESEND_SECONDS) || 60, 30), 300),
  otpMaxAttempts: Math.min(Math.max(Number(process.env.OTP_MAX_ATTEMPTS) || 5, 3), 10),

  // Seeded administrator account (optional, created on first startup)
  adminName: (process.env.ADMIN_NAME || 'HEALGEN Admin').trim(),
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminPassword: (process.env.ADMIN_PASSWORD || '').trim(),
};

function readModelFromFile(envPath) {
  try {
    if (!fs.existsSync(envPath)) return '';
    const parsed = dotenv.parse(fs.readFileSync(envPath, 'utf8'));
    return (parsed.GEMINI_MODEL || '').trim();
  } catch {
    return '';
  }
}

export function resolveGeminiModel() {
  const fileModel = readModelFromFile(SERVER_ENV_PATH) || readModelFromFile(ROOT_ENV_PATH);
  if (fileModel) {
    config.geminiModel = fileModel;
    return fileModel;
  }
  config.geminiModel = (process.env.GEMINI_MODEL || 'gemini-3.5-flash').trim();
  return config.geminiModel;
}

export function resolveGeminiApiKey() {
  resolveGeminiModel();
  if (EXTERNAL_GEMINI_KEY && !PLACEHOLDER_KEYS.has(EXTERNAL_GEMINI_KEY)) {
    config.geminiApiKey = EXTERNAL_GEMINI_KEY;
    return EXTERNAL_GEMINI_KEY;
  }

  // Re-check .env files dynamically so saving a key to server/.env works even without restart
  const serverFileKey = readKeyFromFile(SERVER_ENV_PATH);
  if (serverFileKey) {
    config.geminiApiKey = serverFileKey;
    return serverFileKey;
  }

  const rootFileKey = readKeyFromFile(ROOT_ENV_PATH);
  if (rootFileKey) {
    config.geminiApiKey = rootFileKey;
    return rootFileKey;
  }

  const processKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (processKey && !PLACEHOLDER_KEYS.has(processKey)) {
    config.geminiApiKey = processKey;
    return processKey;
  }

  config.geminiApiKey = '';
  return '';
}

resolveGeminiApiKey();

export function isGeminiConfigured() {
  const key = resolveGeminiApiKey();
  return Boolean(key && key.length > 10);
}

export function isEmailConfigured() {
  return Boolean(config.smtpHost && config.smtpUser && config.smtpPass);
}
