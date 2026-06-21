import { Request, Response, NextFunction } from 'express';
import * as patientService from '../services/patient.service';

export const getAll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await patientService.getAll();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await patientService.create(req.body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
