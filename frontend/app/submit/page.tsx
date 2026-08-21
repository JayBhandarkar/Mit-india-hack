'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/context/AuthContext';
import { FilePlus, ArrowRight, Loader2 } from 'lucide-react';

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
      requireAuth(() => {});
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
      alert('Could not connect to FastAPI backend server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInputFocus = () => {
    if (!user) {
      requireAuth(() => {});
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div>
        <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <FilePlus className="w-5 h-5 text-indigo-600" />
          <span>Register New Motor Claim</span>
        </h1>
        <p className="text-xs text-slate-500 font-medium mt-0.5">
          Enter policyholder name to register a claim. Vehicle and policy details will be extracted automatically from uploaded document scans.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-5">
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">
            Policyholder Claimant Name
          </label>
          <input
            type="text"
            placeholder="e.g. Rahul Sharma"
            value={claimantName}
            onFocus={handleInputFocus}
            onChange={e => setClaimantName(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-indigo-500 font-semibold text-sm text-slate-900 transition-colors"
            required
            autoFocus
          />
          <span className="text-[11px] text-slate-400 font-medium block">
            A unique Claim ID will be assigned automatically upon registration.
          </span>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={submitting || (!user ? false : !claimantName.trim())}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Registering Claim...</span>
              </>
            ) : (
              <>
                <span>Register Claim & Proceed</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
