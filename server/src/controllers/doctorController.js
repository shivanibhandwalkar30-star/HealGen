import { z } from 'zod';
import { db, mapDoctorRow, nowIso, randomUUID } from '../db/database.js';
import { DOCTOR_SPECIALTIES } from '../data/doctors.js';

const saveDoctorSchema = z.object({
  doctorId: z.string().trim().max(80).optional().default(''),
  name: z.string().trim().max(120).optional().default(''),
  specialty: z.string().trim().max(80).optional().default(''),
  clinic: z.string().trim().max(160).optional().default(''),
  city: z.string().trim().max(80).optional().default(''),
  phone: z.string().trim().max(40).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
  isPrimary: z.boolean().optional().default(false),
});

const updateDoctorSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  specialty: z.string().trim().max(80).optional(),
  clinic: z.string().trim().max(160).optional(),
  city: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(1000).optional(),
  isPrimary: z.boolean().optional(),
});

function mapSavedDoctor(row) {
  if (!row) return null;
  let languages = [];
  try {
    languages = JSON.parse(row.doctor_languages || '[]');
  } catch {
    languages = [];
  }
  return {
    id: row.id,
    doctorId: row.doctor_id || null,
    name: row.name,
    specialty: row.specialty || row.doctor_specialty || '',
    clinic: row.clinic || row.doctor_clinic || '',
    city: row.city || row.doctor_city || '',
    phone: row.phone || '',
    notes: row.notes || '',
    isPrimary: Boolean(row.is_primary),
    createdAt: row.created_at,
    qualification: row.doctor_qualification || '',
    accent: row.doctor_accent || 'teal',
    languages,
    availability: row.doctor_availability || '',
    rating: row.doctor_rating || 0,
    about: row.doctor_about || '',
  };
}

const SAVED_SELECT = `
  SELECT ud.*,
         d.specialty AS doctor_specialty,
         d.clinic AS doctor_clinic,
         d.city AS doctor_city,
         d.qualification AS doctor_qualification,
         d.accent AS doctor_accent,
         d.languages AS doctor_languages,
         d.availability AS doctor_availability,
         d.rating AS doctor_rating,
         d.about AS doctor_about
  FROM user_doctors ud
  LEFT JOIN doctors d ON d.id = ud.doctor_id
`;

export function getDoctors(req, res) {
  const search =
    typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const specialty =
    typeof req.query.specialty === 'string' ? req.query.specialty.trim() : 'All';

  const rows = db
    .prepare(
      `SELECT d.*,
              COALESCE(AVG(f.rating), 0) AS avg_rating,
              COUNT(f.id) AS feedback_count
       FROM doctors d
       LEFT JOIN feedback f ON f.doctor_id = d.id
       WHERE d.is_active = 1 AND d.user_id IS NOT NULL AND d.approval_status = 'approved'
       GROUP BY d.id
       ORDER BY avg_rating DESC, d.name ASC`
    )
    .all();

  const doctors = rows
    .map(mapDoctorRow)
    .filter((doctor) => {
      const matchesSpecialty =
        !specialty || specialty === 'All' || doctor.specialty === specialty;
      if (!matchesSpecialty) return false;
      if (!search) return true;
      return (
        doctor.name.toLowerCase().includes(search) ||
        doctor.specialty.toLowerCase().includes(search) ||
        doctor.clinic.toLowerCase().includes(search) ||
        doctor.city.toLowerCase().includes(search) ||
        doctor.about.toLowerCase().includes(search)
      );
    });

  const activeSpecialties = doctors.map((doctor) => doctor.specialty).filter(Boolean);
  const specialties = [
    'All',
    ...new Set([...activeSpecialties, ...DOCTOR_SPECIALTIES.filter((item) => item !== 'All')]),
  ];

  return res.status(200).json({
    success: true,
    total: doctors.length,
    specialties,
    doctors,
  });
}

export function getDoctorById(req, res) {
  const row = db
    .prepare(
      `SELECT d.*,
              COALESCE(AVG(f.rating), 0) AS avg_rating,
              COUNT(f.id) AS feedback_count
       FROM doctors d
       LEFT JOIN feedback f ON f.doctor_id = d.id
       WHERE d.id = ? AND d.is_active = 1 AND d.user_id IS NOT NULL AND d.approval_status = 'approved'
       GROUP BY d.id`
    )
    .get(req.params.id);
  if (!row) {
    return res.status(404).json({ success: false, error: 'Doctor not found.' });
  }
  const feedback = db
    .prepare(
      `SELECT f.id, f.rating, f.comment, f.created_at, u.name AS patient_name
       FROM feedback f
       JOIN users u ON u.id = f.user_id
       WHERE f.doctor_id = ?
       ORDER BY f.created_at DESC
       LIMIT 20`
    )
    .all(row.id)
    .map((f) => ({
      id: f.id,
      rating: f.rating,
      comment: f.comment || '',
      patientName: f.patient_name,
      createdAt: f.created_at,
    }));

  return res.status(200).json({
    success: true,
    doctor: mapDoctorRow(row),
    feedback,
  });
}

