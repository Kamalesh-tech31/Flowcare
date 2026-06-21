import { Router } from 'express';
import clinicRoutes from './clinic.routes';
import doctorRoutes from './doctor.routes';
import patientRoutes from './patient.routes';
import queueRoutes from './queue.routes';

const router = Router();

// Basic API healthcheck endpoint
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'FlowCare Backend'
  });
});

router.use('/clinics', clinicRoutes);
router.use('/doctors', doctorRoutes);
router.use('/patients', patientRoutes);
router.use('/queue', queueRoutes);

export default router;
