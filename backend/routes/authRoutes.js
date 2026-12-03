import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../config/db.js';
import { JWT_SECRET } from '../config/auth.js';

const router = Router();

function resolveRole(dbRole, positionLabel = '') {
  const normalizedRole = String(dbRole || '').trim().toUpperCase();
  const normalizedPos = String(positionLabel || '').trim().toUpperCase();

  if (
    normalizedRole === 'OVERALL' ||
    normalizedPos === 'EXECUTIVE DIRECTOR' ||
    normalizedPos === 'SK CHAIRMAN'
  ) {
    return 'OVERALL';
  }
  if (['OPERATIONS', 'FINANCIAL', 'SECRETARIAT'].includes(normalizedRole)) {
    return normalizedRole;
  }
  return null;
}

router.post('/login', async (req, res) => {
  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '');

  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Username and password are required.' });
  }

  try {
    const [rows] = await db.query(
      'SELECT id, full_name, username, password_hash, role, position_label FROM users WHERE username = ? LIMIT 1',
      [username]
    );

    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid username or password.' });
    }

    const user = rows[0];
    const passwordOk = await bcrypt.compare(password, user.password_hash);
    if (!passwordOk) {
      return res.status(401).json({ success: false, message: 'Invalid username or password.' });
    }

    const role = resolveRole(user.role, user.position_label);
    if (!role) {
      return res.status(403).json({ success: false, message: 'No valid role assigned to account.' });
    }

    const payload = {
      sub: user.id,
      username: user.username,
      fullName: user.full_name,
      role,
      positionLabel: user.position_label,
    };

    const token = jwt.sign(payload, JWT_SECRET, { algorithm: 'HS256', expiresIn: '8h' });

    return res.status(200).json({
      success: true,
      token,
      user: payload,
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ success: false, message: 'Login failed on server.' });
  }
});

export default router;