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
    const { clinic_id, clinicId, name, priority } = req.body;
    const resolvedClinicId = clinic_id || clinicId;
    if (!resolvedClinicId) {
      res.status(400).json({ success: false, error: 'clinic_id is required' });
      return;
    }
    if (!name) {
      res.status(400).json({ success: false, error: 'name is required' });
      return;
    }
    const data = await queueService.addPatientToQueue(resolvedClinicId, name, priority);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const getCurrent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clinic_id, clinicId } = req.query;
    const resolvedClinicId = (clinic_id || clinicId) as string;
    if (!resolvedClinicId) {
      res.status(400).json({ success: false, error: 'clinic_id is required' });
      return;
    }
    const data = await queueService.getCurrentQueue(resolvedClinicId);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const callNext = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { clinic_id, clinicId, doctor_id, doctorId, room_number, roomNumber } = req.body;
    const resolvedClinicId = clinic_id || clinicId;
    const resolvedDoctorId = doctor_id || doctorId;
    const resolvedRoomNumber = room_number || roomNumber;

    if (!resolvedClinicId) {
      res.status(400).json({ success: false, error: 'clinic_id is required' });
      return;
    }
    if (!resolvedDoctorId) {
      res.status(400).json({ success: false, error: 'doctor_id is required' });
      return;
    }
    if (!resolvedRoomNumber) {
      res.status(400).json({ success: false, error: 'room_number is required' });
      return;
    }

    const data = await queueService.callNextPatient(resolvedClinicId, resolvedDoctorId, resolvedRoomNumber);
    if (!data) {
      res.json({ success: true, data: null, message: 'No waiting patients in the queue' });
      return;
    }
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const startConsultation = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { queue_entry_id, queueEntryId, doctor_id, doctorId } = req.body;
    const resolvedQueueEntryId = queue_entry_id || queueEntryId;
    const resolvedDoctorId = doctor_id || doctorId;

    if (!resolvedQueueEntryId) {
      res.status(400).json({ success: false, error: 'queue_entry_id is required' });
      return;
    }
    if (!resolvedDoctorId) {
      res.status(400).json({ success: false, error: 'doctor_id is required' });
      return;
    }

    const data = await queueService.startConsultation(resolvedQueueEntryId, resolvedDoctorId);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const completeConsultation = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { queue_entry_id, queueEntryId } = req.body;
    const resolvedQueueEntryId = queue_entry_id || queueEntryId;

    if (!resolvedQueueEntryId) {
      res.status(400).json({ success: false, error: 'queue_entry_id is required' });
      return;
    }

    const data = await queueService.completeConsultation(resolvedQueueEntryId);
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
    const { clinicId } = req.body;

    const result = await queueService.undoLastCall(clinicId);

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
    const { clinicId } = req.body;

    const result = await queueService.recallLastCall(clinicId);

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