import { ClaimItem } from '@/types/claim';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export async function fetchAllClaims(): Promise<ClaimItem[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/claims`, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Error fetching claims from backend API:', error);
    return [];
  }
}

export async function fetchClaimById(claimId: string): Promise<ClaimItem | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/claims/${claimId}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch (error) {
    console.error(`Error fetching claim ${claimId}:`, error);
    return null;
  }
}

export async function submitClaim(formData: FormData): Promise<ClaimItem> {
  const res = await fetch(`${API_BASE_URL}/claims/submit`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    throw new Error(`Failed to submit claim: ${res.statusText}`);
  }
  return await res.json();
}

export async function postClaimDecision(claimId: string, action: string): Promise<ClaimItem> {
  const res = await fetch(`${API_BASE_URL}/claims/${claimId}/decision`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action })
  });
  if (!res.ok) {
    throw new Error(`Failed to update claim decision: ${res.statusText}`);
  }
  return await res.json();
}