export function getMyDoctors(req, res) {
  const rows = db
    .prepare(`${SAVED_SELECT} WHERE ud.user_id = ? ORDER BY ud.is_primary DESC, ud.created_at ASC`)
    .all(req.user.id);
  return res.status(200).json({
    success: true,
    total: rows.length,
    doctors: rows.map(mapSavedDoctor),
  });
}

export function postMyDoctor(req, res) {
  const parsed = saveDoctorSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid doctor details.',
    });
  }

  const payload = parsed.data;
  let directoryDoctor = null;
  if (payload.doctorId) {
    const row = db.prepare('SELECT * FROM doctors WHERE id = ?').get(payload.doctorId);
    if (row) directoryDoctor = mapDoctorRow(row);
  }

  const name = payload.name || directoryDoctor?.name || '';
  if (!name) {
    return res.status(400).json({
      success: false,
      error: 'Please provide a doctor name or select a doctor from the directory.',
    });
  }

  const duplicate = db
    .prepare('SELECT id FROM user_doctors WHERE user_id = ? AND lower(name) = lower(?)')
    .get(req.user.id, name);
  if (duplicate) {
    return res.status(409).json({
      success: false,
      error: `${name} is already saved in your profile.`,
    });
  }

  const id = randomUUID();
  const isPrimary = payload.isPrimary ? 1 : 0;
  if (isPrimary) {
    db.prepare('UPDATE user_doctors SET is_primary = 0 WHERE user_id = ?').run(req.user.id);
  }

  db.prepare(
    `INSERT INTO user_doctors (
      id, user_id, doctor_id, name, specialty, clinic, city, phone, notes,
      is_primary, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    req.user.id,
    directoryDoctor?.id || null,
    name,
    payload.specialty || directoryDoctor?.specialty || '',
    payload.clinic || directoryDoctor?.clinic || '',
    payload.city || directoryDoctor?.city || '',
    payload.phone,
    payload.notes,
    isPrimary,
    nowIso()
  );

  const saved = db
    .prepare(`${SAVED_SELECT} WHERE ud.id = ? AND ud.user_id = ?`)
    .get(id, req.user.id);

  return res.status(201).json({ success: true, doctor: mapSavedDoctor(saved) });
}

export function patchMyDoctor(req, res) {
  const existing = db
    .prepare('SELECT * FROM user_doctors WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);
  if (!existing) {
    return res.status(404).json({ success: false, error: 'Saved doctor not found.' });
  }

  const parsed = updateDoctorSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid doctor details.',
    });
  }

  const columnMap = {
    name: 'name',
    specialty: 'specialty',
    clinic: 'clinic',
    city: 'city',
    phone: 'phone',
    notes: 'notes',
  };
  const sets = [];
  const values = [];
  for (const [key, column] of Object.entries(columnMap)) {
    if (Object.prototype.hasOwnProperty.call(parsed.data, key)) {
      sets.push(`${column} = ?`);
      values.push(parsed.data[key]);
    }
  }

  if (parsed.data.isPrimary !== undefined) {
    if (parsed.data.isPrimary) {
      db.prepare('UPDATE user_doctors SET is_primary = 0 WHERE user_id = ?').run(req.user.id);
    }
    sets.push('is_primary = ?');
    values.push(parsed.data.isPrimary ? 1 : 0);
  }

  if (sets.length > 0) {
    values.push(req.params.id, req.user.id);
    db.prepare(
      `UPDATE user_doctors SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`
    ).run(...values);
  }

  const saved = db
    .prepare(`${SAVED_SELECT} WHERE ud.id = ? AND ud.user_id = ?`)
    .get(req.params.id, req.user.id);
  return res.status(200).json({ success: true, doctor: mapSavedDoctor(saved) });
}

export function deleteMyDoctor(req, res) {
  const result = db
    .prepare('DELETE FROM user_doctors WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.user.id);
  if (result.changes === 0) {
    return res.status(404).json({ success: false, error: 'Saved doctor not found.' });
  }
  return res.status(200).json({ success: true, message: 'Doctor removed from your profile.' });
}
