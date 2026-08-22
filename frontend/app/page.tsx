'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import KpiCard from '@/components/dashboard/KpiCard';
import ClaimsTable from '@/components/dashboard/ClaimsTable';
import { ClaimItem } from '@/types/claim';
import { fetchAllClaims } from '@/lib/api';
import { UI_TEXT } from '@/lib/constants/claims';
import { useAuth } from '@/lib/context/AuthContext';
import { RefreshCw, Lock, LogIn, UserPlus, ShieldCheck } from 'lucide-react';

export default function DashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [claims, setClaims] = useState<ClaimItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;

    if (!user || !user.email) {
      setClaims([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchAllClaims(user.email).then(data => {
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
        <p className="text-xs text-slate-400 font-normal mt-0.5 font-sans">
          {user ? `Logged in as ${user.email} • ${UI_TEXT.dashboardSubtitle}` : UI_TEXT.dashboardSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title={UI_TEXT.kpiTotal} value={total} subtitle={user ? "Your motor claims in registry" : "Sign in to view"} />
        <KpiCard title={UI_TEXT.kpiReview} value={pendingReview} subtitle={user ? "Awaiting officer evaluation" : "Sign in to view"} />
        <KpiCard title="DOCS PENDING" value={docsPending} subtitle={user ? "Awaiting document upload" : "Sign in to view"} />
        <KpiCard title={UI_TEXT.kpiProcessedToday} value={processedToday} subtitle={user ? "Settled / Approved claims" : "Sign in to view"} />
      </div>

      {loading ? (
        <div className="p-12 bg-white rounded-2xl border border-slate-200/80 text-center text-slate-400 text-xs font-semibold flex items-center justify-center gap-2.5 shadow-2xs">
          <RefreshCw className="w-4 h-4 animate-spin text-slate-600" />
          <span>{authLoading ? "Verifying authentication..." : "Loading claims from registry..."}</span>
        </div>
      ) : !user ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center shadow-2xs space-y-3">
          <div className="w-11 h-11 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto text-slate-500">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 font-display">Sign In to View Claims</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto font-sans">
              Sign in with your registered account to view your filed claims and AI estimations.
            </p>
          </div>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-2xs transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </Link>
          </div>
        </div>
      ) : (
        <ClaimsTable claims={claims} />
      )}
    </div>
  );
}
