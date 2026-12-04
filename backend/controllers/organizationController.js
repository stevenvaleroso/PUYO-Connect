import db from '../config/db.js';

// ==================================================
// CONFIGURATION
// ==================================================

const TABLE = 'organization_officers';

// ==================================================
// HELPER FUNCTIONS
// ==================================================

function normalizeGroup(value) {
  const group = String(value || 'PUYO').trim().toUpperCase();
  return ['PUYO_EXECUTIVE', 'PROGRAM_COMMITTEE', 'JR_ADVISER', 'SK'].includes(group)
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
        committee_name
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
        committee_name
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

  try {
    const [result] = await db.query(
      `INSERT INTO ${TABLE}
      (
        officer_name,
        position_title,
        roster_group,
        committee_name
      )
      VALUES (?, ?, ?, ?)`,
      [
        officerName,
        positionTitle,
        rosterGroup,
        committeeName,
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
        committee_name = ?
       WHERE id = ?`,
      [
        officerName,
        positionTitle,
        nextGroup,
        nextCommitteeName,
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