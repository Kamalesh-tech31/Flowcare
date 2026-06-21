import { Request, Response, NextFunction } from 'express';
import * as clinicService from '../services/clinic.service';

export const getAll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await clinicService.getAll();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await clinicService.create(req.body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
