'use client';

import React, { useEffect, useState } from 'react';
import KpiCard from '@/components/dashboard/KpiCard';
import { ClaimItem } from '@/types/claim';
import { fetchAllClaims } from '@/lib/api';
import { useAuth } from '@/lib/context/AuthContext';
import { BarChart2, RefreshCw } from 'lucide-react';

export default function ReportsPage() {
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
  const approved = claims.filter(c => c.status === 'APPROVED' || c.status === 'SETTLED').length;
  const pending = claims.filter(c => c.status === 'REVIEW' || c.status === 'MORE_INFO').length;
  const highRisk = claims.filter(c => c.fraud_risk?.risk_level === 'HIGH').length;
  const mediumRisk = claims.filter(c => c.fraud_risk?.risk_level === 'MEDIUM').length;
  const lowRisk = claims.filter(c => c.fraud_risk?.risk_level === 'LOW').length;

  const lowPct = total > 0 ? Math.round((lowRisk / total) * 100) : 0;
  const medPct = total > 0 ? Math.round((mediumRisk / total) * 100) : 0;
  const highPct = total > 0 ? Math.round((highRisk / total) * 100) : 0;

  const avgCost = total > 0
    ? Math.round(
        claims.reduce((acc, c) => acc + ((c.repair_estimate?.total_min || 0) + (c.repair_estimate?.total_max || 0)) / 2, 0) / total
      )
    : 0;

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200/80 pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight font-display flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-slate-700" />
            <span>Reports &amp; Claim Intelligence</span>
          </h1>
          <p className="text-xs text-slate-400 font-normal mt-0.5 font-sans">
            Operational metrics and risk distribution computed dynamically from your active claims
          </p>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 text-xs font-semibold flex items-center justify-center gap-2.5 shadow-2xs bg-white rounded-2xl border border-slate-200/80">
          <RefreshCw className="w-4 h-4 animate-spin text-slate-600" />
          <span>Calculating report metrics...</span>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard title="TOTAL CLAIMS" value={total} subtitle="Your claims in registry" />
            <KpiCard title="PROCESSED" value={approved} subtitle="Settled / Approved claims" />
            <KpiCard title="PENDING REVIEW" value={pending} subtitle="Awaiting officer decision" />
            <KpiCard title="HIGH RISK" value={highRisk} subtitle="Assigned for investigation" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* 1. Risk Distribution */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-2xs">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-sans">
                Risk Distribution
              </h2>
              {total === 0 ? (
                <p className="text-xs text-slate-400 font-normal font-sans">No claims recorded yet.</p>
              ) : (
                <div className="space-y-3 text-xs">
                  <div>
                    <div className="flex items-center justify-between font-semibold mb-1">
                      <span className="text-slate-700 font-sans">🟢 LOW Risk</span>
                      <span className="text-slate-900 font-bold font-mono">{lowPct}% ({lowRisk})</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${lowPct}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between font-semibold mb-1">
                      <span className="text-slate-700 font-sans">🟡 MEDIUM Risk</span>
                      <span className="text-slate-900 font-bold font-mono">{medPct}% ({mediumRisk})</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div className="bg-amber-500 h-2 rounded-full" style={{ width: `${medPct}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between font-semibold mb-1">
                      <span className="text-slate-700 font-sans">🔴 HIGH Risk</span>
                      <span className="text-slate-900 font-bold font-mono">{highPct}% ({highRisk})</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div className="bg-rose-500 h-2 rounded-full" style={{ width: `${highPct}%` }} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Common Claim Issues */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-2xs">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-sans">
                Claim Verification Flags
              </h2>
              {total === 0 ? (
                <p className="text-xs text-slate-400 font-normal font-sans">No claims evaluated yet.</p>
              ) : (
                <div className="space-y-2 text-xs font-medium text-slate-700 font-sans">
                  <div className="p-2.5 bg-slate-50/60 border border-slate-200/70 rounded-xl flex items-center justify-between">
                    <span>Document Discrepancies</span>
                    <span className="font-bold text-slate-900 font-mono">
                      {claims.filter(c => (c.discrepancies?.length || 0) > 0).length} claims
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-50/60 border border-slate-200/70 rounded-xl flex items-center justify-between">
                    <span>Needs Additional Documents</span>
                    <span className="font-bold text-slate-900 font-mono">
                      {claims.filter(c => c.status === 'MORE_INFO').length} claims
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-50/60 border border-slate-200/70 rounded-xl flex items-center justify-between">
                    <span>Clean Verification (0 flags)</span>
                    <span className="font-bold text-slate-900 font-mono">
                      {claims.filter(c => (!c.discrepancies || c.discrepancies.length === 0) && c.fraud_risk?.risk_level === 'LOW').length} claims
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* 3. Estimated Repair Costs */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-2xs">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-sans">
                Estimated Repair Costs
              </h2>
              {total === 0 ? (
                <p className="text-xs text-slate-400 font-normal font-sans">No repair estimates computed yet.</p>
              ) : (
                <div className="space-y-2.5 text-xs font-medium">
                  <div className="p-3 bg-slate-50/60 border border-slate-200/70 rounded-xl">
                    <span className="text-slate-400 text-[10px] uppercase font-bold block font-sans">Avg Claim Repair Estimate</span>
                    <span className="text-lg font-bold text-slate-900 block mt-0.5 font-mono">
                      ₹{avgCost.toLocaleString()}
                    </span>
                    <span className="text-[11px] text-slate-400 font-sans">Across {total} evaluated claims</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
