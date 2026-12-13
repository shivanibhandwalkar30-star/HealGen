import { isEmailConfigured, isGeminiConfigured } from '../config/env.js';

export function getHealth(_req, res) {
  return res.status(200).json({
    status: 'ok',
    service: 'HEALGEN Healthcare Education Assistant API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    aiConfigured: isGeminiConfigured(),
    authEnabled: true,
    emailConfigured: isEmailConfigured(),
    database: 'sqlite',
    privacyMode: 'reports-in-memory; profiles-and-chat-stored-locally',
  });
}
