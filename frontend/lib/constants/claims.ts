/**
 * ClaimPilot AI — Standardized Constants & Vocabulary
 * Strictly following the 'Less, But Better' principle and motor insurance standards.
 */

export const APP_CONFIG = {
  name: 'ClaimPilot AI',
  subtitle: 'Motor Insurance Claim Intelligence Platform',
  systemStatus: 'System Active',
} as const;

export const CLAIM_STATUS_MAP: Record<string, { label: string; badgeStyle: string }> = {
  SUBMITTED: { label: 'Submitted', badgeStyle: 'bg-slate-100 text-slate-700 border-slate-200' },
  APPROVED: { label: 'Approved', badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  MORE_INFO: { label: 'Needs Info', badgeStyle: 'bg-amber-50 text-amber-700 border-amber-200' },
  REVIEW: { label: 'Pending Review', badgeStyle: 'bg-slate-100 text-slate-700 border-slate-200/80' },
  REJECTED: { label: 'Closed / Rejected', badgeStyle: 'bg-slate-100 text-slate-700 border-slate-200' },
  SETTLED: { label: 'Settled', badgeStyle: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
};

export const RISK_LEVEL_MAP = {
  LOW: {
    label: 'LOW',
    dot: '🟢',
    badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    barColor: 'bg-emerald-500'
  },
  MEDIUM: {
    label: 'MEDIUM',
    dot: '🟡',
    badgeStyle: 'bg-amber-50 text-amber-700 border-amber-200',
    barColor: 'bg-amber-500'
  },
  HIGH: {
    label: 'HIGH',
    dot: '🔴',
    badgeStyle: 'bg-rose-50 text-rose-700 border-rose-200',
    barColor: 'bg-rose-600'
  },
} as const;

export const RECOMMENDATION_MAP = {
  'NORMAL PROCESSING': {
    label: 'NORMAL PROCESSING',
    badgeStyle: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    summary: 'Claim shows consistent cross-document verification and standard damage estimates.',
  },
  'MANUAL REVIEW': {
    label: 'MANUAL REVIEW',
    badgeStyle: 'bg-amber-50 text-amber-800 border-amber-200',
    summary: 'Minor data anomalies or moderate discrepancies require officer verification.',
  },
  'MANUAL INVESTIGATION': {
    label: 'MANUAL INVESTIGATION',
    badgeStyle: 'bg-rose-50 text-rose-800 border-rose-200',
    summary: 'Multiple inconsistencies, document mismatches, or duplicate indicators detected.',
  },
} as const;

export const DOCUMENT_STATUS_MAP = {
  'VERIFIED': {
    label: 'VERIFIED',
    symbol: '✓',
    badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  'NEEDS REVIEW': {
    label: 'NEEDS REVIEW',
    symbol: '⚠',
    badgeStyle: 'bg-amber-50 text-amber-700 border-amber-200'
  },
  'MISSING': {
    label: 'MISSING',
    symbol: '✕',
    badgeStyle: 'bg-slate-100 text-slate-600 border-slate-200'
  },
} as const;

export const DAMAGE_SEVERITY_MAP = {
  MINOR: { label: 'MINOR', badgeStyle: 'bg-slate-100 text-slate-700 border-slate-200' },
  MODERATE: { label: 'MODERATE', badgeStyle: 'bg-amber-50 text-amber-700 border-amber-200' },
  SEVERE: { label: 'SEVERE', badgeStyle: 'bg-rose-50 text-rose-700 border-rose-200' },
} as const;

export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  CLAIM_FORM: 'Claim Form',
  RC_BOOK: 'RC Book',
  DRIVING_LICENCE: 'Driving Licence',
  POLICY: 'Insurance Policy',
};

export const UI_TEXT = {
  dashboardTitle: 'Dashboard',
  dashboardSubtitle: 'Real-time motor insurance claim intelligence and review queue',
  submitTitle: 'New Claim',
  submitSubtitle: 'Submit claim details, policy documents, and accident evidence for AI analysis',
  detailTitle: 'Claim Analysis',
  kpiTotal: 'TOTAL CLAIMS',
  kpiReview: 'PENDING REVIEW',
  kpiHighRisk: 'HIGH RISK',
  kpiProcessedToday: 'PROCESSED TODAY',
  officerDisclaimer: 'Final claim decision remains with the insurance officer.',
  estimateDisclaimer: 'Actual repair cost may vary based on vehicle, parts, labour and workshop.',
};
