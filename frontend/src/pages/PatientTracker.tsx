import React, { useState, useEffect } from 'react';
import { 
  Users, Clock, CheckCircle2, AlertCircle, Check, MapPin, Coffee
} from 'lucide-react';
import { useParams } from 'react-router-dom';
import { api } from '../services/api';
import { socketService } from '../services/socket';

// ==========================================
// REUSABLE SUB-COMPONENTS
// ==========================================

// 1. Patient Information Card
interface PatientCardProps {
  token: string;
  name: string;
  priority: string;
}

export const PatientCard: React.FC<PatientCardProps> = ({ token, name, priority }) => {
  const isEmergency = priority.toLowerCase().includes('emergency');
  return (
    <div className="bg-white border border-[#E2E8F0] p-6 rounded-card shadow-soft flex flex-col justify-between h-full text-left">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">Patient Details</span>
          <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide border ${
            isEmergency 
              ? 'bg-red-50 text-red-600 border-red-100' 
              : 'bg-blue-50 text-blue-600 border-blue-100'
          }`}>
            {priority} Priority
          </span>
        </div>
        
        <div className="flex flex-col gap-1.5">
          <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">Token Number</span>
          <h3 className="text-3xl font-black text-[#2563EB] tracking-wider font-mono bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-100 inline-block self-start">
            {token}
          </h3>
        </div>

        <div className="flex flex-col gap-1 border-t border-slate-100 pt-4">
          <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">Patient Name</span>
          <span className="text-lg font-extrabold text-slate-800">{name}</span>
        </div>
      </div>
    </div>
  );
};

// 2. Queue Metrics Component
interface QueueMetricsProps {
  patientsAhead: number;
  estimatedWait: number;
  expectedTurn: string;
}

export const QueueMetrics: React.FC<QueueMetricsProps> = ({ patientsAhead, estimatedWait, expectedTurn }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
      {/* Patients Ahead */}
      <div className="bg-white border border-[#E2E8F0] p-5 rounded-card shadow-soft flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">Patients Ahead</span>
          <span className="text-3xl font-black text-slate-800">{patientsAhead}</span>
        </div>
        <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center border border-blue-100 flex-shrink-0">
          <Users className="w-6 h-6" />
        </div>
      </div>

      {/* Estimated Wait */}
      <div className="bg-white border border-[#E2E8F0] p-5 rounded-card shadow-soft flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">Estimated Wait</span>
          <span className="text-3xl font-black text-[#2563EB] font-mono">{estimatedWait} <span className="text-sm font-extrabold">mins</span></span>
        </div>
        <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center border border-blue-100 flex-shrink-0">
          <Clock className="w-6 h-6" />
        </div>
      </div>

      {/* Expected Turn */}
      <div className="bg-white border border-[#E2E8F0] p-5 rounded-card shadow-soft flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">Expected Turn</span>
          <span className="text-3xl font-black text-slate-800 font-mono">{expectedTurn}</span>
        </div>
        <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 flex-shrink-0">
          <CheckCircle2 className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
};

// 3. Dynamic Status Banner Component
interface StatusBannerProps {
  patientsAhead: number;
}

export const StatusBanner: React.FC<StatusBannerProps> = ({ patientsAhead }) => {
  const getBannerConfig = (ahead: number) => {
    if (ahead > 10) {
      return {
        title: "Relax",
        description: "You may leave the area and return later.",
        themeColor: "bg-blue-50/70 text-blue-900 border-blue-200/60",
        dotColor: "bg-blue-500",
        icon: <Coffee className="w-5 h-5 text-blue-600" />
      };
    }
    if (ahead > 5) {
      return {
        title: "Relax",
        description: "Feel free to wait in cafeteria or nearby area.",
        themeColor: "bg-emerald-50/70 text-emerald-900 border-emerald-200/60",
        dotColor: "bg-emerald-500",
        icon: <Coffee className="w-5 h-5 text-emerald-600" />
      };
    }
    if (ahead > 2) {
      return {
        title: "Stay Nearby",
        description: "Please remain nearby so you are ready when called.",
        themeColor: "bg-amber-50/70 text-amber-900 border-amber-200/60",
        dotColor: "bg-amber-500",
        icon: <MapPin className="w-5 h-5 text-amber-600" />
      };
    }
    return {
      title: "Your Turn Soon",
      description: "Please stay nearby and be ready for your token.",
      themeColor: "bg-rose-50/70 text-rose-900 border-rose-200/60",
      dotColor: "bg-rose-500",
      icon: <AlertCircle className="w-5 h-5 text-rose-600" />
    };
  };

  const config = getBannerConfig(patientsAhead);

  return (
    <div className={`border rounded-card p-5 flex items-center gap-4 ${config.themeColor} shadow-soft text-left transition-all duration-300`}>
      <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm flex-shrink-0">
        {config.icon}
      </div>
      <div className="flex-1 flex flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${config.dotColor} animate-pulse`}></span>
          <span className="text-sm font-black uppercase tracking-wide">{config.title}</span>
        </div>
        <p className="text-xs font-semibold">{config.description}</p>
      </div>
    </div>
  );
};

