import { Router } from 'express';
import * as doctorController from '../controllers/doctor.controller';

const router = Router();

router.get('/', doctorController.getAll);
router.post('/', doctorController.create);

export default router;
