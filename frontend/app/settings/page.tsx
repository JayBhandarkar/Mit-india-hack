'use client';

import React from 'react';
import { User, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';
import Link from 'next/link';

export default function SettingsPage() {
  const { user } = useAuth();

  return (
    <div className="max-w-4xl space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">Account & System Configuration</h1>
        <p className="text-xs text-slate-500 font-medium mt-0.5">
          Manage user profile and automated claim triage parameters
        </p>
      </div>

      {user ? (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-base shadow-xs">
                {user.name ? user.name.split(' ').map((n) => n[0]).join('').slice(0, 2) : 'U'}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">{user.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5 font-medium">{user.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Active
              </span>
            </div>
          </div>

          <div className="space-y-4 pt-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Automated Triage Settings</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <span className="font-bold text-slate-900 block">Cross-Document Verification</span>
                <span className="text-slate-500 text-[11px] block mt-0.5">Automated field match across RC, DL, Claim Form & Policy</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[11px] mt-2">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Enabled
                </span>
              </div>

              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <span className="font-bold text-slate-900 block">Fraud Risk Scoring (0–100)</span>
                <span className="text-slate-500 text-[11px] block mt-0.5">Multi-signal fraud detection and discrepancy radar</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[11px] mt-2">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Active
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-4">
          <User className="w-8 h-8 text-indigo-600 mx-auto" />
          <div>
            <h3 className="text-sm font-bold text-slate-900">Not Signed In</h3>
            <p className="text-xs text-slate-500 mt-1">Please sign in to access settings</p>
          </div>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs"
          >
            Sign In <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
