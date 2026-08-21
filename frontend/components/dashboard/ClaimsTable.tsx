'use client';

import React from 'react';
import Link from 'next/link';
import { ClaimItem } from '@/types/claim';
import { CLAIM_STATUS_MAP, RISK_LEVEL_MAP } from '@/lib/constants/claims';
import { ArrowRight, PlusCircle, Inbox } from 'lucide-react';

interface ClaimsTableProps {
  claims: ClaimItem[];
}

export default function ClaimsTable({ claims }: ClaimsTableProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Recent Claims ({claims.length})
        </h2>
        {claims.length > 0 && (
          <Link
            href="/submit"
            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>New Claim</span>
          </Link>
        )}
      </div>

      {claims.length === 0 ? (
        <div className="p-10 text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
            <Inbox className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">No Claims in Registry</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Submit your first motor insurance claim to trigger automated 4-layer AI triage, OCR verification, and risk analysis.
            </p>
          </div>
          <Link
            href="/submit"
            className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-lg shadow-xs transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Submit New Claim</span>
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-medium">
            <thead className="bg-slate-50/80 text-slate-500 border-b border-slate-200 text-[11px] uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-5 py-2.5">Claim ID</th>
                <th className="px-5 py-2.5">Claimant</th>
                <th className="px-5 py-2.5">Vehicle</th>
                <th className="px-5 py-2.5">Date</th>
                <th className="px-5 py-2.5">Status</th>
                <th className="px-5 py-2.5">Risk</th>
                <th className="px-5 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {claims.map((claim) => {
                const statusConfig = CLAIM_STATUS_MAP[claim.status] || {
                  label: claim.status,
                  badgeStyle: 'bg-slate-100 text-slate-700 border-slate-200'
                };
                const riskConfig = RISK_LEVEL_MAP[claim.fraud_risk?.risk_level] || RISK_LEVEL_MAP.LOW;

                return (
                  <tr key={claim.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3 font-bold text-slate-900">{claim.claim_number}</td>
                    <td className="px-5 py-3 font-semibold text-slate-800">{claim.claimant_name}</td>
                    <td className="px-5 py-3">
                      <span className="font-semibold text-slate-900">{claim.vehicle_no}</span>
                      <span className="text-slate-400 text-[11px] block">{claim.vehicle_model}</span>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{claim.incident_date}</td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusConfig.badgeStyle}`}>
                        {statusConfig.label}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${riskConfig.badgeStyle}`}>
                        <span>{riskConfig.dot}</span>
                        <span>{riskConfig.label}</span>
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        href={`/claims/${claim.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
                      >
                        <span>View Claim</span>
                        <ArrowRight className="w-3.5 h-3.5" />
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
  );
}
