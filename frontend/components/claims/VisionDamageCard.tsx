'use client';

import React from 'react';
import Image from 'next/image';
import { RepairCostEstimate } from '@/types/claim';
import { DAMAGE_SEVERITY_MAP } from '@/lib/constants/claims';
import { Camera, Wrench } from 'lucide-react';

interface VisionDamageCardProps {
  estimate: RepairCostEstimate;
  vehicleModel: string;
  imageUrl?: string;   // object URL of the uploaded damage photo
  imageName?: string;  // original filename
}

export default function VisionDamageCard({ estimate, vehicleModel, imageUrl, imageName }: VisionDamageCardProps) {
  const activeImageUrl = imageUrl || estimate.image_url;
  const activeImageName = imageName || estimate.image_name || 'damage_photo.jpg';

  return (
    <div className="space-y-6">
      {/* 1. Vehicle Damage Analysis */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-xs">
        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Vehicle Damage Analysis
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Computer-vision inspection analysis for {vehicleModel}
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
            {estimate.formatted_range || 'Estimated Range'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {/* Uploaded damage photo */}
          <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-900 aspect-video flex items-center justify-center">
            {activeImageUrl ? (
              <>
                <Image
                  src={activeImageUrl}
                  alt={activeImageName}
                  fill
                  className="object-cover"
                  unoptimized
                />
                {/* Caption overlay */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent flex flex-col justify-end p-3 text-white">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300">
                    <Camera className="w-3.5 h-3.5 text-indigo-400" />
                    <span className="truncate">{activeImageName}</span>
                  </div>
                  <span className="text-[10px] text-slate-400">YOLOv11 neural vision verified</span>
                </div>
              </>
            ) : (
              /* Fallback when no image is available */
              <div className="flex flex-col items-center justify-center gap-2 text-slate-500 p-6 text-center">
                <Camera className="w-8 h-8 text-slate-600" />
                <span className="text-xs font-semibold">Damage Photo Attached</span>
                <span className="text-[10px] text-slate-400">YOLOv11 segmented {estimate.damaged_parts?.length || 0} damage area(s)</span>
              </div>
            )}
          </div>

          {/* Detected Damage Breakdown */}
          <div className="space-y-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Detected Damage Breakdown
            </span>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden text-xs">
              {estimate.damaged_parts && estimate.damaged_parts.length > 0 ? (
                estimate.damaged_parts.map((part, idx) => {
                  const sevConfig = DAMAGE_SEVERITY_MAP[part.severity] || DAMAGE_SEVERITY_MAP.MODERATE;
                  return (
                    <div key={idx} className="p-3 bg-slate-50/50 flex items-center justify-between font-medium">
                      <div>
                        <span className="font-bold text-slate-800 block">{part.part_name}</span>
                        <span className="text-[10px] text-slate-500">Confidence: {(part.confidence * 100).toFixed(0)}%</span>
                      </div>
                      <div className="text-right">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${sevConfig.badgeStyle} block mb-0.5`}>
                          {sevConfig.label}
                        </span>
                        <span className="text-[11px] font-bold text-slate-700">
                          {part.cost_min && part.cost_max ? `INR ${part.cost_min.toLocaleString()} - ${part.cost_max.toLocaleString()}` : ''}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-4 text-center text-xs text-slate-400">No damage breakdown recorded</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Raw Detection Info */}
      {estimate.damaged_parts && estimate.damaged_parts.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Detection Results &amp; Spatial Coordinates
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Raw YOLOv11 output — type, confidence &amp; bounding box per detection
            </p>
          </div>

          <div className="space-y-2">
            {estimate.damaged_parts.map((part, idx) => (
              <div
                key={idx}
                className="border border-slate-200 rounded-lg p-3 bg-slate-50/40 text-xs font-mono space-y-1"
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <Wrench className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span className="font-bold text-slate-800 not-italic font-sans">
                    Damage #{idx + 1}: {part.part_name}
                  </span>
                </div>
                <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-slate-600">
                  <span className="text-slate-400">Confidence</span>
                  <span className="text-slate-900">{part.confidence.toFixed(4)}</span>
                  <span className="text-slate-400">Bounding box</span>
                  <span className="text-slate-900">
                    {part.bounding_box
                      ? `[x1: ${part.bounding_box.x1}, y1: ${part.bounding_box.y1}, x2: ${part.bounding_box.x2}, y2: ${part.bounding_box.y2}]`
                      : '—'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
