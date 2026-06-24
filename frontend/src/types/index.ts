export type PageTab = 'home' | 'reception' | 'tracker' | 'tv';

export interface ActivityLog {
  id: string;
  message: string;
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

export interface MetricSummary {
  waitingCount: number;
  emergencyCount: number;
  servedCount: number;
  avgWaitTime: string;
}

export interface Patient {
  id: string;
  token_number: string;
  name: string;
  priority: 'normal' | 'senior' | 'emergency';
  created_at: string;
  updated_at: string;
}

export interface QueueEntry {
  id: string;
  patient_id: string;
  position: number;
  status: 'waiting' | 'called' | 'completed' | 'skipped';
  estimated_wait_time: number;
  created_at: string;
  called_at: string | null;
  completed_at: string | null;
  updated_at: string;
  patients?: {
    id: string;
    name: string;
    token_number: string;
    priority: 'normal' | 'senior' | 'emergency';
  };
}

export interface Consultation {
  id: string;
  patient_id: string;
  start_time: string;
  end_time: string | null;
  duration: number | null; // in seconds
  created_at: string;
  updated_at: string;
}

export interface QueueMetrics {
  id: string;
  avg_wait_time: number; // in seconds
  patients_served: number;
  crowd_status: 'low' | 'moderate' | 'high';
  updated_at: string;
}

export interface DisplayState {
  id: string;
  current_token_number: string | null;
  recall_trigger: boolean;
  last_called_tokens: Array<{
    token: string;
  }>;
  updated_at: string;
}

export interface QueueLog {
  id: string;
  queue_entry_id: string | null;
  patient_id: string | null;
  action: string;
  performed_by: string;
  previous_state: any;
  new_state: any;
  created_at: string;
}
