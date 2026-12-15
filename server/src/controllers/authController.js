import { z } from 'zod';
import { db, mapDoctorRow, nowIso, randomUUID, toPublicUser } from '../db/database.js';
import { config, isEmailConfigured } from '../config/env.js';
import {
  hashPassword,
  issueToken,
  verifyPassword,
} from '../services/auth/authService.js';
import { sendOtpEmail } from '../services/email/emailService.js';
import {
  cleanupExpiredAuthData,
  createOtp,
  otpErrorMessage,
  OtpCooldownError,
  verifyOtp,
} from '../services/email/otpService.js';

const emailField = z
  .string({ required_error: 'Email is required.' })
  .trim()
  .toLowerCase()
  .email('Please enter a valid email address.')
  .max(160, 'Email is too long.');

const COMMON_EMAIL_DOMAIN_TYPOS = {
  'gamil.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gimail.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gmail.om': 'gmail.com',
  'gmail.cpm': 'gmail.com',
  'gmail.co': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yhoo.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'yahoo.cm': 'yahoo.com',
  'hotmal.com': 'hotmail.com',
  'hotmai.com': 'hotmail.com',
  'hotamil.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'hotmail.cm': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'outllok.com': 'outlook.com',
  'oulook.com': 'outlook.com',
  'outlook.con': 'outlook.com',
  'outlook.cm': 'outlook.com',
  'icloud.con': 'icloud.com',
  'icoud.com': 'icloud.com',
  'protonmail.con': 'protonmail.com',
  'proton.con': 'proton.me',
};

function findEmailDomainTypo(email) {
  const normalized = String(email || '').trim().toLowerCase();
  const atIndex = normalized.lastIndexOf('@');
  if (atIndex <= 0) return null;
  const localPart = normalized.slice(0, atIndex);
  const domain = normalized.slice(atIndex + 1);
  const suggestedDomain = COMMON_EMAIL_DOMAIN_TYPOS[domain];
  if (!suggestedDomain) return null;
  return {
    domain,
    suggestedDomain,
    suggestedEmail: `${localPart}@${suggestedDomain}`,
  };
}

function rejectEmailDomainTypo(res, email) {
  const typo = findEmailDomainTypo(email);
  if (!typo) return false;
  res.status(400).json({
    success: false,
    code: 'EMAIL_DOMAIN_TYPO',
    suggestedEmail: typo.suggestedEmail,
    error: `It looks like there is a typo in your email domain ("@${typo.domain}"). Did you mean "${typo.suggestedEmail}"?`,
  });
  return true;
}

const registerSchema = z.object({
  name: z
    .string({ required_error: 'Name is required.' })
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(60, 'Name must be 60 characters or fewer.'),
  email: emailField,
  password: z
    .string({ required_error: 'Password is required.' })
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password must be 128 characters or fewer.'),
  city: z.string().trim().max(80).optional().default(''),
  accountType: z.enum(['user', 'doctor']).optional().default('user'),
  doctorProfile: z
    .object({
      specialty: z.string().trim().max(80).optional().default(''),
      qualification: z.string().trim().max(160).optional().default(''),
      clinic: z.string().trim().max(160).optional().default(''),
      phone: z.string().trim().max(40).optional().default(''),
      experienceYears: z.coerce.number().int().min(0).max(80).optional().default(0),
      languages: z.union([z.array(z.string().trim().max(40)), z.string().max(300)]).optional(),
      availability: z.string().trim().max(160).optional().default('Mon–Fri, 9:00 AM – 5:00 PM'),
      fee: z.coerce.number().min(0).max(100000).optional().default(0),
      about: z.string().trim().max(1500).optional().default(''),
    })
    .optional(),
});

const loginSchema = z.object({
  email: emailField,
  password: z.string({ required_error: 'Password is required.' }).min(1).max(128),
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  age: z.union([z.number().int().min(0).max(120), z.null()]).optional(),
  sex: z.string().trim().max(40).optional(),
  bloodGroup: z.string().trim().max(12).optional(),
  heightCm: z.union([z.number().min(30).max(260), z.null()]).optional(),
  weightKg: z.union([z.number().min(2).max(400), z.null()]).optional(),
  phone: z.string().trim().max(40).optional(),
  city: z.string().trim().max(80).optional(),
  allergies: z.string().trim().max(500).optional(),
  conditions: z.string().trim().max(1000).optional(),
  medications: z.string().trim().max(1000).optional(),
  emergencyContactName: z.string().trim().max(80).optional(),
  emergencyContactPhone: z.string().trim().max(40).optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.').max(128),
  newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(128),
});

