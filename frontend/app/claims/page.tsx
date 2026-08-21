'use client';

import React, { useEffect, useState } from 'react';
import ClaimsTable from '@/components/dashboard/ClaimsTable';
import { ClaimItem } from '@/types/claim';
import { fetchAllClaims } from '@/lib/api';
import { useAuth } from '@/lib/context/AuthContext';
import { RefreshCw } from 'lucide-react';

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
    <div className="space-y-6">
      <div className="border-b border-slate-200/80 pb-4">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight font-display">
          Motor Claims Queue
        </h1>
        <p className="text-xs text-slate-400 font-normal mt-0.5">
          Active motor claims requiring review, document cross-checks, or decision actions
        </p>
      </div>

      {loading ? (
        <div className="p-12 bg-white rounded-2xl border border-slate-200/80 text-center text-slate-400 text-xs font-semibold flex items-center justify-center gap-2.5 shadow-2xs">
          <RefreshCw className="w-4 h-4 animate-spin text-slate-600" />
          <span>Loading claims queue...</span>
        </div>
      ) : (
        <ClaimsTable claims={claims} />
      )}
    </div>
  );
}
