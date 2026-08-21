'use client';

import React, { useState, useEffect, Suspense, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { fetchAllClaims, fetchClaimById, fetchClaimOcrJson } from '@/lib/api';
import { ClaimItem } from '@/types/claim';
import OcrJsonViewer from '@/components/claims/OcrJsonViewer';
import { 
  Upload, 
  RefreshCw, 
  FileText, 
  X,
  Sparkles,
  Eye,
  CheckCircle2,
  Inbox,
  Plus
} from 'lucide-react';

interface ClaimDocItem {
  id: string;
  filename: string;
  uploaded_at?: string;
  extracted_json?: any;
  doc_type?: string;
}

const REQUIRED_DOCS = [
  { id: 'claim_form', label: 'Claim Form' },
  { id: 'rc_book', label: 'RC Book' },
  { id: 'dl', label: 'Driving Licence' },
  { id: 'policy', label: 'Insurance Policy' }
];

export default function DocumentVerificationPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-400">Loading Document Workspace...</div>}>
      <DocumentVerificationContent />
    </Suspense>
  );
}

import { useAuth } from '@/lib/context/AuthContext';

function DocumentVerificationContent() {
  const { user, isLoading: authLoading, requireAuth } = useAuth();
  const searchParams = useSearchParams();
  const claimIdParam = searchParams.get('claim_id');

  const [claims, setClaims] = useState<ClaimItem[]>([]);
  const [selectedClaimId, setSelectedClaimId] = useState<string>('');
  const [selectedClaim, setSelectedClaim] = useState<ClaimItem | null>(null);
  
  // Dynamic Uploaded Documents List for Selected Claim
  const [uploadedDocs, setUploadedDocs] = useState<ClaimDocItem[]>([]);
  const [selectedDocFilename, setSelectedDocFilename] = useState<string>('');

  const [ocrBundle, setOcrBundle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [extracting, setExtracting] = useState(false);
  const [activeUploadSlot, setActiveUploadSlot] = useState<string>('');

  // Permanent Client-side Cache to store uploaded docs by claim_id across card switches & reloads
  const docCacheRef = useRef<Map<string, { docs: ClaimDocItem[]; bundle: any }>>(new Map());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadClaimsData = () => {
    if (authLoading) return;
    fetchAllClaims(user?.email).then((data) => {
      setClaims(data);
      
      const savedClaimId = typeof window !== 'undefined' ? sessionStorage.getItem('active_claim_id') : null;
      let targetId = '';

      if (claimIdParam && data.some(c => c.id === claimIdParam || c.claim_number === claimIdParam)) {
        targetId = claimIdParam;
      } else if (savedClaimId && data.some(c => c.id === savedClaimId || c.claim_number === savedClaimId)) {
        targetId = savedClaimId;
      } else if (data.length > 0) {
        targetId = data[0].claim_number || data[0].id;
      }

      if (targetId) {
        setSelectedClaimId(targetId);
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('active_claim_id', targetId);
        }
      } else {
        setSelectedClaimId('');
        setSelectedClaim(null);
        setOcrBundle(null);
      }
      setLoading(false);
    });
  };

  useEffect(() => {
    loadClaimsData();
  }, [user, authLoading, claimIdParam]);

  useEffect(() => {
    if (!selectedClaimId) {
      setSelectedClaim(null);
      setOcrBundle(null);
      setUploadedDocs([]);
      return;
    }

    if (typeof window !== 'undefined') {
      sessionStorage.setItem('active_claim_id', selectedClaimId);
    }

    // Sync fallback claim
    const fallbackClaim = claims.find(c => c.id === selectedClaimId || c.claim_number === selectedClaimId) || claims[0] || null;
    setSelectedClaim(fallbackClaim);

    // 1. Restore from localStorage if available (survives F5 browser refresh)
    let localDocs: ClaimDocItem[] = [];
    let localBundle: any = null;
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('claim_cache_' + selectedClaimId);
        if (stored) {
          const parsed = JSON.parse(stored);
          localDocs = parsed.docs || [];
          localBundle = parsed.bundle || null;
        }
      } catch (e) {}
    }

    if (localDocs.length > 0 || localBundle) {
      setUploadedDocs(localDocs);
      setOcrBundle(localBundle);
      if (localDocs.length > 0) {
        setSelectedDocFilename(localDocs[0].filename);
      }
    } else if (docCacheRef.current.has(selectedClaimId)) {
      const cached = docCacheRef.current.get(selectedClaimId)!;
      setUploadedDocs(cached.docs);
      setOcrBundle(cached.bundle);
      if (cached.docs.length > 0) {
        setSelectedDocFilename(cached.docs[0].filename);
      }
    }

    setLoading(true);
    Promise.all([
      fetchClaimById(selectedClaimId),
      fetchClaimOcrJson(selectedClaimId)
    ]).then(([claimData, ocrData]) => {
      const activeClaim = (claimData && Object.keys(claimData).length > 0) ? claimData : fallbackClaim;
      setSelectedClaim(activeClaim);

      let docs: ClaimDocItem[] = [];
      if (activeClaim && activeClaim.documents && activeClaim.documents.length > 0) {
        docs = (activeClaim.documents as any[]).map(d => ({
          id: d.id || 'doc_' + Date.now(),
          filename: d.filename || d.file_name || 'document.jpg',
          doc_type: d.doc_type || d.document_type || 'general',
          extracted_json: d.extracted_json || (d.extracted_fields ? { extracted_fields: d.extracted_fields } : null) || ocrData
        }));
      } else if (ocrData && ocrData.file_name) {
        docs = [{ id: 'doc_1', filename: ocrData.file_name, extracted_json: ocrData }];
      }

      // Merge with localStorage docs
      if (localDocs.length > docs.length) {
        docs = localDocs;
      }

      const uniqueDocs = Array.from(
        new Map(docs.map(d => [d.filename, d])).values()
      );

      setUploadedDocs(uniqueDocs);
      
      let bundleToSet = localBundle;
      if (!bundleToSet) {
        if (uniqueDocs.length > 0) {
          setSelectedDocFilename(uniqueDocs[0].filename);
          bundleToSet = uniqueDocs[0].extracted_json || (ocrData && Object.keys(ocrData).length > 0 ? ocrData : null);
        } else {
          bundleToSet = (ocrData && Object.keys(ocrData).length > 0) ? ocrData : null;
        }
      }

      setOcrBundle(bundleToSet);

      // Save to client cache & localStorage
      if (uniqueDocs.length > 0 || bundleToSet) {
        const cacheObj = { docs: uniqueDocs, bundle: bundleToSet };
        docCacheRef.current.set(selectedClaimId, cacheObj);
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('claim_cache_' + selectedClaimId, JSON.stringify(cacheObj));
          } catch (e) {}
        }
      }

      setLoading(false);
    });
  }, [selectedClaimId]);

  // Switch selected claim and persist to sessionStorage
  const handleSelectClaim = (claimId: string) => {
    setSelectedClaimId(claimId);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('active_claim_id', claimId);
    }
  };

  // Update displayed OCR bundle whenever selected document filename changes
  const handleSelectDocumentCard = (doc: ClaimDocItem) => {
    const fn = doc.filename || (doc as any).file_name || 'document.jpg';
    setSelectedDocFilename(fn);
    if (doc.extracted_json) {
      setOcrBundle(doc.extracted_json);
      if (selectedClaimId) {
        const cacheObj = { docs: uploadedDocs, bundle: doc.extracted_json };
        docCacheRef.current.set(selectedClaimId, cacheObj);
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('claim_cache_' + selectedClaimId, JSON.stringify(cacheObj));
          } catch (e) {}
        }
      }
    }
  };

  // Trigger file picker for specific document slot
  const triggerUploadForSlot = (slotId: string) => {
    if (!user) {
      requireAuth(() => {});
      return;
    }
    if (!selectedClaim) {
      alert('Please select a claim card first.');
      return;
    }
    setActiveUploadSlot(slotId);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  // Handle direct file selection & automatic upload for slot
  const handleSlotFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user) {
      requireAuth(() => {});
      return;
    }
    if (!selectedClaim || !e.target.files || e.target.files.length === 0) return;

    const file = e.target.files[0];
    const category = activeUploadSlot || 'general';

    // Duplicate check
    const isDup = uploadedDocs.some(d => (d.filename || (d as any).file_name || '').toLowerCase() === file.name.toLowerCase());
    if (isDup) {
      alert(`File '${file.name}' has already been uploaded for this claim.`);
      return;
    }

    setExtracting(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('claim_id', selectedClaim.claim_number || selectedClaim.id);
      formData.append('doc_category', category);

      const res = await fetch('http://localhost:8000/api/v1/claims/ocr-extract', {
        method: 'POST',
        body: formData
      });

      if (!res.ok) throw new Error('HTTP error ' + res.status);
      const jsonPayload = await res.json();

      setOcrBundle(jsonPayload);
      
      const newDocItem: ClaimDocItem = {
        id: 'doc_' + Date.now(),
        filename: file.name,
        doc_type: category,
        extracted_json: jsonPayload
      };

      const updatedDocsList = [newDocItem, ...uploadedDocs.filter(d => (d.filename || (d as any).file_name) !== file.name)];
      setUploadedDocs(updatedDocsList);
      setSelectedDocFilename(file.name);

      // Save to client cache & localStorage
      const cacheObj = { docs: updatedDocsList, bundle: jsonPayload };
      docCacheRef.current.set(selectedClaimId, cacheObj);
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('claim_cache_' + selectedClaimId, JSON.stringify(cacheObj));
        } catch (err) {}
      }

      loadClaimsData();
    } catch (err) {
      console.error('Error connecting to FastAPI Vision server:', err);
      alert('Could not connect to FastAPI backend server on http://localhost:8000.');
    } finally {
      setExtracting(false);
      setActiveUploadSlot('');
    }
  };

  // Deduplicate uploaded docs for rendering
  const uniqueUploadedDocs = Array.from(
    new Map(uploadedDocs.map(d => [d.filename || (d as any).file_name, d])).values()
  );

  // Check if document slot is submitted
  const isDocSlotSubmitted = (slotId: string) => {
    return uniqueUploadedDocs.some(d => {
      const docCat = d.doc_type || (d as any).document_type || '';
      if (docCat === slotId) return true;
      const fn = (d.filename || (d as any).file_name || '').toLowerCase();
      if (!fn) return false;
      if (slotId === 'claim_form') return fn.includes('claim') || fn.includes('form');
      if (slotId === 'rc_book') return fn.includes('rc') || fn.includes('registration');
      if (slotId === 'dl') return fn.includes('dl') || fn.includes('licence') || fn.includes('license');
      if (slotId === 'policy') return fn.includes('policy') || fn.includes('schedule');
      return false;
    });
  };

  return (
    <div className="space-y-5">
      {/* Hidden File Input Triggered by Per-Document Upload Buttons */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleSlotFileSelected}
        accept="image/*,.pdf"
        className="hidden"
      />

      {/* Clean Header */}
      <div className="border-b border-slate-200/80 pb-3 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            <span>Document Verification & Field Extractor Matrix</span>
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Select a claim record below to view uploaded document files and AI Vision extractions
          </p>
        </div>
      </div>

      {loading && claims.length === 0 ? (
        <div className="flex items-center justify-center min-h-[300px] text-slate-500 text-xs font-semibold">
          <RefreshCw className="w-4 h-4 animate-spin mr-2 text-indigo-600" />
          <span>Loading Claims Records from Database...</span>
        </div>
      ) : (
        <div className="space-y-5">
          {/* TOP TOOLBAR: REAL DB CLAIMS HORIZONTAL STRIP */}
          <div className="bg-[#F4F4F6] border border-slate-200/80 p-3 rounded-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-2xs">
            {/* Horizontal Scrollable Real Claims Cards */}
            <div className="flex items-center gap-2.5 overflow-x-auto scrollbar-thin py-0.5 px-1 flex-1">
              {claims.length === 0 ? (
                <div className="text-xs text-slate-500 font-medium px-3 py-1">
                  No claims registered in database. Register a claim to begin.
                </div>
              ) : (
                claims.map((c) => {
                  const isSelected = c.id === selectedClaimId || c.claim_number === selectedClaimId;
                  return (
                    <button
                      key={c.id}
                      onClick={() => handleSelectClaim(c.claim_number || c.id)}
                      className={'flex flex-col gap-1 p-3 rounded-xl border text-left min-w-[210px] max-w-[240px] shrink-0 transition-all cursor-pointer shadow-2xs ' + (
                        isSelected
                          ? 'bg-white border-indigo-600 ring-2 ring-indigo-500/20'
                          : 'bg-white/80 border-slate-200 hover:bg-white hover:border-slate-300'
                      )}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5 truncate">
                          <FileText className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {c.claim_number ? c.claim_number.split('#DOC#')[0] : ''}
                          </span>
                        </div>
                        {isSelected && (
                          <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0"></span>
                        )}
                      </div>

                      <div className="text-[11px] text-slate-600 font-semibold truncate mt-0.5">
                        {c.claimant_name}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono truncate">
                        {c.vehicle_no}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Counter Badge */}
            {claims.length > 0 && (
              <div className="shrink-0 px-3 py-1 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 font-mono self-end sm:self-auto shadow-2xs">
                Claim {claims.findIndex(c => c.id === selectedClaimId || c.claim_number === selectedClaimId) + 1} of {claims.length}
              </div>
            )}
          </div>

          {/* WORKSPACE FOR SELECTED CLAIM RECORD */}
          {!selectedClaim ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3 shadow-xs">
              <Inbox className="w-8 h-8 mx-auto text-slate-300" />
              <h3 className="text-sm font-bold text-slate-900">No Claim Selected</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Select a claim card from the top row to upload documents and extract structured fields.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-6">
              {/* Selected Claim Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{selectedClaim.claim_number ? selectedClaim.claim_number.split('#DOC#')[0] : ''}</h2>
                  <p className="text-xs text-slate-500 font-medium mt-1">
                    Policyholder: <strong>{selectedClaim.claimant_name}</strong> • Reg No: <strong>{selectedClaim.vehicle_no}</strong> • Policy No: <strong>{selectedClaim.policy_no}</strong>
                  </p>
                </div>
              </div>

              {/* REQUIRED DOCUMENT VERIFICATION STATUS CHECKLIST WITH DIRECT UPLOAD BUTTONS */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  REQUIRED DOCUMENT VERIFICATION STATUS
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {REQUIRED_DOCS.map((slot) => {
                    const isSubmitted = isDocSlotSubmitted(slot.id);
                    const isUploadingThisSlot = extracting && activeUploadSlot === slot.id;

                    return (
                      <div
                        key={slot.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between shadow-2xs"
                      >
                        <span className="text-xs font-bold text-slate-900">{slot.label}</span>
                        
                        {isSubmitted ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>SUBMITTED</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => triggerUploadForSlot(slot.id)}
                            disabled={extracting}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                          >
                            {isUploadingThisSlot ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                <span>Uploading...</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" />
                                <span>Upload</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* UPLOADED DOCUMENTS LIST FOR SELECTED CLAIM */}
              {uniqueUploadedDocs.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-indigo-600" />
                    <span>Uploaded Documents ({uniqueUploadedDocs.length})</span>
                  </h3>

                  {/* Clean Single Grid of Unique Uploaded Document Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {uniqueUploadedDocs.map((doc, idx) => {
                      const docFn = doc.filename || (doc as any).file_name || 'document.jpg';
                      const isSelectedDoc = selectedDocFilename === docFn;
                      return (
                        <div
                          key={doc.id || idx}
                          onClick={() => handleSelectDocumentCard(doc)}
                          className={'p-3.5 rounded-xl border text-left cursor-pointer transition-all space-y-1.5 ' + (
                            isSelectedDoc
                              ? 'border-indigo-600 bg-white ring-2 ring-indigo-500/20 shadow-xs'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                          )}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                            <span className="text-xs font-bold text-slate-900 truncate">{docFn}</span>
                          </div>
                          <span className="text-[11px] text-slate-500 font-mono block truncate">
                            {doc.uploaded_at || 'Stored in Supabase Cloud DB'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* REAL EXTRACTED FIELDS CARDS */}
              {ocrBundle && (
                <div className="pt-4 border-t border-slate-100">
                  <OcrJsonViewer ocrBundle={ocrBundle} />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
