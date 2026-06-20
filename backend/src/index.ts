import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import { env } from './config/env';
import router from './routes/index';
import { errorHandler } from './middleware/error';
import { initSocket } from './sockets/index';

const app = express();
const httpServer = createServer(app);

// Initialize real-time Socket.io servers
initSocket(httpServer);

// Global Middleware
app.use(cors());
app.use(express.json());

// API Routes Mounting
app.use('/api', router);

// Global Error Handler (must be registered after all route configurations)
app.use(errorHandler);

httpServer.listen(env.PORT, () => {
  console.log(`=========================================`);
  console.log(`FlowCare Backend Server Initialized`);
  console.log(`Port: ${env.PORT}`);
  console.log(`Environment: ${env.NODE_ENV}`);
  console.log(`=========================================`);
});
