import { Request, Response, NextFunction } from 'express';
import * as queueService from '../services/queue.service';

export const getAll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await queueService.getAll();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await queueService.create(req.body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const add = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, priority } = req.body;

    if (!name) {
      res.status(400).json({ success: false, error: 'name is required' });
      return;
    }

    const data = await queueService.addPatientToQueue(name, priority);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getCurrent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await queueService.getCurrentQueue();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const callNext = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await queueService.callNextPatient();
    if (!data) {
      res.json({ success: true, data: null, message: 'No waiting patients in the queue' });
      return;
    }
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getTracking = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token } = req.params;
    if (!token) {
      res.status(400).json({ success: false, error: 'token parameter is required' });
      return;
    }
    const data = await queueService.getPatientTracking(token);
    if (!data) {
      res.status(404).json({ success: false, error: 'Patient with this token number not found' });
      return;
    }
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const undoCall = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await queueService.undoLastCall();

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'No called patient found'
      });
    }

    res.json({
      success: true,
      data: result
    });
  } catch (err) {
    next(err);
  }
};

export const recallPatient = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { queue_entry_id, queueEntryId, id } = req.body;
    const resolvedId = queue_entry_id || queueEntryId || id;

    const result = await queueService.recallLastCall(resolvedId);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'No skipped patient found'
      });
    }

    res.json({
      success: true,
      data: result
    });
  } catch (err) {
    next(err);
  }
};

export const markMissed = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { queue_entry_id, queueEntryId, id } = req.body;
    const resolvedId = queue_entry_id || queueEntryId || id;
    if (!resolvedId) {
      return res.status(400).json({ success: false, error: 'queue_entry_id is required' });
    }

    const data = await queueService.markPatientMissed(resolvedId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};