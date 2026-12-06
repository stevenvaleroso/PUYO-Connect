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

const router = Router();

function handleEvidenceUpload(multerMiddleware) {
  return (req, res, next) => {
    multerMiddleware(req, res, (error) => {
      if (!error) {
        return next();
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