import PDFDocument from 'pdfkit';
import { z } from 'zod';
import { db, nowIso, randomUUID } from '../db/database.js';
import { validateFileMagicBytes } from '../middleware/uploadMiddleware.js';
import { extractTextFromPdfBuffer } from '../services/pdf/pdfService.js';
import { extractTextFromImageBuffer } from '../services/ocr/ocrService.js';
import { sanitizeInputText } from '../services/safety/safetyService.js';
import { analyzePatientMentalityForDoctor } from '../services/ai/geminiService.js';

const patientBriefCache = new Map();

const requestConsultationSchema = z.object({
  doctorId: z.string({ required_error: 'Doctor ID is required.' }).trim().min(1),
  reason: z.string().trim().max(500).optional().default(''),
});

const sendMessageSchema = z.object({
  content: z
    .string({ required_error: 'Message content is required.' })
    .trim()
    .min(1, 'Please enter a message.')
    .max(3000, 'Message is too long (maximum 3,000 characters).'),
  messageType: z.enum(['text', 'call_log']).optional().default('text'),
});

const doctorReportSchema = z.object({
  title: z
    .string({ required_error: 'Report title is required.' })
    .trim()
    .min(2, 'Please provide a report title.')
    .max(160),
  content: z
    .string()
    .trim()
    .max(15000)
    .optional()
    .default(''),
});

const feedbackSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Rating must be between 1 and 5.').max(5),
  comment: z.string().trim().max(1500).optional().default(''),
});

function getDoctorForUser(userId) {
  return db
    .prepare('SELECT * FROM doctors WHERE user_id = ? AND is_active = 1')
    .get(userId);
}

function getConsultationAccess(consultationId, user) {
  const row = db
    .prepare(
      `SELECT c.*,
              d.user_id AS doctor_user_id,
              d.name AS doctor_name,
              d.specialty AS doctor_specialty,
              d.qualification AS doctor_qualification,
              d.clinic AS doctor_clinic,
              d.city AS doctor_city,
              d.phone AS doctor_phone,
              d.accent AS doctor_accent,
              u.name AS patient_name,
              u.email AS patient_email,
              u.age AS patient_age,
              u.sex AS patient_sex,
              u.blood_group AS patient_blood_group,
              u.city AS patient_city,
              u.phone AS patient_phone,
              u.allergies AS patient_allergies,
              u.conditions AS patient_conditions,
              u.medications AS patient_medications
       FROM consultations c
       JOIN doctors d ON d.id = c.doctor_id
       JOIN users u ON u.id = c.user_id
       WHERE c.id = ?`
    )
    .get(consultationId);

  if (!row) return { row: null, roleInConsultation: null };

  if (user.role === 'user' && row.user_id === user.id) {
    return { row, roleInConsultation: 'user' };
  }
  if (user.role === 'doctor' && row.doctor_user_id === user.id) {
    return { row, roleInConsultation: 'doctor' };
  }
  return { row, roleInConsultation: null };
}

function mapConsultationSummary(row) {
  return {
    id: row.id,
    userId: row.user_id,
    doctorId: row.doctor_id,
    status: row.status,
    reason: row.reason || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    acceptedAt: row.accepted_at || null,
    completedAt: row.completed_at || null,
    doctor: {
      id: row.doctor_id,
      name: row.doctor_name,
      specialty: row.doctor_specialty || '',
      qualification: row.doctor_qualification || '',
      clinic: row.doctor_clinic || '',
      city: row.doctor_city || '',
      phone: row.doctor_phone || '',
      accent: row.doctor_accent || 'teal',
    },
    patient: {
      id: row.user_id,
      name: row.patient_name,
      email: row.patient_email,
      age: row.patient_age ?? null,
      sex: row.patient_sex || '',
      bloodGroup: row.patient_blood_group || '',
      city: row.patient_city || '',
      phone: row.patient_phone || '',
      allergies: row.patient_allergies || '',
      conditions: row.patient_conditions || '',
      medications: row.patient_medications || '',
    },
    lastMessage: row.last_message || '',
    lastMessageAt: row.last_message_at || row.updated_at,
    sharedReportsCount: Number(row.shared_reports_count || 0),
    doctorReportsCount: Number(row.doctor_reports_count || 0),
    feedback: row.feedback_id
      ? {
          id: row.feedback_id,
          rating: row.feedback_rating,
          comment: row.feedback_comment || '',
          createdAt: row.feedback_created_at,
        }
      : null,
  };
}

