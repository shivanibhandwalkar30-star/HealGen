import crypto from 'crypto';
import { config } from '../../config/env.js';
import { db, nowIso, randomUUID } from '../../db/database.js';

const OTP_TTL_MS = config.otpExpiryMinutes * 60 * 1000;
const RESEND_COOLDOWN_MS = config.otpResendSeconds * 1000;
const MAX_ATTEMPTS = config.otpMaxAttempts;
const STALE_MS = 24 * 60 * 60 * 1000;

export class OtpCooldownError extends Error {
  constructor(retryAfterSeconds) {
    super(
      `Please wait ${retryAfterSeconds} second${retryAfterSeconds === 1 ? '' : 's'} before requesting another code.`
    );
    this.name = 'OtpCooldownError';
    this.statusCode = 429;
    this.code = 'OTP_COOLDOWN';
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function hashOtp(email, purpose, code) {
  return crypto
    .createHmac('sha256', config.otpSecret)
    .update(`${purpose}:${String(email).toLowerCase()}:${code}`)
    .digest('hex');
}

function generateCode() {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

/**
 * Removes old pending registrations and OTP rows. Safe to call frequently.
 */
export function cleanupExpiredAuthData() {
  const cutoff = new Date(Date.now() - STALE_MS).toISOString();
  try {
    db.prepare('DELETE FROM pending_registrations WHERE created_at < ?').run(cutoff);
    db.prepare('DELETE FROM otp_codes WHERE created_at < ?').run(cutoff);
  } catch {
    // Cleanup must never break the auth request.
  }
}

/**
 * Creates and stores a new 6-digit code for a reference (pending registration
 * id or user id). Previous unconsumed codes for the same email/purpose are
 * invalidated so only the newest code can be used.
 */
export function createOtp({ referenceId, email, purpose }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!referenceId || !normalizedEmail || !purpose) {
    throw new Error('createOtp requires referenceId, email, and purpose.');
  }

  const last = db
    .prepare(
      `SELECT created_at FROM otp_codes
       WHERE email = ? AND purpose = ?
       ORDER BY created_at DESC LIMIT 1`
    )
    .get(normalizedEmail, purpose);

  if (last) {
    const elapsed = Date.now() - Date.parse(last.created_at);
    if (Number.isFinite(elapsed) && elapsed >= 0 && elapsed < RESEND_COOLDOWN_MS) {
      throw new OtpCooldownError(Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000));
    }
  }

  const timestamp = nowIso();
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();
  const code = generateCode();

  const invalidate = db.prepare(
    `UPDATE otp_codes SET consumed_at = ?
     WHERE email = ? AND purpose = ? AND consumed_at IS NULL`
  );
  const insert = db.prepare(
    `INSERT INTO otp_codes (
       id, reference_id, email, purpose, code_hash, attempts, max_attempts,
       expires_at, consumed_at, created_at
     ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, NULL, ?)`
  );

  const write = db.transaction(() => {
    invalidate.run(timestamp, normalizedEmail, purpose);
    insert.run(
      randomUUID(),
      referenceId,
      normalizedEmail,
      purpose,
      hashOtp(normalizedEmail, purpose, code),
      MAX_ATTEMPTS,
      expiresAt,
      timestamp
    );
  });
  write();

  return {
    code,
    expiresAt,
    expiresInSeconds: Math.round(OTP_TTL_MS / 1000),
    resendAfterSeconds: Math.round(RESEND_COOLDOWN_MS / 1000),
  };
}

/**
 * Verifies a code for a reference. Codes are single-use, expire after the
 * configured window, and lock after too many failed attempts.
 */
export function verifyOtp({ referenceId, email, purpose, code }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedCode = String(code || '').trim();

  const row = db
    .prepare(
      `SELECT * FROM otp_codes
       WHERE reference_id = ? AND purpose = ? AND consumed_at IS NULL
       ORDER BY created_at DESC LIMIT 1`
    )
    .get(referenceId, purpose);

  if (!row || String(row.email).toLowerCase() !== normalizedEmail) {
    return { ok: false, reason: 'missing' };
  }

  if (Date.parse(row.expires_at) <= Date.now()) {
    db.prepare('UPDATE otp_codes SET consumed_at = ? WHERE id = ?').run(nowIso(), row.id);
    return { ok: false, reason: 'expired' };
  }

  if (row.attempts >= row.max_attempts) {
    return { ok: false, reason: 'locked' };
  }

  const attempts = row.attempts + 1;
  db.prepare('UPDATE otp_codes SET attempts = ? WHERE id = ?').run(attempts, row.id);

  const expected = Buffer.from(row.code_hash, 'hex');
  const actual = Buffer.from(hashOtp(normalizedEmail, purpose, normalizedCode), 'hex');
  const matches =
    expected.length === actual.length && crypto.timingSafeEqual(expected, actual);

  if (!matches) {
    return {
      ok: false,
      reason: attempts >= row.max_attempts ? 'locked' : 'invalid',
      attemptsLeft: Math.max(0, row.max_attempts - attempts),
    };
  }

  db.prepare('UPDATE otp_codes SET consumed_at = ? WHERE id = ?').run(nowIso(), row.id);
  return { ok: true };
}

export function otpErrorMessage(result) {
  if (result.reason === 'expired') {
    return 'That code has expired. Please request a new one.';
  }
  if (result.reason === 'locked') {
    return 'Too many incorrect attempts. Please request a new code.';
  }
  if (result.reason === 'invalid') {
    const left = result.attemptsLeft;
    return left > 0
      ? `That code is incorrect. ${left} attempt${left === 1 ? '' : 's'} remaining.`
      : 'Too many incorrect attempts. Please request a new code.';
  }
  return 'That code is invalid or has expired. Please request a new one.';
}
