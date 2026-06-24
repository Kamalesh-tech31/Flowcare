import { supabase } from '../config/supabase';
import { emitQueueUpdated, emitTokenCalled } from '../sockets';

export const getAll = async () => {
  const { data, error } = await supabase.from('queue_entries').select('*');
  if (error) throw error;
  return data;
};

export const create = async (queueData: any) => {
  const { data, error } = await supabase.from('queue_entries').insert([queueData]).select();
  if (error) throw error;
  return data;
};

export const recalculatePositions = async (): Promise<void> => {
  const { data: waitingEntries, error: fetchError } = await supabase
    .from('queue_entries')
    .select('*, patients(*)')
    .eq('status', 'waiting');

  if (fetchError) throw fetchError;

  const weights: Record<string, number> = { emergency: 1, senior: 2, normal: 3 };
  const sortedEntries = [...(waitingEntries ?? [])].sort((a, b) => {
    const priorityA = a.patients?.priority ?? 'normal';
    const priorityB = b.patients?.priority ?? 'normal';

    if (weights[priorityA] !== weights[priorityB]) {
      return weights[priorityA] - weights[priorityB];
    }

    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });

  for (let i = 0; i < sortedEntries.length; i++) {
    const entry = sortedEntries[i];
    const newPosition = i + 1;
    if (entry.position !== newPosition) {
      const { error: updateError } = await supabase
        .from('queue_entries')
        .update({ position: newPosition })
        .eq('id', entry.id);
      if (updateError) throw updateError;
    }
  }
};

export const calculateAverageConsultationDuration = async (): Promise<number> => {
  const yesterday = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { data: consultations, error: consultError } = await supabase
    .from('consultations')
    .select('duration')
    .gte('end_time', yesterday)
    .not('duration', 'is', null);

  if (consultError) throw consultError;

  const defaultDuration = 600;
  if (!consultations || consultations.length === 0) {
    return defaultDuration;
  }

  const sum = consultations.reduce((acc, c) => acc + (c.duration ?? 0), 0);
  return Math.max(60, Math.round(sum / consultations.length));
};

export const calculateWaitTimes = async (): Promise<void> => {
  const { data: waitingEntries, error: fetchError } = await supabase
    .from('queue_entries')
    .select('*, patients(*)')
    .eq('status', 'waiting')
    .order('position', { ascending: true });

  if (fetchError) throw fetchError;
  if (!waitingEntries || waitingEntries.length === 0) return;

  const avgConsultDuration = await calculateAverageConsultationDuration();

  for (const entry of waitingEntries) {
    const patientsAhead = Math.max(0, entry.position - 1);
    const estimatedWaitTime = Math.max(0, Math.round(patientsAhead * avgConsultDuration));

    if (entry.estimated_wait_time !== estimatedWaitTime) {
      const { error: updateError } = await supabase
        .from('queue_entries')
        .update({ estimated_wait_time: estimatedWaitTime })
        .eq('id', entry.id);
      if (updateError) throw updateError;
    }
  }
};

export const addPatientToQueue = async (
  name: string,
  priority: 'normal' | 'senior' | 'emergency' = 'normal'
) => {
  const { count, error: countErr } = await supabase
    .from('queue_entries')
    .select('*', { count: 'exact', head: true });

  if (countErr) throw countErr;

  const serial = 101 + (count ?? 0);
  const priorityCode = priority === 'emergency' ? 'E' : priority === 'senior' ? 'S' : 'N';
  const tokenNumber = `${priorityCode}-${serial}`;

  const { data: patient, error: patientErr } = await supabase
    .from('patients')
    .insert([{ name, priority, token_number: tokenNumber }])
    .select()
    .single();

  if (patientErr) throw patientErr;

  const { data: entry, error: entryErr } = await supabase
    .from('queue_entries')
    .insert([
      {
        patient_id: patient.id,
        status: 'waiting',
        position: 0,
        estimated_wait_time: 0
      }
    ])
    .select()
    .single();

  if (entryErr) throw entryErr;

  await recalculatePositions();
  await calculateWaitTimes();

  const { data: updatedEntry, error: getErr } = await supabase
    .from('queue_entries')
    .select('*, patients(*)')
    .eq('id', entry.id)
    .single();

  if (getErr) throw getErr;

  emitQueueUpdated();

  return {
    patient_id: updatedEntry.patients.id,
    token_number: updatedEntry.patients.token_number,
    name: updatedEntry.patients.name,
    priority: updatedEntry.patients.priority,
    queue_entry_id: updatedEntry.id,
    position: updatedEntry.position,
    estimated_wait_time: updatedEntry.estimated_wait_time
  };
};

