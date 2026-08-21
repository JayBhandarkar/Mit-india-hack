'use client';

import React, { useEffect, useState } from 'react';
import KpiCard from '@/components/dashboard/KpiCard';
import ClaimsTable from '@/components/dashboard/ClaimsTable';
import { ClaimItem } from '@/types/claim';
import { fetchAllClaims } from '@/lib/api';
import { UI_TEXT } from '@/lib/constants/claims';
import { useAuth } from '@/lib/context/AuthContext';
import { RefreshCw } from 'lucide-react';

export default function DashboardPage() {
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

  const total = claims.length;
  const pendingReview = claims.filter(c => c.status === 'REVIEW' || c.status === 'MORE_INFO').length;
  const docsPending = claims.filter(c => !c.documents || c.documents.length === 0).length;
  const processedToday = claims.filter(c => c.status === 'APPROVED' || c.status === 'SETTLED').length;

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200/80 pb-4">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight font-display">{UI_TEXT.dashboardTitle}</h1>
        <p className="text-xs text-slate-400 font-normal mt-0.5 font-sans">{UI_TEXT.dashboardSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title={UI_TEXT.kpiTotal} value={total} subtitle="Your motor claims in registry" />
        <KpiCard title={UI_TEXT.kpiReview} value={pendingReview} subtitle="Awaiting officer evaluation" />
        <KpiCard title="DOCS PENDING" value={docsPending} subtitle="Awaiting document upload" />
        <KpiCard title={UI_TEXT.kpiProcessedToday} value={processedToday} subtitle="Settled / Approved claims" />
      </div>

      {loading ? (
        <div className="p-12 bg-white rounded-2xl border border-slate-200/80 text-center text-slate-400 text-xs font-semibold flex items-center justify-center gap-2.5 shadow-2xs">
          <RefreshCw className="w-4 h-4 animate-spin text-slate-600" />
          <span>Loading claims from registry...</span>
        </div>
      ) : (
        <ClaimsTable claims={claims} />
      )}
    </div>
  );
}
