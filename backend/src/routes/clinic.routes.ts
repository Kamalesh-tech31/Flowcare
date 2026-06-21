import { Router } from 'express';
import * as clinicController from '../controllers/clinic.controller';

const router = Router();

router.get('/', clinicController.getAll);
router.post('/', clinicController.create);

export default router;
