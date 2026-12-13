import { randomUUID } from 'crypto';
import nodemailer from 'nodemailer';
import { config, isEmailConfigured } from '../../config/env.js';

let transporter = null;
let transporterKey = '';

export class EmailDeliveryError extends Error {
  constructor(message, { statusCode = 502, code = 'EMAIL_SEND_FAILED' } = {}) {
    super(message);
    this.name = 'EmailDeliveryError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTransporter() {
  const nextKey = `${config.smtpHost}:${config.smtpPort}:${config.smtpSecure}:${config.smtpUser}:${config.smtpPass}`;
  if (transporter && transporterKey === nextKey) return transporter;

  transporterKey = nextKey;
  transporter = nodemailer.createTransport({
    host: config.smtpHost,
    port: config.smtpPort,
    secure: config.smtpSecure,
    auth: {
      user: config.smtpUser,
      pass: config.smtpPass,
    },
    connectionTimeout: 12_000,
    greetingTimeout: 12_000,
    socketTimeout: 25_000,
  });

  return transporter;
}

function buildTemplate({ code, purpose, name }) {
  const isReset = purpose === 'reset';
  const isLogin = purpose === 'login';
  const safeName = escapeHtml(name || 'there');
  const heading = isReset
    ? 'Reset your HEALGEN password'
    : isLogin
    ? 'Sign in to HEALGEN'
    : 'Verify your HEALGEN email';
  const intro = isReset
    ? 'We received a request to reset the password for your HEALGEN account. Enter this code to choose a new password:'
    : isLogin
    ? 'Use this one-time verification code to sign in to your HEALGEN account:'
    : 'Welcome to HEALGEN. Enter this code to verify your email and finish creating your account:';
  const footer = isReset
    ? 'If you did not request a password reset, you can safely ignore this email. Your password will not change.'
    : isLogin
    ? 'If you did not try to sign in, you can safely ignore this email.'
    : 'If you did not create a HEALGEN account, you can safely ignore this email.';

  const text = [
    `Hi ${name || 'there'},`,
    '',
    intro,
    '',
    `    ${code}`,
    '',
    `This code expires in ${config.otpExpiryMinutes} minutes.`,
    footer,
    '',
    '— HEALGEN',
  ].join('\n');

  const html = `
    <div style="margin:0;padding:32px 16px;background:#f4f9fc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
      <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #dbeef7;border-radius:20px;padding:32px;">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:24px;">
          <div style="width:42px;height:42px;border-radius:14px;background:#0f766e;color:#ffffff;font-weight:800;font-size:18px;line-height:42px;text-align:center;">H</div>
          <div>
            <div style="font-size:20px;font-weight:800;color:#0f172a;letter-spacing:-0.02em;">HEALGEN</div>
            <div style="font-size:12px;color:#64748b;">Healthcare education workspace</div>
          </div>
        </div>

        <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#0f172a;">${heading}</h1>
        <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#475569;">Hi ${safeName},</p>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">${intro}</p>

        <div style="margin:0 0 20px;padding:18px 12px;border-radius:14px;background:#ecfdf5;border:1px solid #a7f3d0;text-align:center;">
          <div style="font-size:36px;line-height:1.1;font-weight:800;letter-spacing:10px;color:#065f46;">${code}</div>
        </div>

        <p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#475569;">
          This code expires in <strong>${config.otpExpiryMinutes} minutes</strong>.
        </p>
        <p style="margin:0 0 24px;font-size:13px;line-height:1.6;color:#64748b;">${footer}</p>

        <div style="border-top:1px solid #e2e8f0;padding-top:16px;font-size:11px;line-height:1.6;color:#94a3b8;">
          HEALGEN is for education only. It does not diagnose conditions, prescribe medicines, or replace a licensed clinician.
        </div>
      </div>
    </div>
  `;

  return { text, html };
}

/**
 * Sends a one-time code email.
 *
 * When SMTP is not configured in development, the code is printed to the
 * server terminal so registration/reset can still be tested locally. In
 * production an unconfigured mailer is a hard error.
 */
export async function sendOtpEmail({ to, code, purpose, name }) {
  const isDev = config.nodeEnv !== 'production';

  if (!isEmailConfigured()) {
    if (!isDev) {
      throw new EmailDeliveryError(
        'Email delivery is not configured. Add SMTP_USER and SMTP_PASS to server/.env.',
        { statusCode: 503, code: 'EMAIL_NOT_CONFIGURED' }
      );
    }

    console.log('');
    console.log('  [HEALGEN EMAIL — DEVELOPMENT FALLBACK]');
    console.log(`  To      : ${to}`);
    console.log(`  Purpose : ${purpose}`);
    console.log(`  Code    : ${code}`);
    console.log('');

    return { delivery: 'console' };
  }

  const { text, html } = buildTemplate({ code, purpose, name });
  const subject =
    purpose === 'reset'
      ? 'Your HEALGEN password reset code'
      : purpose === 'login'
      ? 'Your HEALGEN sign-in code'
      : 'Your HEALGEN verification code';

  try {
    const info = await getTransporter().sendMail({
      from: config.mailFrom || `HEALGEN <${config.smtpUser}>`,
      replyTo: config.smtpUser,
      to,
      subject,
      text,
      html,
      headers: {
        // Prevent Gmail from collapsing separate OTP emails into an older/deleted thread.
        'X-Entity-Ref-ID': randomUUID(),
      },
    });
    const acceptedCount = info.accepted?.length || 0;
    const rejectedCount = info.rejected?.length || 0;
    console.log(
      `[HEALGEN EMAIL] ${purpose} to=${to} accepted=${acceptedCount} rejected=${rejectedCount} messageId=${info.messageId || 'n/a'}`
    );
    if (acceptedCount === 0 || rejectedCount > 0) {
      throw new Error(`SMTP rejected recipient ${to}`);
    }
    return { delivery: 'email' };
  } catch (error) {
    console.error(`[HEALGEN EMAIL ERROR] Could not send ${purpose} email to ${to}: ${error.message}`);
    throw new EmailDeliveryError(
      'We could not send the email right now. Check your SMTP settings in server/.env or try again in a moment.',
      { statusCode: 502, code: 'EMAIL_SEND_FAILED' }
    );
  }
}

/**
 * Sends a plain test message so SMTP settings can be verified from the CLI.
 */
export async function sendTestEmail(to) {
  if (!isEmailConfigured()) {
    throw new EmailDeliveryError(
      'Email delivery is not configured. Add SMTP_USER and SMTP_PASS to server/.env.',
      { statusCode: 503, code: 'EMAIL_NOT_CONFIGURED' }
    );
  }

  try {
    const info = await getTransporter().sendMail({
      from: config.mailFrom || `HEALGEN <${config.smtpUser}>`,
      replyTo: config.smtpUser,
      to,
      subject: 'HEALGEN email test',
      text: 'This is a test email from HEALGEN. If you received it, SMTP is configured correctly.',
      html: `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;">
          <h2 style="color:#0f172a;margin:0 0 12px;">HEALGEN email test</h2>
          <p style="font-size:14px;line-height:1.6;color:#475569;">
            If you received this message, SMTP is configured correctly and HEALGEN can send
            verification and password reset codes.
          </p>
        </div>
      `,
      headers: {
        'X-Entity-Ref-ID': randomUUID(),
      },
    });
    const acceptedCount = info.accepted?.length || 0;
    const rejectedCount = info.rejected?.length || 0;
    console.log(
      `[HEALGEN EMAIL] test accepted=${acceptedCount} rejected=${rejectedCount} messageId=${info.messageId || 'n/a'}`
    );
    if (acceptedCount === 0 || rejectedCount > 0) {
      throw new Error(`SMTP rejected recipient ${to}`);
    }
    return { delivery: 'email' };
  } catch (error) {
    console.error(`[HEALGEN EMAIL ERROR] Test email failed: ${error.message}`);
    throw new EmailDeliveryError(
      'The test email could not be sent. Check the SMTP settings and try again.',
      { statusCode: 502, code: 'EMAIL_SEND_FAILED' }
    );
  }
}
