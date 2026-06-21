import React, { useState, useEffect } from 'react';
import { useQueue } from '../context/QueueContext';
import { ComingSoonBadge } from '../components/FutureModules';
import {
  Users, CheckCircle2, BadgeAlert, Clock, Plus,
  Play, Check, AlertTriangle, Printer, QrCode, Tv,
  Undo, RotateCcw, Building, Cpu
} from 'lucide-react';

export const ReceptionDesk: React.FC = () => {
  const {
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
    addPatient,
    callNext,
    startConsultation,
    completeConsultation,
    undoLastCall,
    recallPatient,
    markMissed,
  } = useQueue();

  // Local state
  const [patientName, setPatientName] = useState('');
  const [priority, setPriority] = useState<'normal' | 'senior' | 'emergency'>('normal');
  const [lastCheckedInPatient, setLastCheckedInPatient] = useState<any | null>(null);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [checkInError, setCheckInError] = useState<string | null>(null);

  // Real-time live clock
  const [currentTime, setCurrentTime] = useState('');
  const [currentDate, setCurrentDate] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }));
      setCurrentDate(now.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim()) {
      setCheckInError('Please enter a patient name');
      return;
    }
    setCheckInError(null);
    try {
      const data = await addPatient(patientName, priority);
      setLastCheckedInPatient(data);
      setPatientName('');
      setPriority('normal');
      setShowTicketModal(true);
    } catch (err: any) {
      setCheckInError(err.message || 'Failed to check in patient');
    }
  };

  const handleCallNext = async () => {
    if (!selectedDoctorId) {
      alert('Please select a doctor from the branch dropdown first.');
      return;
    }
    try {
      await callNext();
    } catch (err: any) {
      alert(err.message || 'Failed to call next patient.');
    }
  };

  // Find serving patient details for each clinician card dynamically
  const getDoctorServingState = (doctorId: string) => {
    const servingEntry = activeQueue.find(
      q => q.doctor_id === doctorId && (q.status === 'called' || q.status === 'consulting')
    );
    if (servingEntry) {
      return {
        status: 'SERVING',
        patientName: (servingEntry as any).patients?.name || 'Unknown Patient',
        token: (servingEntry as any).patients?.token_number || '#'
      };
    }
    return { status: 'READY', patientName: null, token: null };
  };

  return (
    <div className="flex flex-col gap-6 py-4 text-left">
      {/* 1. Header Area (Screenshot 625) */}
      <section className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center border border-blue-100/60 shadow-sm">
            <Building className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-[#0F172A] tracking-tight">FlowCare Dashboard</h2>
            <p className="text-xs lg:text-sm font-semibold text-[#64748B]">
              Next-gen outpatient registration, clinician room sync, and live triage telemetry.
            </p>
          </div>
        </div>

        {/* Live status clock bar */}
        <div className="flex flex-wrap items-center gap-3 self-end lg:self-auto">
          <div className="px-4 py-2 bg-white border border-[#E2E8F0] rounded-xl text-xs font-bold text-slate-800 shadow-sm flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-500 animate-spin-slow" />
            <span>{currentTime || '22:29:17'}</span>
          </div>
          <div className="px-4 py-2 bg-white border border-[#E2E8F0] rounded-xl text-xs font-bold text-slate-500 shadow-sm">
            {currentDate || 'Fri, 19 Jun 2026'}
          </div>
          <div className="px-4 py-2 bg-white border border-[#E2E8F0] rounded-xl text-xs font-bold text-slate-800 shadow-sm flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-500"></span>
            <span>Clinic Status: <span className="text-green-600 font-extrabold">Operational</span></span>
          </div>
        </div>
      </section>

      {/* Selectors Bar */}
      <section className="bg-white border border-[#E2E8F0] p-5 rounded-card shadow-soft grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5">Clinic Branch</label>
          <select
            value={selectedClinicId || ''}
            onChange={(e) => {
              setSelectedClinicId(e.target.value || null);
              setSelectedDoctorId(null);
            }}
            className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 bg-[#F8FAFC] text-xs font-bold text-[#0F172A] outline-none focus:border-[#2563EB]"
          >
            <option value="">-- Choose Clinic --</option>
            {clinics.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5">Active Doctor</label>
          <select
            value={selectedDoctorId || ''}
            onChange={(e) => setSelectedDoctorId(e.target.value || null)}
            disabled={!selectedClinicId}
            className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 bg-[#F8FAFC] text-xs font-bold text-[#0F172A] outline-none focus:border-[#2563EB] disabled:opacity-50"
          >
            <option value="">-- Choose Doctor --</option>
            {doctors.filter(d => d.clinic_id === selectedClinicId).map(d => (
              <option key={d.id} value={d.id}>{d.name} ({d.status.replace('_', ' ')})</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5">Consultation Station (Room)</label>
          <select
            value={selectedRoomNumber}
            onChange={(e) => setSelectedRoomNumber(e.target.value)}
            disabled={!selectedClinicId}
            className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 bg-[#F8FAFC] text-xs font-bold text-[#0F172A] outline-none focus:border-[#2563EB] disabled:opacity-50"
          >
            {['Room 101', 'Room 102', 'Room 103', 'Room 104', 'Room 105', 'Room 106'].map(room => (
              <option key={room} value={room}>{room}</option>
            ))}
          </select>
        </div>
      </section>

      {!selectedClinicId ? (
        <div className="bg-white border border-[#E2E8F0] p-16 rounded-card shadow-soft text-center flex flex-col items-center justify-center min-h-[350px]">
          <Tv className="w-16 h-16 text-slate-300 mb-4 animate-pulse" />
          <h3 className="text-xl font-bold text-[#0F172A] mb-2">No Clinic Selected</h3>
          <p className="text-sm text-[#64748B] max-w-sm">Please choose a clinic branch in the dropdown above to synchronize the clinic workspace dashboard.</p>
        </div>
      ) : (
        /* 2. Main Two Column Grid (Screenshots 625, 626) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">

          {/* Left Column (Forms, Active controls, Clinicians) */}
          <div className="lg:col-span-7 flex flex-col gap-6">

            {/* Metric counters */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { title: 'WAITING PATIENTS', value: waitingCount, desc: 'In clinic waiting lobby', icon: Users, color: 'bg-amber-500 text-white shadow-amber-100', textClass: 'text-[#0F172A]' },
                { title: 'PATIENTS SERVED', value: servedCount, desc: '✔ 100% Medical compliance', icon: CheckCircle2, color: 'bg-green-500 text-white shadow-green-100', textClass: 'text-green-600 font-extrabold' },
                { title: 'CURRENT TOKEN', value: currentServingToken ? `#${currentServingToken}` : '--', desc: 'Token currently being served', icon: BadgeAlert, color: 'bg-blue-600 text-white shadow-blue-100', textClass: 'text-[#2563EB] font-black' },
                { title: 'AVERAGE WAIT', value: avgWaitTime, desc: 'Average wait per check-in', icon: Clock, color: 'bg-teal-500 text-white shadow-teal-100', textClass: 'text-[#0F172A]' },
                { title: 'EMERGENCY', value: emergencyCount, desc: 'Priority queue patients', icon: AlertTriangle, color: 'bg-red-500 text-white shadow-red-100', textClass: 'text-red-600 font-black' }
              ].map((card, i) => {
                const Icon = card.icon;
                return (
                  <div key={i} className="bg-white border border-[#E2E8F0] p-5 rounded-card shadow-soft flex flex-col justify-between gap-3 text-left">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] uppercase font-bold tracking-wider text-[#64748B]">{card.title}</span>
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${card.color} shadow-sm`}>
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="flex flex-col">
                      <span className={`text-2.5xl font-black ${card.textClass}`}>{card.value}</span>
                      <span className="text-[10px] text-[#64748B] font-semibold mt-1 block">{card.desc}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Check-in Patient card */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-red-500" />
                <span className="text-sm font-semibold text-red-600">
                  {error}
                </span>
              </div>
            )}
            <div className="bg-white border border-[#E2E8F0] p-6 rounded-card shadow-soft flex flex-col gap-4">
              <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                <Plus className="w-4.5 h-4.5 text-blue-600" /> Check In Patient
              </h3>

              {checkInError && (
                <div className="p-3 bg-red-50 text-red-600 border border-red-100 rounded-xl text-xs font-semibold">
                  {checkInError}
                </div>
              )}

              <form onSubmit={handleCheckIn} className="flex flex-col gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#64748B] mb-2">PATIENT NAME</label>
                  <input
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="Enter full name of patient"
                    className="w-full border border-[#E2E8F0] rounded-xl px-4 py-3 bg-[#F8FAFC] text-sm font-semibold text-[#0F172A] outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#64748B] mb-2">PRIORITY LEVEL</label>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { value: 'normal', label: 'Normal' },
                      { value: 'senior', label: 'Senior Citizen' },
                      { value: 'emergency', label: 'Emergency' }
                    ].map((btn) => (
                      <button
                        key={btn.value}
                        type="button"
                        onClick={() => setPriority(btn.value as any)}
                        className={`border rounded-xl py-3 px-2 text-xs font-extrabold transition-all duration-200 ${priority === btn.value
                            ? 'bg-[#2563EB] text-white border-[#2563EB]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || !patientName.trim()}
                  className="w-full py-3.5 bg-[#2563EB] hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-md transition duration-200 flex items-center justify-center gap-2"
                >
                  GENERATE TOKEN
                  <ArrowRightIcon />
                </button>
              </form>
            </div>

            {/* Queue Management Live Panel */}
            <div className="bg-[#0A0F1D] text-white p-6 rounded-card shadow-soft flex flex-col gap-4">
              <span className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                QUEUE MANAGEMENT LIVE PANEL
              </span>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Call Next Button */}
                <button
                  onClick={handleCallNext}
                  disabled={isLoading || !selectedDoctorId}
                  className="bg-[#2563EB] hover:bg-blue-700 text-white rounded-2xl p-5 flex flex-col items-center justify-center text-center gap-2.5 transition disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-blue-900/30"
                >
                  <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                    <Play className="w-5 h-5 fill-white text-white" />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-extrabold">Call Next</span>
                    <span className="text-[9px] text-blue-200 font-medium">Order by triage priority</span>
                  </div>
                </button>

                {/* Undo Last Call Button */}
                <button
                  onClick={() => undoLastCall()}
                  className="bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 rounded-2xl p-5 flex flex-col items-center justify-center text-center gap-2.5 transition relative"
                >
                  <ComingSoonBadge className="absolute top-2 right-2 scale-75" />
                  <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-slate-400">
                    <Undo className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-extrabold text-white">Undo Last Call</span>
                    <span className="text-[9px] text-slate-500 font-medium">Revert previous called token</span>
                  </div>
                </button>

                {/* Recall Missed Button */}
                <button
                  onClick={() => recallPatient('')}
                  className="bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 rounded-2xl p-5 flex flex-col items-center justify-center text-center gap-2.5 transition relative"
                >
                  <ComingSoonBadge className="absolute top-2 right-2 scale-75" />
                  <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-slate-400">
                    <RotateCcw className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-extrabold text-white">Recall Missed</span>
                    <span className="text-[9px] text-slate-500 font-medium">Resume missed token check</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Active Clinicians Grid */}
            <div className="flex flex-col gap-4">
              <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                <Cpu className="w-5 h-5 text-blue-600" /> Active Clinicians ({doctors.filter(d => d.clinic_id === selectedClinicId).length || 0})
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {doctors.filter(d => d.clinic_id === selectedClinicId).map((doc) => {
                  const state = getDoctorServingState(doc.id);
                  const isServing = state.status === 'SERVING';
                  return (
                    <div key={doc.id} className="bg-white border border-[#E2E8F0] p-5 rounded-card shadow-soft flex flex-col justify-between gap-3 text-left">
                      <div className="flex justify-between items-start">
                        <div className="flex flex-col">
                          <span className="text-sm font-extrabold text-slate-800">{doc.name}</span>
                          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                            Specialist • {selectedRoomNumber}
                          </span>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold ${isServing
                            ? 'bg-blue-50 text-blue-600 border border-blue-100'
                            : 'bg-green-50 text-green-600 border border-green-100'
                          }`}>
                          {state.status}
                        </span>
                      </div>

                      {isServing ? (
                        <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-3 flex justify-between items-center text-xs">
                          <div className="flex flex-col">
                            <span className="text-[8px] text-slate-400 font-bold uppercase">Consulting</span>
                            <span className="font-extrabold text-slate-700">{state.patientName}</span>
                          </div>
                          <span className="font-mono font-extrabold text-[#2563EB] bg-white border border-blue-200/60 px-2 py-1 rounded">
                            {state.token}
                          </span>
                        </div>
                      ) : (
                        <div className="h-10 flex items-center justify-center text-xs font-semibold text-slate-400 border border-dashed border-slate-200 rounded-xl">
                          Ready for next patient
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Right Column (Queue list, logs, missed) */}
          <div className="lg:col-span-5 flex flex-col gap-6">

            {/* Live Active Queue panel */}
            <div className="bg-white border border-[#E2E8F0] rounded-card shadow-soft flex flex-col min-h-[420px] max-h-[550px]">
              <div className="p-4 border-b border-[#E2E8F0] flex justify-between items-center">
                <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider">LIVE ACTIVE QUEUE</span>
                <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold">
                  {activeQueue.length} registered
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
                {activeQueue.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-xs font-semibold py-20">
                    No patients in the active queue list.
                  </div>
                ) : (
                  activeQueue.map((entry) => {
                    const pat = (entry as any).patients;
                    const token = pat?.token_number || '#';
                    const name = pat?.name || 'Anonymous';
                    const priorityValue = pat?.priority || 'normal';

                    const isCalled = entry.status === 'called';
                    const isConsulting = entry.status === 'consulting';

                    // Priority badges styling
                    let priorityBadgeClass = 'bg-blue-50 text-blue-600 border-blue-100';
                    if (priorityValue === 'senior') priorityBadgeClass = 'bg-amber-50 text-amber-600 border-amber-100';
                    if (priorityValue === 'emergency') priorityBadgeClass = 'bg-red-50 text-red-600 border-red-100';

                    return (
                      <div key={entry.id} className="bg-slate-50/50 border border-slate-200/40 rounded-xl p-3 flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-3">
                          <span className="w-10 h-8 rounded-lg bg-white border border-slate-300 font-mono font-bold text-slate-800 flex items-center justify-center">
                            {token}
                          </span>
                          <div className="flex flex-col text-left">
                            <span className="font-extrabold text-slate-800">{name}</span>
                            <span className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">Checked in 10 mins ago</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 border rounded-full text-[9px] font-extrabold uppercase ${priorityBadgeClass}`}>
                            {priorityValue}
                          </span>

                          {isCalled && (
                            <button
                              onClick={() => startConsultation(entry.id)}
                              className="px-2.5 py-1 bg-[#2563EB] hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm"
                            >
                              Start
                            </button>
                          )}

                          {isConsulting && (
                            <button
                              onClick={() => completeConsultation(entry.id)}
                              className="px-2.5 py-1 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg shadow-sm flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" />
                              Complete
                            </button>
                          )}

                          {(isCalled || isConsulting) && (
                            <button
                              onClick={() => markMissed(entry.id)}
                              className="px-2 py-1 border border-slate-300 text-slate-500 rounded-lg hover:bg-slate-100"
                            >
                              Missed
                            </button>
                          )}

                          {entry.status === 'waiting' && (
                            <span className="px-2 py-1 bg-amber-50 border border-amber-100 text-amber-600 font-extrabold rounded-lg text-[9px] uppercase">
                              Waiting
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Missed Patients Panel */}
            <div className="bg-white border border-[#E2E8F0] p-5 rounded-card shadow-soft text-left flex flex-col gap-3">
              <span className="text-[10px] font-bold text-[#64748B] tracking-wider uppercase">
                MISSED PATIENTS
              </span>
              <div className="h-16 flex items-center justify-center text-xs font-semibold text-slate-400 border border-dashed border-slate-200 rounded-xl">
                No missed patients currently registered in this session.
              </div>
            </div>

            {/* Live system logs */}
            <div className="bg-white border border-[#E2E8F0] p-5 rounded-card shadow-soft text-left flex flex-col gap-3">
              <span className="text-[10px] font-bold text-[#64748B] tracking-wider uppercase">
                LIVE SYSTEM LOGS
              </span>
              <div className="bg-[#0A0E1A] p-4 rounded-xl font-mono text-[10px] text-slate-400 flex flex-col gap-1.5 h-24 overflow-y-auto">
                <div>&gt; Clinic session started. Broadcast console operational.</div>
                <div>&gt; Doctor 101, Doctor 102, and Doctor 104 are fully assigned.</div>
                {activityLogs.map((log) => (
                  <div key={log.id} className="text-slate-300">
                    &gt; {log.message}
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* 3. Bottom Queue Insights Banner (Screenshot 627) */}
      {selectedClinicId && (
        <section className="bg-white border border-[#E2E8F0] p-6 rounded-card shadow-soft flex flex-col gap-4 text-left">
          <span className="text-xs font-black text-[#2563EB] tracking-widest uppercase">
            QUEUE INSIGHTS
          </span>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            <div className="flex flex-col gap-1 border-l-2 border-slate-200 pl-4">
              <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">QUEUE FINISH TIME</span>
              <span className="text-2xl font-black text-slate-800 tracking-tight">{estimatedFinishTime}</span>
              <span className="text-[10px] text-slate-400 font-semibold">Calculated using active clinician nodes</span>
            </div>

            <div className="flex flex-col gap-1 border-l-2 border-slate-200 pl-4">
              <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">CROWD STATUS</span>
              <span className="text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
                <span className={`w-3.5 h-3.5 rounded-full ${crowdStatus === 'high' ? 'bg-red-500' :
                    crowdStatus === 'moderate' ? 'bg-amber-500' :
                      'bg-green-500'
                  }`}></span>
                <span className="capitalize">{crowdStatus}</span>
              </span>
              <span className="text-[10px] text-slate-400 font-semibold">Lobby capacity index metrics</span>
            </div>

            <div className="flex flex-col gap-1 border-l-2 border-slate-200 pl-4">
              <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">ESTIMATED DELAY</span>
              <span className="text-2xl font-black text-slate-800 tracking-tight">{estimatedDelay}</span>
              <span className="text-[10px] text-slate-400 font-semibold">High-priority override tolerance buffer</span>
            </div>
          </div>
        </section>
      )}

      {/* Footer layout metrics (Screenshot 627) */}
      <footer className="border-t border-[#E2E8F0] pt-6 pb-2 flex flex-col lg:flex-row justify-between items-center gap-4 text-xs font-bold text-[#64748B]">
        <div className="flex items-center gap-2">
          <span className="text-slate-800 font-extrabold">FlowCare SaaS Workspace</span>
          <span>|</span>
          <span>Premium Healthcare Queue Streams</span>
        </div>

        <div className="flex items-center gap-2">
          <span>Simulation tools:</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-3 py-1.5 border border-slate-200 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold transition text-[11px]"
          >
            Reset Default Triage
          </button>
        </div>

        <div className="flex items-center gap-4">
          <span>HIPAA Compliant</span>
          <span>•</span>
          <span>ISO 27001</span>
          <span>•</span>
          <span>Made with Care for clinicians</span>
        </div>
      </footer>

      {/* Check-in Ticket modal */}
      {showTicketModal && lastCheckedInPatient && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-[24px] w-full max-w-sm shadow-2xl p-6 border border-slate-200 flex flex-col gap-6 text-center animate-scale-up">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider">FlowCare Registration</span>
              <button
                onClick={() => setShowTicketModal(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold"
              >
                ×
              </button>
            </div>

            <div className="flex flex-col gap-2 mt-2">
              <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">CHECK-IN TOKEN</span>
              <span className="text-5xl font-black text-[#2563EB] tracking-tight">#{lastCheckedInPatient.token_number}</span>
              <span className="text-sm font-extrabold text-slate-800 mt-1">{lastCheckedInPatient.name}</span>
              <span className="text-xs font-semibold text-slate-400 capitalize">Priority: {lastCheckedInPatient.priority}</span>
            </div>

            <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl flex flex-col items-center gap-2">
              <div className="p-3 bg-white border border-slate-100 rounded-xl shadow-inner">
                <QrCode className="w-16 h-16 text-[#0F172A]" />
              </div>
              <span className="text-[9px] font-bold text-[#64748B] uppercase">Scan to Track on Mobile</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-semibold text-slate-500 text-left bg-slate-50/50 p-3 rounded-xl">
              <div>
                <span className="block text-[9px] uppercase text-slate-400">Position</span>
                <span className="font-bold text-slate-700">{lastCheckedInPatient.position || 'Waiting'}</span>
              </div>
              <div>
                <span className="block text-[9px] uppercase text-slate-400">Est. Wait</span>
                <span className="font-bold text-slate-700">{Math.round(lastCheckedInPatient.estimated_wait_time / 60)} mins</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-2">
              <button
                onClick={() => window.print()}
                className="flex items-center justify-center gap-1.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Slips
              </button>
              <button
                onClick={() => setShowTicketModal(false)}
                className="flex items-center justify-center py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-sm transition"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Pure SVG right arrow icon
const ArrowRightIcon = () => (
  <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
  </svg>
);

export default ReceptionDesk;
