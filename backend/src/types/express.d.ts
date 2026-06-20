import { Request } from 'express';

declare global {
  namespace Express {
    interface Request {
      // Placeholder for custom user attributes injected via middleware (e.g., auth)
      user?: {
        id: string;
        email: string;
        role: 'admin' | 'caregiver' | 'patient' | string;
      };
    }
  }
}
export {};
