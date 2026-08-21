'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ClaimItem } from '@/types/claim';
import { fetchAllClaims, fetchClaimById, analyzeDamageImages } from '@/lib/api';
import VisionDamageCard from '@/components/claims/VisionDamageCard';
import { Calculator, Camera, Upload, CheckCircle2, ArrowRight, RefreshCw, X, FileText, PlusCircle, Wrench } from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';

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
          if (data.repair_estimate?.image_url) {
            setLastImageUrl(data.repair_estimate.image_url);
            setLastImageName(data.repair_estimate.image_name || 'damage_photo.jpg');
          } else {
            setLastImageUrl(null);
            setLastImageName(null);
          }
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
    if (!user) {
      requireAuth(() => {});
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
      requireAuth(() => {});
      return;
    }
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
        `AI analyzed ${damagePhotos.length} photo(s) and detected ${result.report?.total_damages_detected ?? 0} damage(s). ` +
        `Estimated cost: ${result.report?.combined_cost_summary?.total_estimated_cost_inr?.toLocaleString('en-IN', { style: 'currency', currency: 'INR' }) || 'Calculated'}`
      );
      
      setDamagePhotos([]);
      
      // Refresh claim data to show updated repair estimate
      setTimeout(() => {
        if (selectedClaimId) {
          fetchClaimById(selectedClaimId).then(data => {
            if (data) {
              setSelectedClaim(data);
              if (data.repair_estimate?.image_url) {
                setLastImageUrl(data.repair_estimate.image_url);
                setLastImageName(data.repair_estimate.image_name || 'damage_photo.jpg');
              }
            }
          });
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
            Automated collision parts segmentation and instant localized repair cost breakdown
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/submit"
            className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3.5 py-1.5 rounded-lg shadow-xs transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>New Claim</span>
          </Link>
        </div>
      </div>

      {claims.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center mx-auto text-indigo-600">
            <Camera className="w-6 h-6" />
          </div>
          <h2 className="text-sm font-bold text-slate-900">No Claims Available for Estimation</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Submit a motor insurance claim first to upload collision photos and perform automated YOLOv11 parts damage estimation.
          </p>
          <div className="pt-2">
            <Link
              href="/submit"
              className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-lg shadow-xs transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Submit New Claim</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left Column: Claim Selector & Info */}
          <div className="space-y-4 lg:col-span-1">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                Select Claim File
              </label>
              <select
                value={selectedClaimId}
                onChange={e => setSelectedClaimId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              >
                {claims.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.claim_number} — {c.claimant_name} ({c.vehicle_model})
                  </option>
                ))}
              </select>

              {selectedClaim && (
                <div className="pt-2 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-50">
                    <span className="text-slate-400">Claimant:</span>
                    <span className="font-semibold text-slate-800">{selectedClaim.claimant_name}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-50">
                    <span className="text-slate-400">Vehicle No:</span>
                    <span className="font-semibold text-slate-800">{selectedClaim.vehicle_no}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-50">
                    <span className="text-slate-400">Model:</span>
                    <span className="font-semibold text-slate-800">{selectedClaim.vehicle_model}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-50">
                    <span className="text-slate-400">Policy:</span>
                    <span className="font-semibold text-slate-800">{selectedClaim.policy_no}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-400">Estimate Status:</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      selectedClaim.repair_estimate 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}>
                      {selectedClaim.repair_estimate ? 'Analysis Completed' : 'Pending Analysis'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Link to Verification */}
            {selectedClaim && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-slate-800 block">Cross-Verification</span>
                  <span className="text-[11px] text-slate-500">View OCR document discrepancies</span>
                </div>
                <Link
                  href={`/verification?claimId=${selectedClaim.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  <span>Verify</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>

          {/* Right Column: Upload & Live Analysis Card */}
          <div className="space-y-6 lg:col-span-2">
            {selectedClaim && (
              <>
                {/* Upload Damage Photos Section */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-xs">
                  <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                    <div>
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        {selectedClaim.repair_estimate ? 'Re-Analyze Damage Photos' : 'Upload Collision / Damage Photos'}
                      </h2>
                      <p className="text-xs text-slate-500 font-medium mt-0.5">
                        YOLOv11 neural network detects dents, scratches, bumper damages & estimates repair costs in INR
                      </p>
                    </div>
                    <span className="text-[11px] font-bold px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded border border-indigo-100">
                      YOLOv11 AI Engine
                    </span>
                  </div>

                  {successMessage && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-medium flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{successMessage}</span>
                    </div>
                  )}

                  <form onSubmit={handleRunEstimation} className="space-y-4">
                    <label className="border-2 border-dashed border-slate-200 hover:border-indigo-300 bg-slate-50/50 rounded-xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors block text-center">
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handlePhotoSelect}
                        className="hidden"
                      />
                      <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
                        <Upload className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-bold text-slate-700">Click to upload vehicle damage photos</span>
                      <span className="text-[11px] text-slate-400">JPEG, PNG or WebP — multiple angles supported</span>
                    </label>

                    {/* Selected Photos Preview List */}
                    {damagePhotos.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-xs font-bold text-slate-700 block">
                          Selected Photos ({damagePhotos.length}):
                        </span>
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
                            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-xs px-5 py-2 rounded-lg shadow-xs transition-colors cursor-pointer"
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
                    imageUrl={lastImageUrl || selectedClaim.repair_estimate.image_url || undefined}
                    imageName={lastImageName || selectedClaim.repair_estimate.image_name || undefined}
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
