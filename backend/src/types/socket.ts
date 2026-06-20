export interface TokenCalledPayload {
  tokenNumber: string;
  doctorName: string;
  roomNumber: string;
}

export interface QueueUpdatedPayload {
  clinicId: string;
}

export interface PatientTurnWarningPayload {
  patientId: string;
  position: number;
  message: string;
}

export interface DoctorStatusChangedPayload {
  doctorId: string;
  status: 'active' | 'on_break' | 'away' | 'inactive';
}
