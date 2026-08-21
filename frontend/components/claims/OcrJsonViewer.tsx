'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';

interface OcrJsonViewerProps {
  ocrBundle: any;
}

export default function OcrJsonViewer({ ocrBundle }: OcrJsonViewerProps) {
  if (!ocrBundle) {
    return (
      <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-500 font-medium">
        No document extraction payload selected. Upload a document to view extracted fields.
      </div>
    );
  }

  // Robustly handle both Dictionary and Array formats for extracted_fields
  let fields: Record<string, any> = {};
  
  if (Array.isArray(ocrBundle.extracted_fields)) {
    ocrBundle.extracted_fields.forEach((item: any) => {
      if (item && item.field_name) {
        fields[item.field_name] = item.value;
      }
    });
  } else if (ocrBundle.extracted_fields && typeof ocrBundle.extracted_fields === 'object') {
    fields = ocrBundle.extracted_fields;
  } else if (typeof ocrBundle === 'object') {
    fields = ocrBundle;
  }

  const statusMap = ocrBundle.field_status_map || {};

  if (Object.keys(fields).length === 0) {
    return (
      <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-500 font-medium">
        No fields extracted for this document.
      </div>
    );
  }

  // Build human-readable field labels
  const formatLabel = (key: string) => {
    return key
      .replace(/_/g, ' ')
      .replace(/\w/g, l => l.toUpperCase());
  };

  // Group fields into domain sections
  const sections = {
    personal: ['claimant_name', 'insured_name', 'full_name', 'driving_licence_number', 'dl_no', 'phone', 'email', 'address'],
    vehicle: ['registration_number', 'vehicle_registration_no', 'registration_no', 'vehicle_model', 'make_and_model', 'model', 'chassis_number', 'engine_number'],
    incident: ['incident_date', 'date', 'loss_date', 'incident_location', 'location', 'loss_location', 'accident_details', 'description'],
    policy: ['policy_number', 'policy_no', 'coverage_type', 'sum_insured', 'claim_amount', 'premium']
  };

  const categorizedKeys = new Set([
    ...sections.personal,
    ...sections.vehicle,
    ...sections.incident,
    ...sections.policy
  ]);

  const otherKeys = Object.keys(fields).filter(k => !categorizedKeys.has(k));

  const renderFieldCard = (key: string, value: any) => {
    const status = statusMap[key];
    const isInvalid = status && status.is_valid === false;
    const hasMismatch = status && status.has_mismatch === true;
    const isFlagged = isInvalid || hasMismatch;

    const displayVal = value !== null && value !== undefined && value !== '' ? String(value) : 'N/A';

    return (
      <div
        key={key}
        className={'p-3.5 rounded-xl border transition-all space-y-1 shadow-2xs ' + (
          isFlagged
            ? 'border-rose-300 bg-rose-50/30'
            : 'border-slate-200 bg-white hover:border-slate-300'
        )}
      >
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block truncate">
          {formatLabel(key)}
        </span>
        <div className={'text-xs font-semibold truncate ' + (isFlagged ? 'text-rose-900' : 'text-slate-900')}>
          {displayVal}
        </div>
      </div>
    );
  };

  // Generate bottom inconsistency reasons
  const flaggedReasons: { key: string; label: string; value: string; reason: string }[] = [];

  Object.keys(fields).forEach(key => {
    const val = String(fields[key] || '');
    const status = statusMap[key];
    if (!val || val === 'N/A') return;

    if (status && status.has_mismatch) {
      flaggedReasons.push({
        key,
        label: formatLabel(key),
        value: val,
        reason: `Value "${val}" does not match policyholder registration record.`
      });
    } else if (status && status.is_valid === false) {
      if (key.includes('registration') || key.includes('reg')) {
        flaggedReasons.push({
          key,
          label: formatLabel(key),
          value: val,
          reason: `Value "${val}" does not match standard vehicle registration format (e.g. KA-05-MB-5678).`
        });
      } else if (key.includes('policy')) {
        flaggedReasons.push({
          key,
          label: formatLabel(key),
          value: val,
          reason: `Value "${val}" is missing required policy prefix (e.g. POL-99482104).`
        });
      } else if (key.includes('dl') || key.includes('licence')) {
        flaggedReasons.push({
          key,
          label: formatLabel(key),
          value: val,
          reason: `Value "${val}" does not match standard driving licence format.`
        });
      } else {
        flaggedReasons.push({
          key,
          label: formatLabel(key),
          value: val,
          reason: `Value "${val}" syntax error or format mismatch.`
        });
      }
    }
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
          AI Vision Extracted Document Intelligence ({Object.keys(fields).length} Fields)
        </h3>
        <span className="text-[11px] text-slate-400 font-medium">Structured fields extracted from uploaded document</span>
      </div>

      {/* Insured & Personal Info */}
      {sections.personal.some(k => k in fields) && (
        <div className="space-y-2">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Insured & Personal Information
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {sections.personal.filter(k => k in fields).map(k => renderFieldCard(k, fields[k]))}
          </div>
        </div>
      )}

      {/* Vehicle Details */}
      {sections.vehicle.some(k => k in fields) && (
        <div className="space-y-2">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Vehicle & Registration Details
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {sections.vehicle.filter(k => k in fields).map(k => renderFieldCard(k, fields[k]))}
          </div>
        </div>
      )}

      {/* Incident & Loss Details */}
      {sections.incident.some(k => k in fields) && (
        <div className="space-y-2">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Incident & Loss Details
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {sections.incident.filter(k => k in fields).map(k => renderFieldCard(k, fields[k]))}
          </div>
        </div>
      )}

      {/* Policy Details */}
      {sections.policy.some(k => k in fields) && (
        <div className="space-y-2">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Policy & Financial Details
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {sections.policy.filter(k => k in fields).map(k => renderFieldCard(k, fields[k]))}
          </div>
        </div>
      )}

      {/* Other Extracted Fields */}
      {otherKeys.length > 0 && (
        <div className="space-y-2">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Additional Extracted Parameters
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {otherKeys.map(k => renderFieldCard(k, fields[k]))}
          </div>
        </div>
      )}

      {/* DEDICATED BOTTOM REASONS SECTION (BELOW ALL EXTRACTED FIELDS) */}
      {flaggedReasons.length > 0 && (
        <div className="mt-6 p-4 bg-rose-50/50 border border-rose-200/80 rounded-2xl space-y-2.5 shadow-2xs">
          <div className="flex items-center gap-2 border-b border-rose-200/60 pb-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <h4 className="text-xs font-bold text-rose-950 uppercase tracking-wider">
              Field Verification & Syntax Notes ({flaggedReasons.length})
            </h4>
          </div>

          <div className="space-y-1.5 pt-1">
            {flaggedReasons.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-rose-900">
                <span className="font-bold text-rose-600 shrink-0">•</span>
                <div>
                  <strong className="font-semibold text-rose-950">{item.label}:</strong>{' '}
                  <span className="font-normal text-rose-900">{item.reason}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
