import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import { UPLOADS_ROOT } from '../utils/uploadPaths.js';
import {
  listDocuments,
  uploadDocument,
  deleteDocument,
} from '../controllers/documentController.js';

export const SECRETARIAT_UPLOAD_DIR = path.join(UPLOADS_ROOT, 'secretariat');
fs.mkdirSync(SECRETARIAT_UPLOAD_DIR, { recursive: true });

const upload = multer({
  storage: multer.memoryStorage(),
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