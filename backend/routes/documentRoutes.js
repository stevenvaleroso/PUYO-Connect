import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import {
  listDocuments,
  uploadDocument,
  deleteDocument,
} from '../controllers/documentController.js';

const uploadDir = path.resolve('uploads/secretariat');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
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

const router = Router();

router.get('/', listDocuments);
router.post('/', upload.single('file'), uploadDocument);
router.delete('/:id', deleteDocument);

export default router;