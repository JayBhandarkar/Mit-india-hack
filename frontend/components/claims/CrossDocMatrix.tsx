'use client';

import React, { useState } from 'react';
import { DiscrepancyItem, DocumentExtraction } from '@/types/claim';
import { DOCUMENT_TYPE_LABELS, DOCUMENT_STATUS_MAP } from '@/lib/constants/claims';
import { FileText, Layers, Inbox } from 'lucide-react';

interface CrossDocMatrixProps {
  documents: DocumentExtraction[];
  discrepancies: DiscrepancyItem[];
  claimantName?: string;
  vehicleNo?: string;
  policyNo?: string;
}

const REQUIRED_DOC_TYPES = [
  { key: 'CLAIM_FORM', label: 'Claim Form' },
  { key: 'RC_BOOK', label: 'RC Book' },
  { key: 'DRIVING_LICENCE', label: 'Driving Licence' },
  { key: 'POLICY', label: 'Insurance Policy' },
];

export default function CrossDocMatrix({
  documents = [],
  discrepancies = [],
  claimantName = '',
  vehicleNo = '',
  policyNo = ''
}: CrossDocMatrixProps) {
  const [selectedDocIndex, setSelectedDocIndex] = useState<number>(0);
  const activeDoc = documents[selectedDocIndex] || documents[0];

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
      <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Document Verification
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Automated OCR field extraction & cross-document consistency check
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
            {documents.length} Document{documents.length === 1 ? '' : 's'} Uploaded
          </span>
        </div>
      </div>

      {documents.length === 0 ? (
        <div className="p-8 text-center bg-slate-50 border border-slate-200/80 rounded-xl space-y-2">
          <Inbox className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">No Documents Uploaded</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Upload the Claim Form, RC Book, Driving Licence, or Policy Schedule above to perform automated OCR extraction and cross-check records.
          </p>
        </div>
      ) : (
        <>
          {/* Required Documents Coverage Checklist */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5 text-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Required Document Verification Status
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {REQUIRED_DOC_TYPES.map((req) => {
                const found = documents.find(d => d.document_type === req.key);
                const isVerified = found && found.status === 'VERIFIED';

                return (
                  <div
                    key={req.key}
                    className="bg-white p-2 rounded border border-slate-200/80 flex items-center justify-between text-xs"
                  >
                    <span className="font-semibold text-slate-800">{req.label}</span>
                    {found ? (
                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${
                        isVerified
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        {found.status === 'VERIFIED' ? '✓ VERIFIED' : '⚠ REVIEW'}
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded border bg-slate-100 text-slate-500 border-slate-200">
                        ✕ MISSING
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selectable Document Cards */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Click on a document to inspect OCR extraction:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {documents.map((doc, idx) => {
                const isSelected = selectedDocIndex === idx;
                const docStatus = doc.status;
                const statusConfig = DOCUMENT_STATUS_MAP[docStatus as keyof typeof DOCUMENT_STATUS_MAP] || DOCUMENT_STATUS_MAP.VERIFIED;

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedDocIndex(idx)}
                    className={`rounded-lg p-3 text-left transition-all border flex items-center justify-between text-xs cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-50/40 border-indigo-500 ring-1 ring-indigo-500/20 shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100/70 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <FileText className={`w-4 h-4 shrink-0 ${isSelected ? 'text-indigo-600' : 'text-slate-500'}`} />
                      <div>
                        <span className={`font-bold block ${isSelected ? 'text-indigo-950' : 'text-slate-800'}`}>
                          {DOCUMENT_TYPE_LABELS[doc.document_type] || doc.document_type}
                        </span>
                        <span className="text-[10px] text-slate-400 block truncate max-w-[120px]">
                          {doc.file_name}
                        </span>
                      </div>
                    </div>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded border shrink-0 ${statusConfig.badgeStyle}`}>
                      {statusConfig.symbol} {statusConfig.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Document Details & Extracted Fields */}
          {activeDoc && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                <div className="flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-indigo-600" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    Selected: {DOCUMENT_TYPE_LABELS[activeDoc.document_type] || activeDoc.document_type} ({activeDoc.file_name})
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 font-medium">
                  {activeDoc.extracted_fields?.length || 0} Extracted Fields
                </span>
              </div>

              {activeDoc.extracted_fields && activeDoc.extracted_fields.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  {activeDoc.extracted_fields.map((field, fIdx) => (
                    <div key={fIdx} className="bg-white p-2.5 rounded border border-slate-200 shadow-2xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] text-slate-400 font-bold uppercase block truncate">
                          {field.field_name}
                        </span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                          field.status === 'MATCH'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}>
                          {field.status}
                        </span>
                      </div>
                      <span className="font-bold text-slate-900 block truncate">{field.value}</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5 font-medium">
                        OCR Confidence: {(field.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-white p-2.5 rounded border border-slate-200">
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Claimant</span>
                    <span className="font-bold text-slate-900">{claimantName || '—'}</span>
                  </div>
                  <div className="bg-white p-2.5 rounded border border-slate-200">
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Vehicle Number</span>
                    <span className="font-bold text-slate-900">{vehicleNo || '—'}</span>
                  </div>
                  <div className="bg-white p-2.5 rounded border border-slate-200">
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Policy Number</span>
                    <span className="font-bold text-slate-900">{policyNo || '—'}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Discrepancy / Mismatch Comparison */}
          {discrepancies && discrepancies.length > 0 && (
            <div className="space-y-3 pt-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700 block">
                Comparison & Mismatches Detected
              </span>

              <div className="space-y-2.5">
                {discrepancies.map((disc) => (
                  <div
                    key={disc.id}
                    className="p-3.5 bg-rose-50/40 border border-rose-200 rounded-lg text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 uppercase tracking-wide text-[11px]">
                        {disc.field_compared.toUpperCase()} MISMATCH
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200">
                        ⚠ NEEDS REVIEW
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs bg-white p-2.5 rounded border border-rose-100">
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold block">{disc.doc1_type}</span>
                        <span className="font-bold text-slate-800">{disc.doc1_value}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold block">{disc.doc2_type}</span>
                        <span className="font-bold text-rose-700">{disc.doc2_value}</span>
                      </div>
                    </div>

                    <p className="text-slate-600 text-[11px] font-medium leading-relaxed">
                      {disc.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
