import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import db from '../config/db.js';

const SECRETARIAT_UPLOAD_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'uploads',
  'secretariat'
);

async function removeFailedUpload(filePath) {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('Failed to clean up uploaded document:', error);
    }
  }
}

export async function listDocuments(req, res) {
  try {
    const { type = 'All', q = '' } = req.query;
    const conditions = [];
    const params = [];

    if (type && type !== 'All') {
      conditions.push('doc_type = ?');
      params.push(type);
    }

    if (q && String(q).trim()) {
      const like = `%${String(q).trim()}%`;
      conditions.push('(title LIKE ? OR doc_code LIKE ? OR project_or_committee LIKE ? OR issued_by LIKE ?)');
      params.push(like, like, like, like);
    }

    const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await db.query(
      `SELECT id, doc_code, title, doc_type, project_or_committee, issued_by,
              document_date, summary, file_name, stored_filename, mime_type, file_size, uploaded_at
       FROM secretariat_documents
       ${whereSql}
       ORDER BY document_date DESC, id DESC`,
      params
    );

    res.json({ documents: rows });
  } catch (err) {
    console.error('listDocuments error:', err);
    res.status(500).json({ message: 'Failed to load secretariat documents' });
  }
}

export async function uploadDocument(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: 'Please attach a document file (PDF, DOCX, XLSX, or image).' });
  }

  const {
    doc_code = '',
    title = '',
    doc_type = 'Memo',
    project_or_committee = 'General Secretariat',
    issued_by = '',
    document_date = '',
    summary = '',
  } = req.body;

  if (!String(title).trim() || !String(issued_by).trim()) {
    await removeFailedUpload(req.file.path);
    return res.status(400).json({ message: 'Document title and issued/prepared by are required.' });
  }

  try {
    const cleanDate =
      document_date && !Number.isNaN(new Date(document_date).getTime())
        ? new Date(document_date).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10);

    const [result] = await db.query(
      `INSERT INTO secretariat_documents
        (doc_code, title, doc_type, project_or_committee, issued_by, document_date, summary,
         file_name, stored_filename, mime_type, file_size)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(doc_code || '').trim() || `SEC-${Date.now().toString().slice(-5)}`,
        String(title).trim(),
        doc_type,
        String(project_or_committee || 'General Secretariat').trim(),
        String(issued_by).trim(),
        cleanDate,
        String(summary || '').trim(),
        String(req.file.originalname || '').slice(0, 255),
        req.file.filename,
        String(req.file.mimetype || '').slice(0, 120),
        Number(req.file.size) || 0,
      ]
    );

    res.status(201).json({
      id: result.insertId,
      message: 'Secretariat document uploaded to library',
    });
  } catch (err) {
    console.error('uploadDocument error:', err);
    await removeFailedUpload(req.file.path);
    res.status(500).json({
      message: err?.sqlMessage || err?.message || 'Failed to save document record',
    });
  }
}

export async function deleteDocument(req, res) {
  const docId = Number(req.params.id);
  if (!Number.isInteger(docId) || docId <= 0) {
    return res.status(400).json({ message: 'Invalid document ID' });
  }

  try {
    const [[doc]] = await db.query(
      `SELECT id, stored_filename FROM secretariat_documents WHERE id = ?`,
      [docId]
    );

    if (!doc) {
      return res.status(404).json({ message: 'Document not found' });
    }

    await db.query(`DELETE FROM secretariat_documents WHERE id = ?`, [docId]);

    if (doc.stored_filename) {
      const diskPath = path.join(
        SECRETARIAT_UPLOAD_DIR,
        path.basename(doc.stored_filename)
      );
      if (fs.existsSync(diskPath)) {
        fs.unlinkSync(diskPath);
      }
    }

    res.json({ message: 'Document removed from library' });
  } catch (err) {
    console.error('deleteDocument error:', err);
    res.status(500).json({ message: 'Failed to delete document' });
  }
}