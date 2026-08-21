'use client';

import React from 'react';
import { FraudRiskScore } from '@/types/claim';
import { RISK_LEVEL_MAP, RECOMMENDATION_MAP, UI_TEXT } from '@/lib/constants/claims';
import { AlertTriangle, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface RiskGaugeProps {
  fraudRisk: FraudRiskScore;
}

export default function RiskGauge({ fraudRisk }: RiskGaugeProps) {
  const riskLevel = fraudRisk.risk_level || 'HIGH';
  const riskConfig = RISK_LEVEL_MAP[riskLevel] || RISK_LEVEL_MAP.HIGH;

  // Fallback reasons if not provided
  const reasons = fraudRisk.reasons && fraudRisk.reasons.length > 0 ? fraudRisk.reasons : [
    'Duplicate vehicle registration number detected in historic claims database',
    'Vehicle registration number mismatch between RC Book and Driving Licence record',
    'Driving Licence document scan flagged for field inconsistencies'
  ];

  const recommendation = fraudRisk.recommendation || (
    riskLevel === 'HIGH' ? 'MANUAL INVESTIGATION' : riskLevel === 'MEDIUM' ? 'MANUAL REVIEW' : 'NORMAL PROCESSING'
  );
  const recConfig = RECOMMENDATION_MAP[recommendation] || RECOMMENDATION_MAP['MANUAL INVESTIGATION'];

  return (
    <div className="space-y-6">
      {/* 1. Claim Risk & Risk Reasons */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Claim Risk
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Assisted risk classification based on document verification & claim patterns
            </p>
          </div>

          <div>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${riskConfig.badgeStyle}`}>
              <span>{riskConfig.dot}</span>
              <span>{riskConfig.label}</span>
            </span>
          </div>
        </div>

        {/* Prominent Risk Reasons */}
        <div className="space-y-2.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 block">
            Reasons for Classification
          </span>

          <ul className="space-y-2 text-xs font-medium text-slate-800">
            {reasons.map((reason, idx) => (
              <li key={idx} className="flex items-start gap-2 bg-slate-50 border border-slate-200 p-2.5 rounded-lg">
                <span className="text-rose-600 font-bold text-sm leading-none shrink-0">•</span>
                <span className="leading-relaxed">{reason}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 2. Final Recommendation Section */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              System Recommendation
            </span>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight mt-0.5">
              ClaimPilot Recommendation
            </h2>
          </div>

          <span className={`px-3 py-1 rounded-full text-xs font-bold border ${recConfig.badgeStyle}`}>
            {recConfig.label}
          </span>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
          <p className="text-xs text-slate-700 font-medium leading-relaxed">
            {fraudRisk.summary_explanation || recConfig.summary}
          </p>
          <p className="text-[11px] text-slate-500 font-semibold border-t border-slate-200/80 pt-2">
            ℹ &ldquo;{UI_TEXT.officerDisclaimer}&rdquo;
          </p>
        </div>
      </div>
    </div>
  );
}
