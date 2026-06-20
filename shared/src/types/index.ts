// FlowCare Shared Domain Entities Typings

export interface Clinic {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface ClinicSettings {
  id: string;
  clinic_id: string;
  default_consult_duration: number; // in seconds
  warning_threshold: number; // queue position threshold for warning alerts
  created_at: string;
  updated_at: string;
}

export interface Doctor {
  id: string;
  clinic_id: string;
  name: string;
  status: 'active' | 'on_break' | 'away' | 'inactive';
  created_at: string;
  updated_at: string;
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
  clinic_id: string;
  patient_id: string;
  doctor_id: string | null;
  position: number; // 0 when not active, >= 1 when waiting
  status: 'waiting' | 'called' | 'consulting' | 'completed' | 'skipped';
  estimated_wait_time: number; // in seconds
  created_at: string;
  called_at: string | null;
  updated_at: string;
}

export interface Consultation {
  id: string;
  patient_id: string;
  doctor_id: string;
  start_time: string;
  end_time: string | null;
  duration: number | null; // in seconds
  created_at: string;
  updated_at: string;
}

export interface QueueMetrics {
  id: string;
  clinic_id: string;
  avg_wait_time: number; // in seconds
  patients_served: number;
  crowd_status: 'low' | 'moderate' | 'high';
  updated_at: string;
}

export interface DisplayState {
  id: string;
  clinic_id: string;
  current_token_number: string | null;
  current_doctor_name: string | null;
  current_room_number: string | null;
  recall_trigger: boolean;
  last_called_tokens: Array<{
    token: string;
    doctor: string;
    room: string;
  }>;
  updated_at: string;
}

export interface QueueLog {
  id: string;
  clinic_id: string;
  queue_entry_id: string | null;
  patient_id: string | null;
  action: string;
  performed_by: string;
  previous_state: any;
  new_state: any;
  created_at: string;
}
