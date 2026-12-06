import fs from 'fs';
import path from 'path';
import db from '../config/db.js';
import {
  EVIDENCE_UPLOAD_DIR,
  LEGACY_EVIDENCE_UPLOAD_DIR,
} from '../middleware/evidenceUpload.js';
import { createStoredFilename } from '../utils/uploadPaths.js';

const GENERAL_LABEL = 'General / Org-wide';
const VALID_FLOW_TYPES = ['income', 'outcome'];
const VALID_CATEGORIES = ['solicitation', 'donation', 'inbound', 'purchase', 'outbound'];
const EVIDENCE_URL_PREFIX = '/uploads/financialevidence/';
const LEGACY_EVIDENCE_URL_PREFIX = '/uploads/financial-evidence/';

function resolveProjectAndScope(rawScope, rawProjectName) {
  const scope = String(rawScope || 'project').toLowerCase().trim();
  const typedProject = String(rawProjectName || '').trim();

  if (scope === 'general' || !typedProject || typedProject === GENERAL_LABEL) {
    return {
      fund_scope: 'general',
      project_name: GENERAL_LABEL,
    };
  }

  return {
    fund_scope: 'project',
    project_name: typedProject,
  };
}

function normalizeRecordDate(rawDate) {
  const str = String(rawDate || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }
  return new Date().toISOString().slice(0, 10);
}

