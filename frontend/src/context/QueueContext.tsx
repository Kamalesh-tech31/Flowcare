import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Clinic, Doctor, QueueEntry } from '../types';
import { api } from '../services/api';
import { socketService } from '../services/socket';
import { ActivityLog } from '../types';

interface QueueContextType {
  selectedClinicId: string | null;
  selectedDoctorId: string | null;
  selectedRoomNumber: string;
  clinics: Clinic[];
  doctors: Doctor[];
  activeQueue: QueueEntry[];
  
  // Real-time metrics
  waitingCount: number;
  emergencyCount: number;
  servedCount: number;
  currentServingToken: string | null;
  avgWaitTime: string;
  crowdStatus: 'low' | 'moderate' | 'high';
  estimatedFinishTime: string;
  estimatedDelay: string;

  isLoading: boolean;
  error: string | null;
  activityLogs: ActivityLog[];

  // Mutators
  setSelectedClinicId: (id: string | null) => void;
  setSelectedDoctorId: (id: string | null) => void;
  setSelectedRoomNumber: (room: string) => void;
  
  // Queue Operations
  fetchQueueData: () => Promise<void>;
  addPatient: (name: string, priority: 'normal' | 'senior' | 'emergency') => Promise<any>;
  callNext: () => Promise<any>;
  startConsultation: (queueEntryId: string) => Promise<any>;
  completeConsultation: (queueEntryId: string) => Promise<any>;
  
  // Placeholders
  undoLastCall: () => Promise<any>;
  recallPatient: (queueEntryId: string) => Promise<any>;
  markMissed: (queueEntryId: string) => Promise<any>;
}

const QueueContext = createContext<QueueContextType | undefined>(undefined);

