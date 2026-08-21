'use client';

import React from 'react';
import { User, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';
import Link from 'next/link';

export default function SettingsPage() {
  const { user } = useAuth();

  return (
    <div className="max-w-4xl space-y-6">
      <div className="border-b border-slate-200/80 pb-4">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight font-display">Account &amp; System Configuration</h1>
        <p className="text-xs text-slate-400 font-normal mt-0.5 font-sans">
          Manage user profile and automated claim triage parameters
        </p>
      </div>

      {user ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-6 shadow-2xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-slate-900 flex items-center justify-center text-white font-bold text-sm shadow-2xs font-mono">
                {user.name ? user.name.split(' ').map((n) => n[0]).join('').slice(0, 2) : 'U'}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 font-display">{user.name}</h3>
                <p className="text-xs text-slate-400 mt-0.5 font-normal font-sans">{user.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-3 py-1 rounded-full font-sans">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Active
              </span>
            </div>
          </div>

          <div className="space-y-4 pt-1">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-sans">Automated Triage Settings</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-4 rounded-xl bg-slate-50/60 border border-slate-200/80">
                <span className="font-semibold text-slate-900 block font-sans">Cross-Document Verification</span>
                <span className="text-slate-400 text-[11px] block mt-0.5 font-sans">Automated field match across RC, DL, Claim Form &amp; Policy</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-[11px] mt-2 font-mono">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Enabled
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50/60 border border-slate-200/80">
                <span className="font-semibold text-slate-900 block font-sans">Fraud Risk Scoring (0–100)</span>
                <span className="text-slate-400 text-[11px] block mt-0.5 font-sans">Multi-signal fraud detection and discrepancy radar</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-[11px] mt-2 font-mono">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Active
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center space-y-4 shadow-2xs">
          <User className="w-8 h-8 text-slate-400 mx-auto" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 font-display">Not Signed In</h3>
            <p className="text-xs text-slate-400 mt-1 font-sans">Please sign in to access settings</p>
          </div>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shadow-2xs transition-colors"
          >
            <span>Sign In</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
