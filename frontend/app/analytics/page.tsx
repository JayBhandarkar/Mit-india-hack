'use client';

import React from 'react';
import KpiCard from '@/components/dashboard/KpiCard';

export default function AnalyticsPage() {
  return (
    <div className="space-y-5">
      <div className="border-b border-slate-200/80 pb-4">
        <h1 className="text-lg font-bold text-slate-900 tracking-tight">System Performance & Turnaround Benchmarks</h1>
        <p className="text-xs text-slate-500 font-medium mt-0.5">
          Real-time metrics on claim settlement speedup, fraud prevention ROI, and OCR field accuracy
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard title="Avg Settlement TAT" value="30 Secs" subtitle="Down from 14 Days" trend="-99.8% Speedup" />
        <KpiCard title="Fraud Prevented" value="₹1.4 Cr" subtitle="In past 30 days" trend="+18% Detection" />
        <KpiCard title="Auto-Approval Rate" value="70.4%" subtitle="Low risk fast-track" />
        <KpiCard title="AI OCR Accuracy" value="98.6%" subtitle="Field extraction rate" />
      </div>
    </div>
  );
}
