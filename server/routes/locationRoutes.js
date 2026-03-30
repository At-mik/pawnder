import { Router } from 'express';
import locationController from '../controllers/locationController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = Router();

router.post('/ping', authMiddleware, locationController.pingLocation);
router.post('/update', authMiddleware, locationController.updateLocation);

export default router;
