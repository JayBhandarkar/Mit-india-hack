'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FilePlus, CheckCircle2, Loader2, ArrowRight, AlertCircle } from 'lucide-react';
import { UI_TEXT } from '@/lib/constants/claims';
import { submitClaim } from '@/lib/api';

export default function SubmitClaimPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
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

      const createdClaim = await submitClaim(data);
      router.push(`/verification?claimId=${createdClaim.id}`);
    } catch (err: any) {
      setSubmitting(false);
      setErrorMsg(err?.message || 'Failed to submit claim. Please check your backend connection.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="border-b border-slate-200 pb-3.5">
        <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <FilePlus className="w-5 h-5 text-indigo-600" />
          <span>New Claim Registration</span>
        </h1>
        <p className="text-xs text-slate-500 font-medium mt-0.5">
          Enter policyholder and vehicle accident details. Documents will be uploaded in the Document Verification stage.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Claim & Vehicle Information Only */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2.5">
            Claim & Vehicle Information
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
              <label className="block text-slate-700 font-semibold mb-1">Vehicle Registration Number *</label>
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
              <label className="block text-slate-700 font-semibold mb-1">Date of Incident *</label>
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
                placeholder="e.g. Outer Ring Road, Bengaluru"
                value={formData.incident_location}
                onChange={e => setFormData({ ...formData, incident_location: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-indigo-500 font-medium"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-semibold mb-1">Claim Incident Description</label>
              <textarea
                rows={3}
                placeholder="Describe the circumstances of the collision and damages sustained..."
                value={formData.claim_description}
                onChange={e => setFormData({ ...formData, claim_description: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-indigo-500 font-medium text-xs resize-none"
              />
            </div>
          </div>
        </div>

        {/* Submit and Proceed */}
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-slate-400">
            Next: Upload and verify documents in the Document Verification stage.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-xs px-6 py-2.5 rounded-lg shadow-xs transition-colors"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Registering Claim...</span>
              </>
            ) : (
              <>
                <span>Register & Proceed to Verification</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
