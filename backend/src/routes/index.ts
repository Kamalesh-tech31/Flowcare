import { Router } from 'express';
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

router.use('/patients', patientRoutes);
router.use('/queue', queueRoutes);

export default router;