export const QueueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedClinicId, setSelectedClinicIdState] = useState<string | null>(() => 
    localStorage.getItem('flowcare_clinic_id')
  );
  const [selectedDoctorId, setSelectedDoctorIdState] = useState<string | null>(() => 
    localStorage.getItem('flowcare_doctor_id')
  );
  const [selectedRoomNumber, setSelectedRoomNumberState] = useState<string>(() => 
    localStorage.getItem('flowcare_room_number') || 'Room 1'
  );

  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [activeQueue, setActiveQueue] = useState<QueueEntry[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Metrics state
  const [waitingCount, setWaitingCount] = useState(0);
  const [emergencyCount, setEmergencyCount] = useState(0);
  const [servedCount, setServedCount] = useState(0);
  const [currentServingToken, setCurrentServingToken] = useState<string | null>(null);
  const [avgWaitTime, setAvgWaitTime] = useState('0 mins');
  const [crowdStatus, setCrowdStatus] = useState<'low' | 'moderate' | 'high'>('low');
  const [estimatedFinishTime, setEstimatedFinishTime] = useState('--:--');
  const [estimatedDelay, setEstimatedDelay] = useState('0 mins');

  // Custom log appender
  const addLog = useCallback((message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    const newLog: ActivityLog = {
      id: Math.random().toString(36).substr(2, 9),
      message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      type,
    };
    setActivityLogs((prev) => [newLog, ...prev.slice(0, 49)]); // Cap at 50 logs
  }, []);

  const setSelectedClinicId = (id: string | null) => {
    setSelectedClinicIdState(id);
    if (id) {
      localStorage.setItem('flowcare_clinic_id', id);
    } else {
      localStorage.removeItem('flowcare_clinic_id');
    }
  };

  const setSelectedDoctorId = (id: string | null) => {
    setSelectedDoctorIdState(id);
    if (id) {
      localStorage.setItem('flowcare_doctor_id', id);
    } else {
      localStorage.removeItem('flowcare_doctor_id');
    }
  };

  const setSelectedRoomNumber = (room: string) => {
    setSelectedRoomNumberState(room);
    localStorage.setItem('flowcare_room_number', room);
  };

  // Load basic configurations (Clinics, Doctors)
  useEffect(() => {
    const loadConfig = async () => {
      try {
        setIsLoading(true);
        const [clinicsData, doctorsData] = await Promise.all([
          api.getClinics(),
          api.getDoctors(),
        ]);
        setClinics(clinicsData);
        setDoctors(doctorsData);
      } catch (err: any) {
        console.error('Failed to load static configs:', err);
        setError(err.message || 'Failed to connect to backend service');
      } finally {
        setIsLoading(false);
      }
    };
    loadConfig();
  }, []);

  // Fetch queue data for selected clinic
  const fetchQueueData = useCallback(async () => {
    if (!selectedClinicId) return;
    try {
      setError(null);
      const queue = await api.getCurrentQueue(selectedClinicId);
      setActiveQueue(queue);

      // Extract details and calculate metrics
      const waiting = queue.filter(q => q.status === 'waiting');
      const emergency = queue.filter(q => q.status === 'waiting' && (q as any).patients?.priority === 'emergency');
      
      setWaitingCount(waiting.length);
      setEmergencyCount(emergency.length);

      // Find serving token for currently active clinic session
      const activeCall = queue.find(q => q.status === 'called' || q.status === 'consulting');
      setCurrentServingToken(activeCall && (activeCall as any).patients?.token_number ? (activeCall as any).patients.token_number : null);

      // Set crowd status
      let crowd: 'low' | 'moderate' | 'high' = 'low';
      if (waiting.length > 10) crowd = 'high';
      else if (waiting.length > 4) crowd = 'moderate';
      setCrowdStatus(crowd);

      // Wait times (Average wait time: from settings or mock)
      // Usually calculated based on active doctors and position in queue. service.ts backend does this.
      // We will read average wait times or calculate general display estimates
      const totalWaitSeconds = waiting.reduce((acc, curr) => acc + curr.estimated_wait_time, 0);
      const avgSeconds = waiting.length > 0 ? Math.round(totalWaitSeconds / waiting.length) : 0;
      setAvgWaitTime(avgSeconds > 0 ? `${Math.round(avgSeconds / 60)} mins` : '10 mins');

      // Estimated finish time
      const nextMinutes = waiting.length * 10; // estimate 10 mins per patient
      const now = new Date();
      now.setMinutes(now.getMinutes() + nextMinutes);
      setEstimatedFinishTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

      // Estimated delay due to emergencies
      const delay = emergency.length * 15; // 15 mins delay per emergency
      setEstimatedDelay(delay > 0 ? `${delay} mins` : '0 mins');

      // Serviced count: completed patients (can query backend database for count, or extract from database records)
      // For presentation purposes, we will count completed patients in the current context or mock a baseline + increment
      // Let's set it based on local completion trackers or baseline.
    } catch (err: any) {
      console.error('Failed to fetch queue:', err);
      // Don't override primary context error unless it blocks startup
    }
  }, [selectedClinicId]);

  // Setup sockets and fetch queue details on clinic select
  useEffect(() => {
    if (!selectedClinicId) {
      setActiveQueue([]);
      return;
    }

    fetchQueueData();
    socketService.joinClinic(selectedClinicId);

    // Subscribe to socket events for real-time updates
    const unsubscribeQueue = socketService.subscribeToQueueUpdated(() => {
      console.log('[Socket] Queue update event received, refreshing data...');
      fetchQueueData();
    });

    const unsubscribeCall = socketService.subscribeToTokenCalled((payload) => {
      addLog(`Token ${payload.tokenNumber} called to ${payload.roomNumber} by Doctor ${payload.doctorName}`, 'success');
      fetchQueueData();
    });

    return () => {
      unsubscribeQueue();
      unsubscribeCall();
    };
  }, [selectedClinicId, fetchQueueData, addLog]);

  // Queue Operations wrapper
  const addPatient = async (name: string, priority: 'normal' | 'senior' | 'emergency') => {
    if (!selectedClinicId) throw new Error('No clinic selected');
    try {
      setIsLoading(true);
      const data = await api.addPatient(selectedClinicId, name, priority);
      addLog(`Checked in patient ${name} (${priority}) with Token ${data.token_number}`, 'info');
      await fetchQueueData();
      return data;
    } catch (err: any) {
      addLog(`Failed check-in: ${err.message}`, 'error');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const callNext = async () => {
    if (!selectedClinicId || !selectedDoctorId || !selectedRoomNumber) {
      throw new Error('Please select clinic, doctor, and room first');
    }
    try {
      setIsLoading(true);
      const data = await api.callNext(selectedClinicId, selectedDoctorId, selectedRoomNumber);
      if (data) {
        addLog(`Called next patient. Token: ${data.token_number} assigned to ${data.room_number}`, 'success');
      } else {
        addLog('No waiting patients in the queue', 'warning');
      }
      await fetchQueueData();
      return data;
    } catch (err: any) {
      addLog(`Call Next failed: ${err.message}`, 'error');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const startConsultation = async (queueEntryId: string) => {
    if (!selectedDoctorId) throw new Error('No doctor selected');
    try {
      setIsLoading(true);
      const data = await api.startConsultation(queueEntryId, selectedDoctorId);
      addLog(`Started consultation for queue entry`, 'info');
      await fetchQueueData();
      return data;
    } catch (err: any) {
      addLog(`Start Consultation failed: ${err.message}`, 'error');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const completeConsultation = async (queueEntryId: string) => {
    try {
      setIsLoading(true);
      const data = await api.completeConsultation(queueEntryId);
      addLog(`Completed consultation successfully. Durations: ${data.duration_seconds || 0} seconds.`, 'success');
      setServedCount(prev => prev + 1);
      await fetchQueueData();
      return data;
    } catch (err: any) {
      addLog(`Complete Consultation failed: ${err.message}`, 'error');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // Placeholders for future backend work
  const undoLastCall = async () => {
    if (!selectedClinicId) return;
    const res = await api.undoLastCall(selectedClinicId);
    addLog(`[Coming Soon] Undo Last Call action triggered`, 'warning');
    return res;
  };

  const recallPatient = async (queueEntryId: string) => {
    const res = await api.recallPatient(queueEntryId);
    addLog(`[Coming Soon] Recall Patient action triggered`, 'info');
    return res;
  };

  const markMissed = async (queueEntryId: string) => {
    const res = await api.markMissed(queueEntryId);
    addLog(`[Coming Soon] Mark Patient Missed action triggered`, 'warning');
    return res;
  };

  return (
    <QueueContext.Provider
      value={{
        selectedClinicId,
        selectedDoctorId,
        selectedRoomNumber,
        clinics,
        doctors,
        activeQueue,
        waitingCount,
        emergencyCount,
        servedCount,
        currentServingToken,
        avgWaitTime,
        crowdStatus,
        estimatedFinishTime,
        estimatedDelay,
        isLoading,
        error,
        activityLogs,
        setSelectedClinicId,
        setSelectedDoctorId,
        setSelectedRoomNumber,
        fetchQueueData,
        addPatient,
        callNext,
        startConsultation,
        completeConsultation,
        undoLastCall,
        recallPatient,
        markMissed,
      }}
    >
      {children}
    </QueueContext.Provider>
  );
};

export const useQueue = () => {
  const context = useContext(QueueContext);
  if (context === undefined) {
    throw new Error('useQueue must be used within a QueueProvider');
  }
  return context;
};
