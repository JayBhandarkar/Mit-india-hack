'use client';

import React from 'react';
import { FraudRiskScore } from '@/types/claim';
import { RISK_LEVEL_MAP } from '@/lib/constants/claims';

interface RiskGaugeProps {
  fraudRisk: FraudRiskScore;
}

export default function RiskGauge({ fraudRisk }: RiskGaugeProps) {
  const riskConfig = RISK_LEVEL_MAP[fraudRisk.risk_level] || { label: fraudRisk.risk_level, badgeStyle: 'bg-slate-100 text-slate-700', barColor: 'bg-slate-500' };

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
            Fraud Risk Scoring & Evidence Evaluation
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Automated scoring engine evaluating duplicate flags and field anomalies
          </p>
        </div>
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${riskConfig.badgeStyle}`}>
          {riskConfig.label} ({fraudRisk.score}/100)
        </span>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div className={`h-full transition-all duration-300 ${riskConfig.barColor}`} style={{ width: `${fraudRisk.score}%` }}></div>
        </div>
      </div>

      {/* Evidence Items */}
      <div className="space-y-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
          Flagged Indicators & Evidence Summary
        </span>
        <div className="space-y-2">
          {fraudRisk.indicators.map((ind, idx) => (
            <div key={idx} className="p-3 bg-slate-50/60 border border-slate-200 rounded-lg text-xs font-medium space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">{ind.title}</span>
                <span className="text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 px-1.5 py-0.5 rounded">
                  +{ind.weight} PTS
                </span>
              </div>
              <p className="text-slate-600 text-[11px]">{ind.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
