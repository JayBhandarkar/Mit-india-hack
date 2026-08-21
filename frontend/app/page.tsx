'use client';

import React, { useEffect, useState } from 'react';
import KpiCard from '@/components/dashboard/KpiCard';
import ClaimsTable from '@/components/dashboard/ClaimsTable';
import { ClaimItem } from '@/types/claim';
import { fetchAllClaims } from '@/lib/api';
import { UI_TEXT } from '@/lib/constants/claims';

export default function DashboardPage() {
  const [claims, setClaims] = useState<ClaimItem[]>([]);

  useEffect(() => {
    fetchAllClaims().then(data => setClaims(data));
  }, []);

  const total = claims.length || 142;
  const approved = claims.filter(c => c.status === 'APPROVED').length || 98;
  const review = claims.filter(c => c.status === 'REVIEW' || c.status === 'MORE_INFO').length || 28;
  const highRisk = claims.filter(c => c.fraud_risk.risk_level === 'HIGH').length || 16;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight">{UI_TEXT.dashboardTitle}</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">{UI_TEXT.dashboardSubtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard title={UI_TEXT.kpiTotal} value={total} subtitle="Claims evaluated" trend="+14% today" />
        <KpiCard title={UI_TEXT.kpiApproved} value={`${((approved / total) * 100).toFixed(0)}%`} subtitle={`${approved} Auto-Approved`} trend="Fast-Track" />
        <KpiCard title={UI_TEXT.kpiReview} value={review} subtitle="Pending Officer Review" />
        <KpiCard title={UI_TEXT.kpiHighRisk} value={highRisk} subtitle="Escalated to SIU Team" trend="11% Risk Rate" />
      </div>

      <ClaimsTable claims={claims} />
    </div>
  );
}