const CONSULTATION_LIST_SELECT = `
  SELECT c.*,
         d.user_id AS doctor_user_id,
         d.name AS doctor_name,
         d.specialty AS doctor_specialty,
         d.qualification AS doctor_qualification,
         d.clinic AS doctor_clinic,
         d.city AS doctor_city,
         d.phone AS doctor_phone,
         d.accent AS doctor_accent,
         u.name AS patient_name,
         u.email AS patient_email,
         u.age AS patient_age,
         u.sex AS patient_sex,
         u.blood_group AS patient_blood_group,
         u.city AS patient_city,
         u.phone AS patient_phone,
         u.allergies AS patient_allergies,
         u.conditions AS patient_conditions,
         u.medications AS patient_medications,
         (SELECT cm.content FROM consultation_messages cm WHERE cm.consultation_id = c.id ORDER BY cm.created_at DESC LIMIT 1) AS last_message,
         (SELECT cm.created_at FROM consultation_messages cm WHERE cm.consultation_id = c.id ORDER BY cm.created_at DESC LIMIT 1) AS last_message_at,
         (SELECT COUNT(*) FROM shared_reports sr WHERE sr.consultation_id = c.id) AS shared_reports_count,
         (SELECT COUNT(*) FROM doctor_reports dr WHERE dr.consultation_id = c.id) AS doctor_reports_count,
         f.id AS feedback_id,
         f.rating AS feedback_rating,
         f.comment AS feedback_comment,
         f.created_at AS feedback_created_at
  FROM consultations c
  JOIN doctors d ON d.id = c.doctor_id
  JOIN users u ON u.id = c.user_id
  LEFT JOIN feedback f ON f.consultation_id = c.id
`;

function safeFilename(name = 'report') {
  return String(name).replace(/[^a-zA-Z0-9._-]/g, '_');
}

function buildDoctorReportPdfBuffer(reportRow) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fillColor('#0369a1').fontSize(20).font('Helvetica-Bold').text('HEALGEN');
    doc
      .fillColor('#0f766e')
      .fontSize(10)
      .font('Helvetica')
      .text('Doctor Consultation Report (Read-Only Patient Copy)');
    doc.moveDown(0.5);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#cbd5e1').stroke();
    doc.moveDown(1);

    doc.fillColor('#0f172a').fontSize(15).font('Helvetica-Bold').text(reportRow.title);
    doc.moveDown(0.6);

    const metaLines = [
      `Issued By: ${reportRow.doctor_name}${reportRow.doctor_specialty ? ` (${reportRow.doctor_specialty})` : ''}`,
      reportRow.doctor_clinic ? `Clinic: ${reportRow.doctor_clinic}` : null,
      `Patient: ${reportRow.patient_name}`,
      `Date: ${new Date(reportRow.created_at).toLocaleString()}`,
      `Report ID: ${reportRow.id}`,
    ].filter(Boolean);

    doc.fontSize(10).font('Helvetica').fillColor('#334155');
    for (const line of metaLines) {
      doc.text(line);
    }

    doc.moveDown(1);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#e2e8f0').stroke();
    doc.moveDown(1);

    doc
      .fillColor('#0f172a')
      .fontSize(11)
      .font('Helvetica')
      .text(reportRow.content || 'See attached report document.', {
        lineGap: 4,
      });

    doc.moveDown(2);
    doc
      .fillColor('#64748b')
      .fontSize(9)
      .text(
        `This report was issued by ${reportRow.doctor_name} through HEALGEN. Patients may view and download this copy only.`
      );

    doc.end();
  });
}

