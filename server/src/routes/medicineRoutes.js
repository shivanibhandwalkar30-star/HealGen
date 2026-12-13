import { Router } from 'express';
import {
  getMedicineById,
  getMedicines,
  postExplainMedicine,
} from '../controllers/medicineController.js';

const router = Router();

router.get('/', getMedicines);
router.post('/explain', postExplainMedicine);
router.get('/:id', getMedicineById);

export default router;
