import { Router } from 'express';
import {
  getFinancialOverview,
  createFinancialRecord,
  createFinancialRecordsBatch,
  updateFinancialRecord,
  deleteFinancialRecord,
} from '../controllers/financialController.js';
import { evidenceUpload } from '../middleware/evidenceUpload.js';

const router = Router();

router.get('/', getFinancialOverview);
router.post('/records', evidenceUpload.single('evidence'), createFinancialRecord);
router.post('/records/batch', evidenceUpload.any(), createFinancialRecordsBatch);
router.put('/records/:id', evidenceUpload.single('evidence'), updateFinancialRecord);
router.delete('/records/:id', deleteFinancialRecord);

export default router;