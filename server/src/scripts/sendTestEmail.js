import { config, isEmailConfigured } from '../config/env.js';
import { sendTestEmail } from '../services/email/emailService.js';

const to = (process.argv[2] || '').trim();

if (!to) {
  console.error('Usage: npm run email:test -- recipient@example.com');
  process.exit(1);
}

if (!isEmailConfigured()) {
  console.error('SMTP is not configured. Set SMTP_USER and SMTP_PASS in server/.env first.');
  process.exit(1);
}

try {
  const result = await sendTestEmail(to);
  console.log(
    `Test email sent to ${to} via ${config.smtpHost}:${config.smtpPort} (delivery=${result.delivery}).`
  );
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
