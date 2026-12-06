import db from '../config/db.js';
import path from 'path';
import { createStoredFilename } from '../utils/uploadPaths.js';

// ==================================================
// CONFIGURATION
// ==================================================

const TABLE = 'organization_officers';

// ==================================================
// HELPER FUNCTIONS
// ==================================================

function normalizeGroup(value) {
  const group = String(value || 'PUYO').trim().toUpperCase();
  return ['PUYO_EXECUTIVE', 'PUYO_LEAD', 'PROGRAM_COMMITTEE', 'JR_ADVISER', 'SK'].includes(group)
    ? group
    : 'PUYO_EXECUTIVE';
}

function normalizeText(value) {
  return String(value || '').trim();
}

function normalizePosition(value) {
  return String(value || '').trim().toUpperCase();
}

function normalizeCommitteeName(value) {
  return String(value || '').trim();
}

function getPhotoLayout(body, existing = {}) {
  const layout = {
    photo_scale: Number(existing.photo_scale ?? 1),
    photo_pos_x: Number(existing.photo_pos_x ?? 50),
    photo_pos_y: Number(existing.photo_pos_y ?? 50),
    frame_size: Number(existing.frame_size ?? 72),
  };
  const limits = {
    photo_scale: [0.5, 3],
    photo_pos_x: [0, 100],
    photo_pos_y: [0, 100],
    frame_size: [40, 160],
  };

  for (const [field, [minimum, maximum]] of Object.entries(limits)) {
    if (body[field] === undefined) continue;
    const value = Number(body[field]);
    if (!Number.isFinite(value) || value < minimum || value > maximum) return null;
    layout[field] = value;
  }

  return layout;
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
        roster_group,
        committee_name,
        photo_filename,
        sort_order,
        photo_scale,
        photo_pos_x,
        photo_pos_y,
        frame_size
      FROM ${TABLE}
      ORDER BY id ASC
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
        roster_group,
        committee_name,
        photo_filename,
        sort_order,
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
  const positionTitle = normalizePosition(req.body.position_title);
  const rosterGroup = normalizeGroup(req.body.roster_group);
  const committeeName =
    rosterGroup === 'PROGRAM_COMMITTEE'
      ? normalizeCommitteeName(req.body.committee_name)
      : null;
  const photoLayout = getPhotoLayout(req.body);

  if (!officerName || !positionTitle) {
    return res.status(400).json({
      success: false,
      message: 'Officer name and position are required.',
    });
  }
  if (rosterGroup === 'PROGRAM_COMMITTEE' && !committeeName) {
    return res.status(400).json({
      success: false,
      message: 'A committee name is required for committee officers.',
    });
  }
  if (committeeName && committeeName.length > 120) {
    return res.status(400).json({
      success: false,
      message: 'Committee names cannot exceed 120 characters.',
    });
  }
  if (!photoLayout) {
    return res.status(400).json({
      success: false,
      message: 'Photo layout values are outside the allowed range.',
    });
  }

  try {
    const [result] = await db.query(
      `INSERT INTO ${TABLE}
      (
        officer_name,
        position_title,
        roster_group,
        committee_name,
        photo_scale,
        photo_pos_x,
        photo_pos_y,
        frame_size
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        officerName,
        positionTitle,
        rosterGroup,
        committeeName,
        photoLayout.photo_scale,
        photoLayout.photo_pos_x,
        photoLayout.photo_pos_y,
        photoLayout.frame_size,
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Officer added successfully.',
      id: result.insertId,
    });

  } catch (error) {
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
    return res.status(400).json({
      success: false,
      message: 'Invalid officer ID.',
    });
  }

  const officerName = normalizeText(req.body.officer_name);
  const positionTitle = normalizePosition(req.body.position_title);

  if (!officerName || !positionTitle) {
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
      return res.status(404).json({
        success: false,
        message: 'Officer not found.',
      });
    }

    const existing = rows[0];
    const photoLayout = getPhotoLayout(req.body, existing);

    if (!photoLayout) {
      return res.status(400).json({
        success: false,
        message: 'Photo layout values are outside the allowed range.',
      });
    }

    const nextGroup = req.body.roster_group
      ? normalizeGroup(req.body.roster_group)
      : existing.roster_group;
    const submittedCommitteeName =
      req.body.committee_name !== undefined
        ? req.body.committee_name
        : existing.committee_name;
    const nextCommitteeName =
      nextGroup === 'PROGRAM_COMMITTEE'
        ? normalizeCommitteeName(submittedCommitteeName)
        : null;

    if (nextGroup === 'PROGRAM_COMMITTEE' && !nextCommitteeName) {
      return res.status(400).json({
        success: false,
        message: 'A committee name is required for committee officers.',
      });
    }
    if (nextCommitteeName && nextCommitteeName.length > 120) {
      return res.status(400).json({
        success: false,
        message: 'Committee names cannot exceed 120 characters.',
      });
    }

    await db.query(
      `UPDATE ${TABLE}
       SET
        officer_name = ?,
        position_title = ?,
        roster_group = ?,
        committee_name = ?,
        photo_scale = ?,
        photo_pos_x = ?,
        photo_pos_y = ?,
        frame_size = ?
       WHERE id = ?`,
      [
        officerName,
        positionTitle,
        nextGroup,
        nextCommitteeName,
        photoLayout.photo_scale,
        photoLayout.photo_pos_x,
        photoLayout.photo_pos_y,
        photoLayout.frame_size,
        id,
      ]
    );

    return res.status(200).json({
      success: true,
      message: 'Officer updated successfully.',
    });

  } catch (error) {
    return sendDatabaseError(res, 'Failed to update officer', error);
  }
}

// ==================================================
// UPLOAD OFFICER PHOTO
// POST /api/organization/officers/:id/photo
// ==================================================

export async function uploadOfficerPhoto(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid officer ID.',
    });
  }
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'Choose an image to upload.',
    });
  }

  const photoFilename = createStoredFilename(req.file.originalname);

  try {
    const [result] = await db.query(
      `UPDATE ${TABLE}
       SET photo_filename = ?, photo_data = ?, photo_mime_type = ?
       WHERE id = ?`,
      [photoFilename, req.file.buffer, req.file.mimetype, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Officer not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Officer photo uploaded successfully.',
      photo_filename: photoFilename,
    });
  } catch (error) {
    return sendDatabaseError(res, 'Failed to upload officer photo', error);
  }
}

export async function serveOfficerPhoto(req, res) {
  const filename = String(req.params.filename || '');
  if (!filename || path.basename(filename) !== filename) {
    return res.status(400).json({ success: false, message: 'Invalid photo filename.' });
  }

  try {
    const [[photo]] = await db.query(
      `SELECT photo_data, photo_mime_type
       FROM ${TABLE}
       WHERE photo_filename = ?
       ORDER BY id DESC
       LIMIT 1`,
      [filename]
    );

    if (!photo?.photo_data) {
      return res.status(404).json({ success: false, message: 'Officer photo not found.' });
    }

    const extension = path.extname(filename).toLowerCase();
    const mimeType = photo.photo_mime_type || ({
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
    }[extension] || 'application/octet-stream');
    res.set('Content-Type', mimeType);
    res.set('X-Content-Type-Options', 'nosniff');
    return res.send(photo.photo_data);
  } catch (error) {
    console.error('serveOfficerPhoto error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load officer photo.' });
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
      `SELECT id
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

    return res.status(200).json({
      success: true,
      message: 'Officer deleted successfully.',
    });

  } catch (error) {
    return sendDatabaseError(res, 'Failed to delete officer', error);
  }
}