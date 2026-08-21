export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
}

export function getStatusBadgeStyle(status: string) {
  switch (status) {
    case 'APPROVED':
    case 'SETTLED':
    case 'PASSED':
    case 'VERIFIED':
    case 'LOW':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'MORE_INFO':
    case 'REVIEW':
    case 'MEDIUM':
    case 'WARNING':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'REJECTED':
    case 'HIGH':
    case 'FLAGGED':
    case 'CRITICAL':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}
