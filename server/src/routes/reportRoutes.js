import { Router } from 'express';
import { uploadReport, analyzeReport } from '../controllers/reportController.js';
import { uploadSingleReport } from '../middleware/uploadMiddleware.js';
import { aiRateLimiter } from '../middleware/securityMiddleware.js';

const router = Router();

router.post('/upload', uploadSingleReport, uploadReport);
router.post('/analyze', aiRateLimiter, analyzeReport);

export default router;
