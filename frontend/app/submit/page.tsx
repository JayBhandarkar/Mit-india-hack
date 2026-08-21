'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FilePlus, Upload, CheckCircle2, ShieldCheck, Camera, Loader2, ArrowRight } from 'lucide-react';

export default function SubmitClaimPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    claimant_name: 'Rajesh Kumar',
    vehicle_no: 'KA-05-MB-5678',
    policy_no: 'POL-99482104',
    dl_no: 'DL-KA05-2019004821',
    incident_date: '2026-08-20',
    incident_location: 'Outer Ring Road, Marathahalli, Bengaluru',
    vehicle_model: 'Hyundai Creta 1.5 SX (2022)'
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      router.push('/claims/CLM-2026-9948');
    }, 1500);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <FilePlus className="w-6 h-6 text-indigo-600" />
          <span>Submit New Motor Insurance Claim</span>
        </h1>
        <p className="text-xs text-slate-500 font-medium mt-0.5">
          Upload claim documents and vehicle damage photos to trigger automated 4-layer AI triage
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Form Details Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Step 1: Claim & Vehicle Basic Information</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-medium">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Claimant Full Name</label>
              <input
                type="text"
                value={formData.claimant_name}
                onChange={e => setFormData({ ...formData, claimant_name: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-semibold"
                required
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Vehicle Registration Number</label>
              <input
                type="text"
                value={formData.vehicle_no}
                onChange={e => setFormData({ ...formData, vehicle_no: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-semibold"
                required
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Insurance Policy Number</label>
              <input
                type="text"
                value={formData.policy_no}
                onChange={e => setFormData({ ...formData, policy_no: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-semibold"
                required
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Driving Licence (DL) Number</label>
              <input
                type="text"
                value={formData.dl_no}
                onChange={e => setFormData({ ...formData, dl_no: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-semibold"
                required
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Vehicle Model & Year</label>
              <input
                type="text"
                value={formData.vehicle_model}
                onChange={e => setFormData({ ...formData, vehicle_model: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-semibold"
                required
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Accident Location</label>
              <input
                type="text"
                value={formData.incident_location}
                onChange={e => setFormData({ ...formData, incident_location: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-semibold"
                required
              />
            </div>
          </div>
        </div>

        {/* Upload Upload Dropzones */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Step 2: Document Scans & Damage Photos</h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-slate-50/50 rounded-xl p-4 text-center cursor-pointer transition-colors">
              <Upload className="w-6 h-6 mx-auto text-indigo-600 mb-2" />
              <span className="text-xs font-bold text-slate-800 block">Registration Certificate (RC)</span>
              <span className="text-[10px] text-slate-400 block mt-1">PDF or JPG • Auto-OCR</span>
              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 mt-2 inline-block">
                ✓ Registration_Certificate.jpg
              </span>
            </div>

            <div className="border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-slate-50/50 rounded-xl p-4 text-center cursor-pointer transition-colors">
              <Upload className="w-6 h-6 mx-auto text-indigo-600 mb-2" />
              <span className="text-xs font-bold text-slate-800 block">Driving Licence (DL)</span>
              <span className="text-[10px] text-slate-400 block mt-1">Front/Back Scan • Field Extraction</span>
              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 mt-2 inline-block">
                ✓ Driving_Licence_Front.jpg
              </span>
            </div>

            <div className="border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-slate-50/50 rounded-xl p-4 text-center cursor-pointer transition-colors">
              <Camera className="w-6 h-6 mx-auto text-indigo-600 mb-2" />
              <span className="text-xs font-bold text-slate-800 block">Accident Damage Photos</span>
              <span className="text-[10px] text-slate-400 block mt-1">Vehicle Damage • Gemini Vision AI</span>
              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 mt-2 inline-block">
                ✓ Car_Front_Damage.jpg
              </span>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-md shadow-indigo-200 transition-all disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Running 4-Stage AI Pipeline...</span>
              </>
            ) : (
              <>
                <span>Submit & Run AI Triage</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
