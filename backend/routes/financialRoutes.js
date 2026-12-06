import { Router } from 'express';
import multer from 'multer';
import {
  getFinancialOverview,
  createFinancialRecord,
  createFinancialRecordsBatch,
  updateFinancialRecord,
  deleteFinancialRecord,
} from '../controllers/financialController.js';
import { evidenceUpload } from '../middleware/evidenceUpload.js';
import { requirePersistentUploadStorage } from '../utils/uploadPaths.js';

const router = Router();

function handleEvidenceUpload(multerMiddleware) {
  return (req, res, next) => {
    multerMiddleware(req, res, (error) => {
      if (!error) {
        const hasFiles =
          Boolean(req.file) ||
          (Array.isArray(req.files) && req.files.length > 0) ||
          Boolean(req.files && !Array.isArray(req.files) && Object.keys(req.files).length > 0);
        return hasFiles ? requirePersistentUploadStorage(req, res, next) : next();
      }

      if (error instanceof multer.MulterError) {
        const tooLarge = error.code === 'LIMIT_FILE_SIZE';
        return res.status(tooLarge ? 413 : 400).json({
          message: tooLarge
            ? 'Evidence images must be 5 MB or smaller.'
            : 'The evidence upload could not be processed.',
        });
      }

      return res.status(400).json({
        message: error.message || 'Only JPG, PNG, WEBP, or GIF evidence images are allowed.',
      });
    });
  };
}

router.get('/', getFinancialOverview);
router.post(
  '/records',
  handleEvidenceUpload(evidenceUpload.single('evidence')),
  createFinancialRecord
);
router.post(
  '/records/batch',
  handleEvidenceUpload(evidenceUpload.any()),
  createFinancialRecordsBatch
);
router.put(
  '/records/:id',
  handleEvidenceUpload(evidenceUpload.single('evidence')),
  updateFinancialRecord
);
router.delete('/records/:id', deleteFinancialRecord);

export default router;