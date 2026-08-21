import { ClaimItem } from '@/types/claim';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export async function fetchAllClaims(userEmail?: string): Promise<ClaimItem[]> {
  try {
    const url = userEmail
      ? `${API_BASE_URL}/claims?user_email=${encodeURIComponent(userEmail)}`
      : `${API_BASE_URL}/claims`;
    const res = await fetch(url, {
      cache: 'no-store'
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.warn('Claims fetch note:', error);
    return [];
  }
}

export async function fetchClaimById(id: string): Promise<ClaimItem | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/claims/${id}`, {
      cache: 'no-store'
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (error) {
    console.warn(`Error fetching claim ${id}:`, error);
    return null;
  }
}

export async function submitClaim(formData: FormData): Promise<ClaimItem> {
  const res = await fetch(`${API_BASE_URL}/claims/submit`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Claim submission failed' }));
    throw new Error(err.detail || `Failed to submit claim: ${res.statusText}`);
  }
  return await res.json();
}

export async function postClaimDecision(claimId: string, action: string, note?: string): Promise<ClaimItem | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/claims/${claimId}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, notes: note })
    });
    if (!res.ok) throw new Error('Decision update failed');
    return await res.json();
  } catch (error) {
    console.error('Error posting claim decision:', error);
    return null;
  }
}

export async function fetchClaimOcrJson(claimId: string): Promise<any> {
  try {
    const res = await fetch(`${API_BASE_URL}/claims/${claimId}/ocr-json`, {
      cache: 'no-store'
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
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
      const error = await res.json().catch(() => ({ detail: 'Failed to analyze damage' }));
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
    if (!res.ok) return null;
    return await res.json();
  } catch (error) {
    console.warn(`Failed to fetch damage assessment for ${claimId}`);
    return null;
  }
}

// -----------------------------------------------------------------------------
// Authentication API Endpoints (Email & Password)
// -----------------------------------------------------------------------------

export async function loginUserApi(email: string, password: string): Promise<any> {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Login failed' }));
    throw new Error(err.detail || 'Invalid email or password');
  }
  return await res.json();
}

export async function registerUserApi(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<any> {
  const res = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Registration failed' }));
    throw new Error(err.detail || 'Registration failed');
  }
  return await res.json();
}
