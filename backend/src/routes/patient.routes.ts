import { Router } from 'express';
import * as patientController from '../controllers/patient.controller';

const router = Router();

router.get('/', patientController.getAll);
router.post('/', patientController.create);

export default router;
