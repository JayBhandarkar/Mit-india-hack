'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ClaimItem } from '@/types/claim';
import { fetchAllClaims, fetchClaimById, analyzeDamageImages } from '@/lib/api';
import VisionDamageCard from '@/components/claims/VisionDamageCard';
import { Calculator, Camera, Upload, CheckCircle2, ArrowRight, RefreshCw, X, FileText, PlusCircle, Wrench } from 'lucide-react';

function CostEstimationContent() {
  const searchParams = useSearchParams();
  const queryClaimId = searchParams.get('claimId');

  const [claims, setClaims] = useState<ClaimItem[]>([]);
  const [selectedClaimId, setSelectedClaimId] = useState<string>(queryClaimId || '');
  const [selectedClaim, setSelectedClaim] = useState<ClaimItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [damagePhotos, setDamagePhotos] = useState<File[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [lastImageUrl, setLastImageUrl] = useState<string | null>(null);
  const [lastImageName, setLastImageName] = useState<string | null>(null);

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
    fetchClaimById(selectedClaimId)
      .then(data => {
        if (data) {
          setSelectedClaim(data);
        } else {
          console.warn(`Claim ${selectedClaimId} not found, clearing selection`);
          setSelectedClaim(null);
        }
      })
      .catch(err => {
        console.error('Error fetching claim:', err);
        setSelectedClaim(null);
      });
  }, [selectedClaimId]);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setDamagePhotos(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removePhoto = (idx: number) => {
    setDamagePhotos(prev => prev.filter((_, i) => i !== idx));
  };

  const handleRunEstimation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (damagePhotos.length === 0 || !selectedClaimId) return;
    
    setAnalyzing(true);
    setSuccessMessage(null);
    
    try {
      // Call real YOLOv11 damage detection API
      const result = await analyzeDamageImages(selectedClaimId, damagePhotos);
      
      // Store the first uploaded image for display
      if (damagePhotos.length > 0) {
        if (lastImageUrl) URL.revokeObjectURL(lastImageUrl);
        setLastImageUrl(URL.createObjectURL(damagePhotos[0]));
        setLastImageName(damagePhotos[0].name);
      }

      // Success!
      setSuccessMessage(
        `✅ AI analyzed ${damagePhotos.length} photo(s) and detected ${result.report.total_damages_detected} damage(s). ` +
        `Estimated cost: ${result.report.combined_cost_summary.total_estimated_cost_inr.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}`
      );
      
      setDamagePhotos([]);
      
      // Refresh claim data to show updated repair estimate
      setTimeout(() => {
        if (selectedClaimId) {
          fetchClaimById(selectedClaimId).then(data => setSelectedClaim(data));
        }
      }, 500);
      
    } catch (error: any) {
      setSuccessMessage(`❌ Error: ${error.message}`);
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px] text-slate-500 text-xs font-semibold">
        <RefreshCw className="w-5 h-5 animate-spin mr-2 text-indigo-600" />
        <span>Loading Claims for Cost Estimation...</span>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200 pb-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Calculator className="w-5 h-5 text-indigo-600" />
            <span>Vehicle Damage & Cost Estimation</span>
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            AI Computer Vision damage detection, part-by-part breakdown, and repair cost estimation range
          </p>
        </div>
        {selectedClaim && (
          <Link
            href={`/claims/${selectedClaim.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg transition-colors shadow-xs"
          >
            <span>View Full Claim #{selectedClaim.claim_number}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {claims.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center space-y-4">
          <Wrench className="w-10 h-10 text-slate-400 mx-auto" />
          <div>
            <h3 className="text-sm font-bold text-slate-800">No Claims Registered Yet</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Please register a claim first to run vehicle damage inspection and cost estimation.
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
                <Link href="/verification" className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800">
                  Doc Verification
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
                        setLastImageUrl(null);
                        setLastImageName(null);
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

          {/* Right Column: Damage Photos & Estimation Card */}
          <div className="lg:col-span-2 space-y-5">
            {selectedClaim && (
              <>
                {/* Active Claim Info Strip */}
                <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs shadow-xs">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Claim</span>
                    <span className="font-bold text-slate-900 block mt-0.5">{selectedClaim.claim_number}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Vehicle</span>
                    <span className="font-bold text-slate-900 block mt-0.5">{selectedClaim.vehicle_no}</span>
                    <span className="text-[10px] text-slate-400 block">{selectedClaim.vehicle_model}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Accident Date</span>
                    <span className="font-bold text-slate-900 block mt-0.5">{selectedClaim.incident_date}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Location</span>
                    <span className="font-bold text-slate-900 block mt-0.5 truncate">{selectedClaim.incident_location}</span>
                  </div>
                </div>

                {/* Upload Damage Photos Box */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Upload Accident Photos for {selectedClaim.claim_number}
                      </h2>
                      <p className="text-xs text-slate-500 font-medium mt-0.5">
                        Upload collision photos for automated AI Computer Vision damage analysis
                      </p>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {damagePhotos.length} Selected
                    </span>
                  </div>

                  {successMessage && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-semibold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{successMessage}</span>
                    </div>
                  )}

                  <form onSubmit={handleRunEstimation} className="space-y-4">
                    <label className="border-2 border-dashed border-slate-300 hover:border-indigo-500 bg-slate-50/50 hover:bg-indigo-50/10 rounded-xl p-6 text-center block cursor-pointer transition-all">
                      <Camera className="w-7 h-7 mx-auto text-indigo-600 mb-2" />
                      <span className="text-xs font-bold text-slate-800 block">
                        Click to Select Accident Photos
                      </span>
                      <span className="text-[11px] text-slate-500 block mt-0.5">
                        Supports JPG, PNG images of frontal, side, rear collision damage
                      </span>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        onChange={handlePhotoSelect}
                      />
                    </label>

                    {damagePhotos.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          {damagePhotos.map((p, idx) => (
                            <div
                              key={idx}
                              className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs px-3 py-1.5 rounded-lg"
                            >
                              <Camera className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              <span className="font-semibold truncate max-w-[180px]">{p.name}</span>
                              <button
                                type="button"
                                onClick={() => removePhoto(idx)}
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
                            disabled={analyzing}
                            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-xs px-5 py-2 rounded-lg shadow-xs transition-colors"
                          >
                            {analyzing ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                <span>Analyzing Vehicle Damage...</span>
                              </>
                            ) : (
                              <>
                                <Calculator className="w-3.5 h-3.5" />
                                <span>Run Vision Damage Estimation</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </form>
                </div>

                {/* Computer Vision Damage Breakdown & Cost Estimation Card */}
                {selectedClaim.repair_estimate && (
                  <VisionDamageCard
                    estimate={selectedClaim.repair_estimate}
                    vehicleModel={selectedClaim.vehicle_model}
                    imageUrl={lastImageUrl ?? undefined}
                    imageName={lastImageName ?? undefined}
                  />
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CostEstimationPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-400">Loading Cost Estimation...</div>}>
      <CostEstimationContent />
    </Suspense>
  );
}
