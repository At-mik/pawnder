import { Router } from 'express';
import guardianController from '../controllers/guardianController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = Router();

router.use(authMiddleware);

router.get('/me', guardianController.getMyGuardianProfile);
router.put('/me', guardianController.updateMyGuardianProfile);

export default router;
