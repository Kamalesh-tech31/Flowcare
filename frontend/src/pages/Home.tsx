import React from 'react';
import { PageTab } from '../types';
import { useQueue } from '../context/QueueContext';
import { 
  ArrowRight, ShieldCheck, Sparkles, RefreshCw, Hourglass, 
  MapPin, ShieldAlert, Award, Star, BarChart3, Clock 
} from 'lucide-react';

interface HomeProps {
  setActiveTab: (tab: PageTab) => void;
}

export const Home: React.FC<HomeProps> = ({ setActiveTab }) => {
  const { currentServingToken } = useQueue();

  return (
    <div className="flex flex-col gap-16 lg:gap-24 py-4 lg:py-8">
      {/* 1. Hero Section (Screenshot 622) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Info Column */}
        <div className="lg:col-span-7 flex flex-col gap-6 text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#2563EB] text-xs font-bold self-start border border-blue-100/50">
            <Sparkles className="w-3.5 h-3.5 text-blue-500" />
            <span>FlowCare Patient Triage System v2.4</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6.5xl font-black tracking-tight text-[#0F172A] leading-none">
            Know Your Turn.<br />
            <span className="text-[#2563EB]">Not Just Your Token.</span>
          </h1>

          <p className="text-[#64748B] text-lg lg:text-xl font-medium leading-relaxed max-w-xl">
            Real-time patient queue management that gives patients freedom while reducing receptionist workload.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 mt-2">
            <button
              onClick={() => setActiveTab('reception')}
              className="flex items-center justify-center gap-2 px-6 py-3.5 bg-[#2563EB] hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-md shadow-blue-200 transition duration-200"
            >
              Receptionist Portal
              <ArrowRight className="w-4 h-4" />
            </button>
            
            <button
              onClick={() => setActiveTab('tracker')}
              className="flex items-center justify-center gap-2 px-6 py-3.5 bg-white hover:bg-slate-50 text-[#0F172A] border border-[#E2E8F0] font-bold text-sm rounded-xl shadow-sm transition duration-200"
            >
              Track My Token
              <span className="w-2 h-2 rounded-full bg-green-500 animate-ping"></span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-6 mt-4 text-xs font-bold text-[#64748B]">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-green-50 flex items-center justify-center text-green-600">
                <ShieldCheck className="w-3.5 h-3.5" />
              </div>
              <span>HIPAA Compliant Clinician Database</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-green-50 flex items-center justify-center text-green-600">
                <ShieldCheck className="w-3.5 h-3.5" />
              </div>
              <span>Zero App Downloads Required</span>
            </div>
          </div>
        </div>

        {/* Right Phone Mockup Column */}
        <div className="lg:col-span-5 flex justify-center">
          {/* Black Phone Outer Frame */}
          <div className="w-[300px] h-[580px] rounded-[45px] border-[12px] border-[#0F172A] bg-[#090D1A] shadow-2xl relative p-3 flex flex-col justify-between">
            {/* Notch */}
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-32 h-5 bg-[#0F172A] rounded-b-2xl z-20"></div>

            {/* Inner Phone Screen */}
            <div className="flex-1 bg-white rounded-[32px] overflow-hidden p-4 pt-6 flex flex-col justify-between border border-slate-800/10">
              
              {/* Screen Top Status bar */}
              <div className="flex justify-between items-center text-[10px] font-extrabold text-[#64748B] pb-2 border-b border-slate-100">
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                  <span>FLOWCARE PATIENT</span>
                </div>
                <span>10:42 AM</span>
              </div>

              {/* Main Phone Widgets */}
              <div className="flex-1 flex flex-col gap-3 py-4 text-left">
                <span className="text-[10px] font-bold text-[#64748B] tracking-wider uppercase text-center block">
                  LIVE TOKEN STATUS
                </span>

                {/* Card 1: Current Serving */}
                <div className="bg-slate-50 border border-slate-200/50 rounded-xl p-3 flex justify-between items-center text-xs font-bold text-slate-800">
                  <span>Current Token:</span>
                  <span className="px-3 py-1 bg-white border border-slate-300 rounded font-mono text-sm text-[#0F172A]">
                    {currentServingToken || '42'}
                  </span>
                </div>

                {/* Card 2: Your Token (Blue Card) */}
                <div className="bg-[#2563EB] text-white rounded-xl p-4 shadow-md shadow-blue-200 flex flex-col gap-2">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-blue-200">YOUR TOKEN</span>
                  <span className="text-4xl font-black leading-none tracking-tight">48</span>
                  <div className="flex justify-between items-center text-[10px] font-bold text-blue-100 border-t border-blue-500/30 pt-2 mt-1">
                    <span>Patients ahead: 5</span>
                    <span className="bg-blue-700/80 px-2 py-0.5 rounded text-[8px] uppercase tracking-wider">Estimated</span>
                  </div>
                </div>

                {/* Card 3: Estimated Wait */}
                <div className="bg-slate-50 border border-slate-200/50 rounded-xl p-3 flex justify-between items-center text-xs font-bold text-slate-800">
                  <span>Estimated Wait:</span>
                  <span className="font-mono text-sm text-[#0F172A] font-extrabold">18 mins</span>
                </div>

                {/* Card 4: Stay Nearby Alert */}
                <div className="bg-[#FFFBEB] border border-[#FEF3C7] text-[#B45309] rounded-xl p-3 flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <span className="flex gap-0.5"><span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span><span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span></span>
                    <span>Stay Nearby</span>
                  </div>
                  <p className="text-[10px] font-medium leading-relaxed">
                    Please remain inside the main clinic.
                  </p>
                </div>
              </div>

              {/* Screen Bottom Actions */}
              <div className="border-t border-slate-100 pt-3 text-center flex flex-col gap-1">
                <span className="text-[8px] font-bold text-[#64748B] uppercase tracking-widest">
                  LAST REFRESHED: 2S AGO
                </span>
                <span className="text-[10px] font-bold text-[#2563EB] hover:underline cursor-pointer flex items-center justify-center gap-1">
                  Launch Interactive App
                  <ArrowRight className="w-3 h-3" />
                </span>
              </div>

            </div>

            {/* Phone Home Bar */}
            <div className="h-2 flex items-center justify-center pt-2">
              <div className="w-24 h-1 bg-white/40 rounded-full"></div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Feature Section (Screenshot 623) */}
      <section className="flex flex-col gap-10">
        <div className="text-center max-w-2xl mx-auto flex flex-col gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
            HIGH-PERFORMANCE WORKFLOW
          </span>
          <h2 className="text-3xl lg:text-4xl font-extrabold text-[#0F172A] tracking-tight">
            Engineered for modern clinic throughput
          </h2>
          <p className="text-[#64748B] text-sm lg:text-base font-semibold leading-relaxed">
            Empower receptionists and keep patients relaxed with continuous real-time status telemetry.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { 
              title: 'Live Queue Updates', 
              desc: 'Instant updates broadcast to both hospital monitors and patient mobile phones as soon as receptionist calls any token.',
              badge: 'ZERO LATENCY', 
              icon: RefreshCw, 
              color: 'bg-blue-50 text-blue-600 border-blue-100' 
            },
            { 
              title: 'QR-Based Tracking', 
              desc: 'FlowCare prints or displays dynamic QR codes so patients can scan and track their live queue status without downloading an app.', 
              badge: 'FRICTIONLESS', 
              icon: Hourglass, 
              color: 'bg-[#EFF6FF] text-[#2563EB] border-[#DBEAFE]' 
            },
            { 
              title: 'Smart Wait Estimates', 
              desc: 'Our dynamic algorithms calculate doctor consult velocities to deliver highly accurate expected turn predictions.', 
              badge: '98% ACCURATE', 
              icon: MapPin, 
              color: 'bg-amber-50 text-amber-600 border-amber-100' 
            },
            { 
              title: 'Priority Patient Handling', 
              desc: 'Seamless rule-based priority routing for Emergency cases and Senior Citizens to satisfy compliance metrics in high-stress medical environments.', 
              badge: 'OPTIMIZED FLOW', 
              icon: ShieldAlert, 
              color: 'bg-red-50 text-red-600 border-red-100' 
            }
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <div key={i} className="bg-white border border-[#E2E8F0] p-6 rounded-card shadow-soft hover:shadow-md transition duration-200 text-left flex flex-col justify-between gap-4 min-h-[250px]">
                <div className="flex flex-col gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.color} border`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base lg:text-lg font-bold text-[#0F172A]">{card.title}</h3>
                  <p className="text-xs lg:text-sm text-[#64748B] font-medium leading-relaxed">
                    {card.desc}
                  </p>
                </div>
                
                <div className="flex justify-between items-center mt-2 border-t border-slate-100 pt-3">
                  <span className="text-[9px] font-bold text-[#64748B] uppercase">CORE MODULE</span>
                  <span className="text-[10px] font-bold text-[#2563EB]">{card.badge}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Metrics & CTA Section (Screenshot 624) */}
      <section className="flex flex-col gap-16">
        <div className="text-center max-w-2xl mx-auto flex flex-col gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
            PROVEN REAL-WORLD METRICS
          </span>
        </div>

        {/* Real World Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { metric: '22 min', label: 'Average Wait Time Saved', desc: 'Average improvement compared to old pager/ticket systems.', icon: Award, color: 'bg-green-50 text-green-600 border-green-100' },
            { metric: '99.4%', label: 'Patient Relief Rating', desc: 'Polled feedback regarding patient dashboard transparency.', icon: Star, color: 'bg-amber-50 text-amber-600 border-amber-100' },
            { metric: '2.8x', label: 'Throughput Efficiency', desc: 'Increase in patient intake rate using dynamic room assignments.', icon: BarChart3, color: 'bg-blue-50 text-blue-600 border-blue-100' },
            { metric: '< 1 min', label: 'Recall Call Speed', desc: 'Immediate sync latency when patient returns after brief break.', icon: Clock, color: 'bg-pink-50 text-pink-600 border-pink-100' }
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <div key={i} className="bg-white border border-[#E2E8F0] p-6 rounded-card shadow-soft flex items-start gap-4 text-left">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.color} border flex-shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-2xl font-black text-[#0F172A] tracking-tight">{card.metric}</span>
                  <span className="text-xs font-bold text-[#0F172A]">{card.label}</span>
                  <span className="text-xs text-[#64748B] font-semibold leading-relaxed">
                    {card.desc}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Action Call Banner */}
        <div className="bg-white border border-[#E2E8F0] rounded-[28px] p-8 lg:p-12 shadow-soft text-center max-w-4xl mx-auto flex flex-col items-center gap-6">
          <h2 className="text-2xl lg:text-3xl font-extrabold text-[#0F172A] tracking-tight">
            Ready to optimize patient comfort?
          </h2>
          
          <p className="text-[#64748B] text-sm lg:text-base font-semibold leading-relaxed max-w-2xl">
            Switch to the Reception Panel to manage check-ins, or open the Patient Tracker to see predicted arrival times on a live mock-mobile.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => setActiveTab('reception')}
              className="px-6 py-3.5 bg-[#2563EB] hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-md transition duration-200"
            >
              Open Reception Panel
            </button>
            <button
              onClick={() => setActiveTab('tracker')}
              className="px-6 py-3.5 bg-white hover:bg-slate-50 text-[#0F172A] border border-[#E2E8F0] font-bold text-sm rounded-xl transition duration-200"
            >
              Track My Token
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E2E8F0] pt-8 pb-4 flex flex-col md:flex-row items-center justify-between text-xs font-bold text-[#64748B] gap-4">
        <span>© {new Date().getFullYear()} FlowCare Inc. All Rights Reserved.</span>
        <div className="flex items-center gap-6">
          <a href="#" className="hover:text-[#0F172A] transition">Privacy Policy</a>
          <a href="#" className="hover:text-[#0F172A] transition">Security Documentation</a>
          <a href="#" className="hover:text-[#0F172A] transition">Support System</a>
        </div>
      </footer>
    </div>
  );
};

export default Home;
