'use client';

import React, { useEffect, useState } from 'react';
import ClaimsTable from '@/components/dashboard/ClaimsTable';
import { ClaimItem } from '@/types/claim';
import { fetchAllClaims } from '@/lib/api';
import { useAuth } from '@/lib/context/AuthContext';
import { FileText, RefreshCw } from 'lucide-react';

export default function ClaimsQueuePage() {
  const { user, isLoading: authLoading } = useAuth();
  const [claims, setClaims] = useState<ClaimItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    fetchAllClaims(user?.email).then(data => {
      setClaims(data);
      setLoading(false);
    });
  }, [user, authLoading]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3.5">
        <div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            <span>Motor Claims Queue</span>
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Active motor claims requiring review, document cross-checks, or decision actions
          </p>
        </div>
      </div>

      {loading ? (
        <div className="p-10 bg-white rounded-xl border border-slate-200 text-center text-slate-400 text-xs font-semibold flex items-center justify-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
          <span>Loading claims queue...</span>
        </div>
      ) : (
        <ClaimsTable claims={claims} />
      )}
    </div>
  );
}
