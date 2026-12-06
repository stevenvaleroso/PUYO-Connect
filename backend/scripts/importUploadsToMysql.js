import fs from 'fs';
import path from 'path';
import db from '../config/db.js';
import { UPLOADS_ROOT } from '../utils/uploadPaths.js';

const applyChanges = process.argv.includes('--apply');
const imageMimeTypes = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

function getLegacyFilePath(kind, value) {
  const filename = path.basename(String(value || ''));
  if (!filename) return null;

  if (kind === 'financial') {
    const storedPath = String(value || '');
    if (storedPath.startsWith('/uploads/financialevidence/')) {
      return path.join(UPLOADS_ROOT, 'financialevidence', filename);
    }
    if (storedPath.startsWith('/uploads/financial-evidence/')) {
      return path.join(UPLOADS_ROOT, 'financial-evidence', filename);
    }
    return null;
  }

  return path.join(UPLOADS_ROOT, kind, filename);
}

async function importRows({ label, selectSql, table, blobColumn, mimeColumn, kind, valueColumn }) {
  const [rows] = await db.query(selectSql);
  let available = 0;
  let missing = 0;
  let imported = 0;

  for (const row of rows) {
    const filePath = getLegacyFilePath(kind, row[valueColumn]);
    if (!filePath) {
      missing += 1;
      continue;
    }

    let data;
    try {
      data = await fs.promises.readFile(filePath);
    } catch (error) {
      if (error.code === 'ENOENT') {
        missing += 1;
        continue;
      }
      throw error;
    }

    available += 1;
    if (!applyChanges) continue;

    const mimeType = imageMimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    const mimeUpdate = mimeColumn ? `, ${mimeColumn} = COALESCE(${mimeColumn}, ?)` : '';
    const params = mimeColumn ? [data, mimeType, row.id] : [data, row.id];
    const [result] = await db.query(
      `UPDATE ${table}
       SET ${blobColumn} = ?${mimeUpdate}
       WHERE id = ? AND ${blobColumn} IS NULL`,
      params
    );
    imported += result.affectedRows;
  }

  console.log(
    `${label}: ${rows.length} metadata row(s), ${available} local file(s) found, ${missing} missing${
      applyChanges ? `, ${imported} imported` : ''
    }.`
  );
}

async function main() {
  if (!applyChanges) {
    console.log('Dry run only. Re-run with --apply to import files; existing rows and files are never deleted.');
  }

  await importRows({
    label: 'Secretariat documents',
    selectSql: `SELECT id, stored_filename AS stored_value
                FROM secretariat_documents
                WHERE file_data IS NULL AND stored_filename IS NOT NULL AND TRIM(stored_filename) <> ''`,
    table: 'secretariat_documents',
    blobColumn: 'file_data',
    kind: 'secretariat',
    valueColumn: 'stored_value',
  });

  await importRows({
    label: 'Officer photos',
    selectSql: `SELECT id, photo_filename AS stored_value
                FROM organization_officers
                WHERE photo_data IS NULL AND photo_filename IS NOT NULL AND TRIM(photo_filename) <> ''`,
    table: 'organization_officers',
    blobColumn: 'photo_data',
    mimeColumn: 'photo_mime_type',
    kind: 'officers',
    valueColumn: 'stored_value',
  });

  await importRows({
    label: 'Financial evidence',
    selectSql: `SELECT id, evidence_path AS stored_value
                FROM financial_records
                WHERE evidence_data IS NULL AND evidence_path IS NOT NULL AND TRIM(evidence_path) <> ''`,
    table: 'financial_records',
    blobColumn: 'evidence_data',
    mimeColumn: 'evidence_mime_type',
    kind: 'financial',
    valueColumn: 'stored_value',
  });
}

try {
  await main();
} catch (error) {
  console.error('Upload import failed:', error);
  process.exitCode = 1;
} finally {
  await db.end();
}
