import fs from 'fs';
import path from 'path';
import db from '../config/db.js';

function clampNum(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function normalizeGroup(val, fallback = 'PUYO') {
  const g = String(val || fallback).trim().toUpperCase();
  return g === 'SK' ? 'SK' : 'PUYO';
}

export async function listOfficers(req, res) {
  try {
    const [rows] = await db.query(
      `SELECT id, officer_name, position_title, roster_group, photo_filename,
              photo_scale, photo_pos_x, photo_pos_y, frame_size, sort_order, updated_at
       FROM organization_officers
       ORDER BY sort_order ASC, id ASC`
    );
    res.json({ officers: rows });
  } catch (err) {
    console.error('listOfficers error:', err);
    res.status(500).json({ message: 'Failed to load organization officers' });
  }
}

export async function createOfficer(req, res) {
  const {
    officer_name = '',
    position_title = '',
    roster_group = 'PUYO',
    sort_order = 99,
    photo_scale = 1,
    photo_pos_x = 50,
    photo_pos_y = 50,
    frame_size = 128,
  } = req.body;

  if (!String(officer_name).trim() || !String(position_title).trim()) {
    return res.status(400).json({ message: 'Officer name and position are required.' });
  }

  try {
    const photoFilename = req.file ? req.file.filename : null;
    const [result] = await db.query(
      `INSERT INTO organization_officers
        (officer_name, position_title, roster_group, photo_filename,
         photo_scale, photo_pos_x, photo_pos_y, frame_size, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(officer_name).trim().toUpperCase(),
        String(position_title).trim().toUpperCase(),
        normalizeGroup(roster_group, 'PUYO'),
        photoFilename,
        clampNum(photo_scale, 0.5, 2.5, 1),
        Math.round(clampNum(photo_pos_x, 0, 100, 50)),
        Math.round(clampNum(photo_pos_y, 0, 100, 50)),
        Math.round(clampNum(frame_size, 96, 200, 128)),
        Number(sort_order) || 99,
      ]
    );

    res.status(201).json({
      id: result.insertId,
      message: 'Officer added to roster',
    });
  } catch (err) {
    console.error('createOfficer error:', err);
    res.status(500).json({ message: 'Failed to add officer' });
  }
}

export async function updateOfficer(req, res) {
  const officerId = Number(req.params.id);
  if (!Number.isInteger(officerId) || officerId <= 0) {
    return res.status(400).json({ message: 'Invalid officer ID' });
  }

  const {
    officer_name = '',
    position_title = '',
    roster_group,
    sort_order,
    photo_scale,
    photo_pos_x,
    photo_pos_y,
    frame_size,
  } = req.body;

  if (!String(officer_name).trim() || !String(position_title).trim()) {
    return res.status(400).json({ message: 'Officer name and position are required.' });
  }

  try {
    const [[existing]] = await db.query(
      `SELECT id, roster_group, photo_filename, photo_scale, photo_pos_x, photo_pos_y, frame_size, sort_order
       FROM organization_officers
       WHERE id = ?`,
      [officerId]
    );

    if (!existing) {
      return res.status(404).json({ message: 'Officer not found' });
    }

    let nextPhoto = existing.photo_filename;
    if (req.file) {
      nextPhoto = req.file.filename;
      if (existing.photo_filename) {
        const oldPath = path.resolve('uploads/officers', existing.photo_filename);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }
    }

    const nextGroup =
      roster_group !== undefined && roster_group !== ''
        ? normalizeGroup(roster_group, existing.roster_group || 'PUYO')
        : existing.roster_group || 'PUYO';

    const nextScale =
      photo_scale !== undefined && photo_scale !== ''
        ? clampNum(photo_scale, 0.5, 2.5, Number(existing.photo_scale) || 1)
        : Number(existing.photo_scale) || 1;

    const nextPosX =
      photo_pos_x !== undefined && photo_pos_x !== ''
        ? Math.round(clampNum(photo_pos_x, 0, 100, existing.photo_pos_x ?? 50))
        : (existing.photo_pos_x ?? 50);

    const nextPosY =
      photo_pos_y !== undefined && photo_pos_y !== ''
        ? Math.round(clampNum(photo_pos_y, 0, 100, existing.photo_pos_y ?? 50))
        : (existing.photo_pos_y ?? 50);

    const nextFrameSize =
      frame_size !== undefined && frame_size !== ''
        ? Math.round(clampNum(frame_size, 96, 200, existing.frame_size ?? 128))
        : (existing.frame_size ?? 128);

    const nextSortOrder =
      sort_order !== undefined && sort_order !== ''
        ? Number(sort_order) || existing.sort_order
        : existing.sort_order;

    await db.query(
      `UPDATE organization_officers
       SET officer_name = ?, position_title = ?, roster_group = ?, photo_filename = ?,
           photo_scale = ?, photo_pos_x = ?, photo_pos_y = ?, frame_size = ?, sort_order = ?
       WHERE id = ?`,
      [
        String(officer_name).trim().toUpperCase(),
        String(position_title).trim().toUpperCase(),
        nextGroup,
        nextPhoto,
        nextScale,
        nextPosX,
        nextPosY,
        nextFrameSize,
        nextSortOrder,
        officerId,
      ]
    );

    res.json({ message: 'Officer record updated' });
  } catch (err) {
    console.error('updateOfficer error:', err);
    res.status(500).json({ message: 'Failed to update officer' });
  }
}

export async function deleteOfficer(req, res) {
  const officerId = Number(req.params.id);
  if (!Number.isInteger(officerId) || officerId <= 0) {
    return res.status(400).json({ message: 'Invalid officer ID' });
  }

  try {
    const [[existing]] = await db.query(
      `SELECT id, photo_filename FROM organization_officers WHERE id = ?`,
      [officerId]
    );

    if (!existing) {
      return res.status(404).json({ message: 'Officer not found' });
    }

    await db.query(`DELETE FROM organization_officers WHERE id = ?`, [officerId]);

    if (existing.photo_filename) {
      const filePath = path.resolve('uploads/officers', existing.photo_filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    res.json({ message: 'Officer removed from roster' });
  } catch (err) {
    console.error('deleteOfficer error:', err);
    res.status(500).json({ message: 'Failed to delete officer' });
  }
}