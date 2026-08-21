'use client';

import React from 'react';
import { DiscrepancyItem, DocumentExtraction } from '@/types/claim';
import { DOCUMENT_TYPE_LABELS } from '@/lib/constants/claims';

interface CrossDocMatrixProps {
  documents: DocumentExtraction[];
  discrepancies: DiscrepancyItem[];
}

export default function CrossDocMatrix({ documents, discrepancies }: CrossDocMatrixProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
            Document Intelligence & Verification Matrix
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Cross-referenced OCR analysis across submitted claim records
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
          {discrepancies.length} Discrepancies
        </span>
      </div>

      {/* Document Status Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {documents.map((doc, idx) => (
          <div key={idx} className="bg-slate-50/80 border border-slate-200/80 rounded-lg p-3 flex items-start justify-between text-xs">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                {DOCUMENT_TYPE_LABELS[doc.document_type] || doc.document_type}
              </span>
              <span className="font-semibold text-slate-900 block mt-0.5">{doc.file_name}</span>
              <span className="text-[11px] text-slate-500 block mt-1">{doc.extracted_fields.length} Fields Verified</span>
            </div>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
              doc.status === 'VERIFIED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}>
              {doc.status}
            </span>
          </div>
        ))}
      </div>

      {/* Discrepancy Table */}
      {discrepancies.length > 0 && (
        <div className="space-y-2 pt-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
            Field Discrepancy Findings
          </span>
          <div className="space-y-2">
            {discrepancies.map((disc) => (
              <div
                key={disc.id}
                className="p-3 bg-slate-50/60 border border-slate-200 rounded-lg text-xs font-medium space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{disc.field_compared}</span>
                  <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded border ${
                    disc.severity === 'CRITICAL' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}>
                    {disc.severity}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] bg-white p-2 rounded border border-slate-200">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold">{disc.doc1_type}</span>
                    <span className="font-semibold text-slate-800">{disc.doc1_value}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold">{disc.doc2_type}</span>
                    <span className="font-semibold text-rose-700">{disc.doc2_value}</span>
                  </div>
                </div>
                <p className="text-slate-600 text-[11px]">{disc.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
