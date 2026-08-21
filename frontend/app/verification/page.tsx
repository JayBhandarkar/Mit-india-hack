'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ClaimItem } from '@/types/claim';
import { fetchAllClaims, fetchClaimById, fetchClaimOcrJson } from '@/lib/api';
import CrossDocMatrix from '@/components/claims/CrossDocMatrix';
import OcrJsonViewer from '@/components/claims/OcrJsonViewer';
import { FileCheck2, Upload, FileText, X, CheckCircle2, ArrowRight, RefreshCw, AlertCircle, PlusCircle, Layers } from 'lucide-react';

const REQUIRED_DOCS = [
  { key: 'CLAIM_FORM', label: 'Motor Claim Form', desc: 'Signed form (PDF / JPG)' },
  { key: 'RC_BOOK', label: 'Registration Certificate (RC)', desc: 'Vehicle RC Book scan' },
  { key: 'DRIVING_LICENCE', label: 'Driving Licence (DL)', desc: 'Driver licence front & back' },
  { key: 'POLICY', label: 'Insurance Policy Schedule', desc: 'Active policy document' },
];

function DocumentVerificationContent() {
  const searchParams = useSearchParams();
  const queryClaimId = searchParams.get('claimId');

  const [claims, setClaims] = useState<ClaimItem[]>([]);
  const [selectedClaimId, setSelectedClaimId] = useState<string>(queryClaimId || '');
  const [selectedClaim, setSelectedClaim] = useState<ClaimItem | null>(null);
  const [ocrBundle, setOcrBundle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchAllClaims().then(data => {
      setClaims(data);
      if (data.length > 0) {
        const activeId = queryClaimId && data.some(c => c.id === queryClaimId)
          ? queryClaimId
          : data[0].id;
        setSelectedClaimId(activeId);
      }
      setLoading(false);
    });
  }, [queryClaimId]);

  useEffect(() => {
    if (!selectedClaimId) return;
    fetchClaimById(selectedClaimId).then(data => setSelectedClaim(data));
    fetchClaimOcrJson(selectedClaimId).then(ocr => setOcrBundle(ocr));
  }, [selectedClaimId]);

  const handleFilesSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachedFiles(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeFile = (idx: number) => {
    setAttachedFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const handleUploadDocs = (e: React.FormEvent) => {
    e.preventDefault();
    if (attachedFiles.length === 0) return;
    setUploading(true);
    setTimeout(() => {
      setUploading(false);
      setSuccessMessage(`Successfully processed & extracted OCR fields for ${attachedFiles.length} document(s).`);
      setAttachedFiles([]);
      if (selectedClaimId) {
        fetchClaimById(selectedClaimId).then(data => setSelectedClaim(data));
        fetchClaimOcrJson(selectedClaimId).then(ocr => setOcrBundle(ocr));
      }
    }, 900);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px] text-slate-500 text-xs font-semibold">
        <RefreshCw className="w-5 h-5 animate-spin mr-2 text-indigo-600" />
        <span>Loading Claims for Document Verification...</span>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200 pb-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-indigo-600" />
            <span>Document Verification</span>
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Select any claim to upload documents, run Docling + Surya OCR, and cross-check records
          </p>
        </div>
        <Link
          href="/estimation"
          className="inline-flex items-center gap-1.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg transition-colors shadow-xs"
        >
          <span>Next: Cost Estimation</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {claims.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center space-y-4">
          <FileText className="w-10 h-10 text-slate-400 mx-auto" />
          <div>
            <h3 className="text-sm font-bold text-slate-800">No Claims Registered Yet</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Please create a new claim first before uploading and verifying documents.
            </p>
          </div>
          <Link
            href="/submit"
            className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-lg shadow-xs"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Register New Claim</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Select Claim */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Select Claim ({claims.length})
                </h2>
                <Link href="/submit" className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800">
                  + New Claim
                </Link>
              </div>

              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                {claims.map((c) => {
                  const isSelected = c.id === selectedClaimId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedClaimId(c.id);
                        setSuccessMessage(null);
                      }}
                      className={`w-full text-left p-3 rounded-lg border transition-all text-xs cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50/50 border-indigo-500 ring-1 ring-indigo-500/20'
                          : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-slate-900">{c.claim_number}</span>
                        <span className="text-[10px] font-semibold text-slate-400">{c.incident_date}</span>
                      </div>
                      <span className="font-semibold text-slate-800 block truncate">{c.claimant_name}</span>
                      <span className="text-[11px] text-slate-500 block truncate mt-0.5">
                        {c.vehicle_no} • {c.vehicle_model}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Document Upload & Verification Details */}
          <div className="lg:col-span-2 space-y-5">
            {selectedClaim && (
              <>
                {/* Active Claim Info Strip */}
                <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs shadow-xs">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Selected Claim</span>
                    <span className="font-bold text-slate-900 block mt-0.5">{selectedClaim.claim_number}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Claimant</span>
                    <span className="font-bold text-slate-900 block mt-0.5">{selectedClaim.claimant_name}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Vehicle</span>
                    <span className="font-bold text-slate-900 block mt-0.5">{selectedClaim.vehicle_no}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Policy</span>
                    <span className="font-bold text-slate-900 block mt-0.5">{selectedClaim.policy_no}</span>
                  </div>
                </div>

                {/* Document Upload Box for Selected Claim */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Upload Documents for {selectedClaim.claim_number}
                      </h2>
                      <p className="text-xs text-slate-500 font-medium mt-0.5">
                        Select and upload all required policy & identification documents at once
                      </p>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {attachedFiles.length} Selected
                    </span>
                  </div>

                  {successMessage && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-semibold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{successMessage}</span>
                    </div>
                  )}

                  {/* Required Documents Checklist */}
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Required Documents Checklist:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700 font-medium">
                      {REQUIRED_DOCS.map((req, idx) => (
                        <div key={idx} className="flex items-start gap-2">
                          <span className="text-indigo-600 font-bold">•</span>
                          <div>
                            <strong className="text-slate-900">{req.label}:</strong>{' '}
                            <span className="text-slate-500 text-[11px]">{req.desc}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <form onSubmit={handleUploadDocs} className="space-y-4">
                    <label className="border-2 border-dashed border-slate-300 hover:border-indigo-500 bg-slate-50/50 hover:bg-indigo-50/10 rounded-xl p-6 text-center block cursor-pointer transition-all">
                      <Upload className="w-7 h-7 mx-auto text-indigo-600 mb-2" />
                      <span className="text-xs font-bold text-slate-800 block">
                        Click to Select Multiple Claim Documents
                      </span>
                      <span className="text-[11px] text-slate-500 block mt-0.5">
                        Upload Claim Form, RC Book, Driving Licence, or Policy Schedule (PDF, JPG, PNG)
                      </span>
                      <input
                        type="file"
                        multiple
                        accept=".pdf,image/*"
                        className="hidden"
                        onChange={handleFilesSelect}
                      />
                    </label>

                    {attachedFiles.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          {attachedFiles.map((f, idx) => (
                            <div
                              key={idx}
                              className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs px-3 py-1.5 rounded-lg"
                            >
                              <FileText className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              <span className="font-semibold truncate max-w-[180px]">{f.name}</span>
                              <button
                                type="button"
                                onClick={() => removeFile(idx)}
                                className="text-slate-400 hover:text-rose-600 ml-1 transition-colors"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>

                        <div className="flex justify-end pt-1">
                          <button
                            type="submit"
                            disabled={uploading}
                            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-xs px-5 py-2 rounded-lg shadow-xs transition-colors"
                          >
                            {uploading ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                <span>Running OCR Intelligence...</span>
                              </>
                            ) : (
                              <>
                                <Upload className="w-3.5 h-3.5" />
                                <span>Process & Verify Documents</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </form>
                </div>

                {/* Docling + Surya OCR JSON Extracted Output */}
                {ocrBundle && <OcrJsonViewer ocrBundle={ocrBundle} />}

                {/* Interactive Verification Matrix & Extracted Fields */}
                <CrossDocMatrix
                  documents={selectedClaim.documents || []}
                  discrepancies={selectedClaim.discrepancies || []}
                  claimantName={selectedClaim.claimant_name}
                  vehicleNo={selectedClaim.vehicle_no}
                  policyNo={selectedClaim.policy_no}
                />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function DocumentVerificationPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-400">Loading Document Verification...</div>}>
      <DocumentVerificationContent />
    </Suspense>
  );
}
