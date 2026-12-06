import fs from 'fs';
import path from 'path';
import db from '../config/db.js';
import { createStoredFilename, UPLOADS_ROOT } from '../utils/uploadPaths.js';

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
    return res.status(400).json({ message: 'Document title and issued/prepared by are required.' });
  }

  const storedFilename = createStoredFilename(req.file.originalname);

  try {
    const cleanDate =
      document_date && !Number.isNaN(new Date(document_date).getTime())
        ? new Date(document_date).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10);

    const [result] = await db.query(
      `INSERT INTO secretariat_documents
        (doc_code, title, doc_type, project_or_committee, issued_by, document_date, summary,
         file_name, stored_filename, mime_type, file_size, file_data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(doc_code || '').trim() || `SEC-${Date.now().toString().slice(-5)}`,
        String(title).trim(),
        doc_type,
        String(project_or_committee || 'General Secretariat').trim(),
        String(issued_by).trim(),
        cleanDate,
        String(summary || '').trim(),
        String(req.file.originalname || '').slice(0, 255),
        storedFilename,
        String(req.file.mimetype || '').slice(0, 120),
        Number(req.file.size) || 0,
        req.file.buffer,
      ]
    );

    res.status(201).json({
      id: result.insertId,
      message: 'Secretariat document uploaded to library',
    });
  } catch (err) {
    console.error('uploadDocument error:', err);
    res.status(500).json({
      message: err?.sqlMessage || err?.message || 'Failed to save document record',
    });
  }
}

export async function serveDocumentFile(req, res) {
  const filename = String(req.params.filename || '');
  if (!filename || path.basename(filename) !== filename) {
    return res.status(400).json({ message: 'Invalid document filename.' });
  }

  try {
    const [[file]] = await db.query(
      `SELECT file_data, mime_type
       FROM secretariat_documents
       WHERE stored_filename = ?
       ORDER BY id DESC
       LIMIT 1`,
      [filename]
    );

    if (!file?.file_data) {
      return res.status(404).json({ message: 'Document file not found.' });
    }

    res.set('Content-Type', file.mime_type || 'application/octet-stream');
    res.set('X-Content-Type-Options', 'nosniff');
    return res.send(file.file_data);
  } catch (err) {
    console.error('serveDocumentFile error:', err);
    return res.status(500).json({ message: 'Failed to load document file.' });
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
        UPLOADS_ROOT,
        'secretariat',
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