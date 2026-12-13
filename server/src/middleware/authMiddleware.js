import { db, toPublicUser } from '../db/database.js';
import { verifyToken } from '../services/auth/authService.js';

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return '';
}

function loadActiveUser(payload) {
  if (!payload?.sub) return null;
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);
  if (!row || row.is_active === 0) return null;
  return row;
}

export function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({
      success: false,
      code: 'AUTH_REQUIRED',
      error: 'Please sign in to continue.',
    });
  }

  const payload = verifyToken(token);
  if (!payload?.sub) {
    return res.status(401).json({
      success: false,
      code: 'AUTH_INVALID',
      error: 'Your session has expired. Please sign in again.',
    });
  }

  const row = loadActiveUser(payload);
  if (!row) {
    return res.status(401).json({
      success: false,
      code: 'AUTH_INVALID',
      error: 'This account is unavailable or no longer exists. Please sign in again.',
    });
  }

  req.user = toPublicUser(row);
  req.userRow = row;
  return next();
}

export function optionalAuth(req, _res, next) {
  const token = extractToken(req);
  if (token) {
    const payload = verifyToken(token);
    const row = loadActiveUser(payload);
    if (row) {
      req.user = toPublicUser(row);
      req.userRow = row;
    }
  }
  return next();
}

/**
 * Restrict an endpoint to one or more roles.
 * Always use after requireAuth so req.user is available.
 */
export function requireRole(...roles) {
  const allowed = new Set(roles.flat());
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        code: 'AUTH_REQUIRED',
        error: 'Please sign in to continue.',
      });
    }
    if (!allowed.has(req.user.role)) {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        error: 'You do not have permission to access this resource.',
      });
    }
    return next();
  };
}
