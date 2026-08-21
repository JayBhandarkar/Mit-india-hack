import { ClaimItem } from '@/types/claim';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export async function fetchAllClaims(): Promise<ClaimItem[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/claims`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch claims');
    return await res.json();
  } catch (error) {
    console.warn('Backend server offline, returning empty claim list');
    return [];
  }
}

export async function fetchClaimById(id: string): Promise<ClaimItem | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/claims/${id}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch claim');
    return await res.json();
  } catch (error) {
    console.warn(`Backend server offline for claim ${id}`);
    return null;
  }
}

export async function fetchClaimOcrJson(claimId: string): Promise<any> {
  try {
    const res = await fetch(`${API_BASE_URL}/claims/${claimId}/ocr-json`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch OCR JSON');
    return await res.json();
  } catch (error) {
    return null;
  }
}

export async function postClaimDecision(claimId: string, action: string, note?: string): Promise<ClaimItem | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/claims/${claimId}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, notes: note })
    });
    if (!res.ok) throw new Error('Failed to update decision');
    return await res.json();
  } catch (error) {
    console.error('Error posting claim decision:', error);
    return null;
  }
}

export async function analyzeDamageImages(claimId: string, images: File[]): Promise<any> {
  try {
    const formData = new FormData();
    formData.append('claim_id', claimId);
    
    images.forEach((image) => {
      formData.append('images', image);
    });
    
    const res = await fetch(`${API_BASE_URL}/damage/analyze-damage`, {
      method: 'POST',
      body: formData
    });
    
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.detail || 'Failed to analyze damage');
    }
    
    return await res.json();
  } catch (error) {
    console.error('Error analyzing damage:', error);
    throw error;
  }
}

export async function getDamageAssessment(claimId: string): Promise<any> {
  try {
    const res = await fetch(`${API_BASE_URL}/damage/assessment/${claimId}`, { 
      cache: 'no-store' 
    });
    if (!res.ok) throw new Error('Failed to fetch damage assessment');
    return await res.json();
  } catch (error) {
    console.warn(`Failed to fetch damage assessment for ${claimId}`);
    return null;
  }
}
