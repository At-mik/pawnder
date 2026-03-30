import { Router } from 'express';
import lostPetController from '../controllers/lostPetController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = Router();

router.use(authMiddleware);
router.get('/', lostPetController.getLostAlerts);
router.post('/', lostPetController.createLostAlert);
router.patch('/:alertId', lostPetController.updateLostAlertStatus);

export default router;
