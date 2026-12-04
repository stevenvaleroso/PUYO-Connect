import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../config/db.js';
import { JWT_SECRET } from '../config/auth.js';
import { requireAuth, requireRoles } from '../middleware/authMiddleware.js';

const router = Router();

function resolveRole(dbRole, positionLabel = '') {
  const normalizedRole = String(dbRole || '').trim().toUpperCase();
  const normalizedPos = String(positionLabel || '').trim().toUpperCase();

  if (['OVERALL', 'OPERATIONS', 'FINANCIAL', 'SECRETARIAT'].includes(normalizedRole)) {
    return normalizedRole;
  }
  if (normalizedPos === 'EXECUTIVE DIRECTOR' || normalizedPos === 'SK CHAIRMAN') {
    return 'OVERALL';
  }
  return null;
}

router.get('/users', requireAuth, requireRoles('OVERALL'), async (_req, res) => {
  try {
    const [users] = await db.query(
      'SELECT id, full_name, username, role, position_label FROM users ORDER BY full_name, username'
    );
    return res.status(200).json({ success: true, users });
  } catch (err) {
    console.error('User list error:', err);
    return res.status(500).json({ success: false, message: 'Could not load user accounts.' });
  }
});

router.patch('/users/:id/role', requireAuth, requireRoles('OVERALL'), async (req, res) => {
  const id = Number(req.params.id);
  const role = String(req.body?.role || '').trim().toUpperCase();
  const allowedRoles = new Set(['OVERALL', 'OPERATIONS', 'FINANCIAL', 'SECRETARIAT']);

  if (!Number.isInteger(id) || id <= 0 || !allowedRoles.has(role)) {
    return res.status(400).json({ success: false, message: 'A valid user and role are required.' });
  }
  if (Number(req.user.sub) === id) {
    return res.status(400).json({ success: false, message: 'You cannot change your own role.' });
  }

  try {
    const [users] = await db.query('SELECT id FROM users WHERE id = ? LIMIT 1', [id]);
    if (!users.length) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }
    await db.query('UPDATE users SET role = ? WHERE id = ?', [role, id]);
    return res.status(200).json({ success: true, message: 'User role updated.', role });
  } catch (err) {
    console.error('User role update error:', err);
    return res.status(500).json({ success: false, message: 'Could not update user role.' });
  }
});

router.patch('/me', requireAuth, async (req, res) => {
  const userId = Number(req.user.sub);
  const currentPassword = String(req.body?.current_password || '');
  const fullName = String(req.body?.full_name || '').trim();
  const newPassword = String(req.body?.new_password || '');

  if (!Number.isInteger(userId) || userId <= 0 || !currentPassword) {
    return res.status(400).json({ success: false, message: 'Your current password is required.' });
  }
  if (fullName && (fullName.length < 2 || fullName.length > 100)) {
    return res.status(400).json({ success: false, message: 'Name must be between 2 and 100 characters.' });
  }
  if (newPassword && newPassword.length < 8) {
    return res.status(400).json({ success: false, message: 'New password must be at least 8 characters.' });
  }
  if (!fullName && !newPassword) {
    return res.status(400).json({ success: false, message: 'Enter a new name or password to save.' });
  }

  try {
    const [rows] = await db.query(
      'SELECT id, full_name, username, password_hash, role, position_label FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }

    const user = rows[0];
    if (!(await bcrypt.compare(currentPassword, user.password_hash))) {
      return res.status(403).json({ success: false, message: 'Current password is incorrect.' });
    }

    const nextPasswordHash = newPassword ? await bcrypt.hash(newPassword, 10) : user.password_hash;
    await db.query(
      'UPDATE users SET full_name = ?, password_hash = ? WHERE id = ?',
      [fullName || user.full_name, nextPasswordHash, userId]
    );

    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        fullName: fullName || user.full_name,
        role: resolveRole(user.role, user.position_label),
        positionLabel: user.position_label,
      },
    });
  } catch (err) {
    console.error('Account settings update error:', err);
    return res.status(500).json({ success: false, message: 'Could not update account settings.' });
  }
});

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