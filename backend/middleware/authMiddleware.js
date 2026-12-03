import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/auth.js';

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required.' });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    return next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }
}

export function requireRoles(...allowedRoles) {
  const allowed = new Set(allowedRoles.map((r) => String(r).toUpperCase()));

  return (req, res, next) => {
    const userRole = String(req.user?.role || '').toUpperCase();
    if (!userRole) {
      return res.status(401).json({ success: false, message: 'Unauthenticated user.' });
    }
    if (!allowed.has(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Access denied for role ${userRole}.`,
      });
    }
    return next();
  };
}