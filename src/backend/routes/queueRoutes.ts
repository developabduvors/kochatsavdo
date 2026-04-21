import { Router } from 'express';
import {
  joinQueue,
  getQueueByPlant,
  getMyQueue,
  updateQueueStatus,
  cancelMyQueue,
  getQueueStats,
  getAllQueues,
  getTadbirkorDashboard
} from '../controllers/queueController';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.post('/join', authenticate, joinQueue);
router.get('/my', authenticate, getMyQueue);
router.get('/plant/:plantId', getQueueByPlant);
router.get('/board', authenticate, requireRole('TADBIRKOR'), getTadbirkorDashboard);
router.get('/all', authenticate, requireRole('TADBIRKOR'), getAllQueues);
router.get('/stats', getQueueStats);
router.patch('/:id/status', authenticate, requireRole('TADBIRKOR'), updateQueueStatus);
router.patch('/:id/cancel', authenticate, cancelMyQueue);

export default router;
