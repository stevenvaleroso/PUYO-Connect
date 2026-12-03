import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Router } from 'express';
import multer from 'multer';
import {
  listOfficers,
  createOfficer,
  updateOfficer,
  deleteOfficer,
} from '../controllers/organizationController.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const OFFICER_UPLOAD_DIR = path.resolve(__dirname, '../uploads/officers');
fs.mkdirSync(OFFICER_UPLOAD_DIR, { recursive: true });

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALLOWED_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    try {
      fs.mkdirSync(OFFICER_UPLOAD_DIR, { recursive: true });
      cb(null, OFFICER_UPLOAD_DIR);
    } catch (err) {
      cb(err);
    }
  },
  filename: (_req, file, cb) => {
    const originalExt = path.extname(file.originalname || '').toLowerCase();
    const ext = ALLOWED_EXT.has(originalExt)
      ? originalExt
      : MIME_TO_EXT[file.mimetype] || '.jpg';
    const base =
      path
        .basename(file.originalname || 'officer', path.extname(file.originalname || ''))
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40) || 'officer';
    cb(null, `${Date.now()}-${base}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ALLOWED_EXT.has(ext) || ALLOWED_MIME.has(file.mimetype)) {
      return cb(null, true);
    }
    return cb(new Error('Only JPG, PNG, or WEBP pictures are allowed.'));
  },
});

function handleUpload(req, res, next) {
  upload.single('photo')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Picture is too large. Maximum is 10 MB.' });
      }
      return res.status(400).json({ message: `Upload error: ${err.message}` });
    }
    console.error('Officer upload error:', err);
    return res.status(400).json({ message: err.message || 'Picture upload failed.' });
  });
}

const router = Router();

router.get('/officers', listOfficers);
router.post('/officers', handleUpload, createOfficer);
router.put('/officers/:id', handleUpload, updateOfficer);
router.delete('/officers/:id', deleteOfficer);

export default router;