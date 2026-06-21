import React from 'react';

interface ComingSoonBadgeProps {
  className?: string;
}

export const ComingSoonBadge: React.FC<ComingSoonBadgeProps> = ({ className = '' }) => {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-600 border border-blue-100 ${className}`}>
      Coming Soon
    </span>
  );
};

interface PendingFeatureProps {
  title: string;
  description?: string;
}

export const PendingFeature: React.FC<PendingFeatureProps> = ({ title, description }) => {
  return (
    <div className="bg-slate-50 border border-dashed border-slate-200 rounded-card p-6 flex flex-col items-center justify-center text-center">
      <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
        <svg className="w-5 h-5 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      </div>
      <h4 className="text-sm font-semibold text-slate-800">{title}</h4>
      <p className="text-xs text-slate-400 mt-1 max-w-[200px]">{description || 'Backend Integration Pending'}</p>
    </div>
  );
};
