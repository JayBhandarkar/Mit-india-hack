'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ClaimItem } from '@/types/claim';
import { fetchClaimById, fetchClaimOcrJson } from '@/lib/api';
import CrossDocMatrix from '@/components/claims/CrossDocMatrix';
import OcrJsonViewer from '@/components/claims/OcrJsonViewer';
import VisionDamageCard from '@/components/claims/VisionDamageCard';
import RiskGauge from '@/components/claims/RiskGauge';
import ActionControls from '@/components/claims/ActionControls';
import { RISK_LEVEL_MAP } from '@/lib/constants/claims';
import { ArrowLeft, Download, RefreshCw, AlertCircle, PlusCircle } from 'lucide-react';

export default function ClaimDetailPage() {
  const params = useParams();
  const claimId = (params?.id as string) || '';
  const [claim, setClaim] = useState<ClaimItem | null>(null);
  const [ocrBundle, setOcrBundle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!claimId) {
      setLoading(false);
      return;
    }
    Promise.all([
      fetchClaimById(claimId),
      fetchClaimOcrJson(claimId)
    ]).then(([claimData, ocrData]) => {
      setClaim(claimData);
      setOcrBundle(ocrData);
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });
  }, [claimId]);

  const handleDownloadReport = () => {
    setDownloading(true);
    setTimeout(() => {
      setDownloading(false);
      alert(`Claim Report for ${claimId} generated.`);
    }, 800);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px] text-slate-500 text-xs font-semibold">
        <RefreshCw className="w-5 h-5 animate-spin mr-2 text-indigo-600" />
        <span>Loading Claim Analysis...</span>
      </div>
    );
  }

  if (!claim) {
    return (
      <div className="max-w-md mx-auto my-16 bg-white p-8 rounded-xl border border-slate-200 text-center space-y-4 shadow-xs">
        <div className="w-12 h-12 rounded-full bg-amber-50 flex items-center justify-center mx-auto text-amber-600">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Claim Not Found</h2>
          <p className="text-xs text-slate-500 mt-1">
            No claim matching reference ID <strong className="text-slate-800">{claimId}</strong> was found in the active registry.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition-colors"
          >
            Dashboard
          </Link>
          <Link
            href="/submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg shadow-xs transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Submit Claim</span>
          </Link>
        </div>
      </div>
    );
  }

  const riskConfig = RISK_LEVEL_MAP[claim.fraud_risk?.risk_level] || RISK_LEVEL_MAP.LOW;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <Link href="/" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-2 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              CLAIM #{claim.claim_number}
            </h1>
            <span className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold border ${riskConfig.badgeStyle}`}>
              <span>{riskConfig.dot}</span>
              <span>{riskConfig.label} RISK</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadReport}
            disabled={downloading}
            className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold px-4 py-2 rounded-lg shadow-xs transition-colors"
          >
            {downloading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-600" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>DOWNLOAD REPORT</span>
          </button>
        </div>
      </div>

      {/* Claimant Metadata Strip */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-medium">
        <div>
          <span className="text-[10px] font-bold text-slate-400 block uppercase">Claimant</span>
          <span className="font-bold text-slate-900 block mt-0.5">{claim.claimant_name}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-400 block uppercase">Vehicle</span>
          <span className="font-bold text-slate-900 block mt-0.5">{claim.vehicle_no}</span>
          <span className="text-[11px] text-slate-400 block">{claim.vehicle_model}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-400 block uppercase">Policy</span>
          <span className="font-bold text-slate-900 block mt-0.5">{claim.policy_no}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-400 block uppercase">Accident Date</span>
          <span className="font-bold text-slate-900 block mt-0.5">{claim.incident_date}</span>
        </div>
      </div>

      {/* Docling + Surya OCR Extracted JSON Data */}
      {ocrBundle && <OcrJsonViewer ocrBundle={ocrBundle} />}

      {/* 1. Document Verification */}
      <CrossDocMatrix
        documents={claim.documents || []}
        discrepancies={claim.discrepancies || []}
        claimantName={claim.claimant_name}
        vehicleNo={claim.vehicle_no}
        policyNo={claim.policy_no}
      />

      {/* 2. Vehicle Damage Analysis & 3. Repair-Cost Estimation */}
      {claim.repair_estimate && (
        <VisionDamageCard
          estimate={claim.repair_estimate}
          vehicleModel={claim.vehicle_model}
        />
      )}

      {/* 4. Claim Risk, Risk Reasons & 5. Final Recommendation */}
      {claim.fraud_risk && (
        <RiskGauge fraudRisk={claim.fraud_risk} />
      )}

      {/* 6. Officer Decision Actions */}
      <ActionControls
        claimId={claim.id}
        currentStatus={claim.status}
        onStatusUpdated={(newStatus) => setClaim({ ...claim, status: newStatus as any })}
      />
    </div>
  );
}
