'use client';

import React from 'react';
import { Settings, Shield, Bell, User, CheckCircle2 } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="max-w-4xl space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">Settings</h1>
        <p className="text-xs text-slate-500 font-medium mt-0.5">
          Configure ClaimPilot AI triage thresholds, notification preferences, and officer profile
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-sm">
            RS
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Officer Rajesh Sharma</h3>
            <p className="text-xs text-slate-500">Senior Motor Claims Adjudicator • SIU Unit</p>
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Triage & Risk Thresholds</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <span className="font-bold text-slate-900 block">Document Cross-Check Mode</span>
              <span className="text-slate-500 text-[11px] block mt-0.5">Automatic field match across RC, DL & Policy</span>
              <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[11px] mt-2">
                <CheckCircle2 className="w-3.5 h-3.5" /> Enabled (Strict 1-to-1)
              </span>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <span className="font-bold text-slate-900 block">High Risk Auto-Escalation</span>
              <span className="text-slate-500 text-[11px] block mt-0.5">Flag claims with duplicate vehicle reg for SIU</span>
              <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[11px] mt-2">
                <CheckCircle2 className="w-3.5 h-3.5" /> Enabled (SIU Queue Active)
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