const otpCodeField = z
  .string({ required_error: 'Verification code is required.' })
  .trim()
  .regex(/^\d{6}$/, 'Enter the 6-digit code from your email.');

const verifyRegistrationSchema = z.object({
  registrationId: z.string().uuid('Your registration session is invalid. Please start again.'),
  code: otpCodeField,
});

const resetRequestSchema = z.object({
  email: emailField,
});

const resetConfirmSchema = z.object({
  email: emailField,
  code: otpCodeField,
  newPassword: z
    .string({ required_error: 'New password is required.' })
    .min(8, 'New password must be at least 8 characters.')
    .max(128, 'Password must be 128 characters or fewer.'),
});

const loginOtpRequestSchema = z.object({
  email: emailField,
});

const loginOtpVerifySchema = z.object({
  email: emailField,
  code: otpCodeField,
});

function activeAccountBlock(userRow) {
  if (!userRow || userRow.is_active !== 0) return null;
  if (userRow.role === 'doctor') {
    const doc = db.prepare('SELECT approval_status FROM doctors WHERE user_id = ?').get(userRow.id);
    if (doc?.approval_status === 'pending') {
      return {
        status: 403,
        code: 'DOCTOR_PENDING_APPROVAL',
        error:
          'Your doctor account is awaiting administrator approval. Once accepted, you will be able to sign in.',
      };
    }
    if (doc?.approval_status === 'rejected') {
      return {
        status: 403,
        code: 'DOCTOR_REJECTED',
        error: 'Your doctor application was declined by the administrator.',
      };
    }
  }
  return {
    status: 403,
    code: 'ACCOUNT_DISABLED',
    error: 'This account has been disabled. Please contact the administrator.',
  };
}

function otpResponseBody({ otp, delivery, email, message, extra = {} }) {
  return {
    success: true,
    otpRequired: true,
    email,
    expiresInSeconds: otp.expiresInSeconds,
    resendAfterSeconds: otp.resendAfterSeconds,
    delivery,
    message,
    ...extra,
  };
}

function profileStats(userRow) {
  const userId = userRow.id;
  const savedDoctors = db
    .prepare('SELECT COUNT(*) AS count FROM user_doctors WHERE user_id = ?')
    .get(userId).count;
  const chatMessages = db
    .prepare("SELECT COUNT(*) AS count FROM chat_messages WHERE user_id = ? AND role = 'user'")
    .get(userId).count;
  const consultations = db
    .prepare('SELECT COUNT(*) AS count FROM consultations WHERE user_id = ?')
    .get(userId).count;
  const doctorReports = db
    .prepare('SELECT COUNT(*) AS count FROM doctor_reports WHERE user_id = ?')
    .get(userId).count;

  let pendingRequests = 0;
  let activePatients = 0;
  if (userRow.role === 'doctor') {
    const doctor = db.prepare('SELECT id FROM doctors WHERE user_id = ?').get(userId);
    if (doctor) {
      pendingRequests = db
        .prepare(
          "SELECT COUNT(*) AS count FROM consultations WHERE doctor_id = ? AND status = 'pending'"
        )
        .get(doctor.id).count;
      activePatients = db
        .prepare(
          "SELECT COUNT(*) AS count FROM consultations WHERE doctor_id = ? AND status = 'accepted'"
        )
        .get(doctor.id).count;
    }
  }

  return {
    savedDoctors,
    chatMessages,
    consultations,
    doctorReports,
    pendingRequests,
    activePatients,
  };
}

function buildUserResponse(userRow) {
  const response = {
    ...toPublicUser(userRow),
    stats: profileStats(userRow),
  };

  if (userRow.role === 'doctor') {
    const doctorRow = db.prepare('SELECT * FROM doctors WHERE user_id = ?').get(userRow.id);
    response.doctorProfile = doctorRow ? mapDoctorRow(doctorRow) : null;
  }

  return response;
}

