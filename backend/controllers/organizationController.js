import fs from 'fs';
import path from 'path';
import db from '../config/db.js';
import { OFFICER_UPLOAD_DIR } from '../config/uploadPaths.js';

// ==================================================
// CONFIGURATION
// ==================================================

const TABLE = 'organization_officers';
const UPLOAD_DIR = OFFICER_UPLOAD_DIR;

// ==================================================
// HELPER FUNCTIONS
// ==================================================

function clampNum(value, min, max, fallback) {
  const num = Number(value);

  if (!Number.isFinite(num)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, num));
}

function normalizeGroup(value) {
  return String(value || 'PUYO').trim().toUpperCase() === 'SK'
    ? 'SK'
    : 'PUYO';
}

function normalizeText(value) {
  return String(value || '').trim().toUpperCase();
}

function getPhotoPath(filename) {
  if (!filename) return null;

  const safeFilename = path.basename(filename);
  return path.join(UPLOAD_DIR, safeFilename);
}

function removePhoto(filename) {
  try {
    const photoPath = getPhotoPath(filename);

    if (photoPath && fs.existsSync(photoPath)) {
      fs.unlinkSync(photoPath);
    }
  } catch (error) {
    console.error('Photo deletion error:', error.message);
  }
}

function sendDatabaseError(res, operation, error) {
  console.error(`${operation} error:`, error);

  return res.status(500).json({
    success: false,
    message: `${operation} failed.`,
    error: error.sqlMessage || error.message || 'Unknown database error',
    code: error.code || null,
  });
}

// ==================================================
// GET ALL OFFICERS
// GET /api/organization/officers
// ==================================================

export async function listOfficers(req, res) {
  try {
    const sql = `
      SELECT
        id,
        officer_name,
        position_title,
        photo_filename,
        sort_order,
        roster_group,
        photo_scale,
        photo_pos_x,
        photo_pos_y,
        frame_size
      FROM ${TABLE}
      ORDER BY
        sort_order ASC,
        id ASC
    `;

    const [rows] = await db.query(sql);

    return res.status(200).json({
      success: true,
      total: rows.length,
      officers: rows,
    });

  } catch (error) {
    return sendDatabaseError(
      res,
      'Failed to load organization officers',
      error
    );
  }
}

// ==================================================
// GET SINGLE OFFICER
// GET /api/organization/officers/:id
// ==================================================

export async function getOfficer(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid officer ID.',
    });
  }

  try {
    const [rows] = await db.query(
      `SELECT
        id,
        officer_name,
        position_title,
        photo_filename,
        sort_order,
        roster_group,
        photo_scale,
        photo_pos_x,
        photo_pos_y,
        frame_size
       FROM ${TABLE}
       WHERE id = ?
       LIMIT 1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Officer not found.',
      });
    }

    return res.status(200).json({
      success: true,
      officer: rows[0],
    });

  } catch (error) {
    return sendDatabaseError(res, 'Failed to retrieve officer', error);
  }
}

// ==================================================
// CREATE OFFICER
// POST /api/organization/officers
// ==================================================

export async function createOfficer(req, res) {
  const officerName = normalizeText(req.body.officer_name);
  const positionTitle = normalizeText(req.body.position_title);

  if (!officerName || !positionTitle) {
    if (req.file) removePhoto(req.file.filename);

    return res.status(400).json({
      success: false,
      message: 'Officer name and position are required.',
    });
  }

  try {
    const photoFilename = req.file
      ? req.file.filename
      : null;

    const rosterGroup = normalizeGroup(req.body.roster_group);

    const photoScale = clampNum(
      req.body.photo_scale,
      0.5,
      2.5,
      1
    );

    const photoPosX = Math.round(
      clampNum(req.body.photo_pos_x, 0, 100, 50)
    );

    const photoPosY = Math.round(
      clampNum(req.body.photo_pos_y, 0, 100, 50)
    );

    const frameSize = Math.round(
      clampNum(req.body.frame_size, 96, 200, 128)
    );

    const sortOrder = Math.round(
      clampNum(req.body.sort_order, 1, 9999, 99)
    );

    const [result] = await db.query(
      `INSERT INTO ${TABLE}
      (
        officer_name,
        position_title,
        photo_filename,
        sort_order,
        roster_group,
        photo_scale,
        photo_pos_x,
        photo_pos_y,
        frame_size
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        officerName,
        positionTitle,
        photoFilename,
        sortOrder,
        rosterGroup,
        photoScale,
        photoPosX,
        photoPosY,
        frameSize,
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Officer added successfully.',
      id: result.insertId,
    });

  } catch (error) {
    if (req.file) removePhoto(req.file.filename);

    return sendDatabaseError(res, 'Failed to add officer', error);
  }
}

