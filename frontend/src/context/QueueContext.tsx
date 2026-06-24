import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { QueueEntry, ActivityLog } from '../types';
import { api } from '../services/api';
import { socketService } from '../services/socket';

interface QueueContextType {
  activeQueue: QueueEntry[];
  currentQueue: QueueEntry[];
  missedQueue: QueueEntry[];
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
  fetchQueueData: () => Promise<void>;
  addPatient: (name: string, priority: 'normal' | 'senior' | 'emergency') => Promise<any>;
  callNext: () => Promise<any>;
  undoLastCall: () => Promise<any>;
  recallPatient: (queueEntryId: string) => Promise<any>;
  markMissed: (queueEntryId: string) => Promise<any>;
}

const QueueContext = createContext<QueueContextType | undefined>(undefined);

export const QueueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeQueue, setActiveQueue] = useState<QueueEntry[]>([]);
  const [currentQueue, setCurrentQueue] = useState<QueueEntry[]>([]);
  const [missedQueue, setMissedQueue] = useState<QueueEntry[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [waitingCount, setWaitingCount] = useState(0);
  const [emergencyCount, setEmergencyCount] = useState(0);
  const [servedCount, setServedCount] = useState(0);
  const [currentServingToken, setCurrentServingToken] = useState<string | null>(null);
  const [avgWaitTime, setAvgWaitTime] = useState('0 mins');
  const [crowdStatus, setCrowdStatus] = useState<'low' | 'moderate' | 'high'>('low');
  const [estimatedFinishTime, setEstimatedFinishTime] = useState('--:--');
  const [estimatedDelay, setEstimatedDelay] = useState('0 mins');

  const addLog = useCallback((message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    const newLog: ActivityLog = {
      id: Math.random().toString(36).substr(2, 9),
      message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      type,
    };
    setActivityLogs((prev) => [newLog, ...prev.slice(0, 49)]);
  }, []);

  const fetchQueueData = useCallback(async () => {
    try {
      setError(null);
      const queue = await api.getCurrentQueue();

      const waiting = [...queue]
        .filter((q) => q.status === 'waiting')
        .sort((a, b) => a.position - b.position);

      const active = [...queue]
        .filter((q) => q.status === 'waiting' || q.status === 'called')
        .sort((a, b) => {
          const rank: Record<string, number> = { called: 0, waiting: 1 };
          if (rank[a.status] !== rank[b.status]) {
            return rank[a.status] - rank[b.status];
          }
          return a.position - b.position;
        });

      const missed = [...queue]
        .filter((q) => q.status === 'skipped')
        .sort((a, b) => {
          const aCalled = a.called_at ? new Date(a.called_at).getTime() : 0;
          const bCalled = b.called_at ? new Date(b.called_at).getTime() : 0;
          return bCalled - aCalled;
        });

      setCurrentQueue(queue);
      setActiveQueue(active);
      setMissedQueue(missed);

      const emergency = waiting.filter((q) => q.patients?.priority === 'emergency');
      const activeCall = queue.find((q) => q.status === 'called');

      setWaitingCount(waiting.length);
      setEmergencyCount(emergency.length);
      setServedCount(queue.filter((q) => q.status === 'completed').length);
      setCurrentServingToken(activeCall?.patients?.token_number ?? null);

      let crowd: 'low' | 'moderate' | 'high' = 'low';
      if (waiting.length > 10) crowd = 'high';
      else if (waiting.length > 4) crowd = 'moderate';
      setCrowdStatus(crowd);

      const avgSeconds = waiting.length > 0
        ? Math.round(waiting.reduce((acc, curr) => acc + (curr.estimated_wait_time ?? 0), 0) / waiting.length)
        : 0;
      setAvgWaitTime(avgSeconds > 0 ? `${Math.ceil(avgSeconds / 60)} mins` : '0 mins');

      const maxWaitSeconds = waiting.length > 0
        ? Math.max(...waiting.map((entry) => Math.max(0, entry.estimated_wait_time ?? 0)))
        : 0;
      const finishTime = new Date(Date.now() + maxWaitSeconds * 1000);
      setEstimatedFinishTime(waiting.length > 0 ? finishTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--');

      const delayMinutes = emergency.length > 0
        ? Math.ceil(avgSeconds / 60)
        : 0;
      setEstimatedDelay(delayMinutes > 0 ? `${delayMinutes} mins` : '0 mins');
    } catch (err: any) {
      console.error('Failed to fetch queue:', err);
    }
  }, []);

  useEffect(() => {
    fetchQueueData();

    const unsubscribeQueue = socketService.subscribeToQueueUpdated(() => {
      console.log('[Socket] Queue update event received, refreshing data...');
      fetchQueueData();
    });

    const unsubscribeCall = socketService.subscribeToTokenCalled((payload) => {
      addLog(`Token ${payload.tokenNumber} called`, 'success');
      fetchQueueData();
    });

    return () => {
      unsubscribeQueue();
      unsubscribeCall();
    };
  }, [fetchQueueData, addLog]);

  const addPatient = async (name: string, priority: 'normal' | 'senior' | 'emergency') => {
    try {
      setIsLoading(true);
      const data = await api.addPatient(name, priority);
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
    try {
      setIsLoading(true);
      const data = await api.callNext();
      if (data) {
        addLog(`Called next patient. Token: ${data.token_number}`, 'success');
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

  const undoLastCall = async () => {
    try {
      setIsLoading(true);
      const res = await api.undoLastCall();
      addLog(`Undo last call: ${res?.message || 'Success'}`, 'success');
      await fetchQueueData();
      return res;
    } catch (err: any) {
      addLog(`Undo Last Call failed: ${err.message || err}`, 'error');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const recallPatient = async (queueEntryId: string) => {
    try {
      setIsLoading(true);
      const res = await api.recallPatient(queueEntryId);
      addLog(`Recalled patient: ${res?.message || 'Success'}`, 'success');
      await fetchQueueData();
      return res;
    } catch (err: any) {
      addLog(`Recall Patient failed: ${err.message || err}`, 'error');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const markMissed = async (queueEntryId: string) => {
    try {
      setIsLoading(true);
      const res = await api.markMissed(queueEntryId);
      addLog(`Marked patient as missed: ${res?.message || 'Success'}`, 'success');
      await fetchQueueData();
      return res;
    } catch (err: any) {
      addLog(`Mark Missed failed: ${err.message || err}`, 'error');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <QueueContext.Provider
      value={{
        activeQueue,
        currentQueue,
        missedQueue,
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
        fetchQueueData,
        addPatient,
        callNext,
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
