'use client';

import React, { useEffect, useState } from 'react';
import ClaimsTable from '@/components/dashboard/ClaimsTable';
import { ClaimItem } from '@/types/claim';
import { fetchAllClaims } from '@/lib/api';
import { ShieldAlert, AlertTriangle } from 'lucide-react';

export default function FraudQueuePage() {
  const [claims, setClaims] = useState<ClaimItem[]>([]);

  useEffect(() => {
    fetchAllClaims().then(data => {
      setClaims(data.filter(c => c.fraud_risk.risk_level === 'HIGH' || c.fraud_risk.risk_level === 'MEDIUM'));
    });
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-rose-900 text-white rounded-2xl p-6 shadow-md">
        <div className="flex items-center gap-2 text-rose-300 text-xs font-bold uppercase tracking-wider mb-1">
          <ShieldAlert className="w-4 h-4 text-rose-400" />
          <span>Fraud Investigation Queue (SIU)</span>
        </div>
        <h1 className="text-xl font-extrabold tracking-tight">Suspicious & High Risk Motor Claims</h1>
        <p className="text-xs text-rose-200 font-medium mt-1">
          Claims flagged with duplicate vehicle registration numbers, cross-document field mismatches, or date anomalies.
        </p>
      </div>

      <ClaimsTable claims={claims} />
    </div>
  );
}
