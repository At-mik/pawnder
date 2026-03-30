import { Router } from 'express';
import petController from '../controllers/petController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import { petPhotosUpload } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(authMiddleware);

router.post('/', petPhotosUpload, petController.createPet);
router.put('/:id', petPhotosUpload, petController.updatePet);

router.get('/my', petController.getMyPets);
router.get('/nearby', petController.getNearbyPets);
router.get('/crossed', petController.getCrossedPets);
router.get('/map', petController.getMapPets);
router.post('/interact', petController.interactWithPet);

router.get('/:id/passport', petController.getPetPassport);
router.patch('/:id/walk-mode', petController.setWalkMode);
router.get('/:id/timeline', petController.getTimeline);
router.get('/:id/health', petController.getHealthRecord);
router.put('/:id/health', petController.upsertHealthRecord);
router.post('/:id/reminders', petController.createReminder);
router.get('/:id/reminders', petController.getReminders);
router.patch('/:id/reminders/:reminderId', petController.updateReminderStatus);

router.get('/:id', petController.getPetById);
router.get('/', petController.getAllPets);

export default router;