function removeEvidenceFile(evidencePath) {
  if (!evidencePath) return;
  const storedPath = String(evidencePath);
  const uploadDirectory = storedPath.startsWith(LEGACY_EVIDENCE_URL_PREFIX)
    ? LEGACY_EVIDENCE_UPLOAD_DIR
    : storedPath.startsWith(EVIDENCE_URL_PREFIX)
      ? EVIDENCE_UPLOAD_DIR
      : null;
  if (!uploadDirectory) return;

  const filename = path.basename(storedPath);
  if (!filename) return;
  const fullPath = path.join(uploadDirectory, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
}

function parseBatchItems(rawItems) {
  if (Array.isArray(rawItems)) return rawItems;
  if (typeof rawItems === 'string' && rawItems.trim()) {
    try {
      const parsed = JSON.parse(rawItems);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function validateAndCleanRow(row, sharedContext = {}) {
  const { fund_scope, project_name } = resolveProjectAndScope(
    row.fund_scope ?? sharedContext.fund_scope ?? 'project',
    row.project_name ?? sharedContext.project_name ?? ''
  );

  const cleanFlow = String(row.flow_type ?? sharedContext.flow_type ?? '')
    .toLowerCase()
    .trim();
  const cleanCategory = String(row.entry_category ?? sharedContext.entry_category ?? '')
    .toLowerCase()
    .trim();
  const cleanDesc = String(row.description || '').trim();
  const rawQty = Number(row.quantity);
  const cleanQty =
    Number.isFinite(rawQty) && rawQty > 0 ? Number(rawQty.toFixed(2)) : 1;
  const defaultUnit = cleanFlow === 'income' ? 'PHP' : 'pcs';
  const cleanUnit = String(row.unit || defaultUnit).trim() || defaultUnit;
  const cleanParty = String(row.party_name || '').trim();
  const cleanRef = String(row.reference_no ?? sharedContext.reference_no ?? '').trim();
  const cleanPayment = String(row.payment_method ?? sharedContext.payment_method ?? 'Cash').trim();
  const cleanRecorder = String(row.recorded_by ?? sharedContext.recorded_by ?? '').trim();
  const cleanNotes = String(row.notes ?? sharedContext.notes ?? '').trim();
  const cleanEvidence = String(row.evidence_path || '').trim();
  const numAmount = Number(row.amount);
  const recordDate = normalizeRecordDate(row.entry_date ?? sharedContext.entry_date);

  if (!VALID_FLOW_TYPES.includes(cleanFlow)) {
    return { error: 'Flow type must be income or outcome' };
  }
  if (!VALID_CATEGORIES.includes(cleanCategory)) {
    return {
      error: 'Category must be solicitation, donation, inbound, purchase, or outbound',
    };
  }
  if (!cleanDesc) {
    return { error: 'Each financial entry requires a description/particulars' };
  }
  if (!cleanRecorder) {
    return { error: 'Financial officer / recorded by name is required' };
  }
  if (!Number.isFinite(numAmount) || numAmount <= 0) {
    return { error: `Amount for "${cleanDesc}" must be greater than ₱0.00` };
  }

  return {
    value: {
      fund_scope,
      project_name,
      flow_type: cleanFlow,
      entry_category: cleanCategory,
      description: cleanDesc,
      quantity: cleanQty,
      unit: cleanUnit,
      party_name: cleanParty,
      reference_no: cleanRef,
      payment_method: cleanPayment || 'Cash',
      amount: Number(numAmount.toFixed(2)),
      entry_date: recordDate,
      recorded_by: cleanRecorder,
      notes: cleanNotes,
      evidence_path: cleanEvidence,
    },
  };
}

export async function getFinancialOverview(req, res) {
  try {
    const [rows] = await db.query(
      `SELECT id, project_name, flow_type, entry_category, description,
              quantity, unit, party_name, reference_no, payment_method,
              amount, entry_date, recorded_by, notes, evidence_path, created_at
       FROM financial_records
       ORDER BY entry_date DESC, id DESC`
    );

    let totalIncome = 0;
    let totalOutcome = 0;

    const records = rows.map((row) => {
      const amt = Number(row.amount) || 0;
      const flow = String(row.flow_type || '').toLowerCase().trim();
      if (flow === 'income') {
        totalIncome += amt;
      } else if (flow === 'outcome') {
        totalOutcome += amt;
      }

      const isGeneral =
        !row.project_name ||
        String(row.project_name).trim() === '' ||
        String(row.project_name).trim() === GENERAL_LABEL;

      const qtyNum = Number(row.quantity);

      return {
        ...row,
        flow_type: flow === 'income' ? 'income' : 'outcome',
        quantity: Number.isFinite(qtyNum) && qtyNum > 0 ? qtyNum : 1,
        unit: row.unit || (flow === 'income' ? 'PHP' : 'pcs'),
        amount: Number(amt.toFixed(2)),
        fund_scope: isGeneral ? 'general' : 'project',
        project_name: isGeneral ? GENERAL_LABEL : String(row.project_name).trim(),
        evidence_path: row.evidence_path || '',
      };
    });

    const overallNet = Number((totalIncome - totalOutcome).toFixed(2));

    res.json({
      records,
      summary: {
        totalFunds: overallNet,
        totalIncome: Number(totalIncome.toFixed(2)),
        totalOutcome: Number(totalOutcome.toFixed(2)),
        overallNet,
      },
    });
  } catch (err) {
    console.error('getFinancialOverview error:', err);
    res.status(500).json({
      message: err?.sqlMessage || err?.message || 'Failed to load financial records',
    });
  }
}

export async function createFinancialRecord(req, res) {
  const evidenceFilename = req.file ? createStoredFilename(req.file.originalname) : '';
  const evidencePath = evidenceFilename ? `${EVIDENCE_URL_PREFIX}${evidenceFilename}` : '';
  const { error, value } = validateAndCleanRow({
    ...req.body,
    evidence_path: evidencePath,
  });

  if (error) {
    return res.status(400).json({ message: error });
  }

  try {
    const [result] = await db.query(
      `INSERT INTO financial_records
        (event_name, project_name, flow_type, entry_category, description, quantity, unit, party_name, reference_no, payment_method, amount, entry_date, recorded_by, notes, evidence_path, evidence_data, evidence_mime_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        value.project_name,
        value.project_name,
        value.flow_type,
        value.entry_category,
        value.description,
        value.quantity,
        value.unit,
        value.party_name,
        value.reference_no,
        value.payment_method,
        value.amount,
        value.entry_date,
        value.recorded_by,
        value.notes,
        value.evidence_path,
        req.file?.buffer || null,
        req.file?.mimetype || null,
      ]
    );

    res.status(201).json({
      id: result.insertId,
      evidence_path: value.evidence_path,
      message: 'Financial entry saved',
    });
  } catch (err) {
    console.error('createFinancialRecord error:', err);
    res.status(500).json({
      message: err?.sqlMessage || err?.message || 'Failed to save financial entry',
    });
  }
}

export async function createFinancialRecordsBatch(req, res) {
  const {
    fund_scope = 'project',
    project_name = '',
    flow_type,
    entry_date,
    recorded_by,
    payment_method = 'Cash',
    reference_no = '',
  } = req.body;

  const rawItems = parseBatchItems(req.body.items);
  const filesByField = new Map();
  if (Array.isArray(req.files)) {
    for (const file of req.files) {
      const filename = createStoredFilename(file.originalname);
      filesByField.set(file.fieldname, {
        path: `${EVIDENCE_URL_PREFIX}${filename}`,
        buffer: file.buffer,
        mimeType: file.mimetype,
      });
    }
  }

  if (rawItems.length === 0) {
    return res.status(400).json({ message: 'Add at least one financial row before saving' });
  }

  const sharedContext = {
    fund_scope,
    project_name,
    flow_type,
    entry_date,
    recorded_by,
    payment_method,
    reference_no,
  };

  const cleanedRows = [];
  for (let i = 0; i < rawItems.length; i += 1) {
    const item = rawItems[i];
    const evidenceFile = filesByField.get(`evidence_${i}`);
    const rowEvidence = evidenceFile?.path || item.evidence_path || '';
    const { error, value } = validateAndCleanRow(
      { ...item, evidence_path: rowEvidence },
      sharedContext
    );
    if (error) {
      return res.status(400).json({ message: error });
    }
    cleanedRows.push({
      ...value,
      evidence_data: evidenceFile?.buffer || null,
      evidence_mime_type: evidenceFile?.mimeType || null,
    });
  }

  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();

    const insertedIds = [];
    for (const row of cleanedRows) {
      const [result] = await conn.query(
        `INSERT INTO financial_records
          (event_name, project_name, flow_type, entry_category, description, quantity, unit, party_name, reference_no, payment_method, amount, entry_date, recorded_by, notes, evidence_path, evidence_data, evidence_mime_type)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          row.project_name,
          row.project_name,
          row.flow_type,
          row.entry_category,
          row.description,
          row.quantity,
          row.unit,
          row.party_name,
          row.reference_no,
          row.payment_method,
          row.amount,
          row.entry_date,
          row.recorded_by,
          row.notes,
          row.evidence_path,
          row.evidence_data,
          row.evidence_mime_type,
        ]
      );
      insertedIds.push(result.insertId);
    }

    await conn.commit();
    res.status(201).json({
      ids: insertedIds,
      count: insertedIds.length,
      message: `${insertedIds.length} financial entry(ies) saved`,
    });
  } catch (err) {
    if (conn) {
      try {
        await conn.rollback();
      } catch (rollbackError) {
        console.error('createFinancialRecordsBatch rollback error:', rollbackError);
      }
    }
    console.error('createFinancialRecordsBatch error:', err);
    res.status(500).json({
      message: err?.sqlMessage || err?.message || 'Failed to save batch financial entries',
    });
  } finally {
    if (conn) conn.release();
  }
}

export async function updateFinancialRecord(req, res) {
  const recordId = Number(req.params.id);
  if (!Number.isInteger(recordId) || recordId <= 0) {
    return res.status(400).json({ message: 'Invalid financial record ID' });
  }

  let existingRow;
  try {
    const [existingRows] = await db.query(
      `SELECT id, evidence_path FROM financial_records WHERE id = ?`,
      [recordId]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ message: 'Financial record not found' });
    }
    existingRow = existingRows[0];
  } catch (err) {
    console.error('updateFinancialRecord lookup error:', err);
    return res.status(500).json({
      message: err?.sqlMessage || err?.message || 'Failed to find financial record',
    });
  }

  const removeExistingEvidence =
    String(req.body.remove_evidence || '').toLowerCase() === 'true';

  let nextEvidencePath = existingRow.evidence_path || '';
  if (req.file) {
    nextEvidencePath = `${EVIDENCE_URL_PREFIX}${createStoredFilename(req.file.originalname)}`;
  } else if (removeExistingEvidence) {
    nextEvidencePath = '';
  }

  const { error, value } = validateAndCleanRow({
    ...req.body,
    evidence_path: nextEvidencePath,
  });

  if (error) {
    return res.status(400).json({ message: error });
  }

  try {
    await db.query(
      `UPDATE financial_records
       SET event_name = ?,
           project_name = ?,
           flow_type = ?,
           entry_category = ?,
           description = ?,
           quantity = ?,
           unit = ?,
           party_name = ?,
           reference_no = ?,
           payment_method = ?,
           amount = ?,
           entry_date = ?,
           recorded_by = ?,
           notes = ?,
           evidence_path = ?,
           evidence_data = CASE
             WHEN ? = 1 THEN ?
             WHEN ? = 1 THEN NULL
             ELSE evidence_data
           END,
           evidence_mime_type = CASE
             WHEN ? = 1 THEN ?
             WHEN ? = 1 THEN NULL
             ELSE evidence_mime_type
           END
       WHERE id = ?`,
      [
        value.project_name,
        value.project_name,
        value.flow_type,
        value.entry_category,
        value.description,
        value.quantity,
        value.unit,
        value.party_name,
        value.reference_no,
        value.payment_method,
        value.amount,
        value.entry_date,
        value.recorded_by,
        value.notes,
        value.evidence_path,
        req.file ? 1 : 0,
        req.file?.buffer || null,
        removeExistingEvidence ? 1 : 0,
        req.file ? 1 : 0,
        req.file?.mimetype || null,
        removeExistingEvidence ? 1 : 0,
        recordId,
      ]
    );

    if (
      existingRow.evidence_path &&
      existingRow.evidence_path !== value.evidence_path
    ) {
      removeEvidenceFile(existingRow.evidence_path);
    }

    res.json({
      id: recordId,
      evidence_path: value.evidence_path,
      message: 'Financial record updated',
    });
  } catch (err) {
    console.error('updateFinancialRecord error:', err);
    res.status(500).json({
      message: err?.sqlMessage || err?.message || 'Failed to update financial record',
    });
  }
}

