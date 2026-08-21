import React from 'react';

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  trend?: string;
}

export default function KpiCard({ title, value, subtitle, trend }: KpiCardProps) {
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-1.5 transition-all hover:border-slate-300">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-sans">
          {title}
        </span>
        {trend && (
          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200/60 font-mono">
            {trend}
          </span>
        )}
      </div>
      <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-display font-tabular">
        {value}
      </div>
      <p className="text-xs text-slate-400 font-normal font-sans leading-relaxed">
        {subtitle}
      </p>
    </div>
  );
}
