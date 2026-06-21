import React from 'react';
import { PageTab } from '../types';
import { useQueue } from '../context/QueueContext';
import { Activity, AlertCircle, Home, ClipboardList, Search, Tv } from 'lucide-react';

interface TopBarProps {
  activeTab: PageTab;
  setActiveTab: (tab: PageTab) => void;
}

export const TopBar: React.FC<TopBarProps> = ({ activeTab, setActiveTab }) => {
  const { waitingCount, emergencyCount, currentServingToken } = useQueue();

  const navItems = [
    { id: 'home' as PageTab, label: 'Home', icon: Home },
    { id: 'reception' as PageTab, label: 'Reception Desk', icon: ClipboardList },
    { id: 'tracker' as PageTab, label: 'Patient Tracker', icon: Search },
    { id: 'tv' as PageTab, label: 'TV Display', icon: Tv },
  ];

  return (
    <header className="w-full bg-white border-b border-[#E2E8F0] shadow-sm px-4 lg:px-8 py-3.5 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left: Logo & Stats */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-[#2563EB] flex items-center justify-center text-white shadow-md shadow-blue-200/50">
              <Activity className="w-5.5 h-5.5" />
            </div>
            <span className="text-xl font-black text-[#0F172A] tracking-tight">FlowCare</span>
            <span className="bg-blue-50 text-blue-600 border border-blue-100 rounded px-1.5 py-0.5 text-[10px] font-bold">
              SAAS V2.4
            </span>
          </div>

          <div className="hidden sm:flex items-center border border-slate-200 rounded-full bg-slate-50/50 p-1 pl-3 text-xs text-[#64748B] font-semibold gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              <span>LIVE: <span className="text-slate-800 font-bold">{currentServingToken ? `Token ${currentServingToken} active` : 'No active token'}</span></span>
            </div>
            <div className="h-3 w-[1px] bg-slate-200"></div>
            <span>{waitingCount} waiting</span>
            <div className="h-3 w-[1px] bg-slate-200"></div>
            <div className={`flex items-center gap-1 ${emergencyCount > 0 ? 'text-red-500 font-bold' : ''}`}>
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{emergencyCount} Emergency</span>
            </div>
          </div>
        </div>

        {/* Right: Nav Tabs */}
        <nav className="flex items-center bg-slate-100/80 p-1 rounded-xl border border-slate-200/40 w-full md:w-auto overflow-x-auto scrollbar-none">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-1.5 px-4 py-2 text-xs lg:text-sm font-bold rounded-lg transition duration-200 whitespace-nowrap ${
                  isActive
                    ? 'bg-white text-[#2563EB] shadow-sm'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};

export default TopBar;
