import { env } from '../config/env';
import { Clinic, Doctor, QueueEntry } from '../types';

const BASE_URL = env.API_URL;

// Helper to make API requests
async function apiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
  });

  const result = await response.json();

  if (!response.ok || (result && result.success === false)) {
    throw new Error(result?.error || `API error: ${response.status} ${response.statusText}`);
  }

  return result.data as T;
}

export const api = {
  // Existing backend APIs
  getClinics: () => apiRequest<Clinic[]>('/api/clinics'),
  
  getDoctors: () => apiRequest<Doctor[]>('/api/doctors'),
  
  getCurrentQueue: (clinicId: string) => 
    apiRequest<QueueEntry[]>(`/api/queue/current?clinic_id=${encodeURIComponent(clinicId)}`),
  
  getPatientTracking: (token: string) =>
    apiRequest<any>(`/api/queue/track/${encodeURIComponent(token)}`),
  
  addPatient: (clinicId: string, name: string, priority: 'normal' | 'senior' | 'emergency') =>
    apiRequest<any>('/api/queue/add', {
      method: 'POST',
      body: JSON.stringify({ clinic_id: clinicId, name, priority }),
    }),
  
  callNext: (clinicId: string, doctorId: string, roomNumber: string) =>
    apiRequest<any>('/api/queue/call-next', {
      method: 'POST',
      body: JSON.stringify({ clinic_id: clinicId, doctor_id: doctorId, room_number: roomNumber }),
    }),
  
  startConsultation: (queueEntryId: string, doctorId: string) =>
    apiRequest<any>('/api/queue/start-consultation', {
      method: 'POST',
      body: JSON.stringify({ queue_entry_id: queueEntryId, doctor_id: doctorId }),
    }),
  
  completeConsultation: (queueEntryId: string) =>
    apiRequest<any>('/api/queue/complete-consultation', {
      method: 'POST',
      body: JSON.stringify({ queue_entry_id: queueEntryId }),
    }),

  // Placeholders for future backend work (Mock integration)
  undoLastCall: async (clinicId: string): Promise<any> => {
    console.warn(`[API Placeholder] undoLastCall called for clinic ${clinicId}. Backend integration pending.`);
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ success: true, message: 'Undo successful (Mocked)' });
      }, 500);
    });
  },

  markMissed: async (queueEntryId: string): Promise<any> => {
    console.warn(`[API Placeholder] markMissed called for entry ${queueEntryId}. Backend integration pending.`);
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ success: true, message: 'Patient marked as missed (Mocked)' });
      }, 500);
    });
  },

  recallPatient: async (queueEntryId: string): Promise<any> => {
    console.warn(`[API Placeholder] recallPatient called for entry ${queueEntryId}. Backend integration pending.`);
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ success: true, message: 'Patient recalled (Mocked)' });
      }, 500);
    });
  },

  getAnalytics: async (clinicId: string): Promise<any> => {
    console.warn(`[API Placeholder] getAnalytics called for clinic ${clinicId}. Backend integration pending.`);
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          avgWaitSaved: '18 min',
          satisfaction: '98.4%',
          throughput: '+32%',
          recallSpeed: '42 sec',
          hourlyCheckins: [5, 12, 18, 15, 24, 30, 22, 14],
          priorityStats: { normal: 65, senior: 25, emergency: 10 },
        });
      }, 500);
    });
  }
};
