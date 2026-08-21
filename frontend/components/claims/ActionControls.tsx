'use client';

import React, { useState } from 'react';
import { postClaimDecision } from '@/lib/api';

interface ActionControlsProps {
  claimId: string;
  currentStatus: string;
  onStatusUpdated: (newStatus: string) => void;
}

export default function ActionControls({ claimId, currentStatus, onStatusUpdated }: ActionControlsProps) {
  const [loading, setLoading] = useState(false);

  const handleAction = async (action: string) => {
    setLoading(true);
    try {
      const updated = await postClaimDecision(claimId, action);
      onStatusUpdated(updated.status);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-3">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
          Claims Officer Decision Action
        </h3>
        <span className="text-xs font-medium text-slate-500">
          Status: <strong className="text-slate-900">{currentStatus}</strong>
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-semibold">
        <button
          onClick={() => handleAction('APPROVE')}
          disabled={loading}
          className="py-2.5 px-3 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 transition-colors disabled:opacity-50"
        >
          Approve Claim
        </button>

        <button
          onClick={() => handleAction('REQUEST_INFO')}
          disabled={loading}
          className="py-2.5 px-3 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 transition-colors disabled:opacity-50"
        >
          Request Info
        </button>

        <button
          onClick={() => handleAction('REVIEW')}
          disabled={loading}
          className="py-2.5 px-3 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 transition-colors disabled:opacity-50"
        >
          Escalate Review
        </button>

        <button
          onClick={() => handleAction('REJECT')}
          disabled={loading}
          className="py-2.5 px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 transition-colors disabled:opacity-50"
        >
          Reject Claim
        </button>
      </div>
    </div>
  );
}
