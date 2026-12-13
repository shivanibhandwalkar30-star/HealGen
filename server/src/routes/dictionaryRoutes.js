import { Router } from 'express';
import {
  getDictionaryEntries,
  postExplainDictionaryTerm,
} from '../controllers/dictionaryController.js';
import { aiRateLimiter } from '../middleware/securityMiddleware.js';

const router = Router();

router.get('/', getDictionaryEntries);
router.post('/explain', aiRateLimiter, postExplainDictionaryTerm);

export default router;
