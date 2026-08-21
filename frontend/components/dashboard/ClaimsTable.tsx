'use client';

import React from 'react';
import Link from 'next/link';
import { ClaimItem } from '@/types/claim';
import { CLAIM_STATUS_MAP } from '@/lib/constants/claims';
import { ArrowRight, PlusCircle, Inbox } from 'lucide-react';

interface ClaimsTableProps {
  claims: ClaimItem[];
}

export default function ClaimsTable({ claims }: ClaimsTableProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-sans">
          Recent Claims ({claims.length})
        </h2>
        {claims.length > 0 && (
          <Link
            href="/submit"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>New Claim</span>
          </Link>
        )}
      </div>

      {claims.length === 0 ? (
        <div className="p-12 text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto text-slate-400">
            <Inbox className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-display">No Claims in Registry</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto font-sans">
              Submit a motor insurance claim to process document cross-checks and OCR verification.
            </p>
          </div>
          <Link
            href="/submit"
            className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-2xs transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Submit New Claim</span>
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-medium">
            <thead className="bg-slate-50/60 text-slate-400 border-b border-slate-100 text-[10px] uppercase tracking-widest font-semibold font-sans">
              <tr>
                <th className="px-5 py-3">Claim ID</th>
                <th className="px-5 py-3">Claimant</th>
                <th className="px-5 py-3">Vehicle</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-sans">
              {claims.map((claim) => {
                const statusConfig = CLAIM_STATUS_MAP[claim.status] || {
                  label: claim.status,
                  badgeStyle: 'bg-slate-100 text-slate-700 border-slate-200'
                };

                return (
                  <tr key={claim.id} className="hover:bg-slate-50/70 transition-colors group">
                    <td className="px-5 py-3.5 font-bold text-slate-900 font-mono text-xs tracking-tight">
                      {claim.claim_number}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-slate-900 font-display">
                      {claim.claimant_name}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-semibold text-slate-900 font-mono text-xs">{claim.vehicle_no}</span>
                      <span className="text-slate-400 text-[11px] block font-sans">{claim.vehicle_model}</span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 font-mono text-[11px]">
                      {claim.incident_date}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${statusConfig.badgeStyle}`}>
                        {statusConfig.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/claims/${claim.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 transition-all group-hover:translate-x-0.5"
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
  );
}
