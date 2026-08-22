'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ClaimItem, CostEstimationResult } from '@/types/claim';
import { fetchAllClaims, fetchClaimById, analyzeDamageImages, runCostEstimation } from '@/lib/api';
import { useAuth } from '@/lib/context/AuthContext';
import VisionDamageCard from '@/components/claims/VisionDamageCard';
import CostEstimationCard from '@/components/claims/CostEstimationCard';
import { Calculator, Camera, CheckCircle2, ArrowRight, RefreshCw, X, PlusCircle, Wrench, IndianRupee, FileText } from 'lucide-react';

function CostEstimationContent() {
  const { user, isLoading: authLoading, requireAuth } = useAuth();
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
  const [lastDamageAnalysis, setLastDamageAnalysis] = useState<any | null>(null);
  const [costEstimation, setCostEstimation] = useState<CostEstimationResult | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [estimationError, setEstimationError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    fetchAllClaims(user?.email).then(data => {
      setClaims(data);
      if (data.length > 0) {
        const activeId = queryClaimId && data.some(c => c.id === queryClaimId)
          ? queryClaimId
          : data[0].id;
        setSelectedClaimId(activeId);
      } else {
        setSelectedClaimId('');
        setSelectedClaim(null);
      }
      setLoading(false);
    });
  }, [user, authLoading, queryClaimId]);

  useEffect(() => {
    if (!selectedClaimId) return;
    fetchClaimById(selectedClaimId)
      .then(data => {
        if (data) {
          setSelectedClaim(data);
        } else {
          setSelectedClaim(null);
        }
      })
      .catch(err => {
        console.error('Error fetching claim:', err);
        setSelectedClaim(null);
      });
  }, [selectedClaimId]);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user) {
      requireAuth(() => { });
      return;
    }
    if (e.target.files) {
      setDamagePhotos(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removePhoto = (idx: number) => {
    setDamagePhotos(prev => prev.filter((_, i) => i !== idx));
  };

  const handleRunEstimation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      requireAuth(() => { });
      return;
    }
    if (damagePhotos.length === 0 || !selectedClaimId) return;

    setAnalyzing(true);
    setSuccessMessage(null);

    try {
      const result = await analyzeDamageImages(selectedClaimId, damagePhotos);

      if (damagePhotos.length > 0) {
        if (lastImageUrl) URL.revokeObjectURL(lastImageUrl);
        setLastImageUrl(URL.createObjectURL(damagePhotos[0]));
        setLastImageName(damagePhotos[0].name);
      }

      // Store damage analysis for the card
      const damageAnalysis = result.report?.damage_analysis ?? null;
      setLastDamageAnalysis(damageAnalysis);

      setSuccessMessage(
        `✅ AI analyzed ${damagePhotos.length} photo(s) and detected ${result.report.total_damages_detected} damage(s).`
      );

      setDamagePhotos([]);
      
      // Refresh claim data
      setTimeout(() => {
        if (selectedClaimId) {
          fetchClaimById(selectedClaimId).then(data => setSelectedClaim(data));
        }
      }, 500);

    } catch (error: any) {
      setSuccessMessage(`Error: ${error.message}`);
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px] text-slate-400 text-xs font-semibold">
        <RefreshCw className="w-4 h-4 animate-spin mr-2 text-slate-600" />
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
            <span>Vehicle Damage Analysis</span>
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            AI Computer Vision damage detection — part-by-part damage breakdown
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
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center space-y-3 shadow-2xs">
          <div className="w-10 h-10 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto text-slate-400">
            <FileText className="w-5 h-5" />
          </div>
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-display">No Claims Available</h2>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Submit a motor insurance claim before running automated damage &amp; cost estimation.
          </p>
          <Link
            href="/submit"
            className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-2xs transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Submit New Claim</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left Column: Pinned Sticky Sidebar to Select Active Claim */}
          <div className="space-y-4 lg:sticky lg:top-0 lg:self-start">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-3 px-1">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-sans">
                  Select Claim
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono">
                  {claims.length}
                </span>
              </div>

              <div className="space-y-2 max-h-[calc(100vh-250px)] overflow-y-auto pr-1">
                {claims.map((c) => {
                  const isSelected = selectedClaimId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedClaimId(c.id);
                        setSuccessMessage(null);
                        setLastImageUrl(null);
                        setLastImageName(null);
                        setLastDamageAnalysis(null);
                        setCostEstimation(null);
                        setEstimationError(null);
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all text-xs cursor-pointer ${isSelected
                          ? 'bg-slate-100 border-slate-400 shadow-2xs ring-1 ring-slate-400/20'
                          : 'bg-white hover:bg-slate-50 border-slate-200/80'
                        }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono font-bold text-slate-900">{c.claim_number}</span>
                        <span className="text-[10px] font-mono text-slate-400">{c.incident_date}</span>
                      </div>
                      <span className="font-semibold text-slate-800 block truncate font-display">{c.claimant_name}</span>
                      <span className="text-[11px] text-slate-400 block truncate mt-0.5 font-mono">
                        {c.vehicle_no} • {c.vehicle_model}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Damage Photos & Estimation Card (Scrolls Independently) */}
          <div className="lg:col-span-2 space-y-5">
            {selectedClaim && (
              <>
                {/* Active Claim Info Strip */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs shadow-2xs">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-sans">Claim</span>
                    <span className="font-mono font-bold text-slate-900 block mt-0.5">{selectedClaim.claim_number}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-sans">Vehicle</span>
                    <span className="font-mono font-bold text-slate-900 block mt-0.5">{selectedClaim.vehicle_no}</span>
                    <span className="text-[10px] text-slate-400 block font-sans">{selectedClaim.vehicle_model}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-sans">Accident Date</span>
                    <span className="font-mono font-medium text-slate-800 block mt-0.5">{selectedClaim.incident_date}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-sans">Location</span>
                    <span className="font-medium text-slate-800 block mt-0.5 truncate font-sans">{selectedClaim.incident_location}</span>
                  </div>
                </div>

                {/* Upload Damage Photos Box */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-2xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 font-display">
                        Upload Accident Photos for {selectedClaim.claim_number}
                      </h3>
                      <p className="text-xs text-slate-400 font-normal mt-0.5">
                        Upload multi-angle vehicle collision photos for neural part segmentation
                      </p>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono">
                      {damagePhotos.length} Selected
                    </span>
                  </div>

                  {successMessage && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200/60 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{successMessage}</span>
                    </div>
                  )}

                  <form onSubmit={handleRunEstimation} className="space-y-4">
                    <label className="border border-dashed border-slate-300 hover:border-slate-400 bg-slate-50/50 hover:bg-slate-50 rounded-2xl p-6 text-center block cursor-pointer transition-all">
                      <Camera className="w-7 h-7 mx-auto text-slate-600 mb-2" />
                      <span className="text-xs font-bold text-slate-900 block font-display">
                        Click to Select Accident Photos
                      </span>
                      <span className="text-[11px] text-slate-400 block mt-0.5">
                        Supports JPG, PNG images of frontal, side, and rear collision damage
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
                              className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200 text-slate-800 text-xs px-3 py-1.5 rounded-xl shadow-2xs"
                            >
                              <Camera className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                              <span className="font-semibold truncate max-w-[180px] font-mono text-xs">{p.name}</span>
                              <button
                                type="button"
                                onClick={() => removePhoto(idx)}
                                className="text-slate-400 hover:text-rose-600 ml-1 transition-colors cursor-pointer"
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
                            className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white font-semibold text-xs px-5 py-2.5 rounded-xl shadow-2xs transition-all cursor-pointer"
                          >
                            {analyzing ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                <span>Segmenting Damage...</span>
                              </>
                            ) : (
                              <>
                                <Calculator className="w-3.5 h-3.5" />
                                <span>Run Vision Damage Analysis</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </form>
                </div>

                {/* Computer Vision Damage Analysis Card — shown after analysis or from persisted data */}
                {(lastDamageAnalysis || selectedClaim.damage_analysis) && (
                  <VisionDamageCard
                    damageAnalysis={lastDamageAnalysis ?? selectedClaim.damage_analysis}
                    vehicleModel={selectedClaim.vehicle_model}
                    imageUrl={lastImageUrl ?? selectedClaim.accident_image_url ?? undefined}
                    imageName={lastImageName ?? undefined}
                  />
                )}

                {/* ── Run Cost Estimation ─────────────────────────────── */}
                {(lastDamageAnalysis || selectedClaim.damage_analysis) && !costEstimation && (
                  <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Cost Estimation
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5 font-medium">
                          LangChain agent · repair vs replace decision · RideNRepair 2026 prices
                        </p>
                      </div>
                      <IndianRupee className="w-5 h-5 text-indigo-400" />
                    </div>

                    {estimationError && (
                      <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs font-semibold">
                        ❌ {estimationError}
                      </div>
                    )}

                    <button
                      onClick={async () => {
                        setEstimating(true);
                        setEstimationError(null);
                        try {
                          const res = await runCostEstimation(selectedClaimId);
                          setCostEstimation(res.estimation);
                        } catch (err: any) {
                          setEstimationError(err.message);
                        } finally {
                          setEstimating(false);
                        }
                      }}
                      disabled={estimating}
                      className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-xs px-5 py-2.5 rounded-lg shadow-xs transition-colors"
                    >
                      {estimating ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Running Cost Estimation Agent...</span>
                        </>
                      ) : (
                        <>
                          <IndianRupee className="w-3.5 h-3.5" />
                          <span>Run Cost Estimation</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* ── Cost Estimation Result ──────────────────────────── */}
                {costEstimation && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Repair Cost Estimation
                      </span>
                      <button
                        onClick={() => { setCostEstimation(null); setEstimationError(null); }}
                        className="text-[11px] font-bold text-slate-400 hover:text-slate-700 px-2 py-0.5 rounded border border-slate-200"
                      >
                        Re-run
                      </button>
                    </div>
                    <CostEstimationCard estimation={costEstimation} />
                  </div>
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
