import { Router } from 'express';
import * as queueController from '../controllers/queue.controller';

const router = Router();

router.get('/', queueController.getAll);
router.post('/', queueController.create);

router.post('/add', queueController.add);
router.post('/call-next', queueController.callNext);
router.post('/start-consultation', queueController.startConsultation);
router.post('/complete-consultation', queueController.completeConsultation);
router.get('/current', queueController.getCurrent);

export default router;
