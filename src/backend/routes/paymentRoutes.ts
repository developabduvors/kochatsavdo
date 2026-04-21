import { Router } from 'express';
import { getPaymentInfo, processPayment } from '../controllers/paymentController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/info/:queueId', authenticate, getPaymentInfo);
router.post('/process', authenticate, processPayment);

export default router;
