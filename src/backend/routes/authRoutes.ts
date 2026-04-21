import { Router } from 'express';
import { register, login, getMe, getTadbirkorlar, getXaridorlar, getUser, updateProfile } from '../controllers/authController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, getMe);
router.put('/me', authenticate, updateProfile);
router.get('/tadbirkorlar', getTadbirkorlar);
router.get('/xaridorlar', getXaridorlar);
router.get('/user/:id', getUser);

export default router;
