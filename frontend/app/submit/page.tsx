'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FilePlus, Upload, Camera, CheckCircle2, Loader2, ArrowRight } from 'lucide-react';
import { UI_TEXT } from '@/lib/constants/claims';
import { submitClaim } from '@/lib/api';

const processingSteps = [
  'Reading documents...',
  'Verifying information...',
  'Analyzing vehicle damage...',
  'Checking claim patterns...',
  'Preparing claim assessment...',
  'ANALYSIS COMPLETE'
];

export default function SubmitClaimPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    claimant_name: '',
    policy_no: '',
    vehicle_no: '',
    vehicle_model: '',
    incident_date: '',
    incident_location: '',
    claim_description: ''
  });

  const [files, setFiles] = useState<{
    claimForm: File | null;
    rcBook: File | null;
    drivingLicence: File | null;
    policySchedule: File | null;
    damagePhoto: File | null;
  }>({
    claimForm: null,
    rcBook: null,
    drivingLicence: null,
    policySchedule: null,
    damagePhoto: null
  });

  const handleFileChange = (key: keyof typeof files, e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFiles(prev => ({ ...prev, [key]: e.target.files![0] }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setCurrentStepIndex(0);
    setErrorMsg(null);

    try {
      const data = new FormData();
      data.append('claimant_name', formData.claimant_name);
      data.append('policy_no', formData.policy_no);
      data.append('vehicle_no', formData.vehicle_no);
      data.append('vehicle_model', formData.vehicle_model);
      data.append('incident_date', formData.incident_date);
      data.append('incident_location', formData.incident_location);
      data.append('claim_description', formData.claim_description);

      // Start sequential progression for UX feedback
      const stepInterval = setInterval(() => {
        setCurrentStepIndex(prev => {
          if (prev < processingSteps.length - 2) {
            return prev + 1;
          }
          return prev;
        });
      }, 400);

      const createdClaim = await submitClaim(data);
      clearInterval(stepInterval);
      setCurrentStepIndex(processingSteps.length - 1);

      setTimeout(() => {
        router.push(`/claims/${createdClaim.id}`);
      }, 700);
    } catch (err: any) {
      setSubmitting(false);
      setErrorMsg(err?.message || 'Failed to submit claim. Please ensure backend is running.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="border-b border-slate-200 pb-3.5">
        <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <FilePlus className="w-5 h-5 text-indigo-600" />
          <span>{UI_TEXT.submitTitle}</span>
        </h1>
        <p className="text-xs text-slate-500 font-medium mt-0.5">
          {UI_TEXT.submitSubtitle}
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {submitting ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 shadow-xs text-center max-w-lg mx-auto space-y-6 my-12">
          <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center mx-auto text-indigo-600">
            {currentStepIndex === processingSteps.length - 1 ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            ) : (
              <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
            )}
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight uppercase">
              {currentStepIndex === processingSteps.length - 1 ? 'Analysis Complete' : 'Analyzing Claim'}
            </h3>
            <p className="text-xs font-semibold text-indigo-600 mt-2 min-h-[20px]">
              {processingSteps[currentStepIndex]}
            </p>
          </div>

          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-indigo-600 h-1.5 transition-all duration-300 rounded-full"
              style={{ width: `${((currentStepIndex + 1) / processingSteps.length) * 100}%` }}
            />
          </div>

          <div className="text-[11px] text-slate-400 font-medium">
            Step {currentStepIndex + 1} of {processingSteps.length}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Claim & Vehicle Information */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              1. Claim & Vehicle Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Claimant Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Rajesh Kumar"
                  value={formData.claimant_name}
                  onChange={e => setFormData({ ...formData, claimant_name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-indigo-500 font-medium"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Policy Number *</label>
                <input
                  type="text"
                  placeholder="e.g. POL-99482104"
                  value={formData.policy_no}
                  onChange={e => setFormData({ ...formData, policy_no: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-indigo-500 font-medium"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Vehicle Registration *</label>
                <input
                  type="text"
                  placeholder="e.g. MH-12-AB-1234"
                  value={formData.vehicle_no}
                  onChange={e => setFormData({ ...formData, vehicle_no: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-indigo-500 font-medium"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Vehicle Make / Model *</label>
                <input
                  type="text"
                  placeholder="e.g. Hyundai Creta 1.5 SX"
                  value={formData.vehicle_model}
                  onChange={e => setFormData({ ...formData, vehicle_model: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-indigo-500 font-medium"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Accident Date *</label>
                <input
                  type="date"
                  value={formData.incident_date}
                  onChange={e => setFormData({ ...formData, incident_date: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-indigo-500 font-medium"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Accident Location *</label>
                <input
                  type="text"
                  placeholder="e.g. MG Road, Pune"
                  value={formData.incident_location}
                  onChange={e => setFormData({ ...formData, incident_location: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-indigo-500 font-medium"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-slate-700 font-semibold mb-1">Claim Description</label>
                <textarea
                  rows={2}
                  placeholder="Describe the accident incident and damage sustained..."
                  value={formData.claim_description}
                  onChange={e => setFormData({ ...formData, claim_description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-indigo-500 font-medium text-xs resize-none"
                />
              </div>
            </div>
          </div>

          {/* Document Uploads */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              2. Document Uploads
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="border border-slate-200 hover:border-indigo-400 bg-slate-50/50 rounded-lg p-3 text-center cursor-pointer block transition-colors">
                <Upload className="w-5 h-5 mx-auto text-slate-500 mb-1.5" />
                <span className="text-xs font-bold text-slate-800 block">Claim Form</span>
                <span className="text-[10px] text-slate-400 block mt-0.5">Signed PDF / Image</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={e => handleFileChange('claimForm', e)}
                />
                {files.claimForm ? (
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 mt-2 inline-block truncate max-w-full">
                    ✓ {files.claimForm.name}
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400 mt-2 block font-medium">Click to select file</span>
                )}
              </label>

              <label className="border border-slate-200 hover:border-indigo-400 bg-slate-50/50 rounded-lg p-3 text-center cursor-pointer block transition-colors">
                <Upload className="w-5 h-5 mx-auto text-slate-500 mb-1.5" />
                <span className="text-xs font-bold text-slate-800 block">RC Book</span>
                <span className="text-[10px] text-slate-400 block mt-0.5">Registration Certificate</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={e => handleFileChange('rcBook', e)}
                />
                {files.rcBook ? (
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 mt-2 inline-block truncate max-w-full">
                    ✓ {files.rcBook.name}
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400 mt-2 block font-medium">Click to select file</span>
                )}
              </label>

              <label className="border border-slate-200 hover:border-indigo-400 bg-slate-50/50 rounded-lg p-3 text-center cursor-pointer block transition-colors">
                <Upload className="w-5 h-5 mx-auto text-slate-500 mb-1.5" />
                <span className="text-xs font-bold text-slate-800 block">Driving Licence</span>
                <span className="text-[10px] text-slate-400 block mt-0.5">DL Front & Back</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={e => handleFileChange('drivingLicence', e)}
                />
                {files.drivingLicence ? (
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 mt-2 inline-block truncate max-w-full">
                    ✓ {files.drivingLicence.name}
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400 mt-2 block font-medium">Click to select file</span>
                )}
              </label>

              <label className="border border-slate-200 hover:border-indigo-400 bg-slate-50/50 rounded-lg p-3 text-center cursor-pointer block transition-colors">
                <Upload className="w-5 h-5 mx-auto text-slate-500 mb-1.5" />
                <span className="text-xs font-bold text-slate-800 block">Insurance Policy</span>
                <span className="text-[10px] text-slate-400 block mt-0.5">Active Policy Schedule</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={e => handleFileChange('policySchedule', e)}
                />
                {files.policySchedule ? (
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 mt-2 inline-block truncate max-w-full">
                    ✓ {files.policySchedule.name}
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400 mt-2 block font-medium">Click to select file</span>
                )}
              </label>
            </div>
          </div>

          {/* Accident Image Upload */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              3. Accident Evidence Photos
            </h2>

            <label className="border border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/40 rounded-lg p-5 text-center block cursor-pointer transition-colors">
              <Camera className="w-6 h-6 mx-auto text-slate-400 mb-1.5" />
              <span className="text-xs font-bold text-slate-800 block">Upload Vehicle Damage Photo</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">Click to choose image for AI damage detection</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => handleFileChange('damagePhoto', e)}
              />
              {files.damagePhoto ? (
                <div className="mt-2.5 flex items-center justify-center">
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 inline-flex items-center gap-1">
                    ✓ {files.damagePhoto.name}
                  </span>
                </div>
              ) : (
                <span className="text-[10px] text-slate-400 mt-2 block font-medium">No photo selected</span>
              )}
            </label>
          </div>

          {/* Submit Action */}
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-6 py-2.5 rounded-lg shadow-xs transition-colors"
            >
              <span>ANALYZE CLAIM</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
