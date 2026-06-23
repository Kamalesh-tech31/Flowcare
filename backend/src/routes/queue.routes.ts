import { Router } from 'express';
import * as queueController from '../controllers/queue.controller';

const router = Router();

router.get('/', queueController.getAll);
router.post('/', queueController.create);

router.post('/add', queueController.add);
router.post('/call-next', queueController.callNext);
router.post('/undo-call', queueController.undoCall);
router.post('/recall', queueController.recallPatient);
router.post('/start-consultation', queueController.startConsultation);
router.post('/complete-consultation', queueController.completeConsultation);
router.get('/current', queueController.getCurrent);
router.get('/track/:token', queueController.getTracking);

export default router;
