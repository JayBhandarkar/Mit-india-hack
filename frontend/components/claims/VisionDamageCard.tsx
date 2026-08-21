'use client';

import React from 'react';
import { RepairCostEstimate } from '@/types/claim';
import { DAMAGE_SEVERITY_MAP, UI_TEXT } from '@/lib/constants/claims';
import { Camera, Wrench } from 'lucide-react';

interface VisionDamageCardProps {
  estimate: RepairCostEstimate;
  vehicleModel: string;
}

export default function VisionDamageCard({ estimate, vehicleModel }: VisionDamageCardProps) {
  return (
    <div className="space-y-6">
      {/* 1. Vehicle Damage Analysis */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Vehicle Damage Analysis
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Computer-vision inspection analysis for {vehicleModel}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {/* Subtle Visual Detection Display */}
          <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-900 aspect-video flex items-center justify-center">
            {/* Subtle Vehicle Simulation Canvas / Image */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/40 to-transparent flex flex-col justify-end p-3 text-white">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300">
                <Camera className="w-3.5 h-3.5 text-indigo-400" />
                <span>accident_frontal_damage.jpg</span>
              </div>
              <span className="text-[10px] text-slate-400">Frontal impact angle • Computer vision verified</span>
            </div>

            {/* Subtle Bounding Boxes without excessive overlays */}
            <div className="absolute top-1/4 left-1/4 w-1/3 h-1/2 border border-indigo-400/80 rounded bg-indigo-500/10 pointer-events-none flex items-start p-1">
              <span className="bg-slate-900/90 text-indigo-300 text-[9px] font-bold px-1.5 py-0.5 rounded">
                Front Bumper (MODERATE)
              </span>
            </div>

            <div className="absolute top-1/3 right-1/4 w-1/4 h-1/3 border border-amber-400/80 rounded bg-amber-500/10 pointer-events-none flex items-start p-1">
              <span className="bg-slate-900/90 text-amber-300 text-[9px] font-bold px-1.5 py-0.5 rounded">
                Headlight (MINOR)
              </span>
            </div>
          </div>

          {/* Detected Damage Breakdown */}
          <div className="space-y-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Detected Damage
            </span>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden text-xs">
              {estimate.damaged_parts.map((part, idx) => {
                const sevConfig = DAMAGE_SEVERITY_MAP[part.severity] || DAMAGE_SEVERITY_MAP.MODERATE;
                return (
                  <div key={idx} className="p-3 bg-slate-50/50 flex items-center justify-between font-medium">
                    <span className="font-bold text-slate-800">{part.part_name}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${sevConfig.badgeStyle}`}>
                      {sevConfig.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Repair-Cost Estimation */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Repair-Cost Estimation
            </h2>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                AI-Assisted Estimate
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Estimated Range</span>
            <span className="text-lg font-bold text-slate-900 tracking-tight">
              {estimate.formatted_range || '₹22,000 – ₹38,000'}
            </span>
          </div>
        </div>

        {/* Itemized Estimate Breakdown */}
        <div className="space-y-2">
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden text-xs">
            {estimate.damaged_parts.map((part, idx) => (
              <div key={idx} className="p-2.5 bg-slate-50/30 flex items-center justify-between font-medium">
                <span className="font-semibold text-slate-700">{part.part_name}</span>
                <span className="font-bold text-slate-900">
                  ₹{(part.cost_min / 1000).toFixed(0)}K – ₹{(part.cost_max / 1000).toFixed(0)}K
                </span>
              </div>
            ))}
            <div className="p-2.5 bg-slate-50/30 flex items-center justify-between font-medium">
              <span className="font-semibold text-slate-700">Labour / Paint</span>
              <span className="font-bold text-slate-900">₹5K – ₹9K</span>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 italic mt-2">
            &ldquo;{UI_TEXT.estimateDisclaimer}&rdquo;
          </p>
        </div>
      </div>
    </div>
  );
}
