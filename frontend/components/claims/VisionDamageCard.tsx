'use client';

import React from 'react';
import Image from 'next/image';
import { DamageAnalysisResult, DamageItem } from '@/types/claim';
import { Camera, AlertTriangle, Wrench, CheckCircle2 } from 'lucide-react';

interface VisionDamageCardProps {
  damageAnalysis?: DamageAnalysisResult;
  vehicleModel: string;
  imageUrl?: string;
  imageName?: string;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

/** "front_bumper" → "Front Bumper" */
function formatLabel(raw: string | null | undefined): string {
  if (!raw) return '—';
  return raw
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const SEVERITY_BADGE: Record<string, { pill: string; dot: string }> = {
  minor:    { pill: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-400' },
  moderate: { pill: 'bg-amber-50  text-amber-700  border-amber-300',    dot: 'bg-amber-400'   },
  severe:   { pill: 'bg-rose-50   text-rose-700   border-rose-300',     dot: 'bg-rose-500'    },
  unknown:  { pill: 'bg-slate-100 text-slate-500  border-slate-200',    dot: 'bg-slate-400'   },
};

function sevStyle(severity: string | null | undefined) {
  const key = (severity ?? 'unknown').toLowerCase();
  return SEVERITY_BADGE[key] ?? SEVERITY_BADGE.unknown;
}

// ── Sub-component: one full detail card per damage item ──────────────────────

function DamageDetailCard({ item, index }: { item: DamageItem; index: number }) {
  const sev = (item.severity ?? 'unknown').toLowerCase();
  const styles = sevStyle(sev);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      {/* Card header */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0">
            <Wrench className="w-3.5 h-3.5 text-indigo-600" />
          </div>
          <span className="text-sm font-bold text-slate-800">Damage {index}</span>
        </div>
        {/* Severity badge */}
        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase px-2.5 py-1 rounded-full border ${styles.pill}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${styles.dot}`} />
          {sev}
        </span>
      </div>

      {/* 2×2 detail grid */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
            Damaged Part
          </span>
          <span className="font-semibold text-slate-800">
            {formatLabel(item.vehicle_part)}
          </span>
        </div>

        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
            Damage Type
          </span>
          <span className="font-semibold text-slate-800 capitalize">
            {item.damage_type || '—'}
          </span>
        </div>

        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
            Severity
          </span>
          <span className="font-semibold text-slate-800 capitalize">{sev}</span>
        </div>

        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
            Affected Area
          </span>
          <span className="font-semibold text-slate-800">
            {item.affected_area_percent != null ? `${item.affected_area_percent}%` : '—'}
          </span>
        </div>
      </div>

      {/* Visible condition — full width */}
      {item.visible_condition && (
        <div className="pt-2 border-t border-slate-100">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
            Visible Condition
          </span>
          <p className="text-xs text-slate-700 leading-relaxed">
            {item.visible_condition}
          </p>
        </div>
      )}
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────

export default function VisionDamageCard({
  damageAnalysis,
  vehicleModel,
  imageUrl,
  imageName,
}: VisionDamageCardProps) {

  const damages = damageAnalysis?.damages ?? [];
  const hasDamages = damages.length > 0;
  // damageAnalysis being present (even empty) means the pipeline has run
  const hasRun = damageAnalysis !== undefined && damageAnalysis !== null;

  return (
    <div className="space-y-4">
      {/* ── 1. Image + summary strip ──────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        {/* Section header */}
        <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
              Vehicle Damage Analysis
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Computer-vision inspection analysis for {vehicleModel}
            </p>
          </div>
          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
            YOLO + Vision AI
          </span>
        </div>

        {/* Two-column: image left, summary right */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">

          {/* Accident photo */}
          <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-900 aspect-video flex items-center justify-center">
            {imageUrl ? (
              <>
                <Image
                  src={imageUrl}
                  alt={imageName ?? 'damage photo'}
                  fill
                  className="object-cover"
                  unoptimized
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent p-3 flex flex-col justify-end text-white">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
                    <Camera className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span className="truncate">{imageName || 'damage_photo.jpg'}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5">Computer vision verified</span>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 text-slate-500 py-10">
                <Camera className="w-8 h-8 text-slate-600" />
                <span className="text-xs font-semibold">Damage Photo Attached</span>
                <span className="text-[10px] text-slate-400 font-mono">YOLOv11 segmented {damages.length} damage area(s)</span>
              </div>
            )}
          </div>

          {/* Summary damage list */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Detected Damage
            </span>

            {hasDamages ? (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {damages.map((item, idx) => {
                  const sev = (item.severity ?? 'unknown').toLowerCase();
                  const styles = sevStyle(sev);
                  const label =
                    item.vehicle_part && item.vehicle_part !== 'unknown'
                      ? formatLabel(item.vehicle_part)
                      : formatLabel(item.damage_type);

                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-4 py-3 bg-white hover:bg-slate-50/50 transition-colors"
                    >
                      <div className="min-w-0">
                        <span className="text-sm font-semibold text-slate-800 block truncate">
                          {label}
                        </span>
                        {item.vehicle_part && item.vehicle_part !== 'unknown' && (
                          <span className="text-[10px] text-slate-500 capitalize">
                            {item.damage_type}
                          </span>
                        )}
                      </div>
                      <span
                        className={`shrink-0 ml-3 text-[11px] font-bold uppercase px-2.5 py-0.5 rounded border ${styles.pill}`}
                      >
                        {sev}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : hasRun ? (
              <div className="flex items-center gap-2.5 border border-emerald-200 rounded-lg p-4 bg-emerald-50">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span className="text-xs font-semibold text-emerald-700">
                  No visible damage detected in this image.
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-slate-400 border border-slate-200 rounded-lg p-4 bg-slate-50">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Upload and analyse an image to see damage results.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── 2. Full detail cards — one per damage item ────────────────── */}
      {hasDamages && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Damage Assessment
            </h3>
            <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
              {damages.length} item{damages.length !== 1 ? 's' : ''} found
            </span>
          </div>

          {damages.map((item, idx) => (
            <DamageDetailCard key={idx} item={item} index={idx + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