export const getCurrentQueue = async () => {
  const { data, error } = await supabase
    .from('queue_entries')
    .select('*, patients(*)')
    .in('status', ['waiting', 'called', 'skipped']);

  if (error) throw error;
  if (!data) return [];

  return [...data].sort((a, b) => {
    const rank: Record<string, number> = { called: 0, waiting: 1, skipped: 2 };
    if (rank[a.status] !== rank[b.status]) {
      return rank[a.status] - rank[b.status];
    }

    if (a.status === 'waiting' && b.status === 'waiting') {
      return a.position - b.position;
    }

    const aTimestamp = a.called_at ? new Date(a.called_at).getTime() : 0;
    const bTimestamp = b.called_at ? new Date(b.called_at).getTime() : 0;
    return bTimestamp - aTimestamp;
  });
};

export const callNextPatient = async () => {
  const { data: currentCalled, error: currentError } = await supabase
    .from('queue_entries')
    .select('*, patients(*)')
    .eq('status', 'called')
    .order('called_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (currentError) throw currentError;

  let completedPatient: any = null;
  if (currentCalled) {
    const completedAt = new Date().toISOString();
    const durationSeconds = currentCalled.called_at
      ? Math.max(0, Math.round((new Date(completedAt).getTime() - new Date(currentCalled.called_at).getTime()) / 1000))
      : null;

    const { error: completeError } = await supabase
      .from('queue_entries')
      .update({ status: 'completed', completed_at: completedAt })
      .eq('id', currentCalled.id);

    if (completeError) throw completeError;

    if (durationSeconds !== null) {
      const { error: consultError } = await supabase
        .from('consultations')
        .insert([{ 
          patient_id: currentCalled.patient_id,
          queue_entry_id: currentCalled.id,
          start_time: currentCalled.called_at,
          end_time: completedAt,
          duration: durationSeconds
        }]);

      if (consultError) throw consultError;
    }

    completedPatient = {
      status: 'completed',
      queue_entry_id: currentCalled.id,
      token_number: currentCalled.patients.token_number,
      completed_at: completedAt,
      duration_seconds: durationSeconds
    };
  }

  const { data: nextEntry, error: fetchError } = await supabase
    .from('queue_entries')
    .select('*, patients(*)')
    .eq('status', 'waiting')
    .order('position', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (fetchError) throw fetchError;

  if (!nextEntry) {
    if (completedPatient) {
      await recalculatePositions();
      await calculateWaitTimes();
      emitQueueUpdated();
      return completedPatient;
    }
    return null;
  }

  const calledAt = new Date().toISOString();
  const { data: updatedEntry, error: updateError } = await supabase
    .from('queue_entries')
    .update({ status: 'called', called_at: calledAt, position: 0 })
    .eq('id', nextEntry.id)
    .select('*, patients(*)')
    .single();

  if (updateError) throw updateError;

  await recalculatePositions();
  await calculateWaitTimes();

  emitTokenCalled({ tokenNumber: nextEntry.patients.token_number });
  emitQueueUpdated();

  return {
    status: 'called',
    token_number: nextEntry.patients.token_number,
    called_at: calledAt,
    queue_entry_id: updatedEntry.id,
    completed_previous: completedPatient
  };
};

export const getPatientTracking = async (tokenNumber: string) => {
  const { data: patient, error } = await supabase
    .from('patients')
    .select('*, queue_entries(*)')
    .eq('token_number', tokenNumber)
    .maybeSingle();

  if (error) throw error;
  if (!patient) return null;

  const queueEntry = patient.queue_entries && patient.queue_entries.length > 0
    ? [...patient.queue_entries].sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0]
    : null;

  const position = queueEntry?.position ?? 0;
  const patientsAhead = queueEntry && position > 0 ? position - 1 : 0;
  const estimatedWaitMinutes = queueEntry ? Math.ceil((queueEntry.estimated_wait_time ?? 0) / 60) : 0;
  const expectedTurn = new Date(Date.now() + (queueEntry?.estimated_wait_time ?? 0) * 1000).toISOString();

  let queueProgress = 20;
  if (patientsAhead > 10) queueProgress = 20;
  else if (patientsAhead > 5) queueProgress = 50;
  else if (patientsAhead > 2) queueProgress = 80;
  else queueProgress = 100;

  return {
    token: patient.token_number,
    name: patient.name,
    priority: patient.priority,
    status: queueEntry?.status ?? null,
    position,
    patientsAhead,
    estimatedWaitMinutes,
    expectedTurn,
    queueProgress
  };
};

export const undoLastCall = async () => {
  const { data: lastCalled, error } = await supabase
    .from('queue_entries')
    .select('*')
    .eq('status', 'called')
    .order('called_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!lastCalled) return null;

  const { error: updateError } = await supabase
    .from('queue_entries')
    .update({
      status: 'waiting',
      called_at: null,
      position: 0
    })
    .eq('id', lastCalled.id);

  if (updateError) throw updateError;

  await recalculatePositions();
  await calculateWaitTimes();

  emitQueueUpdated();

  return {
    status: 'undone',
    queue_entry_id: lastCalled.id
  };
};

export const recallLastCall = async (queueEntryId?: string) => {
  let query = supabase
    .from('queue_entries')
    .select('*, patients(*)')
    .eq('status', 'skipped')
    .order('called_at', { ascending: false })
    .limit(1);

  if (queueEntryId) {
    query = query.eq('id', queueEntryId);
  }

  const { data: skippedEntry, error } = await query.maybeSingle();

  if (error) throw error;
  if (!skippedEntry) return null;

  const { data: waitingEntries, error: waitingError } = await supabase
    .from('queue_entries')
    .select('id, position')
    .eq('status', 'waiting')
    .order('position', { ascending: true });

  if (waitingError) throw waitingError;

  const updates = waitingEntries?.map((entry) => ({
    id: entry.id,
    position: entry.position + 1
  })) ?? [];

  if (updates.length > 0) {
    for (const entry of updates) {
      const { error: updateError } = await supabase
        .from('queue_entries')
        .update({ position: entry.position })
        .eq('id', entry.id);
      if (updateError) throw updateError;
    }
  }

  const { data: updatedEntry, error: updateSkippedError } = await supabase
    .from('queue_entries')
    .update({
      status: 'waiting',
      called_at: null,
      position: 1
    })
    .eq('id', skippedEntry.id)
    .select('*, patients(*)')
    .single();

  if (updateSkippedError) throw updateSkippedError;

  await recalculatePositions();
  await calculateWaitTimes();

  emitQueueUpdated();

  return {
    status: 'recalled',
    token: updatedEntry.patients?.token_number,
    queue_entry_id: updatedEntry.id
  };
};

export const markPatientMissed = async (queueEntryId: string) => {
  const { data: entry, error: entryErr } = await supabase
    .from('queue_entries')
    .select('*, patients(*)')
    .eq('id', queueEntryId)
    .maybeSingle();

  if (entryErr) throw entryErr;
  if (!entry) throw new Error('Queue entry not found');

  if (entry.status !== 'called') {
    return { status: entry.status, queue_entry_id: entry.id };
  }

  const { error: updateErr } = await supabase
    .from('queue_entries')
    .update({ status: 'skipped', position: 0 })
    .eq('id', queueEntryId);

  if (updateErr) throw updateErr;

  await recalculatePositions();
  await calculateWaitTimes();

  emitQueueUpdated();

  return {
    status: 'skipped',
    queue_entry_id: entry.id,
    token_number: entry.patients?.token_number
  };
};
