'use client';

import React, { useState } from 'react';
import { postClaimDecision } from '@/lib/api';
import { CLAIM_STATUS_MAP, UI_TEXT } from '@/lib/constants/claims';
import { CheckCircle2, ShieldAlert, Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';

interface ActionControlsProps {
  claimId: string;
  currentStatus: string;
  onStatusUpdated: (newStatus: string) => void;
}

export default function ActionControls({ claimId, currentStatus, onStatusUpdated }: ActionControlsProps) {
  const { user, requireAuth } = useAuth();
  const [loading, setLoading] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const statusConfig = CLAIM_STATUS_MAP[currentStatus] || {
    label: currentStatus,
    badgeStyle: 'bg-slate-100 text-slate-700 border-slate-200'
  };

  const handleAction = async (action: string, actionLabel: string) => {
    if (!user) {
      requireAuth(() => { });
      return;
    }
    setLoading(true);
    try {
      const updated = await postClaimDecision(claimId, action);
      if (updated && updated.status) {
        onStatusUpdated(updated.status);
      }
      setSavedMessage(`Claim decision recorded: ${actionLabel}`);
      setTimeout(() => setSavedMessage(null), 3500);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-2xs">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-sans">
            Claims Officer Decision
          </h2>
          <p className="text-xs text-slate-400 font-normal mt-0.5">
            Select the appropriate workflow action based on verified evidence
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-normal">Current Status:</span>
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusConfig.badgeStyle}`}>
            {statusConfig.label}
          </span>
        </div>
      </div>

      {savedMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200/60 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{savedMessage}</span>
        </div>
      )}

      {/* Decision Actions Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-semibold">
        <button
          type="button"
          onClick={() => handleAction('APPROVE', 'Proceed with Settlement')}
          disabled={loading}
          className="p-3 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
          <span>Approve for Settlement</span>
        </button>

        <button
          type="button"
          onClick={() => handleAction('REVIEW', 'Assign for Manual Investigation')}
          disabled={loading}
          className="p-3 rounded-xl border border-slate-300 bg-slate-900 hover:bg-slate-800 text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldAlert className="w-4 h-4 text-white" />}
          <span>Assign for Investigation</span>
        </button>
      </div>

      <p className="text-[11px] text-slate-400 text-center font-normal pt-1 font-sans">
        {UI_TEXT.officerDisclaimer}
      </p>
    </div>
  );
}
