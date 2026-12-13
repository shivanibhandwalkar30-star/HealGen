import multer from 'multer';
import path from 'path';
import { config } from '../config/env.js';

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.jpg', '.jpeg', '.png']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
]);

// Store uploaded files strictly in memory (never written permanently to disk)
const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(mime)) {
    const err = new Error(
      'Invalid file type. Only PDF, JPG, and PNG medical report files are supported.'
    );
    err.statusCode = 400;
    return cb(err, false);
  }

  return cb(null, true);
};

export const uploadSingleReport = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.maxFileSizeBytes,
    files: 1,
  },
}).single('report');

/**
 * Verify actual file magic bytes against the declared extension to block spoofed files.
 */
export function validateFileMagicBytes(buffer, originalName) {
  if (!buffer || buffer.length < 8) {
    return { valid: false, detectedType: null, error: 'Uploaded file is empty or corrupted.' };
  }

  const ext = path.extname(originalName || '').toLowerCase();

  // PDF signature: %PDF-
  const isPdf =
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d;

  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;

  // JPEG signature: FF D8 FF
  const isJpeg =
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  if (ext === '.pdf' && isPdf) {
    return { valid: true, detectedType: 'pdf' };
  }
  if (ext === '.png' && isPng) {
    return { valid: true, detectedType: 'png' };
  }
  if ((ext === '.jpg' || ext === '.jpeg') && isJpeg) {
    return { valid: true, detectedType: 'jpeg' };
  }

  return {
    valid: false,
    detectedType: null,
    error:
      'File signature does not match its extension. Please upload a genuine PDF, JPG, or PNG file.',
  };
}
