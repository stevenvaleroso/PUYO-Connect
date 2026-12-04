import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Router } from 'express';
import multer from 'multer';
import {
  listDocuments,
  uploadDocument,
  deleteDocument,
} from '../controllers/documentController.js';

const backendDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SECRETARIAT_UPLOAD_DIR = path.join(backendDirectory, 'uploads', 'secretariat');
fs.mkdirSync(SECRETARIAT_UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, SECRETARIAT_UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '');
    const base = path
      .basename(file.originalname || 'doc', ext)
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .slice(0, 50);
    cb(null, `${Date.now()}-${base}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB limit
});

function handleDocumentUpload(req, res, next) {
  upload.single('file')(req, res, (error) => {
    if (!error) return next();

    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === 'LIMIT_FILE_SIZE';
      return res.status(tooLarge ? 413 : 400).json({
        message: tooLarge
          ? 'Document files must be 20 MB or smaller.'
          : 'Choose one document file to upload.',
      });
    }

    console.error('Document upload middleware error:', error);
    return res.status(500).json({ message: 'The document file could not be uploaded.' });
  });
}

const router = Router();

router.get('/', listDocuments);
router.post('/', handleDocumentUpload, uploadDocument);
router.delete('/:id', deleteDocument);

export default router;