import { z } from 'zod';
import { db, mapDoctorRow, nowIso, randomUUID } from '../db/database.js';
import { hashPassword } from '../services/auth/authService.js';

const ACCENT_OPTIONS = [
  'teal',
  'rose',
  'indigo',
  'amber',
  'emerald',
  'sky',
  'violet',
  'orange',
  'cyan',
  'pink',
  'blue',
  'slate',
];

const createDoctorSchema = z.object({
  name: z
    .string({ required_error: 'Doctor name is required.' })
    .trim()
    .min(2, 'Doctor name must be at least 2 characters.')
    .max(120, 'Doctor name is too long.'),
  email: z
    .string({ required_error: 'Doctor email is required.' })
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address.')
    .max(160),
  password: z
    .string({ required_error: 'Initial password is required.' })
    .min(8, 'Password must be at least 8 characters.')
    .max(128),
  specialty: z
    .string({ required_error: 'Specialty is required.' })
    .trim()
    .min(2, 'Specialty is required.')
    .max(80),
  qualification: z.string().trim().max(160).optional().default(''),
  clinic: z.string().trim().max(160).optional().default(''),
  city: z.string().trim().max(80).optional().default(''),
  phone: z.string().trim().max(40).optional().default(''),
  experienceYears: z.coerce.number().int().min(0).max(80).optional().default(0),
  languages: z
    .union([z.array(z.string().trim().max(40)), z.string().max(300)])
    .optional()
    .default(['English']),
  availability: z.string().trim().max(160).optional().default('Mon–Fri, 9:00 AM – 5:00 PM'),
  fee: z.coerce.number().min(0).max(100000).optional().default(0),
  about: z.string().trim().max(1500).optional().default(''),
  accent: z.string().trim().max(24).optional().default('teal'),
});

const updateDoctorSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  specialty: z.string().trim().min(2).max(80).optional(),
  qualification: z.string().trim().max(160).optional(),
  clinic: z.string().trim().max(160).optional(),
  city: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(40).optional(),
  experienceYears: z.coerce.number().int().min(0).max(80).optional(),
  languages: z.union([z.array(z.string().trim().max(40)), z.string().max(300)]).optional(),
  availability: z.string().trim().max(160).optional(),
  fee: z.coerce.number().min(0).max(100000).optional(),
  about: z.string().trim().max(1500).optional(),
  accent: z.string().trim().max(24).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).max(128).optional(),
});

