import { Router } from 'express';
import {
  getInventoryOverview,
  createInventoryItem,
  updateInventoryLocation,
  deleteInventoryItem,
  createMultiItemRequest,
  reviewRequestItem,
  createMultiItemRetrieval,
  reviewRetrievalItem,
} from '../controllers/inventoryController.js';

const router = Router();

router.get('/', getInventoryOverview);
router.post('/items', createInventoryItem);
router.patch('/items/:id/location', updateInventoryLocation);
router.delete('/items/:id', deleteInventoryItem);

router.post('/requests', createMultiItemRequest);
router.patch('/request-items/:id/review', reviewRequestItem);

router.post('/retrievals', createMultiItemRetrieval);
router.patch('/retrieval-items/:id/review', reviewRetrievalItem);

export default router;