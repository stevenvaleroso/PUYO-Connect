import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import {
  listOfficers,
  createOfficer,
  updateOfficer,
  deleteOfficer,
  uploadOfficerPhoto,
} from '../controllers/organizationController.js';

const backendDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const OFFICER_PHOTO_UPLOAD_DIR = path.join(backendDirectory, 'uploads', 'officers');
fs.mkdirSync(OFFICER_PHOTO_UPLOAD_DIR, { recursive: true });

const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const photoUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, OFFICER_PHOTO_UPLOAD_DIR),
    filename: (_req, file, callback) => {
      const extension = path.extname(file.originalname || '').toLowerCase();
      const safeExtension = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(extension)
        ? extension
        : '.jpg';
      callback(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExtension}`);
    },
  }),
  fileFilter: (_req, file, callback) => {
    if (allowedMimeTypes.has(String(file.mimetype || '').toLowerCase())) {
      callback(null, true);
    } else {
      callback(new Error('Only JPG, PNG, WEBP, and GIF images are allowed.'));
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

function handlePhotoUpload(req, res, next) {
  photoUpload.single('photo')(req, res, (error) => {
    if (!error) return next();

    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === 'LIMIT_FILE_SIZE';
      return res.status(tooLarge ? 413 : 400).json({
        success: false,
        message: tooLarge ? 'Officer photos must be 5 MB or smaller.' : 'Choose one image to upload.',
      });
    }

    return res.status(400).json({
      success: false,
      message: error.message || 'The officer photo could not be uploaded.',
    });
  });
}

const router = Router();

router.get('/officers', listOfficers);
router.post('/officers', createOfficer);
router.put('/officers/:id', updateOfficer);
router.post('/officers/:id/photo', handlePhotoUpload, uploadOfficerPhoto);
router.delete('/officers/:id', deleteOfficer);

export default router;