function normalizeLanguages(raw) {
  if (Array.isArray(raw)) {
    return raw.map((item) => item.trim()).filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return ['English'];
}

function formatAdminDoctor(row) {
  const base = mapDoctorRow(row);
  return {
    ...base,
    email: row.user_email || row.email || '',
    consultationCount: Number(row.consultation_count || 0),
    activePatientCount: Number(row.active_patient_count || 0),
  };
}

const ADMIN_DOCTOR_SELECT = `
  SELECT d.*,
         u.email AS user_email,
         COALESCE(AVG(f.rating), 0) AS avg_rating,
         COUNT(DISTINCT f.id) AS feedback_count,
         COUNT(DISTINCT c.id) AS consultation_count,
         COUNT(DISTINCT CASE WHEN c.status = 'accepted' THEN c.id END) AS active_patient_count
  FROM doctors d
  LEFT JOIN users u ON u.id = d.user_id
  LEFT JOIN feedback f ON f.doctor_id = d.id
  LEFT JOIN consultations c ON c.doctor_id = d.id
`;

export function getAdminOverview(_req, res) {
  const usersCount = db
    .prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'user'")
    .get().count;
  const totalDoctors = db
    .prepare("SELECT COUNT(*) AS count FROM doctors WHERE user_id IS NOT NULL AND approval_status != 'rejected'")
    .get().count;
  const activeDoctors = db
    .prepare("SELECT COUNT(*) AS count FROM doctors WHERE user_id IS NOT NULL AND is_active = 1 AND approval_status = 'approved'")
    .get().count;
  const pendingDoctors = db
    .prepare("SELECT COUNT(*) AS count FROM doctors WHERE user_id IS NOT NULL AND approval_status = 'pending'")
    .get().count;
  const consultations = db
    .prepare(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
         SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) AS accepted,
         SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed
       FROM consultations`
    )
    .get();
  const feedbackStats = db
    .prepare('SELECT COUNT(*) AS total, COALESCE(AVG(rating), 0) AS avg_rating FROM feedback')
    .get();
  const doctorReportsCount = db
    .prepare('SELECT COUNT(*) AS count FROM doctor_reports')
    .get().count;

  return res.status(200).json({
    success: true,
    overview: {
      totalUsers: usersCount,
      totalDoctors,
      activeDoctors,
      pendingDoctors,
      totalConsultations: consultations.total || 0,
      pendingConsultations: consultations.pending || 0,
      acceptedConsultations: consultations.accepted || 0,
      completedConsultations: consultations.completed || 0,
      totalFeedback: feedbackStats.total || 0,
      averageRating: Math.round((Number(feedbackStats.avg_rating) || 0) * 10) / 10,
      totalDoctorReports: doctorReportsCount,
    },
  });
}

export function getAdminDoctors(_req, res) {
  const rows = db
    .prepare(`${ADMIN_DOCTOR_SELECT} WHERE d.user_id IS NOT NULL GROUP BY d.id ORDER BY d.created_at DESC, d.name ASC`)
    .all();

  return res.status(200).json({
    success: true,
    total: rows.length,
    doctors: rows.map(formatAdminDoctor),
  });
}

export function createAdminDoctor(req, res) {
  const parsed = createDoctorSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid doctor details.',
    });
  }

  const data = parsed.data;
  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(data.email);
  if (existingUser) {
    return res.status(409).json({
      success: false,
      code: 'EMAIL_IN_USE',
      error: 'An account with this email already exists in HEALGEN.',
    });
  }

  const userId = randomUUID();
  const doctorId = `doc-${randomUUID()}`;
  const timestamp = nowIso();
  const languages = normalizeLanguages(data.languages);
  const accent = ACCENT_OPTIONS.includes(data.accent) ? data.accent : 'teal';

  const insertDoctorTx = db.transaction(() => {
    db.prepare(
      `INSERT INTO users (
        id, name, email, password_hash, phone, city, role, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'doctor', 1, ?, ?)`
    ).run(
      userId,
      data.name,
      data.email,
      hashPassword(data.password),
      data.phone,
      data.city,
      timestamp,
      timestamp
    );

    db.prepare(
      `INSERT INTO doctors (
        id, user_id, name, email, specialty, qualification, clinic, city, phone,
        experience_years, languages, rating, about, availability, fee, accent,
        is_active, approval_status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, 1, 'approved', ?)`
    ).run(
      doctorId,
      userId,
      data.name,
      data.email,
      data.specialty,
      data.qualification,
      data.clinic,
      data.city,
      data.phone,
      data.experienceYears,
      JSON.stringify(languages.length ? languages : ['English']),
      data.about,
      data.availability,
      data.fee,
      accent,
      timestamp
    );
  });

  insertDoctorTx();

  const created = db
    .prepare(`${ADMIN_DOCTOR_SELECT} WHERE d.id = ? GROUP BY d.id`)
    .get(doctorId);

  return res.status(201).json({
    success: true,
    doctor: formatAdminDoctor(created),
  });
}

export function updateAdminDoctor(req, res) {
  const existing = db.prepare('SELECT * FROM doctors WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: false, error: 'Doctor not found.' });
  }

  const parsed = updateDoctorSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid doctor update details.',
    });
  }

  const data = parsed.data;
  const docSets = [];
  const docValues = [];

  const fieldMap = {
    name: 'name',
    specialty: 'specialty',
    qualification: 'qualification',
    clinic: 'clinic',
    city: 'city',
    phone: 'phone',
    experienceYears: 'experience_years',
    availability: 'availability',
    fee: 'fee',
    about: 'about',
  };

  for (const [key, column] of Object.entries(fieldMap)) {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      docSets.push(`${column} = ?`);
      docValues.push(data[key]);
    }
  }

  if (data.languages !== undefined) {
    const langs = normalizeLanguages(data.languages);
    docSets.push('languages = ?');
    docValues.push(JSON.stringify(langs.length ? langs : ['English']));
  }

  if (data.accent !== undefined && ACCENT_OPTIONS.includes(data.accent)) {
    docSets.push('accent = ?');
    docValues.push(data.accent);
  }

  if (data.isActive !== undefined) {
    docSets.push('is_active = ?');
    docValues.push(data.isActive ? 1 : 0);
  }

  const timestamp = nowIso();
  const updateTx = db.transaction(() => {
    if (docSets.length > 0) {
      db.prepare(`UPDATE doctors SET ${docSets.join(', ')} WHERE id = ?`).run(
        ...docValues,
        existing.id
      );
    }

    if (existing.user_id) {
      const userSets = [];
      const userValues = [];
      if (data.name !== undefined) {
        userSets.push('name = ?');
        userValues.push(data.name);
      }
      if (data.phone !== undefined) {
        userSets.push('phone = ?');
        userValues.push(data.phone);
      }
      if (data.city !== undefined) {
        userSets.push('city = ?');
        userValues.push(data.city);
      }
      if (data.isActive !== undefined) {
        userSets.push('is_active = ?');
        userValues.push(data.isActive ? 1 : 0);
      }
      if (data.password !== undefined) {
        userSets.push('password_hash = ?');
        userValues.push(hashPassword(data.password));
      }
      if (userSets.length > 0) {
        userSets.push('updated_at = ?');
        userValues.push(timestamp, existing.user_id);
        db.prepare(`UPDATE users SET ${userSets.join(', ')} WHERE id = ?`).run(...userValues);
      }
    }
  });

  updateTx();

  const updated = db
    .prepare(`${ADMIN_DOCTOR_SELECT} WHERE d.id = ? GROUP BY d.id`)
    .get(existing.id);

  return res.status(200).json({
    success: true,
    doctor: formatAdminDoctor(updated),
  });
}

export function approveAdminDoctor(req, res) {
  const existing = db.prepare('SELECT * FROM doctors WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: false, error: 'Doctor not found.' });
  }

  const timestamp = nowIso();
  db.transaction(() => {
    db.prepare(
      "UPDATE doctors SET approval_status = 'approved', is_active = 1 WHERE id = ?"
    ).run(existing.id);

    if (existing.user_id) {
      db.prepare('UPDATE users SET is_active = 1, updated_at = ? WHERE id = ?').run(
        timestamp,
        existing.user_id
      );
    }
  })();

  const updated = db
    .prepare(`${ADMIN_DOCTOR_SELECT} WHERE d.id = ? GROUP BY d.id`)
    .get(existing.id);

  return res.status(200).json({
    success: true,
    message: `${existing.name} has been approved and added to the HEALGEN network.`,
    doctor: formatAdminDoctor(updated),
  });
}

export function rejectAdminDoctor(req, res) {
  const existing = db.prepare('SELECT * FROM doctors WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: false, error: 'Doctor not found.' });
  }

  const timestamp = nowIso();
  db.transaction(() => {
    db.prepare(
      "UPDATE doctors SET approval_status = 'rejected', is_active = 0 WHERE id = ?"
    ).run(existing.id);

    if (existing.user_id) {
      db.prepare('UPDATE users SET is_active = 0, updated_at = ? WHERE id = ?').run(
        timestamp,
        existing.user_id
      );
    }
  })();

  return res.status(200).json({
    success: true,
    message: `${existing.name}'s application has been declined.`,
  });
}