// ---------------------------------------------------------------------------
// Patient (User) endpoints
// ---------------------------------------------------------------------------
export function requestConsultation(req, res) {
  const parsed = requestConsultationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid consultation request.',
    });
  }

  const { doctorId, reason } = parsed.data;
  const doctor = db
    .prepare('SELECT * FROM doctors WHERE id = ? AND is_active = 1 AND user_id IS NOT NULL')
    .get(doctorId);
  if (!doctor) {
    return res.status(404).json({
      success: false,
      error: 'Selected doctor is not available in the network.',
    });
  }

  const existingActive = db
    .prepare(
      `SELECT id, status FROM consultations
       WHERE user_id = ? AND doctor_id = ? AND status IN ('pending', 'accepted')`
    )
    .get(req.user.id, doctor.id);

  if (existingActive) {
    return res.status(409).json({
      success: false,
      code: 'CONSULTATION_EXISTS',
      consultationId: existingActive.id,
      error:
        existingActive.status === 'pending'
          ? `You already have a pending request with ${doctor.name}.`
          : `You already have an active chat with ${doctor.name}.`,
    });
  }

  const id = randomUUID();
  const timestamp = nowIso();
  const cleanReason = sanitizeInputText(reason, 500);

  db.transaction(() => {
    db.prepare(
      `INSERT INTO consultations (
        id, user_id, doctor_id, status, reason, created_at, updated_at
      ) VALUES (?, ?, ?, 'pending', ?, ?, ?)`
    ).run(id, req.user.id, doctor.id, cleanReason, timestamp, timestamp);

    if (cleanReason) {
      db.prepare(
        `INSERT INTO consultation_messages (
          id, consultation_id, sender_id, sender_role, content, message_type, created_at
        ) VALUES (?, ?, ?, 'user', ?, 'text', ?)`
      ).run(randomUUID(), id, req.user.id, `Consultation request: ${cleanReason}`, timestamp);
    }
  })();

  const created = db
    .prepare(`${CONSULTATION_LIST_SELECT} WHERE c.id = ?`)
    .get(id);

  return res.status(201).json({
    success: true,
    consultation: mapConsultationSummary(created),
  });
}

export function getMyConsultations(req, res) {
  const rows = db
    .prepare(`${CONSULTATION_LIST_SELECT} WHERE c.user_id = ? ORDER BY c.updated_at DESC`)
    .all(req.user.id);

  return res.status(200).json({
    success: true,
    total: rows.length,
    consultations: rows.map(mapConsultationSummary),
  });
}

export function getMyDoctorReports(req, res) {
  const rows = db
    .prepare(
      `SELECT dr.*,
              d.specialty AS doctor_specialty,
              d.clinic AS doctor_clinic,
              d.city AS doctor_city
       FROM doctor_reports dr
       LEFT JOIN doctors d ON d.id = dr.doctor_id
       WHERE dr.user_id = ?
       ORDER BY dr.created_at DESC`
    )
    .all(req.user.id);

  return res.status(200).json({
    success: true,
    total: rows.length,
    reports: rows.map((row) => ({
      id: row.id,
      consultationId: row.consultation_id,
      doctorId: row.doctor_id,
      doctorName: row.doctor_name,
      doctorSpecialty: row.doctor_specialty || '',
      doctorClinic: row.doctor_clinic || '',
      doctorCity: row.doctor_city || '',
      title: row.title,
      content: row.content,
      fileName: row.file_name || null,
      mimeType: row.mime_type || null,
      fileSize: row.file_size || null,
      hasFile: Boolean(row.file_data && row.file_data.length > 0),
      readOnly: true,
      createdAt: row.created_at,
    })),
  });
}

