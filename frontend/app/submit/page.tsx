'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FilePlus, Upload, Camera, CheckCircle2, Loader2, ArrowRight, FileText, X, AlertCircle } from 'lucide-react';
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

const REQUIRED_DOCUMENTS = [
  { name: 'Motor Claim Form', desc: 'Signed claim document (PDF / JPG)' },
  { name: 'Registration Certificate (RC)', desc: 'Vehicle RC Book scan' },
  { name: 'Driving Licence (DL)', desc: 'Driver licence front & back' },
  { name: 'Insurance Policy Schedule', desc: 'Active motor insurance policy' },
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

  const [uploadedDocuments, setUploadedDocuments] = useState<File[]>([]);
  const [accidentPhotos, setAccidentPhotos] = useState<File[]>([]);

  const handleDocumentFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setUploadedDocuments(prev => [...prev, ...newFiles]);
    }
  };

  const handlePhotoFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setAccidentPhotos(prev => [...prev, ...newFiles]);
    }
  };

  const removeDocument = (index: number) => {
    setUploadedDocuments(prev => prev.filter((_, i) => i !== index));
  };

  const removePhoto = (index: number) => {
    setAccidentPhotos(prev => prev.filter((_, i) => i !== index));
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

      // Append all uploaded documents and photos
      uploadedDocuments.forEach(file => {
        data.append('documents', file);
      });
      accidentPhotos.forEach(file => {
        data.append('damage_photos', file);
      });

      // Sequential UX progress feedback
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
      setErrorMsg(err?.message || 'Failed to submit claim. Please check your backend connection.');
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
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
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
          {/* 1. Claim & Vehicle Information */}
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
                  placeholder="Describe the incident details and vehicle damage..."
                  value={formData.claim_description}
                  onChange={e => setFormData({ ...formData, claim_description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-indigo-500 font-medium text-xs resize-none"
                />
              </div>
            </div>
          </div>

          {/* 2. Unified Multi-Document Upload Section */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  2. Upload Claim Documents
                </h2>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Select and upload all required policy & identification documents at once
                </p>
              </div>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border self-start sm:self-auto ${
                uploadedDocuments.length > 0
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  : 'bg-slate-100 text-slate-500 border-slate-200'
              }`}>
                {uploadedDocuments.length} Document{uploadedDocuments.length === 1 ? '' : 's'} Selected
              </span>
            </div>

            {/* Checklist of Required Documents */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Required Documents Checklist:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700 font-medium">
                {REQUIRED_DOCUMENTS.map((reqDoc, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <div>
                      <strong className="text-slate-900 font-bold">{reqDoc.name}:</strong>{' '}
                      <span className="text-slate-500 text-[11px]">{reqDoc.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Multi-file Upload Box */}
            <label className="border-2 border-dashed border-slate-300 hover:border-indigo-500 bg-slate-50/50 hover:bg-indigo-50/10 rounded-xl p-6 text-center block cursor-pointer transition-all">
              <Upload className="w-7 h-7 mx-auto text-indigo-600 mb-2" />
              <span className="text-xs font-bold text-slate-800 block">
                Click to Select Multiple Documents
              </span>
              <span className="text-[11px] text-slate-500 block mt-0.5">
                Support for PDF, JPG, PNG • Select multiple files simultaneously
              </span>
              <input
                type="file"
                multiple
                accept=".pdf,image/*"
                className="hidden"
                onChange={handleDocumentFiles}
              />
            </label>

            {/* Uploaded Documents Pill List */}
            {uploadedDocuments.length > 0 && (
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  Attached Documents ({uploadedDocuments.length})
                </span>
                <div className="flex flex-wrap gap-2">
                  {uploadedDocuments.map((doc, idx) => (
                    <div
                      key={idx}
                      className="inline-flex items-center gap-2 bg-white border border-slate-200 text-slate-800 text-xs px-3 py-1.5 rounded-lg shadow-2xs"
                    >
                      <FileText className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span className="font-semibold truncate max-w-[180px]">{doc.name}</span>
                      <span className="text-[10px] text-slate-400">({(doc.size / 1024).toFixed(0)} KB)</span>
                      <button
                        type="button"
                        onClick={() => removeDocument(idx)}
                        className="text-slate-400 hover:text-rose-600 ml-1 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 3. Accident Evidence Photos */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  3. Accident Evidence Photos
                </h2>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Upload vehicle collision and damage photos for automated AI vision inspection
                </p>
              </div>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                accidentPhotos.length > 0
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  : 'bg-slate-100 text-slate-500 border-slate-200'
              }`}>
                {accidentPhotos.length} Photo{accidentPhotos.length === 1 ? '' : 's'} Selected
              </span>
            </div>

            <label className="border border-dashed border-slate-300 hover:border-indigo-500 bg-slate-50/40 rounded-lg p-5 text-center block cursor-pointer transition-colors">
              <Camera className="w-6 h-6 mx-auto text-slate-400 mb-1.5" />
              <span className="text-xs font-bold text-slate-800 block">Upload Vehicle Damage Photos</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">Click to choose one or multiple accident images</span>
              <input
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={handlePhotoFiles}
              />
            </label>

            {accidentPhotos.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {accidentPhotos.map((photo, idx) => (
                  <div
                    key={idx}
                    className="inline-flex items-center gap-2 bg-white border border-slate-200 text-slate-800 text-xs px-3 py-1.5 rounded-lg shadow-2xs"
                  >
                    <Camera className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span className="font-semibold truncate max-w-[180px]">{photo.name}</span>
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
            )}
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