export function deleteAdminDoctor(req, res) {
  const existing = db.prepare('SELECT * FROM doctors WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ success: false, error: 'Doctor not found.' });
  }

  const removeTx = db.transaction(() => {
    db.prepare('DELETE FROM doctors WHERE id = ?').run(existing.id);
    if (existing.user_id) {
      db.prepare("DELETE FROM users WHERE id = ? AND role = 'doctor'").run(existing.user_id);
    }
  });

  removeTx();

  return res.status(200).json({
    success: true,
    message: `${existing.name} has been removed from the HEALGEN network.`,
  });
}

export function getAdminUsersAndFeedback(_req, res) {
  const users = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.city, u.phone, u.is_active, u.created_at,
              COUNT(DISTINCT c.id) AS consultation_count,
              COUNT(DISTINCT dr.id) AS doctor_reports_count
       FROM users u
       LEFT JOIN consultations c ON c.user_id = u.id
       LEFT JOIN doctor_reports dr ON dr.user_id = u.id
       WHERE u.role = 'user'
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    )
    .all()
    .map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      city: row.city || '',
      phone: row.phone || '',
      isActive: Boolean(row.is_active),
      createdAt: row.created_at,
      consultationCount: Number(row.consultation_count || 0),
      doctorReportsCount: Number(row.doctor_reports_count || 0),
    }));

  const feedback = db
    .prepare(
      `SELECT f.*, u.name AS patient_name, d.name AS doctor_name, d.specialty AS doctor_specialty
       FROM feedback f
       JOIN users u ON u.id = f.user_id
       JOIN doctors d ON d.id = f.doctor_id
       ORDER BY f.created_at DESC
       LIMIT 50`
    )
    .all()
    .map((row) => ({
      id: row.id,
      consultationId: row.consultation_id,
      rating: row.rating,
      comment: row.comment || '',
      patientName: row.patient_name,
      doctorName: row.doctor_name,
      doctorSpecialty: row.doctor_specialty || '',
      createdAt: row.created_at,
    }));

  return res.status(200).json({
    success: true,
    users,
    feedback,
  });
}
