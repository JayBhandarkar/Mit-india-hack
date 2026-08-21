'use client';

import React, { useState } from 'react';
import { DOCUMENT_TYPE_LABELS } from '@/lib/constants/claims';

interface OcrJsonViewerProps {
  ocrBundle: any;
}

export default function OcrJsonViewer({ ocrBundle }: OcrJsonViewerProps) {
  const [activeTab, setActiveTab] = useState(0);
  const [copied, setCopied] = useState(false);

  if (!ocrBundle || !ocrBundle.extracted_documents) return null;

  const activeDoc = ocrBundle.extracted_documents[activeTab] || ocrBundle.extracted_documents[0];

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(activeDoc.extracted_json, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
            Docling + Surya OCR Extracted JSON Data
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Engine: {ocrBundle.processor || 'Docling + Surya OCR Pipeline v2.4'}
          </p>
        </div>
        <button
          onClick={handleCopy}
          className="text-xs font-semibold px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition-colors"
        >
          {copied ? '✓ JSON Copied' : 'Copy JSON'}
        </button>
      </div>

      {/* Doc Tabs */}
      <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2 overflow-x-auto text-xs">
        {ocrBundle.extracted_documents.map((doc: any, idx: number) => (
          <button
            key={idx}
            onClick={() => setActiveTab(idx)}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap ${
              activeTab === idx
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {DOCUMENT_TYPE_LABELS[doc.document_type] || doc.document_type}
          </button>
        ))}
      </div>

      {/* Structured Key-Value Fields Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-medium bg-slate-50 p-3 rounded-lg border border-slate-200">
        {activeDoc.extracted_json &&
          Object.entries(activeDoc.extracted_json).map(([key, val]) => (
            <div key={key} className="bg-white p-2.5 rounded border border-slate-200/80">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                {key.replace(/_/g, ' ')}
              </span>
              <span className="font-semibold text-slate-900 block mt-0.5">
                {Array.isArray(val) ? val.join(', ') : String(val)}
              </span>
            </div>
          ))}
      </div>

      {/* Raw JSON Code Preview Drawer */}
      <details className="text-xs group">
        <summary className="cursor-pointer font-bold text-slate-700 hover:text-slate-900 select-none py-1">
          ▸ View Raw Extracted JSON Tree Payload
        </summary>
        <pre className="mt-2 p-3 bg-slate-900 text-emerald-400 font-mono text-[11px] rounded-lg overflow-x-auto max-h-60">
          {JSON.stringify(activeDoc, null, 2)}
        </pre>
      </details>
    </div>
  );
}