export async function postRegister(req, res, next) {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid registration details.',
    });
  }

  const { name, email, password, city, accountType, doctorProfile } = parsed.data;
  if (rejectEmailDomainTypo(res, email)) return;
  if (accountType === 'doctor' && (!doctorProfile?.specialty || doctorProfile.specialty.length < 2)) {
    return res.status(400).json({
      success: false,
      error: 'Please select or enter your medical specialty.',
    });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({
      success: false,
      code: 'EMAIL_IN_USE',
      error: 'An account with this email already exists. Please sign in instead.',
    });
  }

  if (!isEmailConfigured() && config.nodeEnv === 'production') {
    return res.status(503).json({
      success: false,
      code: 'EMAIL_NOT_CONFIGURED',
      error: 'Email verification is not configured. Please contact the administrator.',
    });
  }

  cleanupExpiredAuthData();

  const registrationId = randomUUID();
  let otp;
  try {
    otp = createOtp({ referenceId: registrationId, email, purpose: 'register' });
  } catch (error) {
    if (error instanceof OtpCooldownError) {
      return res.status(429).json({
        success: false,
        code: error.code,
        error: error.message,
        retryAfterSeconds: error.retryAfterSeconds,
      });
    }
    return next(error);
  }

  const doctorMetaJson =
    accountType === 'doctor'
      ? JSON.stringify({
          specialty: doctorProfile?.specialty || 'General Medicine',
          qualification: doctorProfile?.qualification || '',
          clinic: doctorProfile?.clinic || '',
          phone: doctorProfile?.phone || '',
          experienceYears: Number(doctorProfile?.experienceYears) || 0,
          languages: Array.isArray(doctorProfile?.languages)
            ? doctorProfile.languages
            : typeof doctorProfile?.languages === 'string'
            ? doctorProfile.languages
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
            : ['English'],
          availability: doctorProfile?.availability || 'Mon–Fri, 9:00 AM – 5:00 PM',
          fee: Number(doctorProfile?.fee) || 0,
          about: doctorProfile?.about || '',
        })
      : '';

  try {
    const writePending = db.transaction(() => {
      // Keep only the most recent pending signup for this email.
      db.prepare('DELETE FROM pending_registrations WHERE email = ?').run(email);
      db.prepare(
        `INSERT INTO pending_registrations (id, name, email, password_hash, city, account_type, doctor_meta, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        registrationId,
        name,
        email,
        hashPassword(password),
        city || '',
        accountType,
        doctorMetaJson,
        nowIso()
      );
    });
    writePending();

    const { delivery } = await sendOtpEmail({
      to: email,
      code: otp.code,
      purpose: 'register',
      name,
    });

    return res.status(202).json(
      otpResponseBody({
        otp,
        delivery,
        email,
        extra: { registrationId },
        message:
          delivery === 'console'
            ? 'SMTP email is not configured on this server. Check the server terminal for your 6-digit verification code.'
            : `We sent a 6-digit verification code to ${email}.`,
      })
    );
  } catch (error) {
    db.prepare('DELETE FROM pending_registrations WHERE id = ?').run(registrationId);
    db.prepare('DELETE FROM otp_codes WHERE reference_id = ? AND purpose = ?').run(
      registrationId,
      'register'
    );
    return next(error);
  }
}

export function postVerifyRegistration(req, res) {
  const parsed = verifyRegistrationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid verification details.',
    });
  }

  const { registrationId, code } = parsed.data;
  const pending = db
    .prepare('SELECT * FROM pending_registrations WHERE id = ?')
    .get(registrationId);

  if (!pending) {
    return res.status(400).json({
      success: false,
      code: 'REGISTRATION_NOT_FOUND',
      error: 'This registration has expired. Please start again.',
    });
  }

  const result = verifyOtp({
    referenceId: pending.id,
    email: pending.email,
    purpose: 'register',
    code,
  });

  if (!result.ok) {
    return res.status(400).json({
      success: false,
      code: 'OTP_INVALID',
      error: otpErrorMessage(result),
    });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(pending.email);
  if (existing) {
    db.prepare('DELETE FROM pending_registrations WHERE id = ?').run(pending.id);
    return res.status(409).json({
      success: false,
      code: 'EMAIL_IN_USE',
      error: 'An account with this email already exists. Please sign in instead.',
    });
  }

  const id = randomUUID();
  const timestamp = nowIso();
  const isDoctorSignup = pending.account_type === 'doctor';
  let doctorMeta = {};
  if (isDoctorSignup && pending.doctor_meta) {
    try {
      doctorMeta = JSON.parse(pending.doctor_meta);
    } catch {
      doctorMeta = {};
    }
  }

  const createUser = db.transaction(() => {
    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, phone, city, role, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      pending.name,
      pending.email,
      pending.password_hash,
      doctorMeta.phone || '',
      pending.city || '',
      isDoctorSignup ? 'doctor' : 'user',
      isDoctorSignup ? 0 : 1,
      timestamp,
      timestamp
    );

    if (isDoctorSignup) {
      const doctorId = `doc-${randomUUID()}`;
      const langs = Array.isArray(doctorMeta.languages) && doctorMeta.languages.length
        ? doctorMeta.languages
        : ['English'];
      db.prepare(
        `INSERT INTO doctors (
          id, user_id, name, email, specialty, qualification, clinic, city, phone,
          experience_years, languages, rating, about, availability, fee, accent,
          is_active, approval_status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 'teal', 0, 'pending', ?)`
      ).run(
        doctorId,
        id,
        pending.name,
        pending.email,
        doctorMeta.specialty || 'General Medicine',
        doctorMeta.qualification || '',
        doctorMeta.clinic || '',
        pending.city || '',
        doctorMeta.phone || '',
        Number(doctorMeta.experienceYears) || 0,
        JSON.stringify(langs),
        doctorMeta.about || '',
        doctorMeta.availability || 'Mon–Fri, 9:00 AM – 5:00 PM',
        Number(doctorMeta.fee) || 0,
        timestamp
      );
    }

    db.prepare('DELETE FROM pending_registrations WHERE id = ?').run(pending.id);
  });
  createUser();

  if (isDoctorSignup) {
    return res.status(201).json({
      success: true,
      pendingApproval: true,
      message:
        'Email verified! Your doctor registration has been sent to the HEALGEN administrator for approval. You can sign in once approved.',
    });
  }

  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  return res.status(201).json({
    success: true,
    token: issueToken(userRow),
    user: buildUserResponse(userRow),
  });
}

export async function postRequestPasswordReset(req, res, next) {
  const parsed = resetRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Please enter a valid email address.',
    });
  }

  const genericResponse = {
    success: true,
    message: 'If an account exists for that email, a password reset code has been sent.',
  };

  if (!isEmailConfigured() && config.nodeEnv === 'production') {
    return res.status(503).json({
      success: false,
      code: 'EMAIL_NOT_CONFIGURED',
      error: 'Password reset email is not configured. Please contact the administrator.',
    });
  }

  const { email } = parsed.data;
  if (rejectEmailDomainTypo(res, email)) return;
  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

  // Do not reveal whether an account exists for this email.
  if (!userRow) {
    return res.status(200).json(genericResponse);
  }

  cleanupExpiredAuthData();

  let otp;
  try {
    otp = createOtp({ referenceId: userRow.id, email, purpose: 'reset' });
  } catch (error) {
    if (error instanceof OtpCooldownError) {
      return res.status(429).json({
        success: false,
        code: error.code,
        error: error.message,
        retryAfterSeconds: error.retryAfterSeconds,
      });
    }
    return next(error);
  }

  try {
    const { delivery } = await sendOtpEmail({
      to: email,
      code: otp.code,
      purpose: 'reset',
      name: userRow.name,
    });

    return res.status(202).json(
      otpResponseBody({
        otp,
        delivery,
        email,
        message:
          delivery === 'console'
            ? 'SMTP email is not configured on this server. Check the server terminal for your 6-digit reset code.'
            : `We sent a password reset code to ${email}.`,
      })
    );
  } catch (error) {
    db.prepare('DELETE FROM otp_codes WHERE reference_id = ? AND purpose = ?').run(
      userRow.id,
      'reset'
    );
    return next(error);
  }
}

export function postResetPassword(req, res) {
  const parsed = resetConfirmSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid password reset request.',
    });
  }

  const { email, code, newPassword } = parsed.data;
  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

  if (!userRow) {
    return res.status(400).json({
      success: false,
      code: 'OTP_INVALID',
      error: 'That code is invalid or has expired. Please request a new one.',
    });
  }

  const result = verifyOtp({
    referenceId: userRow.id,
    email: userRow.email,
    purpose: 'reset',
    code,
  });

  if (!result.ok) {
    return res.status(400).json({
      success: false,
      code: 'OTP_INVALID',
      error: otpErrorMessage(result),
    });
  }

  db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
    hashPassword(newPassword),
    nowIso(),
    userRow.id
  );
  db.prepare('DELETE FROM otp_codes WHERE reference_id = ? AND purpose = ?').run(
    userRow.id,
    'reset'
  );

  return res.status(200).json({
    success: true,
    message: 'Password updated. You can now sign in with your new password.',
  });
}

export function postLogin(req, res) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid login details.',
    });
  }

  const { email, password } = parsed.data;
  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!userRow || !verifyPassword(password, userRow.password_hash)) {
    return res.status(401).json({
      success: false,
      code: 'INVALID_CREDENTIALS',
      error: 'Incorrect email or password. Please try again.',
    });
  }

  const block = activeAccountBlock(userRow);
  if (block) {
    return res.status(block.status).json({
      success: false,
      code: block.code,
      error: block.error,
    });
  }

  return res.status(200).json({
    success: true,
    token: issueToken(userRow),
    user: buildUserResponse(userRow),
  });
}

export async function postRequestLoginOtp(req, res, next) {
  const parsed = loginOtpRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Please enter a valid email address.',
    });
  }

  const { email } = parsed.data;
  if (rejectEmailDomainTypo(res, email)) return;
  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!userRow) {
    return res.status(404).json({
      success: false,
      code: 'ACCOUNT_NOT_FOUND',
      error: 'No account found with this email. Please create an account first.',
    });
  }

  const block = activeAccountBlock(userRow);
  if (block) {
    return res.status(block.status).json({
      success: false,
      code: block.code,
      error: block.error,
    });
  }

  cleanupExpiredAuthData();

  let otp;
  try {
    otp = createOtp({ referenceId: userRow.id, email: userRow.email, purpose: 'login' });
  } catch (error) {
    if (error instanceof OtpCooldownError) {
      return res.status(429).json({
        success: false,
        code: error.code,
        error: error.message,
        retryAfterSeconds: error.retryAfterSeconds,
      });
    }
    return next(error);
  }

  try {
    const { delivery } = await sendOtpEmail({
      to: userRow.email,
      code: otp.code,
      purpose: 'login',
      name: userRow.name,
    });

    return res.status(202).json(
      otpResponseBody({
        otp,
        delivery,
        email: userRow.email,
        message:
          delivery === 'console'
            ? 'SMTP email is not configured on this server. Check the server terminal for your 6-digit sign-in code.'
            : `We sent a 6-digit sign-in code to ${userRow.email}.`,
      })
    );
  } catch (error) {
    db.prepare('DELETE FROM otp_codes WHERE reference_id = ? AND purpose = ?').run(
      userRow.id,
      'login'
    );
    return next(error);
  }
}

export function postVerifyLoginOtp(req, res) {
  const parsed = loginOtpVerifySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid verification details.',
    });
  }

  const { email, code } = parsed.data;
  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!userRow) {
    return res.status(400).json({
      success: false,
      code: 'OTP_INVALID',
      error: 'That code is invalid or has expired. Please request a new one.',
    });
  }

  const block = activeAccountBlock(userRow);
  if (block) {
    return res.status(block.status).json({
      success: false,
      code: block.code,
      error: block.error,
    });
  }

  const result = verifyOtp({
    referenceId: userRow.id,
    email: userRow.email,
    purpose: 'login',
    code,
  });

  if (!result.ok) {
    return res.status(400).json({
      success: false,
      code: 'OTP_INVALID',
      error: otpErrorMessage(result),
    });
  }

  db.prepare('DELETE FROM otp_codes WHERE reference_id = ? AND purpose = ?').run(
    userRow.id,
    'login'
  );

  return res.status(200).json({
    success: true,
    token: issueToken(userRow),
    user: buildUserResponse(userRow),
  });
}

export function getCurrentUser(req, res) {
  return res.status(200).json({
    success: true,
    user: buildUserResponse(req.userRow),
  });
}

export function patchCurrentUser(req, res) {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid profile details.',
    });
  }

  const columnMap = {
    name: 'name',
    age: 'age',
    sex: 'sex',
    bloodGroup: 'blood_group',
    heightCm: 'height_cm',
    weightKg: 'weight_kg',
    phone: 'phone',
    city: 'city',
    allergies: 'allergies',
    conditions: 'conditions',
    medications: 'medications',
    emergencyContactName: 'emergency_contact_name',
    emergencyContactPhone: 'emergency_contact_phone',
  };

  const sets = [];
  const values = [];
  for (const [key, column] of Object.entries(columnMap)) {
    if (Object.prototype.hasOwnProperty.call(parsed.data, key)) {
      sets.push(`${column} = ?`);
      values.push(parsed.data[key]);
    }
  }

  if (sets.length > 0) {
    sets.push('updated_at = ?');
    values.push(nowIso(), req.user.id);
    db.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).run(...values);
  }

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  return res.status(200).json({
    success: true,
    user: buildUserResponse(updated),
  });
}

export function postChangePassword(req, res) {
  const parsed = passwordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid password change request.',
    });
  }

  if (!verifyPassword(parsed.data.currentPassword, req.userRow.password_hash)) {
    return res.status(400).json({
      success: false,
      error: 'Your current password is incorrect.',
    });
  }

  db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
    hashPassword(parsed.data.newPassword),
    nowIso(),
    req.user.id
  );

  return res.status(200).json({ success: true, message: 'Password updated successfully.' });
}

export function deleteCurrentUser(req, res) {
  if (req.userRow.role !== 'user') {
    return res.status(403).json({
      success: false,
      code: 'ROLE_MANAGED',
      error: 'Doctor and administrator accounts are managed by the clinic administrator.',
    });
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id);
  return res.status(200).json({ success: true, message: 'Account deleted.' });
}
