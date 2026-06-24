import { env } from '../config/env';
import { QueueEntry } from '../types';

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
  getCurrentQueue: () => apiRequest<QueueEntry[]>('/api/queue/current'),

  getPatientTracking: (token: string) =>
    apiRequest<any>(`/api/queue/track/${encodeURIComponent(token)}`),

  addPatient: (name: string, priority: 'normal' | 'senior' | 'emergency') =>
    apiRequest<any>('/api/queue/add', {
      method: 'POST',
      body: JSON.stringify({ name, priority }),
    }),

  callNext: () =>
    apiRequest<any>('/api/queue/call-next', {
      method: 'POST',
    }),

  undoLastCall: async (): Promise<any> =>
    apiRequest<any>('/api/queue/undo-call', {
      method: 'POST',
    }),

  markMissed: async (queueEntryId: string): Promise<any> =>
    apiRequest<any>('/api/queue/mark-missed', {
      method: 'POST',
      body: JSON.stringify({ queue_entry_id: queueEntryId }),
    }),

  recallPatient: async (queueEntryId: string): Promise<any> =>
    apiRequest<any>('/api/queue/recall', {
      method: 'POST',
      body: JSON.stringify({ queue_entry_id: queueEntryId }),
    }),

  getAnalytics: async (): Promise<any> => {
    console.warn('[API Placeholder] getAnalytics called for global queue. Backend integration pending.');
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