// ==================================================
// UPDATE OFFICER
// PUT /api/organization/officers/:id
// ==================================================

export async function updateOfficer(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    if (req.file) removePhoto(req.file.filename);

    return res.status(400).json({
      success: false,
      message: 'Invalid officer ID.',
    });
  }

  const officerName = normalizeText(req.body.officer_name);
  const positionTitle = normalizeText(req.body.position_title);

  if (!officerName || !positionTitle) {
    if (req.file) removePhoto(req.file.filename);

    return res.status(400).json({
      success: false,
      message: 'Officer name and position are required.',
    });
  }

  try {
    const [rows] = await db.query(
      `SELECT *
       FROM ${TABLE}
       WHERE id = ?
       LIMIT 1`,
      [id]
    );

    if (rows.length === 0) {
      if (req.file) removePhoto(req.file.filename);

      return res.status(404).json({
        success: false,
        message: 'Officer not found.',
      });
    }

    const existing = rows[0];

    const nextPhoto = req.file
      ? req.file.filename
      : existing.photo_filename;

    const nextGroup = req.body.roster_group
      ? normalizeGroup(req.body.roster_group)
      : existing.roster_group;

    const nextScale = req.body.photo_scale !== undefined
      ? clampNum(req.body.photo_scale, 0.5, 2.5, existing.photo_scale)
      : existing.photo_scale;

    const nextPosX = req.body.photo_pos_x !== undefined
      ? Math.round(clampNum(req.body.photo_pos_x, 0, 100, existing.photo_pos_x))
      : existing.photo_pos_x;

    const nextPosY = req.body.photo_pos_y !== undefined
      ? Math.round(clampNum(req.body.photo_pos_y, 0, 100, existing.photo_pos_y))
      : existing.photo_pos_y;

    const nextFrameSize = req.body.frame_size !== undefined
      ? Math.round(clampNum(req.body.frame_size, 96, 200, existing.frame_size))
      : existing.frame_size;

    const nextSortOrder = req.body.sort_order !== undefined
      ? Math.round(clampNum(req.body.sort_order, 1, 9999, existing.sort_order))
      : existing.sort_order;

    await db.query(
      `UPDATE ${TABLE}
       SET
        officer_name = ?,
        position_title = ?,
        photo_filename = ?,
        sort_order = ?,
        roster_group = ?,
        photo_scale = ?,
        photo_pos_x = ?,
        photo_pos_y = ?,
        frame_size = ?
       WHERE id = ?`,
      [
        officerName,
        positionTitle,
        nextPhoto,
        nextSortOrder,
        nextGroup,
        nextScale,
        nextPosX,
        nextPosY,
        nextFrameSize,
        id,
      ]
    );

    if (
      req.file &&
      existing.photo_filename &&
      existing.photo_filename !== nextPhoto
    ) {
      removePhoto(existing.photo_filename);
    }

    return res.status(200).json({
      success: true,
      message: 'Officer updated successfully.',
    });

  } catch (error) {
    if (req.file) removePhoto(req.file.filename);

    return sendDatabaseError(res, 'Failed to update officer', error);
  }
}

// ==================================================
// DELETE OFFICER
// DELETE /api/organization/officers/:id
// ==================================================

export async function deleteOfficer(req, res) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid officer ID.',
    });
  }

  try {
    const [rows] = await db.query(
      `SELECT id, photo_filename
       FROM ${TABLE}
       WHERE id = ?
       LIMIT 1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Officer not found.',
      });
    }

    await db.query(
      `DELETE FROM ${TABLE}
       WHERE id = ?`,
      [id]
    );

    removePhoto(rows[0].photo_filename);

    return res.status(200).json({
      success: true,
      message: 'Officer deleted successfully.',
    });

  } catch (error) {
    return sendDatabaseError(res, 'Failed to delete officer', error);
  }
}