'use client';

import React from 'react';
import Link from 'next/link';
import { ClaimItem } from '@/types/claim';
import { CLAIM_STATUS_MAP, RISK_LEVEL_MAP } from '@/lib/constants/claims';
import { ChevronRight } from 'lucide-react';

interface ClaimsTableProps {
  claims: ClaimItem[];
}

export default function ClaimsTable({ claims }: ClaimsTableProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Active Claim Queue ({claims.length})
        </h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs font-medium">
          <thead className="bg-slate-50/80 text-slate-500 border-b border-slate-200/80 text-[11px] uppercase tracking-wider font-semibold">
            <tr>
              <th className="px-5 py-3">Claim Reference</th>
              <th className="px-5 py-3">Policyholder & Vehicle</th>
              <th className="px-5 py-3">Incident Date</th>
              <th className="px-5 py-3">Est. Repair Range</th>
              <th className="px-5 py-3">Fraud Risk</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {claims.map((claim) => {
              const statusConfig = CLAIM_STATUS_MAP[claim.status] || { label: claim.status, badgeStyle: 'bg-slate-100 text-slate-700' };
              const riskConfig = RISK_LEVEL_MAP[claim.fraud_risk.risk_level] || { label: claim.fraud_risk.risk_level, badgeStyle: 'bg-slate-100 text-slate-700' };

              return (
                <tr key={claim.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="px-5 py-3.5 font-semibold text-slate-900">{claim.claim_number}</td>
                  <td className="px-5 py-3.5">
                    <span className="font-semibold text-slate-900 block">{claim.claimant_name}</span>
                    <span className="text-[11px] text-slate-500">{claim.vehicle_no} • {claim.vehicle_model}</span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{claim.incident_date}</td>
                  <td className="px-5 py-3.5 font-semibold text-slate-900">
                    {claim.repair_estimate.formatted_range}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${riskConfig.badgeStyle}`}>
                      <span>{claim.fraud_risk.score}/100</span>
                      <span>({riskConfig.label})</span>
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusConfig.badgeStyle}`}>
                      {statusConfig.label}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/claims/${claim.id}`}
                      className="inline-flex items-center gap-0.5 text-slate-900 hover:text-indigo-600 font-semibold transition-colors"
                    >
                      <span>View</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
