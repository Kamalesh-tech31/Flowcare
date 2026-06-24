import React, { useState, useEffect } from 'react';
import { useQueue } from '../context/QueueContext';
import {
  Users, CheckCircle2, BadgeAlert, Clock, Plus,
  Play, AlertTriangle, Printer,
  Undo, RotateCcw, Building, Copy
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

export const ReceptionDesk: React.FC = () => {
  const {
    activeQueue,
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
    addPatient,
    callNext,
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
  const [copied, setCopied] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [recalling, setRecalling] = useState(false);

  const trackingUrl = lastCheckedInPatient
    ? `${window.location.origin}/track/${lastCheckedInPatient.token_number}`
    : '';

  const handleCopyLink = () => {
    if (!trackingUrl) return;
    navigator.clipboard.writeText(trackingUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch((err) => {
      console.error('Failed to copy tracking link:', err);
    });
  };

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
    try {
      await callNext();
    } catch (err: any) {
      alert(err.message || 'Failed to call next patient.');
    }
  };

  const handleUndoLastCall = async () => {
    if (undoing) return;
    try {
      setUndoing(true);
      await undoLastCall();
    } catch (err: any) {
      alert(err.message || 'Failed to undo last call');
    } finally {
      setUndoing(false);
    }
  };

  const handleRecallMissed = async () => {
    if (recalling) return;
    const skipped = missedQueue[0];
    if (!skipped) {
      alert('No missed patients to recall');
      return;
    }
    try {
      setRecalling(true);
      await recallPatient(skipped.id);
    } catch (err: any) {
      alert(err.message || 'Failed to recall patient');
    } finally {
      setRecalling(false);
    }
  };

  if (isLoading && activeQueue.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] gap-3">
        <div className="w-8 h-8 border-4 border-[#2563EB] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-[#64748B]">Loading queue dashboard...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 py-3 text-left">
      {/* 1. Header Area */}
      <section className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center border border-blue-100/60 shadow-sm">
            <Building className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-[#0F172A] tracking-tight">Queue Dashboard</h2>
            <p className="text-[11px] lg:text-xs font-semibold text-[#64748B]">
              Next-gen token generation, priority queue registration, and live triage telemetry.
            </p>
          </div>
        </div>

        {/* Live status clock bar */}
        <div className="flex flex-wrap items-center gap-2 self-end lg:self-auto">
          <div className="px-3 py-1.5 bg-white border border-[#E2E8F0] rounded-lg text-[11px] font-bold text-slate-800 shadow-sm flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-blue-500" />
            <span>{currentTime || '22:29:17'}</span>
          </div>
          <div className="px-3 py-1.5 bg-white border border-[#E2E8F0] rounded-lg text-[11px] font-bold text-slate-500 shadow-sm">
            {currentDate || 'Fri, 19 Jun 2026'}
          </div>
          <div className="px-3 py-1.5 bg-white border border-[#E2E8F0] rounded-lg text-[11px] font-bold text-slate-800 shadow-sm flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
            <span>Status: <span className="text-green-600 font-extrabold">Active</span></span>
          </div>
        </div>
      </section>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 flex items-center gap-3">
          <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
          <span className="text-xs font-semibold text-red-600">
            {error}
          </span>
        </div>
      )}

      {/* 2. Metrics counters */}
      <section className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { title: 'WAITING PATIENTS', value: waitingCount, desc: 'In lobby waiting', icon: Users, color: 'bg-amber-500 text-white shadow-amber-100', textClass: 'text-[#0F172A]' },
          { title: 'PATIENTS SERVED', value: servedCount, desc: 'Queue completed', icon: CheckCircle2, color: 'bg-green-500 text-white shadow-green-100', textClass: 'text-green-600 font-extrabold' },
          { title: 'CURRENT TOKEN', value: currentServingToken ? `#${currentServingToken}` : '--', desc: 'Currently being called', icon: BadgeAlert, color: 'bg-blue-600 text-white shadow-blue-100', textClass: 'text-[#2563EB] font-black' },
          { title: 'AVERAGE WAIT', value: avgWaitTime, desc: 'Average wait estimate', icon: Clock, color: 'bg-teal-500 text-white shadow-teal-100', textClass: 'text-[#0F172A]' },
          { title: 'EMERGENCY', value: emergencyCount, desc: 'Priority override queue', icon: AlertTriangle, color: 'bg-red-500 text-white shadow-red-100', textClass: 'text-red-600 font-black' }
        ].map((card, i) => {
          const Icon = card.icon;
          return (
            <div key={i} className="bg-white border border-[#E2E8F0] p-4 rounded-card shadow-soft flex flex-col justify-between gap-2.5 text-left">
              <div className="flex justify-between items-center">
                <span className="text-[8px] lg:text-[9px] uppercase font-bold tracking-wider text-[#64748B]">{card.title}</span>
                <div className={`w-6.5 h-6.5 rounded-lg flex items-center justify-center ${card.color} shadow-sm`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="flex flex-col">
                <span className={`text-xl lg:text-2xl font-black ${card.textClass}`}>{card.value}</span>
                <span className="text-[9px] text-[#64748B] font-semibold mt-0.5 block">{card.desc}</span>
              </div>
            </div>
          );
        })}
      </section>

      {/* 3. Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left Column (Forms, Active controls) */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          {/* Check-in Patient card */}
          <div className="bg-white border border-[#E2E8F0] p-5 rounded-card shadow-soft flex flex-col gap-3.5">
            <h3 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
              <Plus className="w-4 h-4 text-blue-600" /> Check In Patient
            </h3>

            {checkInError && (
              <div className="p-2.5 bg-red-50 text-red-600 border border-red-100 rounded-lg text-[11px] font-semibold">
                {checkInError}
              </div>
            )}

            <form onSubmit={handleCheckIn} className="flex flex-col gap-3">
              <div>
                <label className="block text-[9px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5">PATIENT NAME</label>
                <input
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Enter full name of patient"
                  className="w-full border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-[9px] font-bold uppercase tracking-wider text-[#64748B] mb-1.5">PRIORITY LEVEL</label>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { value: 'normal', label: 'Normal' },
                    { value: 'senior', label: 'Senior Citizen' },
                    { value: 'emergency', label: 'Emergency' }
                  ].map((btn) => (
                    <button
                      key={btn.value}
                      type="button"
                      onClick={() => setPriority(btn.value as any)}
                      className={`border rounded-lg py-2 px-1 text-[11px] font-extrabold transition-all duration-200 ${priority === btn.value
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
                className="w-full py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white font-bold text-xs rounded-lg shadow-sm transition duration-200 flex items-center justify-center gap-1.5"
              >
                GENERATE TOKEN
                <ArrowRightIcon />
              </button>
            </form>
          </div>

          {/* Queue Management Live Panel */}
          <div className="bg-[#0A0F1D] text-white p-5 rounded-card shadow-soft flex flex-col gap-3">
            <span className="text-[9px] font-bold tracking-wider text-slate-500 uppercase">
              QUEUE CONTROLS
            </span>

            <div className="grid grid-cols-3 gap-3">
              {/* Call Next Button */}
              <button
                onClick={handleCallNext}
                disabled={isLoading}
                className="bg-[#2563EB] hover:bg-blue-700 text-white rounded-xl p-4 flex flex-col items-center justify-center text-center gap-2 transition disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-blue-900/20"
              >
                <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0">
                  <Play className="w-4 h-4 fill-white text-white" />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-extrabold">Call Next</span>
                  <span className="text-[8px] text-blue-200 font-medium">By priority</span>
                </div>
              </button>

              {/* Undo Last Call Button */}
              <button
                onClick={handleUndoLastCall}
                disabled={isLoading || undoing}
                className="bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 rounded-xl p-4 flex flex-col items-center justify-center text-center gap-2 transition disabled:opacity-40 disabled:cursor-not-allowed relative"
              >
                <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-slate-400 flex-shrink-0">
                  <Undo className="w-4 h-4" />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-extrabold text-white">Undo Call</span>
                  <span className="text-[8px] text-slate-500 font-medium">Revert call</span>
                </div>
              </button>

              {/* Recall Missed Button */}
              <button
                onClick={handleRecallMissed}
                disabled={isLoading || recalling || missedQueue.length === 0}
                className="bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 rounded-xl p-4 flex flex-col items-center justify-center text-center gap-2 transition disabled:opacity-40 disabled:cursor-not-allowed relative"
              >
                <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-slate-400 flex-shrink-0">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-extrabold text-white">Recall Missed</span>
                  <span className="text-[8px] text-slate-500 font-medium">Resume check</span>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column (Queue list, logs, Insights) */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          {/* Live Active Queue panel */}
          <div className="bg-white border border-[#E2E8F0] rounded-card shadow-soft flex flex-col h-[260px]">
            <div className="p-3.5 border-b border-[#E2E8F0] flex justify-between items-center bg-slate-50/50">
              <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">LIVE ACTIVE QUEUE</span>
              <span className="text-[9px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold">
                {activeQueue.length} active
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
              {activeQueue.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-xs font-semibold py-10">
                  No patients in the active queue.
                </div>
              ) : (
                activeQueue.map((entry) => {
                  const pat = (entry as any).patients;
                  const token = pat?.token_number || '#';
                  const name = pat?.name || 'Anonymous';
                  const priorityValue = pat?.priority || 'normal';

                  const priorityBadgeClass =
                    priorityValue === 'senior'
                      ? 'bg-amber-50 text-amber-600 border-amber-100'
                      : priorityValue === 'emergency'
                      ? 'bg-red-50 text-red-600 border-red-100'
                      : 'bg-blue-50 text-blue-600 border-blue-100';

                  const estimatedMinutes = entry.estimated_wait_time
                    ? Math.ceil(entry.estimated_wait_time / 60)
                    : Math.max(0, entry.position - 1) * 10;

                  return (
                    <div key={entry.id} className="bg-slate-50/50 border border-slate-200/40 rounded-lg p-3 flex flex-col gap-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-10 h-8 rounded bg-white border border-slate-300 font-mono font-bold text-slate-800 flex items-center justify-center">
                            {token}
                          </span>
                          <div className="flex flex-col text-left">
                            <span className="font-extrabold text-slate-800">{name}</span>
                            <span className="text-[9px] text-slate-500">Position {entry.position}</span>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 border rounded-full text-[8px] font-extrabold uppercase ${priorityBadgeClass}`}>
                          {priorityValue}
                        </span>
                      </div>
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2 text-[9px] text-slate-500">
                          <span>{estimatedMinutes} min est. wait</span>
                          <span className={`px-2 py-0.5 rounded-md font-extrabold uppercase ${entry.status === 'called' ? 'bg-blue-50 border border-blue-100 text-blue-600' : 'bg-amber-50 border border-amber-100 text-amber-600'}`}>
                            {entry.status === 'called' ? 'Called' : 'Waiting'}
                          </span>
                        </div>
                        {entry.status === 'called' && (
                          <button
                            onClick={() => markMissed(entry.id)}
                            disabled={isLoading}
                            className="self-start text-[9px] px-2 py-1 rounded-md border border-rose-100 bg-rose-50 text-rose-600 font-bold hover:bg-rose-100 transition"
                          >
                            Mark Missed
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Missed Patients Panel */}
          <div className="bg-white border border-[#E2E8F0] rounded-card shadow-soft flex flex-col h-[220px]">
            <div className="p-3.5 border-b border-[#E2E8F0] flex justify-between items-center bg-slate-50/50">
              <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">MISSED PATIENTS</span>
              <span className="text-[9px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold">
                {missedQueue.length} missed
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
              {missedQueue.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-xs font-semibold py-10">
                  No missed patients.
                </div>
              ) : (
                missedQueue.map((entry) => {
                  const pat = (entry as any).patients;
                  const token = pat?.token_number || '#';
                  const name = pat?.name || 'Anonymous';
                  return (
                    <div key={entry.id} className="bg-slate-50/50 border border-slate-200/40 rounded-lg p-3 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-9 h-7.5 rounded bg-white border border-slate-300 font-mono font-bold text-slate-800 flex items-center justify-center">
                          {token}
                        </span>
                        <div className="flex flex-col text-left">
                          <span className="font-extrabold text-slate-800">{name}</span>
                          <span className="text-[8px] text-slate-500">Missed call</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => recallPatient(entry.id)}
                          disabled={isLoading || recalling}
                          className="text-[8px] px-2 py-1 rounded-md border border-blue-100 bg-blue-50 text-blue-600 font-bold hover:bg-blue-100 transition"
                        >
                          Recall
                        </button>
                        <span className="px-2 py-0.5 bg-rose-50 border border-rose-100 text-rose-600 font-extrabold rounded-md uppercase text-[8px]">
                          Missed
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Bottom stack (Logs & Insights) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Live system logs */}
            <div className="bg-white border border-[#E2E8F0] p-4 rounded-card shadow-soft text-left flex flex-col gap-2 h-[150px]">
              <span className="text-[9px] font-bold text-[#64748B] tracking-wider uppercase">
                SYSTEM LOGS
              </span>
              <div className="bg-[#0A0E1A] p-3 rounded-lg font-mono text-[9px] text-slate-400 flex flex-col gap-1 h-full overflow-y-auto">
                <div>&gt; Queue broadcast console operational.</div>
                <div>&gt; Live queue stream connected.</div>
                {activityLogs.map((log) => (
                  <div key={log.id} className="text-slate-300">
                    &gt; {log.message}
                  </div>
                ))}
              </div>
            </div>

            {/* Queue Insights */}
            <div className="bg-white border border-[#E2E8F0] p-4 rounded-card shadow-soft flex flex-col gap-2.5 text-left h-[150px] justify-between">
              <span className="text-[9px] font-bold text-[#2563EB] tracking-widest uppercase">
                QUEUE INSIGHTS
              </span>

              <div className="flex flex-col gap-2 flex-1 justify-around">
                <div className="flex justify-between items-center border-b border-slate-100 pb-1.5">
                  <span className="text-[9px] font-bold text-[#64748B] uppercase">FINISH TIME</span>
                  <span className="text-xs font-black text-slate-800 tracking-tight">{estimatedFinishTime}</span>
                </div>

                <div className="flex justify-between items-center border-b border-slate-100 pb-1.5">
                  <span className="text-[9px] font-bold text-[#64748B] uppercase">CROWD STATUS</span>
                  <span className="text-xs font-black text-slate-800 tracking-tight flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${crowdStatus === 'high' ? 'bg-red-500' :
                      crowdStatus === 'moderate' ? 'bg-amber-500' :
                        'bg-green-500'
                      }`}></span>
                    <span className="capitalize">{crowdStatus}</span>
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-[9px] font-bold text-[#64748B] uppercase">EST. DELAY</span>
                  <span className="text-xs font-black text-slate-800 tracking-tight">{estimatedDelay}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer layout metrics */}
      <footer className="border-t border-[#E2E8F0] pt-4 pb-1.5 flex flex-col lg:flex-row justify-between items-center gap-3 text-[10px] font-bold text-[#64748B]">
        <div className="flex items-center gap-1.5">
          <span className="text-slate-800 font-extrabold">FlowCare Queue Manager</span>
          <span>|</span>
          <span>Active Session Streams</span>
        </div>

        <div className="flex items-center gap-3">
          <span>HIPAA Compliant</span>
          <span>•</span>
          <span>ISO 27001 Security</span>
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
                <QRCodeSVG value={trackingUrl} size={64} />
              </div>
              <span className="text-[9px] font-bold text-[#64748B] uppercase">Scan to Track on Mobile</span>
              <div className="flex items-center gap-1.5 mt-1 bg-white border border-slate-200 px-2 py-1 rounded-lg w-full max-w-[240px] justify-between">
                <span className="text-[10px] text-slate-500 truncate select-all font-mono" title={trackingUrl}>
                  {trackingUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="text-slate-400 hover:text-blue-600 transition-colors flex-shrink-0 p-0.5"
                  title="Copy tracking link"
                >
                  {copied ? (
                    <span className="text-[9px] text-green-600 font-bold">Copied!</span>
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>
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
