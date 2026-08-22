'use client';

import React, { useState } from 'react';
import { CostEstimationResult, CostLineItem } from '@/types/claim';
import {
  IndianRupee, Wrench, Package, ExternalLink,
  ChevronDown, ChevronUp, AlertCircle, Info,
  Lightbulb, BarChart3, BookOpen,
} from 'lucide-react';

interface CostEstimationCardProps {
  estimation: CostEstimationResult;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number): string {
  return `₹${n.toLocaleString('en-IN')}`;
}

const DECISION_STYLE = {
  repair:  'bg-emerald-50 text-emerald-700 border-emerald-200',
  replace: 'bg-amber-50  text-amber-700  border-amber-300',
};

const SEV_STYLE: Record<string, string> = {
  minor:    'bg-slate-100  text-slate-600   border-slate-300',
  moderate: 'bg-amber-50   text-amber-700   border-amber-300',
  severe:   'bg-rose-50    text-rose-700    border-rose-300',
  unknown:  'bg-slate-50   text-slate-400   border-slate-200',
};

// ── Sub-component: single line item card ─────────────────────────────────────

function LineItemCard({ item, index }: { item: CostLineItem; index: number }) {
  const [open, setOpen] = useState(false);
  const decStyle = DECISION_STYLE[item.decision] ?? DECISION_STYLE.repair;
  const sevStyle = SEV_STYLE[(item.severity ?? 'unknown').toLowerCase()] ?? SEV_STYLE.unknown;

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
      {/* Row */}
      <div className="flex items-center gap-3 px-4 py-3.5">
        {/* Icon */}
        <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0">
          {item.decision === 'replace'
            ? <Package className="w-4 h-4 text-indigo-600" />
            : <Wrench   className="w-4 h-4 text-indigo-600" />}
        </div>

        {/* Part + type */}
        <div className="flex-1 min-w-0">
          <span className="text-sm font-bold text-slate-800 block truncate">{item.part_label}</span>
          <span className="text-[11px] text-slate-500 capitalize">{item.damage_type}</span>
        </div>

        {/* Badges */}
        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${sevStyle}`}>
            {item.severity ?? 'unknown'}
          </span>
          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${decStyle}`}>
            {item.decision === 'replace' ? '↻ Replace' : '🔧 Repair'}
          </span>
        </div>

        {/* Cost */}
        <div className="text-right shrink-0 ml-2">
          <span className="text-sm font-bold text-slate-900 block">
            {fmt(item.cost_min)}–{fmt(item.cost_max)}
          </span>
          <span className="text-[10px] text-slate-400">mid {fmt(item.cost_midpoint)}</span>
        </div>

        {/* Expand toggle */}
        <button
          onClick={() => setOpen(v => !v)}
          className="ml-2 shrink-0 text-slate-400 hover:text-indigo-600 transition-colors"
          aria-label="Toggle details"
        >
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {/* Expanded detail */}
      {open && (
        <div className="border-t border-slate-100 px-4 py-3 bg-slate-50/60 space-y-2 text-xs">
          {item.visible_condition && (
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Visible Condition</span>
              <p className="text-slate-700">{item.visible_condition}</p>
            </div>
          )}
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Agent Reasoning</span>
            <p className="text-slate-700">{item.reasoning}</p>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Method</span>
            <p className="text-slate-700 capitalize">{item.repair_method}</p>
          </div>
          <div className="flex items-center gap-1.5 pt-1">
            <span className="text-[10px] font-bold uppercase text-slate-400">Source:</span>
            <a
              href={item.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-600 hover:underline text-[11px] font-semibold flex items-center gap-0.5"
            >
              {item.source_name}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Explainability panel ──────────────────────────────────────────────────────

/**
 * Parses the GPT-4o reasoning_chain string into displayable segments.
 *
 * GPT-4o returns either:
 *   (a) Paragraph-style prose separated by \n\n  — most common
 *   (b) Bullet lines starting with • or - or a digit
 *
 * We split on double-newlines first to get semantic blocks, then further
 * identify bullet lines within each block so they can be rendered differently.
 */
function parseReasoningBlocks(text: string): Array<{ type: 'paragraph' | 'bullet'; text: string }> {
  if (!text) return [];
  const blocks: Array<{ type: 'paragraph' | 'bullet'; text: string }> = [];

  // Split on one or more blank lines to preserve paragraph structure
  const paragraphs = text.split(/\n{2,}/).map(p => p.trim()).filter(Boolean);

  for (const para of paragraphs) {
    // If the paragraph is a single line starting like a bullet, treat as bullet
    const lines = para.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length === 1 && /^[-•*]|\d+[.)]\s/.test(lines[0])) {
      blocks.push({ type: 'bullet', text: lines[0].replace(/^[-•*\d+.)]\s*/, '') });
    } else if (lines.every(l => /^[-•*]|\d+[.)]\s/.test(l))) {
      // All lines are bullets — emit each individually
      lines.forEach(l => blocks.push({ type: 'bullet', text: l.replace(/^[-•*\d+.)]\s*/, '') }));
    } else {
      // Regular prose paragraph — emit once, joining any wrapped lines
      blocks.push({ type: 'paragraph', text: lines.join(' ') });
    }
  }
  return blocks;
}

