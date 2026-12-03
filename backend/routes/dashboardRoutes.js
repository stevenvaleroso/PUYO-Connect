import express from 'express';
import {
  getDashboardSummary,
  getRequests,
  updateRequestStatus,
} from '../controllers/dashboardController.js';

const router = express.Router();

router.get('/dashboard/summary', getDashboardSummary);
router.get('/requests', getRequests);
router.patch('/requests/:id/status', updateRequestStatus);

export default router;