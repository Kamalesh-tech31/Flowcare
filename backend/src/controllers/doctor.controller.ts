import { Request, Response, NextFunction } from 'express';
import * as doctorService from '../services/doctor.service';

export const getAll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await doctorService.getAll();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await doctorService.create(req.body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
