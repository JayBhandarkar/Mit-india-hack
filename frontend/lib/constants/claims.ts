/**
 * Enterprise Production Constants & Copy Dictionary
 * All UI strings, label mappings, and configuration constants are centralized here.
 */

export const APP_CONFIG = {
  name: 'ClaimPilot AI',
  subtitle: 'Automated Motor Claim Triage & Risk Evaluation',
  systemStatus: 'AI Triage Engine Active',
} as const;

export const CLAIM_STATUS_MAP: Record<string, { label: string; badgeStyle: string }> = {
  SUBMITTED: { label: 'Submitted', badgeStyle: 'bg-slate-100 text-slate-700 border-slate-200' },
  APPROVED: { label: 'Auto-Approved', badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  MORE_INFO: { label: 'Pending Documents', badgeStyle: 'bg-amber-50 text-amber-700 border-amber-200' },
  REVIEW: { label: 'Officer Review', badgeStyle: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  REJECTED: { label: 'Rejected', badgeStyle: 'bg-rose-50 text-rose-700 border-rose-200' },
  SETTLED: { label: 'Settled', badgeStyle: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
};

export const RISK_LEVEL_MAP: Record<string, { label: string; badgeStyle: string; barColor: string }> = {
  LOW: { label: 'Low Risk', badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200', barColor: 'bg-emerald-500' },
  MEDIUM: { label: 'Medium Risk', badgeStyle: 'bg-amber-50 text-amber-700 border-amber-200', barColor: 'bg-amber-500' },
  HIGH: { label: 'High Risk', badgeStyle: 'bg-rose-50 text-rose-700 border-rose-200', barColor: 'bg-rose-600' },
};

export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  RC_BOOK: 'Registration Certificate (RC)',
  DRIVING_LICENCE: 'Driving Licence (DL)',
  CLAIM_FORM: 'Motor Claim Form',
  POLICY: 'Insurance Policy Schedule',
};

export const UI_TEXT = {
  dashboardTitle: 'Claims Overview',
  dashboardSubtitle: 'Real-time claim triage queue and automated risk evaluations',
  submitTitle: 'New Claim Submission',
  submitSubtitle: 'Upload policy documents and damage inspection photos',
  detailTitle: 'Claim Evaluation Audit',
  kpiTotal: 'Total Claims',
  kpiApproved: 'Auto-Approved Rate',
  kpiReview: 'Pending Review',
  kpiHighRisk: 'High Risk Flagged',
  actionApprove: 'Approve Claim',
  actionRequestInfo: 'Request Information',
  actionReview: 'Escalate for Review',
  actionReject: 'Reject Claim',
  agentTitle: 'ClaimPilot AI Assistant',
  agentSubtitle: 'Decision-support & evidence explanation',
};
