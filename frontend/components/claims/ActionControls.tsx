'use client';

import React, { useState } from 'react';
import { postClaimDecision } from '@/lib/api';
import { CLAIM_STATUS_MAP, UI_TEXT } from '@/lib/constants/claims';
import { CheckCircle2, HelpCircle, FileSearch, ShieldAlert, Loader2 } from 'lucide-react';

interface ActionControlsProps {
  claimId: string;
  currentStatus: string;
  onStatusUpdated: (newStatus: string) => void;
}

export default function ActionControls({ claimId, currentStatus, onStatusUpdated }: ActionControlsProps) {
  const [loading, setLoading] = useState(false);
  const [officerNote, setOfficerNote] = useState('');
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const statusConfig = CLAIM_STATUS_MAP[currentStatus] || {
    label: currentStatus,
    badgeStyle: 'bg-slate-100 text-slate-700 border-slate-200'
  };

  const handleAction = async (action: string, actionLabel: string) => {
    setLoading(true);
    try {
      const updated = await postClaimDecision(claimId, action);
      onStatusUpdated(updated.status);
      setSavedMessage(`Claim decision recorded: ${actionLabel}`);
      setTimeout(() => setSavedMessage(null), 3500);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Claims Officer Decision
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Select the appropriate workflow action based on verified evidence
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-medium">Current Status:</span>
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusConfig.badgeStyle}`}>
            {statusConfig.label}
          </span>
        </div>
      </div>

      {savedMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{savedMessage}</span>
        </div>
      )}

      {/* Decision Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold">
        <button
          type="button"
          onClick={() => handleAction('APPROVE', 'Proceed with Settlement')}
          disabled={loading}
          className="p-3 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
          <span>Approve for Settlement</span>
        </button>

        <button
          type="button"
          onClick={() => handleAction('REQUEST_INFO', 'Request Clarification / Documents')}
          disabled={loading}
          className="p-3 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <HelpCircle className="w-4 h-4 text-amber-600" />}
          <span>Request More Info</span>
        </button>

        <button
          type="button"
          onClick={() => handleAction('REVIEW', 'Assign for Manual Investigation')}
          disabled={loading}
          className="p-3 rounded-lg border border-slate-200 bg-slate-900 hover:bg-slate-800 text-white transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldAlert className="w-4 h-4 text-white" />}
          <span>Assign for Investigation</span>
        </button>
      </div>

      <p className="text-[11px] text-slate-400 text-center font-medium">
        {UI_TEXT.officerDisclaimer}
      </p>
    </div>
  );
}