export function submitConsultationFeedback(req, res) {
  const { row, roleInConsultation } = getConsultationAccess(req.params.id, req.user);
  if (!row || roleInConsultation !== 'user') {
    return res.status(404).json({ success: false, error: 'Consultation not found.' });
  }

  if (row.status !== 'accepted' && row.status !== 'completed') {
    return res.status(400).json({
      success: false,
      error: 'Feedback can only be submitted after a doctor accepts your consultation.',
    });
  }

  const existing = db
    .prepare('SELECT id FROM feedback WHERE consultation_id = ?')
    .get(row.id);
  if (existing) {
    return res.status(409).json({
      success: false,
      error: 'You have already submitted feedback for this consultation.',
    });
  }

  const parsed = feedbackSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid feedback details.',
    });
  }

  const feedbackId = randomUUID();
  const timestamp = nowIso();
  const cleanComment = sanitizeInputText(parsed.data.comment, 1500);

  db.transaction(() => {
    db.prepare(
      `INSERT INTO feedback (
        id, consultation_id, user_id, doctor_id, rating, comment, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(feedbackId, row.id, req.user.id, row.doctor_id, parsed.data.rating, cleanComment, timestamp);

    if (row.status === 'accepted') {
      db.prepare(
        `UPDATE consultations
         SET status = 'completed', completed_at = COALESCE(completed_at, ?), updated_at = ?
         WHERE id = ?`
      ).run(timestamp, timestamp, row.id);
    }
  })();

  return res.status(201).json({
    success: true,
    feedback: {
      id: feedbackId,
      consultationId: row.id,
      rating: parsed.data.rating,
      comment: cleanComment,
      createdAt: timestamp,
    },
  });
}

// ---------------------------------------------------------------------------
// Doctor endpoints
// ---------------------------------------------------------------------------
export function getDoctorConsultations(req, res) {
  const doctor = getDoctorForUser(req.user.id);
  if (!doctor) {
    return res.status(404).json({
      success: false,
      error: 'Doctor profile not found or inactive.',
    });
  }

  const rows = db
    .prepare(`${CONSULTATION_LIST_SELECT} WHERE c.doctor_id = ? ORDER BY c.updated_at DESC`)
    .all(doctor.id);

  return res.status(200).json({
    success: true,
    doctorId: doctor.id,
    consultations: rows.map(mapConsultationSummary),
  });
}

export function acceptConsultation(req, res) {
  const doctor = getDoctorForUser(req.user.id);
  if (!doctor) {
    return res.status(404).json({ success: false, error: 'Doctor profile not found.' });
  }

  const consultation = db
    .prepare('SELECT * FROM consultations WHERE id = ? AND doctor_id = ?')
    .get(req.params.id, doctor.id);
  if (!consultation) {
    return res.status(404).json({ success: false, error: 'Consultation request not found.' });
  }
  if (consultation.status !== 'pending') {
    return res.status(400).json({
      success: false,
      error: `Request is already ${consultation.status}.`,
    });
  }

  const timestamp = nowIso();
  db.transaction(() => {
    db.prepare(
      `UPDATE consultations
       SET status = 'accepted', accepted_at = ?, updated_at = ?
       WHERE id = ?`
    ).run(timestamp, timestamp, consultation.id);

    db.prepare(
      `INSERT INTO consultation_messages (
        id, consultation_id, sender_id, sender_role, content, message_type, created_at
      ) VALUES (?, ?, ?, 'doctor', ?, 'text', ?)`
    ).run(
      randomUUID(),
      consultation.id,
      req.user.id,
      `Hello! ${doctor.name} accepted your consultation request. You can now chat or share your medical report here.`,
      timestamp
    );
  })();

  const updated = db
    .prepare(`${CONSULTATION_LIST_SELECT} WHERE c.id = ?`)
    .get(consultation.id);

  return res.status(200).json({
    success: true,
    consultation: mapConsultationSummary(updated),
  });
}

export function rejectConsultation(req, res) {
  const doctor = getDoctorForUser(req.user.id);
  if (!doctor) {
    return res.status(404).json({ success: false, error: 'Doctor profile not found.' });
  }

  const consultation = db
    .prepare('SELECT * FROM consultations WHERE id = ? AND doctor_id = ?')
    .get(req.params.id, doctor.id);
  if (!consultation) {
    return res.status(404).json({ success: false, error: 'Consultation request not found.' });
  }
  if (consultation.status !== 'pending') {
    return res.status(400).json({
      success: false,
      error: `Request is already ${consultation.status}.`,
    });
  }

  const timestamp = nowIso();
  db.prepare("UPDATE consultations SET status = 'rejected', updated_at = ? WHERE id = ?").run(
    timestamp,
    consultation.id
  );

  return res.status(200).json({
    success: true,
    message: 'Consultation request declined.',
  });
}

export function getDoctorFeedback(req, res) {
  const doctor = getDoctorForUser(req.user.id);
  if (!doctor) {
    return res.status(404).json({ success: false, error: 'Doctor profile not found.' });
  }

  const rows = db
    .prepare(
      `SELECT f.*, u.name AS patient_name
       FROM feedback f
       JOIN users u ON u.id = f.user_id
       WHERE f.doctor_id = ?
       ORDER BY f.created_at DESC`
    )
    .all(doctor.id);

  const avg = rows.length
    ? Math.round((rows.reduce((sum, r) => sum + r.rating, 0) / rows.length) * 10) / 10
    : 0;

  return res.status(200).json({
    success: true,
    averageRating: avg,
    total: rows.length,
    feedback: rows.map((row) => ({
      id: row.id,
      consultationId: row.consultation_id,
      rating: row.rating,
      comment: row.comment || '',
      patientName: row.patient_name,
      createdAt: row.created_at,
    })),
  });
}

// ---------------------------------------------------------------------------
// Shared Consultation Thread, Uploads & Downloads (User + Assigned Doctor)
// ---------------------------------------------------------------------------
export function getConsultationDetails(req, res) {
  const { row, roleInConsultation } = getConsultationAccess(req.params.id, req.user);
  if (!row || !roleInConsultation) {
    return res.status(404).json({ success: false, error: 'Consultation not found.' });
  }

  const fullSummary = db
    .prepare(`${CONSULTATION_LIST_SELECT} WHERE c.id = ?`)
    .get(row.id);

  const messages = db
    .prepare(
      `SELECT * FROM consultation_messages
       WHERE consultation_id = ?
       ORDER BY created_at ASC`
    )
    .all(row.id)
    .map((m) => ({
      id: m.id,
      consultationId: m.consultation_id,
      senderId: m.sender_id,
      senderRole: m.sender_role,
      content: m.content,
      messageType: m.message_type,
      reportId: m.report_id || null,
      createdAt: m.created_at,
    }));

  const sharedReports = db
    .prepare(
      `SELECT id, consultation_id, user_id, file_name, mime_type, file_size, extracted_text, created_at
       FROM shared_reports
       WHERE consultation_id = ?
       ORDER BY created_at DESC`
    )
    .all(row.id)
    .map((r) => ({
      id: r.id,
      consultationId: r.consultation_id,
      fileName: r.file_name,
      mimeType: r.mime_type || '',
      fileSize: r.file_size || 0,
      extractedText: r.extracted_text || '',
      createdAt: r.created_at,
    }));

  const doctorReports = db
    .prepare(
      `SELECT id, consultation_id, user_id, doctor_id, doctor_name, title, content,
              file_name, mime_type, file_size,
              CASE WHEN file_data IS NOT NULL AND length(file_data) > 0 THEN 1 ELSE 0 END AS has_file,
              created_at
       FROM doctor_reports
       WHERE consultation_id = ?
       ORDER BY created_at DESC`
    )
    .all(row.id)
    .map((r) => ({
      id: r.id,
      consultationId: r.consultation_id,
      doctorId: r.doctor_id,
      doctorName: r.doctor_name,
      title: r.title,
      content: r.content,
      fileName: r.file_name || null,
      mimeType: r.mime_type || null,
      fileSize: r.file_size || null,
      hasFile: Boolean(r.has_file),
      readOnly: true,
      createdAt: r.created_at,
    }));

  return res.status(200).json({
    success: true,
    consultation: mapConsultationSummary(fullSummary),
    messages,
    sharedReports,
    doctorReports,
  });
}

export function postConsultationMessage(req, res) {
  const { row, roleInConsultation } = getConsultationAccess(req.params.id, req.user);
  if (!row || !roleInConsultation) {
    return res.status(404).json({ success: false, error: 'Consultation not found.' });
  }

  if (row.status !== 'accepted') {
    return res.status(400).json({
      success: false,
      error:
        row.status === 'pending'
          ? 'Waiting for the doctor to accept this consultation before chatting.'
          : 'This consultation is no longer active for new messages.',
    });
  }

  const parsed = sendMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid message.',
    });
  }

  const cleanContent = sanitizeInputText(parsed.data.content, 3000);
  if (!cleanContent) {
    return res.status(400).json({ success: false, error: 'Message cannot be empty.' });
  }

  const msgId = randomUUID();
  const timestamp = nowIso();

  db.transaction(() => {
    db.prepare(
      `INSERT INTO consultation_messages (
        id, consultation_id, sender_id, sender_role, content, message_type, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(msgId, row.id, req.user.id, roleInConsultation, cleanContent, parsed.data.messageType, timestamp);

    db.prepare('UPDATE consultations SET updated_at = ? WHERE id = ?').run(timestamp, row.id);
  })();

  return res.status(201).json({
    success: true,
    message: {
      id: msgId,
      consultationId: row.id,
      senderId: req.user.id,
      senderRole: roleInConsultation,
      content: cleanContent,
      messageType: parsed.data.messageType,
      reportId: null,
      createdAt: timestamp,
    },
  });
}

export function completeConsultation(req, res) {
  const { row, roleInConsultation } = getConsultationAccess(req.params.id, req.user);
  if (!row || !roleInConsultation) {
    return res.status(404).json({ success: false, error: 'Consultation not found.' });
  }

  if (row.status !== 'accepted') {
    return res.status(400).json({
      success: false,
      error: `Cannot complete a consultation with status "${row.status}".`,
    });
  }

  const timestamp = nowIso();
  db.transaction(() => {
    db.prepare(
      `UPDATE consultations
       SET status = 'completed', completed_at = ?, updated_at = ?
       WHERE id = ?`
    ).run(timestamp, timestamp, row.id);

    db.prepare(
      `INSERT INTO consultation_messages (
        id, consultation_id, sender_id, sender_role, content, message_type, created_at
      ) VALUES (?, ?, ?, ?, ?, 'text', ?)`
    ).run(
      randomUUID(),
      row.id,
      req.user.id,
      roleInConsultation,
      roleInConsultation === 'doctor'
        ? 'Doctor marked this consultation meeting as completed.'
        : 'Patient marked this consultation meeting as completed.',
      timestamp
    );
  })();

  const updated = db
    .prepare(`${CONSULTATION_LIST_SELECT} WHERE c.id = ?`)
    .get(row.id);

  return res.status(200).json({
    success: true,
    consultation: mapConsultationSummary(updated),
  });
}

export async function shareReportToDoctor(req, res, next) {
  try {
    const { row, roleInConsultation } = getConsultationAccess(req.params.id, req.user);
    if (!row || roleInConsultation !== 'user') {
      return res.status(404).json({ success: false, error: 'Consultation not found.' });
    }

    if (row.status !== 'accepted') {
      return res.status(400).json({
        success: false,
        error: 'You can share reports once the doctor accepts your consultation.',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Please select a PDF, JPG, or PNG medical report to send.',
      });
    }

    const { originalname, mimetype, size, buffer } = req.file;
    const signatureCheck = validateFileMagicBytes(buffer, originalname);
    if (!signatureCheck.valid) {
      return res.status(400).json({
        success: false,
        error: signatureCheck.error,
      });
    }

    let extractionResult;
    if (signatureCheck.detectedType === 'pdf') {
      extractionResult = await extractTextFromPdfBuffer(buffer);
    } else {
      extractionResult = await extractTextFromImageBuffer(buffer);
    }

    const extractedText = sanitizeInputText(extractionResult.text || '', 30000);
    const reportId = randomUUID();
    const msgId = randomUUID();
    const timestamp = nowIso();

    db.transaction(() => {
      db.prepare(
        `INSERT INTO shared_reports (
          id, consultation_id, user_id, file_name, mime_type, file_size, extracted_text, file_data, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(reportId, row.id, req.user.id, originalname, mimetype, size, extractedText, buffer, timestamp);

      db.prepare(
        `INSERT INTO consultation_messages (
          id, consultation_id, sender_id, sender_role, content, message_type, report_id, created_at
        ) VALUES (?, ?, ?, 'user', ?, 'report_shared', ?, ?)`
      ).run(msgId, row.id, req.user.id, `Shared report: ${originalname}`, reportId, timestamp);

      db.prepare('UPDATE consultations SET updated_at = ? WHERE id = ?').run(timestamp, row.id);
    })();

    return res.status(201).json({
      success: true,
      sharedReport: {
        id: reportId,
        consultationId: row.id,
        fileName: originalname,
        mimeType: mimetype,
        fileSize: size,
        extractedText,
        createdAt: timestamp,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export function downloadSharedReport(req, res) {
  const { row, roleInConsultation } = getConsultationAccess(req.params.id, req.user);
  if (!row || !roleInConsultation) {
    return res.status(404).json({ success: false, error: 'Consultation not found.' });
  }

  const report = db
    .prepare('SELECT * FROM shared_reports WHERE id = ? AND consultation_id = ?')
    .get(req.params.reportId, row.id);

  if (!report || !report.file_data) {
    return res.status(404).json({ success: false, error: 'Shared report file not found.' });
  }

  const disposition = req.query.inline === '1' ? 'inline' : 'attachment';
  res.setHeader('Content-Type', report.mime_type || 'application/octet-stream');
  res.setHeader('Content-Disposition', `${disposition}; filename="${safeFilename(report.file_name)}"`);
  return res.send(report.file_data);
}

export function issueDoctorReport(req, res) {
  const { row, roleInConsultation } = getConsultationAccess(req.params.id, req.user);
  if (!row || roleInConsultation !== 'doctor') {
    return res.status(404).json({ success: false, error: 'Consultation not found.' });
  }

  if (row.status !== 'accepted' && row.status !== 'completed') {
    return res.status(400).json({
      success: false,
      error: 'Accept the consultation before issuing a report to the patient.',
    });
  }

  const parsed = doctorReportSchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || 'Invalid doctor report details.',
    });
  }

  const cleanTitle = sanitizeInputText(parsed.data.title, 160);
  const cleanContent = sanitizeInputText(parsed.data.content || '', 15000);

  if (!cleanContent && !req.file) {
    return res.status(400).json({
      success: false,
      error: 'Please enter report notes or attach a PDF/image report.',
    });
  }

  let fileName = null;
  let mimeType = null;
  let fileSize = null;
  let fileData = null;

  if (req.file) {
    const signatureCheck = validateFileMagicBytes(req.file.buffer, req.file.originalname);
    if (!signatureCheck.valid) {
      return res.status(400).json({
        success: false,
        error: signatureCheck.error,
      });
    }
    fileName = req.file.originalname;
    mimeType = req.file.mimetype;
    fileSize = req.file.size;
    fileData = req.file.buffer;
  }

  const reportId = randomUUID();
  const msgId = randomUUID();
  const timestamp = nowIso();

  db.transaction(() => {
    db.prepare(
      `INSERT INTO doctor_reports (
        id, consultation_id, user_id, doctor_id, doctor_name, title, content,
        file_name, mime_type, file_size, file_data, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      reportId,
      row.id,
      row.user_id,
      row.doctor_id,
      row.doctor_name,
      cleanTitle,
      cleanContent,
      fileName,
      mimeType,
      fileSize,
      fileData,
      timestamp
    );

    db.prepare(
      `INSERT INTO consultation_messages (
        id, consultation_id, sender_id, sender_role, content, message_type, report_id, created_at
      ) VALUES (?, ?, ?, 'doctor', ?, 'doctor_report', ?, ?)`
    ).run(
      msgId,
      row.id,
      req.user.id,
      `Doctor issued report: ${cleanTitle}`,
      reportId,
      timestamp
    );

    db.prepare('UPDATE consultations SET updated_at = ? WHERE id = ?').run(timestamp, row.id);
  })();

  return res.status(201).json({
    success: true,
    doctorReport: {
      id: reportId,
      consultationId: row.id,
      doctorId: row.doctor_id,
      doctorName: row.doctor_name,
      title: cleanTitle,
      content: cleanContent,
      fileName,
      mimeType,
      fileSize,
      hasFile: Boolean(fileData),
      readOnly: true,
      createdAt: timestamp,
    },
  });
}

export async function downloadDoctorReport(req, res, next) {
  try {
    const report = db
      .prepare(
        `SELECT dr.*,
                d.user_id AS doctor_user_id,
                d.specialty AS doctor_specialty,
                d.clinic AS doctor_clinic,
                u.name AS patient_name
         FROM doctor_reports dr
         JOIN doctors d ON d.id = dr.doctor_id
         JOIN users u ON u.id = dr.user_id
         WHERE dr.id = ?`
      )
      .get(req.params.reportId);

    if (!report) {
      return res.status(404).json({ success: false, error: 'Doctor report not found.' });
    }

    const isOwningUser = req.user.role === 'user' && report.user_id === req.user.id;
    const isIssuingDoctor = req.user.role === 'doctor' && report.doctor_user_id === req.user.id;
    if (!isOwningUser && !isIssuingDoctor) {
      return res.status(403).json({
        success: false,
        error: 'You do not have permission to download this report.',
      });
    }

    if (report.file_data && report.file_data.length > 0) {
      res.setHeader('Content-Type', report.mime_type || 'application/octet-stream');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${safeFilename(report.file_name || `${report.title}.pdf`)}"`
      );
      return res.send(report.file_data);
    }

    const pdfBuffer = await buildDoctorReportPdfBuffer(report);
    const filename = `${safeFilename(report.title)}-${safeFilename(report.doctor_name)}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(pdfBuffer);
  } catch (err) {
    return next(err);
  }
}

export async function getDoctorPatientBrief(req, res, next) {
  try {
    const { row, roleInConsultation } = getConsultationAccess(req.params.id, req.user);
    if (!row || roleInConsultation !== 'doctor') {
      return res.status(404).json({ success: false, error: 'Consultation not found.' });
    }

    const consultationMessages = db
      .prepare(
        `SELECT content, created_at
         FROM consultation_messages
         WHERE consultation_id = ? AND sender_role = 'user' AND message_type = 'text'
         ORDER BY created_at ASC`
      )
      .all(row.id)
      .map((m) => ({ content: m.content, createdAt: m.created_at }));

    const chatbotMessages = db
      .prepare(
        `SELECT content, created_at
         FROM chat_messages
         WHERE user_id = ? AND role = 'user'
         ORDER BY created_at DESC
         LIMIT 15`
      )
      .all(row.user_id)
      .reverse()
      .map((m) => ({ content: m.content, createdAt: m.created_at }));

    const sharedReports = db
      .prepare(
        `SELECT id, file_name, extracted_text, created_at
         FROM shared_reports
         WHERE consultation_id = ?
         ORDER BY created_at DESC`
      )
      .all(row.id)
      .map((r) => ({
        id: r.id,
        fileName: r.file_name,
        extractedText: r.extracted_text || '',
        createdAt: r.created_at,
      }));

    const signature = `${consultationMessages.length}:${chatbotMessages.length}:${sharedReports.length}:${row.updated_at}:${row.reason || ''}`;
    const forceRefresh = req.query.refresh === '1';
    const cached = patientBriefCache.get(row.id);

    if (!forceRefresh && cached && cached.signature === signature) {
      return res.status(200).json({
        success: true,
        cached: true,
        generatedAt: cached.generatedAt,
        stats: cached.stats,
        brief: cached.brief,
      });
    }

    const brief = await analyzePatientMentalityForDoctor({
      patient: {
        name: row.patient_name,
        age: row.patient_age,
        sex: row.patient_sex,
        conditions: row.patient_conditions,
        allergies: row.patient_allergies,
        medications: row.patient_medications,
      },
      reason: row.reason || '',
      consultationMessages,
      chatbotMessages,
      sharedReports,
    });

    const stats = {
      consultationMessages: consultationMessages.length,
      chatbotQuestions: chatbotMessages.length,
      sharedReports: sharedReports.length,
    };
    const generatedAt = nowIso();

    patientBriefCache.set(row.id, { signature, brief, stats, generatedAt });

    return res.status(200).json({
      success: true,
      cached: false,
      generatedAt,
      stats,
      brief,
    });
  } catch (err) {
    return next(err);
  }
}
