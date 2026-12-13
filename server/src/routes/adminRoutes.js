import { Router } from 'express';
import {
  approveAdminDoctor,
  createAdminDoctor,
  deleteAdminDoctor,
  getAdminDoctors,
  getAdminOverview,
  getAdminUsersAndFeedback,
  rejectAdminDoctor,
  updateAdminDoctor,
} from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/overview', getAdminOverview);
router.get('/doctors', getAdminDoctors);
router.post('/doctors', createAdminDoctor);
router.post('/doctors/:id/approve', approveAdminDoctor);
router.post('/doctors/:id/reject', rejectAdminDoctor);
router.patch('/doctors/:id', updateAdminDoctor);
router.delete('/doctors/:id', deleteAdminDoctor);
router.get('/network-activity', getAdminUsersAndFeedback);

export default router;
