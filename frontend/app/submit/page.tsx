'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/context/AuthContext';
import { ArrowRight, Loader2 } from 'lucide-react';

export default function SubmitClaimPage() {
  const router = useRouter();
  const { user, requireAuth } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [claimantName, setClaimantName] = useState(user?.name || '');

  useEffect(() => {
    if (user?.name && !claimantName) {
      setClaimantName(user.name);
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      requireAuth(() => { });
      return;
    }
    if (!claimantName.trim()) {
      alert('Please enter policyholder claimant name.');
      return;
    }

    setSubmitting(true);

    try {
      const body = new FormData();
      body.append('claimant_name', claimantName.trim());
      if (user?.email) {
        body.append('user_email', user.email);
      }

      const res = await fetch('http://localhost:8000/api/v1/claims/submit', {
        method: 'POST',
        body,
      });

      if (!res.ok) throw new Error('HTTP error ' + res.status);
      const data = await res.json();
      router.push(`/verification?claim_id=${data.id}`);
    } catch (err) {
      console.error('Error registering claim:', err);
      alert('Could not connect to backend server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInputFocus = () => {
    if (!user) {
      requireAuth(() => { });
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6 pt-4">
      <div className="border-b border-slate-200/80 pb-4">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight font-display">
          Register New Motor Claim
        </h1>
        <p className="text-xs text-slate-400 font-normal mt-0.5">
          Enter policyholder name to register a claim dossier. Vehicle, DL, and policy details are extracted automatically from uploaded scans.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 sm:p-7 space-y-6">
        <div className="space-y-2">
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest font-sans">
            Policyholder Claimant Name
          </label>
          <input
            type="text"
            placeholder="e.g. Rahul Sharma"
            value={claimantName}
            onFocus={handleInputFocus}
            onChange={e => setClaimantName(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:bg-white focus:border-slate-400 focus:ring-1 focus:ring-slate-400/20 font-semibold text-sm text-slate-900 transition-all font-sans"
            required
            autoFocus
          />
          <span className="text-[11px] text-slate-400 font-normal block font-sans">
            A unique 4-digit numeric Claim ID (<span className="font-mono text-slate-700 font-semibold">CLM-2026-XXXX</span>) will be assigned automatically upon registration.
          </span>
        </div>

        <div className="pt-2 flex items-center justify-between border-t border-slate-100">
          <span className="text-[11px] text-slate-400 font-normal">
            Step 1 of 3: Registration
          </span>
          <button
            type="submit"
            disabled={submitting || (!user ? false : !claimantName.trim())}
            className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white font-semibold text-xs px-6 py-2.5 rounded-xl shadow-2xs transition-all cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Registering Claim...</span>
              </>
            ) : (
              <>
                <span>Register Claim &amp; Proceed</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
