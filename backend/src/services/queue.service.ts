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

export const recalculatePositions = async (clinicId: string): Promise<void> => {
  // Fetch active waiting entries
  const { data: waitingEntries, error: fetchError } = await supabase
    .from('queue_entries')
    .select('*, patients(*)')
    .eq('clinic_id', clinicId)
    .eq('status', 'waiting');

  if (fetchError) throw fetchError;

  // Sort according to priority weight and check-in time
  const weights: Record<string, number> = { emergency: 1, senior: 2, normal: 3 };
  const sortedEntries = [...(waitingEntries ?? [])].sort((a, b) => {
    const priorityA = a.patients?.priority ?? 'normal';
    const priorityB = b.patients?.priority ?? 'normal';

    if (weights[priorityA] !== weights[priorityB]) {
      return weights[priorityA] - weights[priorityB];
    }

    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });

  // Write positions back to database (1-indexed)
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

export const calculateWaitTimes = async (clinicId: string): Promise<void> => {
  // Fetch active waiting entries
  const { data: waitingEntries, error: fetchError } = await supabase
    .from('queue_entries')
    .select('*, patients(*)')
    .eq('clinic_id', clinicId)
    .eq('status', 'waiting')
    .order('position', { ascending: true });

  if (fetchError) throw fetchError;
  if (!waitingEntries || waitingEntries.length === 0) return;

  // Fetch default duration from settings
  const { data: settings } = await supabase
    .from('clinic_settings')
    .select('default_consult_duration')
    .eq('clinic_id', clinicId)
    .maybeSingle();
  const defaultDuration = settings?.default_consult_duration ?? 600;

  // Fetch active doctors count
  const { data: activeDoctorsList } = await supabase
    .from('doctors')
    .select('*')
    .eq('clinic_id', clinicId)
    .eq('status', 'active');
  const activeDoctors = activeDoctorsList?.length ?? 0;

  // Calculate AvgConsultDuration from past 24 hours
  const yesterday = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  let avgConsultDuration = defaultDuration;
  if (activeDoctorsList && activeDoctorsList.length > 0) {
    const doctorIds = activeDoctorsList.map(d => d.id);
    const { data: consultations } = await supabase
      .from('consultations')
      .select('duration')
      .in('doctor_id', doctorIds)
      .gte('end_time', yesterday)
      .not('duration', 'is', null);

    if (consultations && consultations.length > 0) {
      const sum = consultations.reduce((acc, c) => acc + (c.duration || 0), 0);
      avgConsultDuration = sum / consultations.length;
    }
  }

  // Calculate ConsultOverhead
  let consultOverhead = 0;
  if (activeDoctors > 0 && activeDoctorsList) {
    const doctorIds = activeDoctorsList.map(d => d.id);
    const { data: activeConsultations } = await supabase
      .from('consultations')
      .select('start_time')
      .is('end_time', null)
      .in('doctor_id', doctorIds);

    if (activeConsultations && activeConsultations.length > 0) {
      let overheadSum = 0;
      for (const c of activeConsultations) {
        const elapsedSeconds = Math.floor((Date.now() - new Date(c.start_time).getTime()) / 1000);
        overheadSum += Math.max(0, avgConsultDuration - elapsedSeconds);
      }
      consultOverhead = overheadSum / activeDoctors;
    }
  }

  // Calculate Lambda_E (emergency rate per second in past 24 hours)
  let lambdaE = 0;
  const { data: recentEntries } = await supabase
    .from('queue_entries')
    .select('patient_id')
    .eq('clinic_id', clinicId)
    .gte('created_at', yesterday);

  if (recentEntries && recentEntries.length > 0) {
    const patientIds = recentEntries.map(e => e.patient_id);
    const { data: recentPatients } = await supabase
      .from('patients')
      .select('id')
      .in('id', patientIds)
      .eq('priority', 'emergency');
    const emergencyCount = recentPatients?.length ?? 0;
    lambdaE = emergencyCount / (24 * 3600);
  }

  // Calculate and update each waiting entry's estimated_wait_time
  for (const entry of waitingEntries) {
    const position = entry.position;
    const priority = entry.patients?.priority ?? 'normal';

    let estimatedWaitTime = 0;
    if (activeDoctors > 0) {
      const patientsAhead = position - 1;
      const wStatic = (patientsAhead * avgConsultDuration) / activeDoctors + consultOverhead;

      let denominator = 1.0;
      if (priority !== 'emergency') {
        const factor = lambdaE * (avgConsultDuration / activeDoctors);
        if (factor >= 0.85) {
          denominator = 0.15;
        } else {
          denominator = 1.0 - factor;
        }
      }
      estimatedWaitTime = Math.max(0, Math.round(wStatic / denominator));
    } else {
      estimatedWaitTime = 0;
    }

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
  clinicId: string,
  name: string,
  priority: 'normal' | 'senior' | 'emergency' = 'normal'
) => {
  // Count existing queue entries for this clinic to get next serial number
  const { count, error: countErr } = await supabase
    .from('queue_entries')
    .select('*', { count: 'exact', head: true })
    .eq('clinic_id', clinicId);

  if (countErr) throw countErr;

  const serial = 101 + (count ?? 0);
  const priorityCode = priority === 'emergency' ? 'E' : priority === 'senior' ? 'S' : 'N';
  const tokenNumber = `${priorityCode}-${serial}`;

  // Insert patient record
  const { data: patient, error: patientErr } = await supabase
    .from('patients')
    .insert([{ name, priority, token_number: tokenNumber }])
    .select()
    .single();

  if (patientErr) throw patientErr;

  // Insert queue entry with position 0 (recalculate will set it)
  const { data: entry, error: entryErr } = await supabase
    .from('queue_entries')
    .insert([
      {
        clinic_id: clinicId,
        patient_id: patient.id,
        status: 'waiting',
        position: 0,
        estimated_wait_time: 0
      }
    ])
    .select()
    .single();

  if (entryErr) throw entryErr;

  // Recalculate positions and wait times
  await recalculatePositions(clinicId);
  await calculateWaitTimes(clinicId);

  // Retrieve the updated entry to return
  const { data: updatedEntry, error: getErr } = await supabase
    .from('queue_entries')
    .select('*, patients(*)')
    .eq('id', entry.id)
    .single();

  if (getErr) throw getErr;

  // Emit websocket update
  emitQueueUpdated(clinicId, { clinicId });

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

export const getCurrentQueue = async (clinicId: string) => {
  const { data, error } = await supabase
    .from('queue_entries')
    .select('*, patients(*)')
    .eq('clinic_id', clinicId)
    .in('status', ['waiting', 'called', 'consulting'])
    .order('position', { ascending: true });

  if (error) throw error;
  return data;
};

export const callNextPatient = async (
  clinicId: string,
  doctorId: string,
  roomNumber: string
) => {
  // Fetch next patient with status 'waiting' ordered by position ascending
  const { data: nextEntry, error: fetchError } = await supabase
    .from('queue_entries')
    .select('*, patients(*)')
    .eq('clinic_id', clinicId)
    .eq('status', 'waiting')
    .order('position', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (fetchError) throw fetchError;
  if (!nextEntry) {
    return null;
  }

  // Get doctor's name
  const { data: doctor } = await supabase
    .from('doctors')
    .select('name')
    .eq('id', doctorId)
    .single();
  const doctorName = doctor?.name ?? 'Unknown Doctor';

  // Update queue entry
  const calledAt = new Date().toISOString();
  const { data: updatedEntry, error: updateError } = await supabase
    .from('queue_entries')
    .update({
      status: 'called',
      called_at: calledAt,
      doctor_id: doctorId,
      position: 0
    })
    .eq('id', nextEntry.id)
    .select('*, patients(*)')
    .single();

  if (updateError) throw updateError;

  // Update display state
  const { data: displayState } = await supabase
    .from('display_state')
    .select('*')
    .eq('clinic_id', clinicId)
    .maybeSingle();

  let lastCalled: any[] = [];
  if (displayState && Array.isArray(displayState.last_called_tokens)) {
    lastCalled = [...displayState.last_called_tokens];
  }

  if (displayState && displayState.current_token_number) {
    lastCalled.unshift({
      token: displayState.current_token_number,
      doctor: displayState.current_doctor_name ?? '',
      room: displayState.current_room_number ?? ''
    });
    if (lastCalled.length > 5) {
      lastCalled = lastCalled.slice(0, 5);
    }
  }

  await supabase
    .from('display_state')
    .upsert(
      {
        clinic_id: clinicId,
        current_token_number: nextEntry.patients.token_number,
        current_doctor_name: doctorName,
        current_room_number: roomNumber,
        recall_trigger: !displayState?.recall_trigger,
        last_called_tokens: lastCalled,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'clinic_id' }
    );

  // Recalculate remaining queue
  await recalculatePositions(clinicId);
  await calculateWaitTimes(clinicId);

  // Emit websocket events
  emitTokenCalled(clinicId, {
    tokenNumber: nextEntry.patients.token_number,
    doctorName,
    roomNumber
  });
  emitQueueUpdated(clinicId, { clinicId });

  return {
    status: 'called',
    token_number: nextEntry.patients.token_number,
    room_number: roomNumber,
    called_at: calledAt,
    queue_entry_id: updatedEntry.id
  };
};

export const startConsultation = async (queueEntryId: string, doctorId: string) => {
  const { data: entry, error: entryErr } = await supabase
    .from('queue_entries')
    .select('*')
    .eq('id', queueEntryId)
    .single();

  if (entryErr) throw entryErr;

  // Update status to consulting
  const { error: updateError } = await supabase
    .from('queue_entries')
    .update({
      status: 'consulting',
      doctor_id: doctorId,
      position: 0
    })
    .eq('id', queueEntryId);

  if (updateError) throw updateError;

  // Create consultation record
  const startTime = new Date().toISOString();
  const { data: consultation, error: consultError } = await supabase
    .from('consultations')
    .insert([
      {
        patient_id: entry.patient_id,
        doctor_id: doctorId,
        start_time: startTime
      }
    ])
    .select()
    .single();

  if (consultError) throw consultError;

  // Emit websocket update
  emitQueueUpdated(entry.clinic_id, { clinicId: entry.clinic_id });

  return {
    consultation_id: consultation.id,
    status: 'consulting',
    start_time: consultation.start_time
  };
};

export const completeConsultation = async (queueEntryId: string) => {
  const { data: entry, error: entryErr } = await supabase
    .from('queue_entries')
    .select('*')
    .eq('id', queueEntryId)
    .single();

  if (entryErr) throw entryErr;

  // Update status to completed
  const { error: updateError } = await supabase
    .from('queue_entries')
    .update({
      status: 'completed',
      position: 0
    })
    .eq('id', queueEntryId);

  if (updateError) throw updateError;

  // Find active consultation record
  const { data: consultation, error: consultErr } = await supabase
    .from('consultations')
    .select('*')
    .eq('patient_id', entry.patient_id)
    .is('end_time', null)
    .order('start_time', { ascending: false })
    .limit(1)
    .maybeSingle();

  let durationSeconds = 0;
  let updatedConsultation = null;

  if (consultation) {
    const endTime = new Date();
    const startTime = new Date(consultation.start_time);
    durationSeconds = Math.max(0, Math.floor((endTime.getTime() - startTime.getTime()) / 1000));

    const { data: updatedConsult, error: updateConsultError } = await supabase
      .from('consultations')
      .update({
        end_time: endTime.toISOString(),
        duration: durationSeconds
      })
      .eq('id', consultation.id)
      .select()
      .single();

    if (updateConsultError) throw updateConsultError;
    updatedConsultation = updatedConsult;
  }

  // Recalculate remaining queue
  await recalculatePositions(entry.clinic_id);
  await calculateWaitTimes(entry.clinic_id);

  // Update queue_metrics
  const yesterday = new Date(Date.now() - 24 * 3600 * 1000).toISOString();

  // Fetch served queue entries called/completed in past 24 hours
  const { data: servedEntries } = await supabase
    .from('queue_entries')
    .select('created_at, called_at')
    .eq('clinic_id', entry.clinic_id)
    .in('status', ['completed', 'consulting'])
    .not('called_at', 'is', null)
    .gte('created_at', yesterday);

  const { count: completedCount } = await supabase
    .from('queue_entries')
    .select('*', { count: 'exact', head: true })
    .eq('clinic_id', entry.clinic_id)
    .eq('status', 'completed');

  let totalWaitTime = 0;
  let validCount = 0;
  if (servedEntries) {
    for (const se of servedEntries) {
      if (se.called_at) {
        const wait = Math.floor((new Date(se.called_at).getTime() - new Date(se.created_at).getTime()) / 1000);
        if (wait >= 0) {
          totalWaitTime += wait;
          validCount++;
        }
      }
    }
  }

  const avgWaitTime = validCount > 0 ? Math.round(totalWaitTime / validCount) : 0;

  const { count: waitingCount } = await supabase
    .from('queue_entries')
    .select('*', { count: 'exact', head: true })
    .eq('clinic_id', entry.clinic_id)
    .eq('status', 'waiting');

  let crowdStatus: 'low' | 'moderate' | 'high' = 'low';
  const count = waitingCount ?? 0;
  if (count > 10) {
    crowdStatus = 'high';
  } else if (count > 4) {
    crowdStatus = 'moderate';
  }

  await supabase
    .from('queue_metrics')
    .upsert(
      {
        clinic_id: entry.clinic_id,
        avg_wait_time: avgWaitTime,
        patients_served: completedCount ?? 0,
        crowd_status: crowdStatus,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'clinic_id' }
    );

  // Emit websocket update
  emitQueueUpdated(entry.clinic_id, { clinicId: entry.clinic_id });

  return {
    consultation_id: updatedConsultation?.id ?? null,
    status: 'completed',
    duration_seconds: durationSeconds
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

export const undoLastCall = async (clinicId: string) => {
  const { data: lastCalled, error } = await supabase
    .from('queue_entries')
    .select('*')
    .eq('clinic_id', clinicId)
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
      doctor_id: null
    })
    .eq('id', lastCalled.id);

  if (updateError) throw updateError;

  // Clear TV display
  await supabase
    .from('display_state')
    .update({
      current_token_number: null,
      current_doctor_name: null,
      current_room_number: null
    })
    .eq('clinic_id', clinicId);

  await recalculatePositions(clinicId);
  await calculateWaitTimes(clinicId);

  emitQueueUpdated(clinicId, { clinicId });

  return {
    status: 'undone',
    queue_entry_id: lastCalled.id
  };
};

export const recallLastCall = async (clinicId: string) => {
  const { data: lastCalled, error } = await supabase
    .from('queue_entries')
    .select('*, patients(*)')
    .eq('clinic_id', clinicId)
    .eq('status', 'called')
    .order('called_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!lastCalled) return null;

  const { data: displayState } = await supabase
    .from('display_state')
    .select('*')
    .eq('clinic_id', clinicId)
    .maybeSingle();

  emitTokenCalled(clinicId, {
    tokenNumber: lastCalled.patients.token_number,
    doctorName: displayState?.current_doctor_name ?? '',
    roomNumber: displayState?.current_room_number ?? ''
  });

  return {
    status: 'recalled',
    token: lastCalled.patients.token_number
  };
};
