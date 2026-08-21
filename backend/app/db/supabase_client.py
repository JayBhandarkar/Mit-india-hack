import os
import httpx
from typing import Optional, Dict, Any, List
from dotenv import load_dotenv

load_dotenv()

class SupabaseService:
    """
    Supabase Cloud PostgreSQL Database & Auth Service.
    Connects to Supabase Cloud when SUPABASE_URL and SUPABASE_ANON_KEY are present.
    Executes REST operations against Supabase PostgREST tables & Auth endpoints.
    """

    def __init__(self):
        self.supabase_url = os.getenv("SUPABASE_URL", "https://erinxumchwymwyidsfeg.supabase.co")
        self.supabase_key = os.getenv("SUPABASE_ANON_KEY", "")
        self.is_connected = bool(self.supabase_url and self.supabase_key)
        self.headers = {
            "apikey": self.supabase_key,
            "Authorization": f"Bearer {self.supabase_key}",
            "Content-Type": "application/json",
            "Prefer": "return=representation"
        }

    def get_status(self) -> Dict[str, Any]:
        return {
            "database": "Supabase Cloud PostgreSQL",
            "connected": self.is_connected,
            "supabase_url": self.supabase_url or "Not configured"
        }

    def fetch_claims(self) -> List[Dict[str, Any]]:
        """Fetches claims from Supabase PostgreSQL table."""
        if not self.is_connected:
            return []
        try:
            with httpx.Client(timeout=10) as client:
                res = client.get(f"{self.supabase_url}/rest/v1/claims?select=*", headers=self.headers)
                if res.status_code == 200:
                    return res.json()
        except Exception as e:
            print("Supabase fetch_claims warning:", e)
        return []

    def insert_claim(self, claim_data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Inserts a new claim into Supabase PostgreSQL table."""
        if not self.is_connected:
            return None
        try:
            with httpx.Client(timeout=10) as client:
                res = client.post(f"{self.supabase_url}/rest/v1/claims", headers=self.headers, json=claim_data)
                if res.status_code in (200, 201):
                    data = res.json()
                    return data[0] if isinstance(data, list) and len(data) > 0 else claim_data
        except Exception as e:
            print("Supabase insert_claim warning:", e)
        return None

    def register_user_in_supabase_auth(self, email: str, password: str, metadata: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Registers an officer directly in Supabase Auth user repository."""
        if not self.is_connected:
            return None
        try:
            with httpx.Client(timeout=10) as client:
                payload = {
                    "email": email,
                    "password": password,
                    "data": metadata
                }
                res = client.post(f"{self.supabase_url}/auth/v1/signup", headers=self.headers, json=payload)
                if res.status_code in (200, 201):
                    return res.json()
                else:
                    print(f"Supabase Auth signup response ({res.status_code}):", res.text)
        except Exception as e:
            print("Supabase auth signup error:", e)
        return None

    def insert_officer_table(self, officer_data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Inserts an officer row into Supabase PostgreSQL 'officers' table."""
        if not self.is_connected:
            return None
        try:
            with httpx.Client(timeout=10) as client:
                res = client.post(f"{self.supabase_url}/rest/v1/officers", headers=self.headers, json=officer_data)
                if res.status_code in (200, 201):
                    data = res.json()
                    return data[0] if isinstance(data, list) and len(data) > 0 else officer_data
        except Exception as e:
            print("Supabase insert_officer_table warning:", e)
        return None

    def fetch_officer_by_badge_or_email(self, identifier: str) -> Optional[Dict[str, Any]]:
        """Fetches officer from Supabase table by badge_id or email."""
        if not self.is_connected:
            return None
        try:
            with httpx.Client(timeout=10) as client:
                query = identifier.strip().lower()
                res = client.get(
                    f"{self.supabase_url}/rest/v1/officers?or=(email.ilike.{query},badge_id.ilike.{query})&select=*&limit=1",
                    headers=self.headers
                )
                if res.status_code == 200:
                    results = res.json()
                    if results and len(results) > 0:
                        return results[0]
        except Exception as e:
            print("Supabase fetch_officer warning:", e)
        return None

    def fetch_all_officers(self) -> List[Dict[str, Any]]:
        """Fetches all officers from Supabase PostgreSQL table."""
        if not self.is_connected:
            return []
        try:
            with httpx.Client(timeout=10) as client:
                res = client.get(f"{self.supabase_url}/rest/v1/officers?select=*&order=created_at.desc", headers=self.headers)
                if res.status_code == 200:
                    return res.json()
        except Exception as e:
            print("Supabase fetch_all_officers warning:", e)
        return []

supabase_service = SupabaseService()
