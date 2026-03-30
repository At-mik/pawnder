import { Router } from 'express';
import knowledgeController from '../controllers/knowledgeController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = Router();

router.use(authMiddleware);
router.get('/', knowledgeController.getKnowledgeResources);

export default router;
