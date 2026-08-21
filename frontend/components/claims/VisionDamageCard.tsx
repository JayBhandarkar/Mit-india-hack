'use client';

import React from 'react';
import { RepairCostEstimate } from '@/types/claim';

interface VisionDamageCardProps {
  estimate: RepairCostEstimate;
  vehicleModel: string;
}

export default function VisionDamageCard({ estimate, vehicleModel }: VisionDamageCardProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
            Damage Assessment & Cost Estimation
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Visual inspection model analysis for {vehicleModel}
          </p>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-bold text-slate-400 block uppercase">Est. Cost Bounds</span>
          <span className="text-sm font-extrabold text-slate-900">{estimate.formatted_range}</span>
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
          Damaged Components & Severity Classification
        </span>
        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden text-xs">
          {estimate.damaged_parts.map((part, idx) => (
            <div key={idx} className="p-3 bg-slate-50/40 flex items-center justify-between font-medium">
              <div>
                <span className="font-semibold text-slate-900 block">{part.part_name}</span>
                <span className="text-[10px] text-slate-500">Confidence: {(part.confidence * 100).toFixed(0)}%</span>
              </div>
              <div className="flex items-center gap-3">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                  part.severity === 'SEVERE' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  {part.severity}
                </span>
                <span className="font-semibold text-slate-900 min-w-[100px] text-right">
                  ₹{part.cost_min.toLocaleString()} - ₹{part.cost_max.toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
