import { Router } from 'express';
import {
  deleteChatHistory,
  getChatHistory,
  postChatMessage,
} from '../controllers/chatController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/history', getChatHistory);
router.delete('/history', deleteChatHistory);
router.post('/', postChatMessage);

export default router;
