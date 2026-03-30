import { Router } from 'express';
import serviceDirectoryController from '../controllers/serviceDirectoryController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = Router();

router.use(authMiddleware);
router.get('/nearby', serviceDirectoryController.getNearbyServices);
router.get('/', serviceDirectoryController.getNearbyServices);

export default router;
