import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { UPLOADS_ROOT } from '../utils/uploadPaths.js';

export const EVIDENCE_UPLOAD_DIR = path.join(UPLOADS_ROOT, 'financialevidence');
export const LEGACY_EVIDENCE_UPLOAD_DIR = path.join(UPLOADS_ROOT, 'financial-evidence');
fs.mkdirSync(EVIDENCE_UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

function fileFilter(_req, file, cb) {
  if (ALLOWED_MIME.has(String(file.mimetype || '').toLowerCase())) {
    cb(null, true);
  } else {
    cb(new Error('Only image files (JPG, PNG, WEBP, GIF) are allowed for evidence'));
  }
}

export const evidenceUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});