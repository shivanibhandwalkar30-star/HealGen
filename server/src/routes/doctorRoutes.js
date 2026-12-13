import { Router } from 'express';
import { getDoctorById, getDoctors } from '../controllers/doctorController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', getDoctors);
router.get('/:id', getDoctorById);

export default router;
