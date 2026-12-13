import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { createHash, randomUUID } from 'crypto';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { config } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_DATA_DIR = path.resolve(__dirname, '../../data');
const dbPath = config.dbPath
  ? path.resolve(config.dbPath)
  : process.env.VERCEL
  ? path.join(os.tmpdir(), 'healgen.db')
  : path.join(DEFAULT_DATA_DIR, 'healgen.db');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    age INTEGER,
    sex TEXT,
    blood_group TEXT,
    height_cm REAL,
    weight_kg REAL,
    phone TEXT,
    city TEXT,
    allergies TEXT,
    conditions TEXT,
    medications TEXT,
    emergency_contact_name TEXT,
    emergency_contact_phone TEXT,
    role TEXT NOT NULL DEFAULT 'user',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS doctors (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    qualification TEXT,
    clinic TEXT,
    city TEXT,
    phone TEXT,
    experience_years INTEGER,
    languages TEXT,
    rating REAL,
    about TEXT,
    availability TEXT,
    fee INTEGER,
    accent TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT
  );

  CREATE TABLE IF NOT EXISTS user_doctors (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    doctor_id TEXT REFERENCES doctors(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    specialty TEXT,
    clinic TEXT,
    city TEXT,
    phone TEXT,
    notes TEXT,
    is_primary INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    is_emergency INTEGER NOT NULL DEFAULT 0,
    is_refusal INTEGER NOT NULL DEFAULT 0,
    model_used TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS consultations (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending',
    reason TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    accepted_at TEXT,
    completed_at TEXT
  );

  CREATE TABLE IF NOT EXISTS consultation_messages (
    id TEXT PRIMARY KEY,
    consultation_id TEXT NOT NULL REFERENCES consultations(id) ON DELETE CASCADE,
    sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sender_role TEXT NOT NULL,
    content TEXT NOT NULL,
    message_type TEXT NOT NULL DEFAULT 'text',
    report_id TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS shared_reports (
    id TEXT PRIMARY KEY,
    consultation_id TEXT NOT NULL REFERENCES consultations(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    mime_type TEXT,
    file_size INTEGER,
    extracted_text TEXT,
    file_data BLOB,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS doctor_reports (
    id TEXT PRIMARY KEY,
    consultation_id TEXT NOT NULL REFERENCES consultations(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    doctor_name TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    file_name TEXT,
    mime_type TEXT,
    file_size INTEGER,
    file_data BLOB,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS feedback (
    id TEXT PRIMARY KEY,
    consultation_id TEXT NOT NULL UNIQUE REFERENCES consultations(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL,
    comment TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS pending_registrations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    city TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS otp_codes (
    id TEXT PRIMARY KEY,
    reference_id TEXT NOT NULL,
    email TEXT NOT NULL COLLATE NOCASE,
    purpose TEXT NOT NULL,
    code_hash TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 5,
    expires_at TEXT NOT NULL,
    consumed_at TEXT,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_chat_user_created
    ON chat_messages (user_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_user_doctors_user
    ON user_doctors (user_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_consultations_user
    ON consultations (user_id, updated_at);
  CREATE INDEX IF NOT EXISTS idx_consultations_doctor
    ON consultations (doctor_id, updated_at);
  CREATE INDEX IF NOT EXISTS idx_consultation_messages
    ON consultation_messages (consultation_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_shared_reports_consultation
    ON shared_reports (consultation_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_doctor_reports_user
    ON doctor_reports (user_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_doctor_reports_consultation
    ON doctor_reports (consultation_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_feedback_doctor
    ON feedback (doctor_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_pending_registrations_email
    ON pending_registrations (email, created_at);
  CREATE INDEX IF NOT EXISTS idx_otp_reference
    ON otp_codes (reference_id, purpose, created_at);
  CREATE INDEX IF NOT EXISTS idx_otp_email
    ON otp_codes (email, purpose, created_at);
`);

function nowIso() {
  return new Date().toISOString();
}

// ---------------------------------------------------------------------------
// Lightweight migrations for databases created before this release.
// ---------------------------------------------------------------------------
function columnExists(table, column) {
  return db
    .prepare(`PRAGMA table_info(${table})`)
    .all()
    .some((row) => row.name === column);
}

function addColumn(table, column, definition) {
  if (!columnExists(table, column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

addColumn('users', 'role', "TEXT NOT NULL DEFAULT 'user'");
addColumn('users', 'is_active', 'INTEGER NOT NULL DEFAULT 1');
addColumn('doctors', 'user_id', 'TEXT REFERENCES users(id) ON DELETE SET NULL');
addColumn('doctors', 'email', "TEXT DEFAULT ''");
addColumn('doctors', 'phone', "TEXT DEFAULT ''");
addColumn('doctors', 'is_active', 'INTEGER NOT NULL DEFAULT 1');
addColumn('doctors', 'created_at', 'TEXT');
addColumn('doctors', 'approval_status', "TEXT NOT NULL DEFAULT 'approved'");
addColumn('pending_registrations', 'account_type', "TEXT NOT NULL DEFAULT 'user'");
addColumn('pending_registrations', 'doctor_meta', "TEXT DEFAULT ''");

db.exec('CREATE INDEX IF NOT EXISTS idx_doctors_user ON doctors (user_id)');

db.prepare('UPDATE doctors SET created_at = ? WHERE created_at IS NULL').run(nowIso());

// The old fictional directory-only doctors are not part of the real network.
// Real doctors are created by an administrator and are always linked to a user.
db.prepare('DELETE FROM doctors WHERE user_id IS NULL').run();

// ---------------------------------------------------------------------------
// Administrator account seed
// ---------------------------------------------------------------------------
function deterministicAdminId(email) {
  const hex = createHash('sha256')
    .update(`healgen-admin:${String(email || '').toLowerCase()}`)
    .digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

if (config.adminEmail && config.adminPassword) {
  const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(config.adminEmail);
  if (!existing) {
    const id = deterministicAdminId(config.adminEmail);
    const timestamp = nowIso();
    db.prepare(
      `INSERT INTO users (
        id, name, email, password_hash, city, role, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, '', 'admin', 1, ?, ?)`
    ).run(
      id,
      config.adminName,
      config.adminEmail,
      bcrypt.hashSync(config.adminPassword, 10),
      timestamp,
      timestamp
    );
    console.log(`[HEALGEN] Administrator account created for ${config.adminEmail}`);
  } else if (
    existing.role !== 'admin' ||
    existing.name !== config.adminName ||
    !bcrypt.compareSync(config.adminPassword, existing.password_hash)
  ) {
    db.prepare(
      "UPDATE users SET role = 'admin', is_active = 1, name = ?, password_hash = ?, updated_at = ? WHERE id = ?"
    ).run(config.adminName, bcrypt.hashSync(config.adminPassword, 10), nowIso(), existing.id);
    console.log(`[HEALGEN] Administrator credentials synced for ${config.adminEmail}.`);
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
export function mapDoctorRow(row) {
  if (!row) return null;
  let languages = [];
  try {
    languages = JSON.parse(row.languages || '[]');
  } catch {
    languages = [];
  }

  const rawRating =
    row.avg_rating !== undefined && row.avg_rating !== null
      ? Number(row.avg_rating)
      : Number(row.rating || 0);

  return {
    id: row.id,
    userId: row.user_id || null,
    name: row.name,
    specialty: row.specialty,
    qualification: row.qualification || '',
    clinic: row.clinic || '',
    city: row.city || '',
    phone: row.phone || '',
    experienceYears: row.experience_years || 0,
    languages,
    rating: Number.isFinite(rawRating) ? Math.round(rawRating * 10) / 10 : 0,
    feedbackCount: Number(row.feedback_count || 0),
    about: row.about || '',
    availability: row.availability || '',
    fee: row.fee || 0,
    accent: row.accent || 'teal',
    isActive: row.is_active === undefined ? true : Boolean(row.is_active),
    approvalStatus: row.approval_status || 'approved',
    createdAt: row.created_at || null,
  };
}

export function toPublicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role || 'user',
    isActive: row.is_active === undefined ? true : Boolean(row.is_active),
    age: row.age ?? null,
    sex: row.sex || '',
    bloodGroup: row.blood_group || '',
    heightCm: row.height_cm ?? null,
    weightKg: row.weight_kg ?? null,
    phone: row.phone || '',
    city: row.city || '',
    allergies: row.allergies || '',
    conditions: row.conditions || '',
    medications: row.medications || '',
    emergencyContactName: row.emergency_contact_name || '',
    emergencyContactPhone: row.emergency_contact_phone || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export { db, dbPath, nowIso, randomUUID };