export async function serveFinancialEvidence(req, res) {
  const filename = String(req.params.filename || '');
  if (!filename || path.basename(filename) !== filename) {
    return res.status(400).json({ message: 'Invalid evidence filename.' });
  }

  try {
    const [[evidence]] = await db.query(
      `SELECT evidence_data, evidence_mime_type
       FROM financial_records
       WHERE evidence_path IN (?, ?)
       ORDER BY id DESC
       LIMIT 1`,
      [
        `${EVIDENCE_URL_PREFIX}${filename}`,
        `${LEGACY_EVIDENCE_URL_PREFIX}${filename}`,
      ]
    );

    if (!evidence?.evidence_data) {
      return res.status(404).json({ message: 'Financial evidence not found.' });
    }

    const extension = path.extname(filename).toLowerCase();
    const mimeType = evidence.evidence_mime_type || ({
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
    }[extension] || 'application/octet-stream');
    res.set('Content-Type', mimeType);
    res.set('X-Content-Type-Options', 'nosniff');
    return res.send(evidence.evidence_data);
  } catch (err) {
    console.error('serveFinancialEvidence error:', err);
    return res.status(500).json({ message: 'Failed to load financial evidence.' });
  }
}

export async function deleteFinancialRecord(req, res) {
  const recordId = Number(req.params.id);
  if (!Number.isInteger(recordId) || recordId <= 0) {
    return res.status(400).json({ message: 'Invalid financial record ID' });
  }

  try {
    const [existing] = await db.query(
      `SELECT evidence_path FROM financial_records WHERE id = ?`,
      [recordId]
    );

    const [result] = await db.query(
      `DELETE FROM financial_records WHERE id = ?`,
      [recordId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Financial record not found' });
    }

    if (existing[0]?.evidence_path) {
      removeEvidenceFile(existing[0].evidence_path);
    }

    res.json({ message: 'Financial record deleted', id: recordId });
  } catch (err) {
    console.error('deleteFinancialRecord error:', err);
    res.status(500).json({
      message: err?.sqlMessage || err?.message || 'Failed to delete financial record',
    });
  }
}