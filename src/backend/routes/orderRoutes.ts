import { Router } from 'express';
import { createOrder, getMyOrders, getAllOrders, updateOrderStatus } from '../controllers/orderController';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, createOrder);
router.get('/my', authenticate, getMyOrders);
router.get('/', authenticate, requireRole('TADBIRKOR'), getAllOrders);
router.patch('/:id/status', authenticate, requireRole('TADBIRKOR'), updateOrderStatus);

export default router;
