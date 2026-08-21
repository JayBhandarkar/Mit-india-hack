'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ClaimItem } from '@/types/claim';
import { fetchAllClaims } from '@/lib/api';
import { RISK_LEVEL_MAP } from '@/lib/constants/claims';
import { useAuth } from '@/lib/context/AuthContext';
import { ShieldAlert, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function FraudAlertsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [claims, setClaims] = useState<ClaimItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    fetchAllClaims(user?.email).then(data => {
      setClaims(data.filter(c => c.fraud_risk?.risk_level === 'HIGH' || c.fraud_risk?.risk_level === 'MEDIUM'));
      setLoading(false);
    });
  }, [user, authLoading]);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200/80 pb-4">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight font-display flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-rose-600" />
          <span>Fraud Alerts</span>
        </h1>
        <p className="text-xs text-slate-400 font-normal mt-0.5">
          Claims flagged with potential fraud indicators, duplicate records, or document mismatches
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-sans">
            Flagged Claims Queue ({claims.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs font-medium font-sans">
            Loading fraud alerts...
          </div>
        ) : claims.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500" />
            <h3 className="text-sm font-bold text-slate-800 font-display">No Flagged Claims</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto font-sans">
              There are currently no high or medium risk claims in your investigation queue.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-medium">
              <thead className="bg-slate-50/60 text-slate-400 border-b border-slate-100 text-[10px] uppercase tracking-widest font-semibold font-sans">
                <tr>
                  <th className="px-5 py-3">Claim ID</th>
                  <th className="px-5 py-3">Risk</th>
                  <th className="px-5 py-3">Main Indicator</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-sans">
                {claims.map((claim) => {
                  const riskConfig = RISK_LEVEL_MAP[claim.fraud_risk?.risk_level] || RISK_LEVEL_MAP.HIGH;
                  const mainIndicator = claim.fraud_risk?.reasons?.[0] || claim.fraud_risk?.indicators?.[0]?.title || 'Cross-document anomaly detected';

                  return (
                    <tr key={claim.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5 font-bold text-slate-900 font-mono text-xs">{claim.claim_number}</td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${riskConfig.badgeStyle}`}>
                          <span>{riskConfig.dot}</span>
                          <span>{riskConfig.label}</span>
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-800">
                        <span className="font-semibold">{mainIndicator}</span>
                        <span className="text-slate-400 text-[11px] block mt-0.5 font-sans">Claimant: {claim.claimant_name} • {claim.vehicle_no}</span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-500 font-mono text-[11px]">{claim.incident_date}</td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          href={`/claims/${claim.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors"
                        >
                          <span>View Claim</span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
