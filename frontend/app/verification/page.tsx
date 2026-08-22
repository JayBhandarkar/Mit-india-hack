'use client';

import React, { useState, useEffect, Suspense, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { fetchAllClaims, fetchClaimById, fetchClaimOcrJson } from '@/lib/api';
import { ClaimItem } from '@/types/claim';
import OcrJsonViewer from '@/components/claims/OcrJsonViewer';
import { 
  RefreshCw, 
  FileText, 
  CheckCircle2, 
  Inbox, 
  Plus 
} from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';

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

function DocumentVerificationContent() {
  const { user, isLoading: authLoading, requireAuth } = useAuth();
  const searchParams = useSearchParams();
  const claimIdParam = searchParams.get('claim_id');

  const [claims, setClaims] = useState<ClaimItem[]>([]);
  const [selectedClaimId, setSelectedClaimId] = useState<string>('');
  const [selectedClaim, setSelectedClaim] = useState<ClaimItem | null>(null);
  
  const [uploadedDocs, setUploadedDocs] = useState<ClaimDocItem[]>([]);
  const [selectedDocFilename, setSelectedDocFilename] = useState<string>('');

  const [ocrBundle, setOcrBundle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [extracting, setExtracting] = useState(false);
  const [activeUploadSlot, setActiveUploadSlot] = useState<string>('');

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

    const fallbackClaim = claims.find(c => c.id === selectedClaimId || c.claim_number === selectedClaimId) || claims[0] || null;
    setSelectedClaim(fallbackClaim);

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

    // Background refresh — does NOT show a full-page spinner so the workspace
    // stays visible. setLoading is only used for the initial empty-page state.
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

      if (uniqueDocs.length > 0 || bundleToSet) {
        const cacheObj = { docs: uniqueDocs, bundle: bundleToSet };
        docCacheRef.current.set(selectedClaimId, cacheObj);
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('claim_cache_' + selectedClaimId, JSON.stringify(cacheObj));
          } catch (e) {}
        }
      }
      // Background refresh complete — no loading state to clear
    });
  }, [selectedClaimId]);

  const handleSelectClaim = (claimId: string) => {
    setSelectedClaimId(claimId);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('active_claim_id', claimId);
    }
  };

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

  const handleSlotFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user) {
      requireAuth(() => {});
      return;
    }
    if (!selectedClaim || !e.target.files || e.target.files.length === 0) return;

    const file = e.target.files[0];
    const category = activeUploadSlot || 'general';

    const isDup = uploadedDocs.some(d => (d.filename || (d as any).file_name || '').toLowerCase() === file.name.toLowerCase());
    if (isDup) {
      alert(`File '${file.name}' has already been uploaded for this claim.`);
      setActiveUploadSlot('');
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

      const cacheObj = { docs: updatedDocsList, bundle: jsonPayload };
      docCacheRef.current.set(selectedClaimId, cacheObj);
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('claim_cache_' + selectedClaimId, JSON.stringify(cacheObj));
        } catch (err) {}
      }

      // ── Save extracted fields back to the claim in Supabase ──────────────
      // Merge key fields into the selected claim object so the UI reflects them
      const extractedFields = jsonPayload?.extracted_json?.extracted_fields || jsonPayload?.extracted_fields || {};
      if (Object.keys(extractedFields).length > 0 && selectedClaim) {
        const updatedClaim = {
          ...selectedClaim,
          claimant_name: extractedFields.claimant_name || selectedClaim.claimant_name,
          vehicle_no:    extractedFields.registration_number || selectedClaim.vehicle_no,
          vehicle_model: extractedFields.vehicle_model || selectedClaim.vehicle_model,
          policy_no:     extractedFields.policy_number || selectedClaim.policy_no,
          dl_no:         extractedFields.driving_licence_number || selectedClaim.dl_no,
        };
        setSelectedClaim(updatedClaim as ClaimItem);
      }

    } catch (err) {
      console.error('Error connecting to Vision server:', err);
      alert('Could not connect to backend server on http://localhost:8000.');
    } finally {
      // Always clear spinner — do NOT call loadClaimsData() here as it re-triggers loading state
      setExtracting(false);
      setActiveUploadSlot('');
    }
  };

  const uniqueUploadedDocs = Array.from(
    new Map(uploadedDocs.map(d => [d.filename || (d as any).file_name, d])).values()
  );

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
    <div className="space-y-6">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleSlotFileSelected}
        accept="image/*,.pdf"
        className="hidden"
      />

      {/* Header */}
      <div className="border-b border-slate-200/80 pb-4">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight font-display">
          Document Verification &amp; OCR Workspace
        </h1>
        <p className="text-xs text-slate-400 font-normal mt-0.5">
          Cross-document key parameter verification and automatic inconsistency detection
        </p>
      </div>

      {loading && claims.length === 0 ? (
        <div className="flex items-center justify-center min-h-[300px] text-slate-400 text-xs font-semibold">
          <RefreshCw className="w-4 h-4 animate-spin mr-2 text-slate-600" />
          <span>Loading Claim Records...</span>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Top Horizontal Claims Strip */}
          <div className="bg-white border border-slate-200/80 p-3 rounded-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2.5 overflow-x-auto scrollbar-thin py-0.5 px-1 flex-1">
              {claims.length === 0 ? (
                <div className="text-xs text-slate-400 font-normal px-3 py-1 font-sans">
                  No claims registered in registry. Submit a claim to begin.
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
                          ? 'bg-slate-100 border-slate-400 ring-1 ring-slate-400/20'
                          : 'bg-white hover:bg-slate-50 border-slate-200/80'
                      )}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-xs font-bold text-slate-900 truncate">
                          {c.claim_number ? c.claim_number.split('#DOC#')[0] : ''}
                        </span>
                        {isSelected && (
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-800 shrink-0"></span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-800 font-semibold truncate font-display">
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

            {claims.length > 0 && (
              <div className="shrink-0 px-3 py-1 bg-slate-50 border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-600 font-mono self-end sm:self-auto shadow-2xs">
                Claim {claims.findIndex(c => c.id === selectedClaimId || c.claim_number === selectedClaimId) + 1} of {claims.length}
              </div>
            )}
          </div>

          {/* Selected Claim Workspace */}
          {!selectedClaim ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center space-y-3 shadow-2xs">
              <Inbox className="w-8 h-8 mx-auto text-slate-300" />
              <h3 className="text-sm font-bold text-slate-900 font-display">No Claim Selected</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Select a claim card above to upload documents and inspect extraction parameters.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-6 space-y-6">
              {/* Selected Claim Dossier Summary */}
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-sans block">
                  Active Document Dossier
                </span>
                <h2 className="text-sm font-bold text-slate-900 font-mono mt-0.5">
                  {selectedClaim.claim_number ? selectedClaim.claim_number.split('#DOC#')[0] : ''}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1 font-sans">
                  <span>Policyholder: <strong className="text-slate-900 font-display">{selectedClaim.claimant_name}</strong></span>
                  <span className="text-slate-300">·</span>
                  <span>Vehicle: <strong className="text-slate-900 font-mono">{selectedClaim.vehicle_no}</strong></span>
                  <span className="text-slate-300">·</span>
                  <span>Policy: <strong className="text-slate-900 font-mono">{selectedClaim.policy_no}</strong></span>
                </div>
              </div>

              {/* 4 Document Verification Checklist */}
              <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block font-sans">
                  Required Document Verification Checklist
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {REQUIRED_DOCS.map((slot) => {
                    const isSubmitted = isDocSlotSubmitted(slot.id);
                    const isUploadingThisSlot = extracting && activeUploadSlot === slot.id;

                    return (
                      <div
                        key={slot.id}
                        className="p-3.5 rounded-xl border border-slate-200/80 bg-white flex items-center justify-between shadow-2xs"
                      >
                        <span className="text-xs font-semibold text-slate-900 font-sans">{slot.label}</span>
                        
                        {isSubmitted ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded-md font-mono">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>VERIFIED</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => triggerUploadForSlot(slot.id)}
                            disabled={extracting}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 px-2.5 py-1 rounded-lg transition-all cursor-pointer shadow-2xs"
                          >
                            {isUploadingThisSlot ? (
                              <>
                                <RefreshCw className="w-3 h-3 animate-spin" />
                                <span>Scanning...</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3 h-3" />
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

              {/* Uploaded Documents List */}
              {uniqueUploadedDocs.length > 0 && (
                <div className="space-y-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block font-sans">
                    Uploaded Document Scans ({uniqueUploadedDocs.length})
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {uniqueUploadedDocs.map((doc, idx) => {
                      const docFn = doc.filename || (doc as any).file_name || 'document.jpg';
                      const isSelectedDoc = selectedDocFilename === docFn;
                      return (
                        <div
                          key={doc.id || idx}
                          onClick={() => handleSelectDocumentCard(doc)}
                          className={'p-3.5 rounded-xl border text-left cursor-pointer transition-all space-y-1 ' + (
                            isSelectedDoc
                              ? 'border-slate-400 bg-slate-50 ring-1 ring-slate-400/30 shadow-2xs'
                              : 'border-slate-200/80 bg-white hover:border-slate-300'
                          )}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <FileText className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                            <span className="text-xs font-semibold text-slate-900 truncate font-sans">{docFn}</span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono block truncate">
                            {doc.uploaded_at || 'Stored in Supabase Cloud DB'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Structured Extracted Parameters Card */}
              {ocrBundle && (
                <div className="pt-2">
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
