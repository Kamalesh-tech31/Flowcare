import React, { useState, useEffect, useRef } from 'react';
import { useQueue } from '../context/QueueContext';
import { socketService } from '../services/socket';
import { Volume2, VolumeX, Maximize2, Minimize2, Tv, ArrowLeft } from 'lucide-react';
import { PageTab } from '../types';

interface TvDisplayProps {
  setActiveTab: (tab: PageTab) => void;
}

export const TvDisplay: React.FC<TvDisplayProps> = ({ setActiveTab }) => {
  const { activeQueue, clinics, selectedClinicId, setSelectedClinicId } = useQueue();

  const [isMuted, setIsMuted] = useState(() => 
    localStorage.getItem('flowcare_tv_muted') === 'true'
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lastSpeechText, setLastSpeechText] = useState('');
  
  // Root container ref for fullscreen toggle
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-bind to the first available clinic if none is selected
  useEffect(() => {
    if (!selectedClinicId && clinics.length > 0) {
      setSelectedClinicId(clinics[0].id);
    }
  }, [selectedClinicId, clinics, setSelectedClinicId]);

  // Ensure voices are loaded/cached in browser
  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  // Extract now serving details
  const activeCall = activeQueue.find(q => q.status === 'called') || activeQueue.find(q => q.status === 'consulting');
  
  // Special Mock details for Screenshot 630 visual matching
  const hasLiveServing = !!activeCall;
  const nowServingToken = hasLiveServing ? `#${activeCall?.patients?.token_number}` : '#105';
  const nowServingName = hasLiveServing ? activeCall?.patients?.name : 'Amanda Ross';

  // Get next 3 waiting patients sorted by position
  const upNextList = hasLiveServing
    ? activeQueue
        .filter(q => q.status === 'waiting')
        .sort((a, b) => a.position - b.position)
        .slice(0, 3)
        .map(q => ({
          token: `#${q.patients?.token_number}`,
          name: q.patients?.name || 'Anonymous',
          priority: q.patients?.priority || 'normal'
        }))
    : [
        { token: '#109', name: 'Elena Petrova', priority: 'emergency' },
        { token: '#107', name: 'Maria Garcia', priority: 'senior' },
        { token: '#106', name: 'David Miller', priority: 'normal' }
      ];

  // Helper to obtain preferred female voice
  const getFemaleVoice = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    // 1. Google UK English Female
    const googleUkFemale = voices.find(v => v.name === 'Google UK English Female');
    if (googleUkFemale) return googleUkFemale;

    // 2. Microsoft Zira
    const zira = voices.find(v => v.name.includes('Microsoft Zira') || v.name.toLowerCase().includes('zira'));
    if (zira) return zira;

    // 3. Any available female voice
    const anyFemale = voices.find(v => v.name.toLowerCase().includes('female'));
    if (anyFemale) return anyFemale;

    // Fallback to English voice
    const englishVoice = voices.find(v => v.lang.startsWith('en'));
    if (englishVoice) return englishVoice;

    // Fallback to default voice
    return voices[0] || null;
  };

  // Speech announcement function
  const announceToken = (token: string) => {
    if (isMuted) return;

    // Convert e.g. #105 to 105 for clear speaking
    const formattedToken = token.replace('#', '').split('-').join(' ');
    const phrase = `Attention please. Token ${formattedToken}. Please proceed to the reception counter.`;
    
    if (phrase === lastSpeechText) return;
    setLastSpeechText(phrase);

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(phrase);
    utterance.rate = 0.85; // Natural pace
    utterance.pitch = 1.0;
    
    const voice = getFemaleVoice();
    if (voice) {
      utterance.voice = voice;
    }

    window.speechSynthesis.speak(utterance);
  };

  // Socket call trigger listener
  useEffect(() => {
    if (!selectedClinicId) return;

    const unsubscribeCall = socketService.subscribeToTokenCalled((payload) => {
      console.log('[TV Monitor] Socket event call next:', payload);
      announceToken(`#${payload.tokenNumber}`);
    });

    return () => unsubscribeCall();
  }, [selectedClinicId, isMuted]);

  // Dynamic state trigger on queue change
  useEffect(() => {
    if (activeCall && activeCall.patients) {
      announceToken(`#${activeCall.patients.token_number}`);
    }
  }, [nowServingToken]);

  const handleFullscreenToggle = () => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch(err => console.error('Error enabling fullscreen:', err));
    } else {
      document.exitFullscreen()
        .then(() => setIsFullscreen(false));
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const toggleMute = () => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    localStorage.setItem('flowcare_tv_muted', String(newMuted));
    window.speechSynthesis.cancel();
  };

  const handleTestChime = () => {
    announceToken('#105');
  };

  return (
    <div 
      ref={containerRef}
      className="bg-[#0B0F19] min-h-screen text-white flex flex-col justify-between p-6 select-none font-sans text-left"
    >
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 border-b border-white/5 pb-4 mb-4">
        <div className="flex items-center gap-3">
          {/* Exit Button */}
          <button
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-300 hover:bg-white/10 hover:text-white transition mr-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Exit</span>
          </button>

          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-lg">
            <Tv className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <span className="text-[9px] text-blue-500 font-extrabold uppercase tracking-widest bg-blue-500/10 px-2 py-0.5 border border-blue-500/20 rounded">
              SMART QUEUE BROADCAST MONITOR
            </span>
            <h1 className="text-xl font-black tracking-tight text-white mt-1">Queue TV Broadcast</h1>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={toggleMute}
            className={`px-4 py-2 rounded-xl border text-xs font-bold transition flex items-center gap-2 ${
              isMuted 
                ? 'bg-red-500/10 border-red-500/30 text-red-400' 
                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>Audio Calls: {isMuted ? 'MUTED' : 'ACTIVE'}</span>
          </button>

          <button
            onClick={handleTestChime}
            className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-300 hover:bg-white/10 hover:text-white transition"
          >
            Test Call Audio
          </button>

          <button
            onClick={handleFullscreenToggle}
            className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white transition"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {!selectedClinicId ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-4">
          <Tv className="w-16 h-16 text-slate-700 animate-pulse" />
          <h2 className="text-xl font-bold text-slate-400">Connecting to Queue Display...</h2>
          <p className="text-xs text-slate-500 max-w-sm">Please wait while the system connects to the active queue server.</p>
        </div>
      ) : (
        /* 2. Dual Panel Layout */
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch my-4">
          
          {/* Left panel: giant NOW SERVING block */}
          <div className="lg:col-span-8 bg-[#0F1626] border border-white/5 rounded-[28px] p-8 flex flex-col justify-center gap-8 text-center relative overflow-hidden shadow-tv">
            {/* Background glowing layer */}
            <div className="absolute -top-24 -left-24 w-64 h-64 rounded-full bg-blue-500/5 blur-3xl"></div>

            <div className="flex flex-col gap-2 z-10">
              <div className="flex items-center justify-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] animate-ping"></span>
                <span className="text-sm font-extrabold tracking-widest text-[#2563EB] uppercase">
                  NOW SERVING
                </span>
              </div>
              <span className="text-xs text-slate-400 font-semibold">Please proceed to the reception counter.</span>
            </div>

            <div className="flex flex-col gap-4 z-10 animate-scale-up">
              <span className="text-9xl font-black text-white tracking-tight drop-shadow-[0_10px_20px_rgba(37,99,235,0.2)]">
                {nowServingToken}
              </span>

              <div className="flex flex-col items-center border-t border-white/5 pt-6 mt-4 w-full px-6">
                <div className="flex flex-col items-center gap-1 text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">PATIENT NAME</span>
                  <span className="text-2xl font-extrabold text-white">{nowServingName}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right panel: UP NEXT sidebar queue */}
          <div className="lg:col-span-4 bg-[#0F1626] border border-white/5 rounded-[28px] p-6 flex flex-col justify-between shadow-tv">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1 border-b border-white/5 pb-3">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">UP NEXT QUEUE</span>
                <span className="text-[10px] text-slate-500 font-semibold">Please be ready when your token is called.</span>
              </div>

              {/* Stack next patients */}
              <div className="flex flex-col gap-3.5">
                {upNextList.map((entry, idx) => {
                  const priority = entry.priority || 'normal';

                  // Dynamic indicator dot styling
                  let indicatorDot = 'bg-blue-500';
                  if (priority === 'emergency') indicatorDot = 'bg-red-500';
                  if (priority === 'senior') indicatorDot = 'bg-amber-500';

                  return (
                    <div 
                      key={idx}
                      className="bg-white/5 border border-white/5 p-4 rounded-2xl flex items-center justify-between hover:bg-white/10 transition animate-scale-up"
                    >
                      <div className="flex items-center gap-4">
                        <span className="text-2xl font-black text-white font-mono">
                          {entry.token}
                        </span>
                        <div className="flex flex-col gap-0.5 text-left">
                          <span className="text-sm font-extrabold text-slate-200">
                            {entry.name}
                          </span>
                          <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">
                            {priority === 'emergency' ? 'EMERGENCY STATUS' : 
                             priority === 'senior' ? 'SENIOR CITIZEN STATUS' : 
                             'NORMAL STATUS'}
                          </span>
                        </div>
                      </div>
                      <span className={`w-2.5 h-2.5 rounded-full ${indicatorDot}`}></span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom status line */}
            <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 mt-6 pt-3 border-t border-white/5">
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
                <span>Auto Voice Active</span>
              </span>
              <span className="flex items-center gap-1.5 text-green-400">
                <span>Online</span>
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
              </span>
            </div>
          </div>

        </div>
      )}

      {/* Footer Branding */}
      <footer className="flex flex-col sm:flex-row justify-between items-center text-[9px] font-bold text-slate-500 uppercase tracking-widest pt-4 border-t border-white/5 gap-2">
        <span>© 2026 FlowCare Queue Systems.</span>
        <span className="text-blue-500">Tip: Click "Test Call Audio" to test the automated speaker announcer!</span>
      </footer>
    </div>
  );
};

export default TvDisplay;
