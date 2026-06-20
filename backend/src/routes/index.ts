import { Router } from 'express';

const router = Router();

// Basic API healthcheck endpoint
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'FlowCare Backend'
  });
});

// Placeholders for actual business routing modules:
// router.use('/clinics', clinicRouter);
// router.use('/doctors', doctorRouter);
// router.use('/queue', queueRouter);
// router.use('/analytics', analyticsRouter);

export default router;
