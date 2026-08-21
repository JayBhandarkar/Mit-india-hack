'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ClaimItem } from '@/types/claim';
import { fetchClaimById, fetchClaimOcrJson } from '@/lib/api';
import CrossDocMatrix from '@/components/claims/CrossDocMatrix';
import OcrJsonViewer from '@/components/claims/OcrJsonViewer';
import ActionControls from '@/components/claims/ActionControls';
import { CLAIM_STATUS_MAP } from '@/lib/constants/claims';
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
      <div className="flex items-center justify-center min-h-[400px] text-slate-400 text-xs font-semibold">
        <RefreshCw className="w-4 h-4 animate-spin mr-2 text-slate-600" />
        <span>Loading Claim Details...</span>
      </div>
    );
  }

  if (!claim) {
    return (
      <div className="max-w-md mx-auto my-16 bg-white p-8 rounded-2xl border border-slate-200/80 text-center space-y-4 shadow-2xs">
        <div className="w-10 h-10 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto text-amber-600">
          <AlertCircle className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide font-display">Claim Not Found</h2>
          <p className="text-xs text-slate-400 mt-1 font-sans">
            No claim matching reference ID <strong className="text-slate-800 font-mono">{claimId}</strong> was found in the active registry.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            href="/claims"
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors"
          >
            Claims Queue
          </Link>
          <Link
            href="/submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-2xs transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Submit Claim</span>
          </Link>
        </div>
      </div>
    );
  }

  const statusConfig = CLAIM_STATUS_MAP[claim.status] || {
    label: claim.status,
    badgeStyle: 'bg-slate-100 text-slate-700 border-slate-200'
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
        <div>
          <Link href="/claims" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-slate-900 mb-2 transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Claims Queue</span>
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight font-display">
              CLAIM #{claim.claim_number}
            </h1>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusConfig.badgeStyle}`}>
              {statusConfig.label}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadReport}
            disabled={downloading}
            className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80 text-xs font-semibold px-4 py-2 rounded-xl shadow-2xs transition-all cursor-pointer"
          >
            {downloading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-600" />
            ) : (
              <Download className="w-3.5 h-3.5 text-slate-500" />
            )}
            <span>DOWNLOAD REPORT</span>
          </button>
        </div>
      </div>

      {/* Claimant Metadata Strip */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs shadow-2xs">
        <div>
          <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-widest font-sans">Claimant</span>
          <span className="font-bold text-slate-900 text-sm block mt-0.5 font-display">{claim.claimant_name}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-widest font-sans">Vehicle</span>
          <span className="font-mono font-bold text-slate-900 text-sm block mt-0.5">{claim.vehicle_no}</span>
          <span className="text-[11px] text-slate-400 block font-sans">{claim.vehicle_model}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-widest font-sans">Policy</span>
          <span className="font-mono font-bold text-slate-900 text-sm block mt-0.5">{claim.policy_no}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-widest font-sans">Accident Date</span>
          <span className="font-mono font-semibold text-slate-800 text-sm block mt-0.5">{claim.incident_date}</span>
        </div>
      </div>

      {/* OCR Extracted JSON Data */}
      {ocrBundle && <OcrJsonViewer ocrBundle={ocrBundle} />}

      {/* Document Cross-Check & Verification Matrix */}
      <CrossDocMatrix
        documents={claim.documents || []}
        discrepancies={claim.discrepancies || []}
        claimantName={claim.claimant_name}
        vehicleNo={claim.vehicle_no}
        policyNo={claim.policy_no}
      />

      {/* Officer Decision Actions */}
      <ActionControls
        claimId={claim.id}
        currentStatus={claim.status}
        onStatusUpdated={(newStatus) => setClaim({ ...claim, status: newStatus as any })}
      />
    </div>
  );
}
