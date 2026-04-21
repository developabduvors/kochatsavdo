import { Router } from 'express';
import { getAllPlants, getPlant, createPlant, updatePlant, deletePlant } from '../controllers/plantController';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.get('/', getAllPlants);
router.get('/:id', getPlant);
router.post('/', authenticate, requireRole('TADBIRKOR'), createPlant);
router.put('/:id', authenticate, requireRole('TADBIRKOR'), updatePlant);
router.delete('/:id', authenticate, requireRole('TADBIRKOR'), deletePlant);

export default router;
