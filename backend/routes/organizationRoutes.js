import { Router } from 'express';
import {
  listOfficers,
  createOfficer,
  updateOfficer,
  deleteOfficer,
} from '../controllers/organizationController.js';

const router = Router();

router.get('/officers', listOfficers);
router.post('/officers', createOfficer);
router.put('/officers/:id', updateOfficer);
router.delete('/officers/:id', deleteOfficer);

export default router;