function ExplainabilityPanel({
  estimation,
  onClose,
}: {
  estimation: CostEstimationResult;
  onClose: () => void;
}) {
  const reasoningBlocks = parseReasoningBlocks(estimation.agent_reasoning || '');
  const hasSummary   = Boolean(estimation.summary);
  const hasReasoning = reasoningBlocks.length > 0;
  const hasSources   = estimation.sources.length > 0;

  return (
    <div className="bg-white border border-indigo-200 rounded-xl overflow-hidden shadow-lg">
      {/* ── Panel header ─────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 py-3.5 bg-indigo-600">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-white" />
          <h3 className="text-sm font-bold text-white tracking-wide">How We Estimated This Cost</h3>
        </div>
        <button
          onClick={onClose}
          className="text-[11px] font-bold text-indigo-200 hover:text-white px-2.5 py-1 rounded border border-indigo-400 hover:border-white transition-colors"
        >
          Close ✕
        </button>
      </div>

      <div className="divide-y divide-slate-100">

        {/* ── Section 1: AI Overview ─────────────────────────────────── */}
        {hasSummary && (
          <div className="px-5 py-4 space-y-2">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-5 h-5 rounded-md bg-indigo-50 flex items-center justify-center shrink-0">
                <Info className="w-3 h-3 text-indigo-600" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-700">
                Overview
              </span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{estimation.summary}</p>
          </div>
        )}

        {/* ── Section 2: GPT-4o Decision Breakdown ──────────────────── */}
        {hasReasoning && (
          <div className="px-5 py-4 space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-5 h-5 rounded-md bg-amber-50 flex items-center justify-center shrink-0">
                <BarChart3 className="w-3 h-3 text-amber-600" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-amber-700">
                Decision Breakdown
              </span>
            </div>
            <div className="space-y-2.5">
              {reasoningBlocks.map((block, i) =>
                block.type === 'bullet' ? (
                  <div key={i} className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
                    <span className="shrink-0 mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-400" />
                    <span>{block.text}</span>
                  </div>
                ) : (
                  <p key={i} className="text-xs text-slate-700 leading-relaxed">
                    {block.text}
                  </p>
                )
              )}
            </div>
          </div>
        )}

        {/* ── Section 3: Pricing Sources ────────────────────────────── */}
        {hasSources && (
          <div className="px-5 py-4 space-y-2">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-5 h-5 rounded-md bg-emerald-50 flex items-center justify-center shrink-0">
                <BookOpen className="w-3 h-3 text-emerald-600" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">
                Pricing References
              </span>
            </div>
            <div className="space-y-2">
              {estimation.sources.map((src, i) => (
                <a
                  key={i}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-all group"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500 shrink-0 transition-colors" />
                  <span className="text-[11px] font-semibold text-slate-700 group-hover:text-indigo-700 flex-1 transition-colors">
                    {src.name}
                  </span>
                  <span className="text-[10px] text-slate-400 group-hover:text-indigo-500 font-mono truncate max-w-[160px] transition-colors">
                    {src.url.replace(/^https?:\/\//, '')}
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function CostEstimationCard({ estimation }: CostEstimationCardProps) {
  const [showExplain, setShowExplain] = useState(false);

  const repairs    = estimation.line_items.filter(li => li.decision === 'repair');
  const replacements = estimation.line_items.filter(li => li.decision === 'replace');

  return (
    <div className="space-y-4">

      {/* ── Header card ────────────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
              AI Cost Estimation
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              LangChain agent · RideNRepair 2026 prices · OpenAI Vision reasoning
            </p>
          </div>
          {/* Explainability button */}
          <button
            onClick={() => setShowExplain(v => !v)}
            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-lg border transition-all ${
              showExplain
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-indigo-700 border-indigo-300 hover:bg-indigo-50'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            {showExplain ? 'Hide Explainability' : 'Explain Estimation'}
          </button>
        </div>

        {/* Vehicle info strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Vehicle</span>
            <span className="font-bold text-slate-800">{estimation.vehicle_info.vehicle_model}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Reg No</span>
            <span className="font-bold text-slate-800">{estimation.vehicle_info.vehicle_no}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Segment</span>
            <span className="font-bold text-slate-800 capitalize">{estimation.vehicle_info.segment}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Parts Assessed</span>
            <span className="font-bold text-slate-800">{estimation.line_items.length}</span>
          </div>
        </div>

        {/* Summary paragraph */}
        {estimation.summary && (
          <div className="bg-indigo-50/60 border border-indigo-100 rounded-lg p-3">
            <p className="text-xs text-slateigo-800 leading-relaxed text-slate-700">
              {estimation.summary}
            </p>
          </div>
        )}
      </div>

      {/* ── Explainability panel (toggleable) ─────────────────────────── */}
      {showExplain && (
        <ExplainabilityPanel
          estimation={estimation}
          onClose={() => setShowExplain(false)}
        />
      )}

      {/* ── Repair vs Replace breakdown stats ─────────────────────────── */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
            <Wrench className="w-4 h-4 text-emerald-700" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-emerald-600 block">Repair</span>
            <span className="text-lg font-bold text-emerald-800">{repairs.length}</span>
            <span className="text-[10px] text-emerald-600 block">
              {repairs.length > 0
                ? repairs.map(r => r.part_label).join(', ')
                : 'None'}
            </span>
          </div>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
            <Package className="w-4 h-4 text-amber-700" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-amber-600 block">Replace</span>
            <span className="text-lg font-bold text-amber-800">{replacements.length}</span>
            <span className="text-[10px] text-amber-600 block">
              {replacements.length > 0
                ? replacements.map(r => r.part_label).join(', ')
                : 'None'}
            </span>
          </div>
        </div>
      </div>

      {/* ── Line items ──────────────────────────────────────────────────── */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Cost Breakdown
          </h3>
          <span className="text-[11px] text-slate-400">Click any row to expand</span>
        </div>
        {estimation.line_items.map((item, idx) => (
          <LineItemCard key={idx} item={item} index={idx + 1} />
        ))}
      </div>

      {/* ── Total cost banner ───────────────────────────────────────────── */}
      <div className="bg-slate-900 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">
              Total Estimated Cost
            </span>
            <span className="text-xl font-bold text-white">
              {estimation.totals.formatted_range}
            </span>
            <span className="text-[11px] text-slate-400 block">
              Midpoint estimate: {fmt(estimation.totals.midpoint)}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-slate-800 rounded-lg px-4 py-2.5 max-w-xs">
          <BarChart3 className="w-4 h-4 text-indigo-400 shrink-0" />
          <span className="text-[11px] text-slate-300 leading-snug">
            {estimation.insurance_advice}
          </span>
        </div>
      </div>

      {/* ── Sources footer ──────────────────────────────────────────────── */}
      {estimation.sources.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center gap-1.5 mb-2">
            <Info className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[10px] font-bold uppercase text-slate-400">
              Pricing References
            </span>
          </div>
          <div className="space-y-1.5">
            {estimation.sources.map((src, i) => (
              <a
                key={i}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-[11px] text-indigo-600 hover:text-indigo-800 hover:underline font-semibold"
              >
                <ExternalLink className="w-3 h-3 shrink-0" />
                {src.name}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
