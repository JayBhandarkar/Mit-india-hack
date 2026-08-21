'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { ClaimItem } from '@/types/claim';
import { fetchClaimById, fetchClaimOcrJson } from '@/lib/api';
import CrossDocMatrix from '@/components/claims/CrossDocMatrix';
import OcrJsonViewer from '@/components/claims/OcrJsonViewer';
import VisionDamageCard from '@/components/claims/VisionDamageCard';
import RiskGauge from '@/components/claims/RiskGauge';
import ActionControls from '@/components/claims/ActionControls';
import AiChatSidebar from '@/components/ai-agent/AiChatSidebar';
import { ArrowLeft, Download, RefreshCw, Calendar, MapPin, Car } from 'lucide-react';
import Link from 'next/link';

export default function ClaimDetailPage() {
  const params = useParams();
  const claimId = (params?.id as string) || 'CLM-2026-9948';
  const [claim, setClaim] = useState<ClaimItem | null>(null);
  const [ocrBundle, setOcrBundle] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetchClaimById(claimId),
      fetchClaimOcrJson(claimId)
    ]).then(([claimData, ocrData]) => {
      setClaim(claimData);
      setOcrBundle(ocrData);
      setLoading(false);
    });
  }, [claimId]);

  if (loading || !claim) {
    return (
      <div className="flex items-center justify-center min-h-[400px] text-slate-500 text-xs font-semibold">
        <RefreshCw className="w-4 h-4 animate-spin mr-2 text-indigo-600" />
        <span>Executing Docling + Surya OCR Extraction...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
        <div>
          <Link href="/" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 mb-1.5">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">{claim.claim_number}</h1>
            <span className="bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold px-2.5 py-0.5 rounded-full">
              {claim.fraud_risk.score}/100 {claim.fraud_risk.risk_level} FRAUD RISK
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => alert("Downloading PDF AI Audit Summary Report...")}
          className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold px-3 py-1.5 rounded-lg shadow-xs transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download Audit PDF</span>
        </button>
      </div>

      {/* Claimant Metadata Strip */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-medium">
        <div>
          <span className="text-[10px] font-bold text-slate-400 block uppercase">Policyholder Name</span>
          <span className="font-semibold text-slate-900">{claim.claimant_name}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-400 block uppercase">Vehicle Reg Number</span>
          <span className="font-semibold text-slate-900">{claim.vehicle_no}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-400 block uppercase">Date of Incident</span>
          <span className="font-semibold text-slate-900">{claim.incident_date}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-400 block uppercase">Accident Location</span>
          <span className="font-semibold text-slate-900 truncate block">{claim.incident_location}</span>
        </div>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* Docling + Surya OCR Extracted JSON Data */}
          <OcrJsonViewer ocrBundle={ocrBundle} />

          {/* Cross-Document Discrepancy Matrix */}
          <CrossDocMatrix documents={claim.documents} discrepancies={claim.discrepancies} />

          {/* Vision Damage & Cost Estimator */}
          <VisionDamageCard estimate={claim.repair_estimate} vehicleModel={claim.vehicle_model} />

          {/* Fraud Risk Gauge & Evidence */}
          <RiskGauge fraudRisk={claim.fraud_risk} />

          {/* Officer Action Panel */}
          <ActionControls
            claimId={claim.id}
            currentStatus={claim.status}
            onStatusUpdated={newStatus => setClaim({ ...claim, status: newStatus as any })}
          />
        </div>

        <div className="lg:col-span-1">
          <div className="sticky top-20">
            <AiChatSidebar claimId={claim.id} claimantName={claim.claimant_name} />
          </div>
        </div>
      </div>
    </div>
  );
}
