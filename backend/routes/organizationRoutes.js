import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import {
  listOfficers,
  createOfficer,
  updateOfficer,
  deleteOfficer,
} from '../controllers/organizationController.js';

const officerUploadDir = path.resolve('uploads/officers');
fs.mkdirSync(officerUploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, officerUploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '.jpg');
    const base = path
      .basename(file.originalname || 'officer', ext)
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .slice(0, 40);
    cb(null, `${Date.now()}-${base}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB per photo
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|jpg|png|webp)$/i.test(file.mimetype)) {
      return cb(null, true);
    }
    return cb(new Error('Only JPG, PNG, or WEBP image files are allowed for officer photos.'));
  },
});

const router = Router();

router.get('/officers', listOfficers);
router.post('/officers', upload.single('photo'), createOfficer);
router.put('/officers/:id', upload.single('photo'), updateOfficer);
router.delete('/officers/:id', deleteOfficer);

export default router;