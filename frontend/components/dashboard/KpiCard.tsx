import React from 'react';

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  trend?: string;
}

export default function KpiCard({ title, value, subtitle, trend }: KpiCardProps) {
  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{title}</span>
        {trend && <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">{trend}</span>}
      </div>
      <div className="text-xl font-bold text-slate-900 tracking-tight mb-0.5">{value}</div>
      <p className="text-xs text-slate-500 font-medium">{subtitle}</p>
    </div>
  );
}