// 4. Queue Timeline Component
interface QueueTimelineProps {
  status?: string;
}

export const QueueTimeline: React.FC<QueueTimelineProps> = ({ status = 'waiting' }) => {
  const getStepStatus = (stepLabel: string, currentStatus: string) => {
    switch (currentStatus) {
      case 'waiting':
        if (stepLabel === 'Checked In') return 'completed';
        if (stepLabel === 'Waiting') return 'active';
        return 'upcoming';
      case 'called':
        if (stepLabel === 'Checked In' || stepLabel === 'Waiting') return 'completed';
        if (stepLabel === 'Called') return 'active';
        return 'upcoming';
      case 'completed':
        return 'completed';
      default:
        if (stepLabel === 'Checked In') return 'completed';
        return 'upcoming';
    }
  };

  const steps = [
    { label: "Checked In", status: getStepStatus("Checked In", status) },
    { label: "Waiting", status: getStepStatus("Waiting", status) },
    { label: "Called", status: getStepStatus("Called", status) },
    { label: "Completed", status: getStepStatus("Completed", status) }
  ];

  return (
    <div className="bg-white border border-[#E2E8F0] p-6 rounded-card shadow-soft text-left flex flex-col gap-4">
      <div>
        <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">Queue Journey Timeline</span>
        <h4 className="text-sm font-extrabold text-slate-800">Your Appointment Progress</h4>
      </div>

      <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-6 md:gap-4 pt-4">
        {/* Background connector line for desktop */}
        <div className="absolute top-1/2 left-0 w-full h-[3px] bg-slate-100 -translate-y-1/2 hidden md:block z-0"></div>
        
        {steps.map((step, index) => {
          const isCompleted = step.status === 'completed';
          const isActive = step.status === 'active';
          
          return (
            <div key={index} className="flex md:flex-col items-center gap-3 md:gap-2 flex-1 w-full md:text-center z-10">
              {/* Step indicator circle */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center border font-bold text-xs transition-all duration-300 ${
                isCompleted 
                  ? 'bg-emerald-500 border-emerald-500 text-white shadow-md shadow-emerald-100'
                  : isActive
                    ? 'bg-[#2563EB] border-[#2563EB] text-white shadow-md shadow-blue-100 animate-pulse'
                    : 'bg-white border-slate-200 text-slate-400'
              }`}>
                {isCompleted ? (
                  <Check className="w-4 h-4" />
                ) : isActive ? (
                  <span className="w-2.5 h-2.5 rounded-full bg-white"></span>
                ) : (
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-200"></span>
                )}
              </div>

              {/* Step Label */}
              <div className="flex flex-col md:items-center">
                <span className={`text-xs font-bold ${
                  isCompleted 
                    ? 'text-emerald-600'
                    : isActive
                      ? 'text-[#2563EB] font-black'
                      : 'text-slate-400'
                }`}>
                  {isCompleted && '✓ '}{isActive && '● '}{!isCompleted && !isActive && '○ '}{step.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Loading Screen
export const LoadingScreen: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[450px] p-6 max-w-md mx-auto text-center animate-fade-in">
      <div className="relative mb-6">
        <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full animate-pulse"></div>
        <div className="relative w-16 h-16 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin"></div>
      </div>
      <h3 className="text-xl font-extrabold text-slate-800 mb-1">Retrieving Telemetry</h3>
      <p className="text-xs font-semibold text-slate-500">Connecting to secure queue stream...</p>
    </div>
  );
};

// ==========================================
// PREMIUM INVALID OR EXPIRED QR SCREEN
// ==========================================
export const InvalidQrScreen: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[450px] p-6 max-w-md mx-auto text-center animate-fade-in">
      <div className="relative mb-6">
        {/* Glow effect */}
        <div className="absolute inset-0 bg-rose-500/20 blur-xl rounded-full animate-pulse"></div>
        {/* Icon container */}
        <div className="relative w-20 h-20 bg-rose-50 border border-rose-200 text-rose-500 rounded-3xl flex items-center justify-center shadow-md">
          <AlertCircle className="w-10 h-10" />
        </div>
      </div>

      <h3 className="text-2xl font-black text-slate-800 tracking-tight mb-2">
        Invalid or Expired QR Code
      </h3>
      <p className="text-sm font-semibold text-slate-500 leading-relaxed mb-8">
        We couldn't retrieve any active patient telemetry for this token. The patient may have completed their visit, or the tracking link is invalid.
      </p>

      <div className="w-full bg-slate-50 border border-slate-200/60 p-4 rounded-2xl flex flex-col gap-3 text-xs font-semibold text-slate-500 text-left mb-6">
        <div className="flex justify-between items-center pb-2 border-b border-slate-200/40">
          <span>Error Code</span>
          <span className="font-mono font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-100">
            TOKEN_NOT_FOUND
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span>Troubleshoot</span>
          <span className="text-slate-700 font-bold">Scan receptionist slip again</span>
        </div>
      </div>

      <a
        href="/"
        className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-md transition duration-200 flex items-center justify-center gap-1.5"
      >
        Return to Home
      </a>
    </div>
  );
};

// ==========================================
// DYNAMIC FORMATTING HELPERS
// ==========================================
const formatExpectedTurn = (isoString: string | null, status: string) => {
  if (!isoString) return 'N/A';
  if (status === 'called') return 'Now';
  try {
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return isoString;
  }
};

// ==========================================
// MAIN PAGE COMPONENT
// ==========================================
export const PatientTracker: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [patient, setPatient] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [lastUpdatedSec, setLastUpdatedSec] = useState(0);

  useEffect(() => {
    if (!token) {
      setError(true);
      setLoading(false);
      return;
    }

    let isMounted = true;
    const fetchTelemetry = async () => {
      setError(false);
      try {
        const data = await api.getPatientTracking(token);
        if (isMounted) {
          setPatient(data);
          setLoading(false);
          setLastUpdatedSec(0);
        }
      } catch (err) {
        console.error(err);
        if (isMounted) {
          setError(true);
          setLoading(false);
        }
      }
    };

    fetchTelemetry();

    const unsubscribeQueue = socketService.subscribeToQueueUpdated(() => {
      if (!isMounted) return;
      fetchTelemetry();
    });

    const unsubscribeCall = socketService.subscribeToTokenCalled(() => {
      if (!isMounted) return;
      fetchTelemetry();
    });

    // Poll every 10 seconds for fallback updates
    const pollInterval = setInterval(fetchTelemetry, 10000);

    return () => {
      isMounted = false;
      clearInterval(pollInterval);
      unsubscribeQueue();
      unsubscribeCall();
    };
  }, [token]);

  // Auto-increment the "seconds ago" timer
  useEffect(() => {
    const timer = setInterval(() => {
      setLastUpdatedSec(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  if (loading) {
    return <LoadingScreen />;
  }

  if (error || !patient) {
    return <InvalidQrScreen />;
  }

  const completionPct = patient.queueProgress ?? 100;
  const formattedExpectedTurn = formatExpectedTurn(patient.expectedTurn, patient.status);

  return (
    <div className="flex flex-col gap-6 py-4 max-w-4xl mx-auto text-left">
      {/* 1. Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E8F0] pb-6">
        <div className="flex flex-col gap-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#2563EB] text-[10px] font-extrabold uppercase self-start border border-blue-100/50">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
            <span>Connected via QR Check-In</span>
          </div>
          
          <h2 className="text-3xl font-black text-[#0F172A] tracking-tight">My Queue Status</h2>
          <p className="text-xs lg:text-sm font-semibold text-[#64748B]">
            Live queue updates for your current appointment.
          </p>
        </div>

        <div className="text-xs font-bold text-[#64748B] bg-slate-50 border border-slate-200/50 px-4 py-2 rounded-xl self-start md:self-center">
          Updated {lastUpdatedSec} seconds ago
        </div>
      </div>

      {/* 2 & 3. Patient Information Card & Progress Section Side-by-Side */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-7">
          <PatientCard 
            token={patient.token}
            name={patient.name}
            priority={patient.priority}
          />
        </div>

        <div className="md:col-span-5 bg-white border border-[#E2E8F0] p-6 rounded-card shadow-soft flex flex-col items-center justify-center gap-4 text-center">
          <div className="relative w-40 h-40 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="80"
                cy="80"
                r="70"
                className="stroke-slate-100"
                strokeWidth="10"
                fill="transparent"
              />
              <circle
                cx="80"
                cy="80"
                r="70"
                className="stroke-[#2563EB] transition-all duration-700 ease-out"
                strokeWidth="10"
                strokeDasharray={2 * Math.PI * 70}
                strokeDashoffset={2 * Math.PI * 70 * (1 - completionPct / 100)}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-3xl font-black text-slate-800">{completionPct}%</span>
              <span className="text-[9px] font-bold text-[#2563EB] uppercase tracking-wider">Ready Status</span>
            </div>
          </div>
          <span className="text-[10px] bg-slate-100 px-3 py-1 rounded-full text-slate-500 font-bold uppercase tracking-wider border border-slate-200/30">
            Queue Progress
          </span>
        </div>
      </div>

      {/* 4. Queue Metrics */}
      <QueueMetrics 
        patientsAhead={patient.patientsAhead}
        estimatedWait={patient.estimatedWaitMinutes}
        expectedTurn={formattedExpectedTurn}
      />

      {/* 5. Dynamic Recommendation Banner */}
      <StatusBanner patientsAhead={patient.patientsAhead} />

      {/* 6. Queue Journey Timeline */}
      <QueueTimeline status={patient.status} />
    </div>
  );
};

export default PatientTracker;
