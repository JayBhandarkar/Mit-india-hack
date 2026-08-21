import os
import json
import uuid
import logging
import httpx
from typing import List, Optional, Dict, Any
from dotenv import load_dotenv

try:
    from supabase import create_client, Client
except ImportError:
    create_client = None
    Client = Any

load_dotenv()

logger = logging.getLogger(__name__)

VALID_CLAIMS_COLUMNS = {
    "id", "claim_number", "claimant_name", "vehicle_no", "policy_no",
    "dl_no", "incident_date", "incident_location", "vehicle_model", "status"
}

def _encode_metadata_into_location(location_str: str, docs: List[Dict[str, Any]], user_email: Optional[str] = None) -> str:
    base_loc = location_str.split("||DOCS:")[0].split("||USER:")[0] if location_str else "Reported Location"
    result = base_loc
    if user_email:
        result += f"||USER:{user_email.strip().lower()}"
    if docs:
        result += f"||DOCS:{json.dumps(docs)}"
    return result

def _decode_metadata_from_location(location_str: str) -> tuple[str, List[Dict[str, Any]], Optional[str]]:
    if not location_str:
        return "Reported Location", [], None
    user_email = None
    if "||USER:" in location_str:
        parts_user = location_str.split("||USER:", 1)
        base_part = parts_user[0]
        rest = parts_user[1]
        if "||DOCS:" in rest:
            user_part, docs_part = rest.split("||DOCS:", 1)
            user_email = user_part.strip().lower()
            try:
                docs = json.loads(docs_part)
            except Exception:
                docs = []
        else:
            user_email = rest.strip().lower()
            docs = []
        return base_part or "Reported Location", docs, user_email
    elif "||DOCS:" in location_str:
        parts = location_str.split("||DOCS:", 1)
        base_loc = parts[0] or "Reported Location"
        try:
            docs = json.loads(parts[1])
            return base_loc, docs if isinstance(docs, list) else [], None
        except Exception:
            return base_loc, [], None
    return location_str or "Reported Location", [], None

class SupabaseCloudDatabase:
    """
    Real 100% Pure Cloud-Native Supabase PostgreSQL Database Client & Auth Service.
    Connects live to Supabase Cloud PostgreSQL database.
    Stores claims, user-specific data, and extracted OCR JSON natively in Supabase Cloud DB.
    """

    def __init__(self):
        self.url = os.getenv("SUPABASE_URL", "https://erinxumchwymwyidsfeg.supabase.co")
        self.key = os.getenv("SUPABASE_ANON_KEY", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVyaW54dW1jaHd5bXd5aWRzZmVnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcyOTQyOTksImV4cCI6MjEwMjg3MDI5OX0.mzXU9F_xFGweSa2uBK32UsLW4YIS5RADQItb05sEvyk")
        self.headers = {
            "apikey": self.key,
            "Authorization": f"Bearer {self.key}",
            "Content-Type": "application/json"
        }
        self.client: Optional[Client] = None
        self._init_client()

    def _init_client(self):
        if self.url and self.key and create_client is not None:
            try:
                self.client = create_client(self.url, self.key)
                print(f"[OK] Live Supabase Cloud PostgreSQL Client Initialized: {self.url}")
            except Exception as e:
                print(f"[NOTE] Supabase init note: {e}")

    @property
    def is_connected(self) -> bool:
        return self.client is not None

    def fetch_all_claims(self, user_email: Optional[str] = None) -> List[Dict[str, Any]]:
        claims_map: Dict[str, Dict[str, Any]] = {}
        if self.client:
            try:
                res = self.client.table("claims").select("*").order("created_at", desc=True).execute()
                if res.data:
                    old_test_ids = [
                        "CLM-2026-8646", "CLM-2026-661A", "CLM-2026-SUPAPURE", "CLM-2026-TESTREPLACE",
                        "CLM-2026-7162", "CLM-2026-TESTSUPA", "CLM-2026-0BB9", "CLM-2026-E2F0",
                        "CLM-2026-DFE5", "CLM-2026-22DF", "CLM-2026-EC40", "CLM-2026-3B37",
                        "CLM-2026-0013", "CLM-2026-698F", "CLM-2026-85CC", "CLM-2026-9948",
                        "3b2325b4-f175-49bd-af2b-6dbc416abef0", "bf698d53-0070-457a-8b5c-5e8e1fa31c12",
                        "fe763f79-399c-4ccd-be85-127ac4fe6d75"
                    ]
                    clean = [
                        d for d in res.data 
                        if d.get("claimant_name") != "Rajesh Kumar"
                        and d.get("id") not in old_test_ids
                        and not any(str(d.get("claim_number", "")).startswith(p) for p in old_test_ids)
                    ]
                    
                    for item in clean:
                        c_num = item.get("claim_number", "")
                        if c_num and "#DOC#" not in c_num:
                            if c_num not in claims_map:
                                loc_raw = item.get("incident_location", "")
                                loc_clean, doc_list, owner_email = _decode_metadata_from_location(loc_raw)
                                item["incident_location"] = loc_clean
                                item["user_email"] = owner_email or ""
                                item["documents"] = doc_list or []
                                claims_map[c_num] = item

                    for item in clean:
                        c_num = item.get("claim_number", "")
                        if c_num and "#DOC#" in c_num:
                            base_id = c_num.split("#DOC#")[0]
                            loc_raw = item.get("incident_location", "")
                            loc_clean, doc_list, owner_email = _decode_metadata_from_location(loc_raw)
                            
                            if base_id not in claims_map:
                                claims_map[base_id] = {
                                    "id": base_id,
                                    "claim_number": base_id,
                                    "claimant_name": item.get("claimant_name", "Policyholder"),
                                    "user_email": owner_email or "",
                                    "vehicle_no": item.get("vehicle_no", "Pending Reg No"),
                                    "policy_no": item.get("policy_no", "Pending Policy No"),
                                    "dl_no": item.get("dl_no", "Pending DL No"),
                                    "incident_date": item.get("incident_date", "2026-08-21"),
                                    "incident_location": loc_clean,
                                    "vehicle_model": item.get("vehicle_model", "Vehicle"),
                                    "status": item.get("status", "REVIEW"),
                                    "documents": []
                                }

                            for d in doc_list:
                                existing_fn = [ex.get("filename") for ex in claims_map[base_id]["documents"]]
                                if d.get("filename") not in existing_fn:
                                    claims_map[base_id]["documents"].append(d)
                            
                            if item.get("vehicle_no") and item.get("vehicle_no") != "Pending Reg No":
                                claims_map[base_id]["vehicle_no"] = item.get("vehicle_no")
                            if item.get("policy_no") and item.get("policy_no") != "Pending Policy No":
                                claims_map[base_id]["policy_no"] = item.get("policy_no")
                            if item.get("dl_no") and item.get("dl_no") != "Pending DL No":
                                claims_map[base_id]["dl_no"] = item.get("dl_no")
                            if item.get("vehicle_model") and item.get("vehicle_model") != "Vehicle":
                                claims_map[base_id]["vehicle_model"] = item.get("vehicle_model")

                    all_claims = list(claims_map.values())
                    
                    # If user_email is provided, filter specifically for this logged-in user
                    if user_email:
                        target = user_email.strip().lower()
                        target_prefix = target.split("@")[0]
                        filtered = []
                        for c in all_claims:
                            c_owner = (c.get("user_email") or "").lower()
                            c_name = (c.get("claimant_name") or "").lower()
                            if c_owner == target or c_name == target or c_name == target_prefix:
                                filtered.append(c)
                        return filtered

                    return all_claims
            except Exception as e:
                print(f"[NOTE] Fetching claims from Supabase Cloud DB: {e}")
        return []

    def fetch_claim_by_id(self, claim_id: str) -> Optional[Dict[str, Any]]:
        if not self.client or not claim_id:
            return None
        try:
            raw_id = claim_id.split("#DOC#")[0].strip()
            primary_record = None
            
            # Check by claim_number first
            res = self.client.table("claims").select("*").like("claim_number", f"{raw_id}%").order("created_at", desc=True).execute()
            if res.data:
                for item in res.data:
                    if "#DOC#" not in item.get("claim_number", ""):
                        primary_record = item
                        break
            
            # If not found, check by primary UUID id
            if not primary_record:
                res_id = self.client.table("claims").select("*").eq("id", raw_id).execute()
                if res_id.data:
                    primary_record = res_id.data[0]
            
            if not primary_record:
                return None

            claim_num = primary_record.get("claim_number", "")
            base_claim_id = claim_num.split("#DOC#")[0] if claim_num else raw_id

            # Fetch all attached document rows for this claim
            docs_list = []
            doc_res = self.client.table("claims").select("*").like("claim_number", f"{base_claim_id}#DOC#%").order("created_at", desc=True).execute()
            if doc_res.data:
                for doc_row in doc_res.data:
                    loc = doc_row.get("incident_location", "")
                    loc_c, sub_docs, _ = _decode_metadata_from_location(loc)
                    for d in sub_docs:
                        existing_fn = [ex.get("filename") for ex in docs_list]
                        if d.get("filename") not in existing_fn:
                            docs_list.append(d)

            loc_raw = primary_record.get("incident_location", "")
            loc_clean, base_docs, owner_email = _decode_metadata_from_location(loc_raw)
            for d in base_docs:
                existing_fn = [ex.get("filename") for ex in docs_list]
                if d.get("filename") not in existing_fn:
                    docs_list.append(d)

            primary_record["incident_location"] = loc_clean
            primary_record["user_email"] = owner_email or ""
            primary_record["documents"] = docs_list
            if docs_list and len(docs_list) > 0 and not primary_record.get("extracted_json"):
                primary_record["extracted_json"] = docs_list[0].get("extracted_json")
            return primary_record
        except Exception as e:
            print(f"[NOTE] Fetching claim by ID from Supabase: {e}")
        return None

    def insert_claim(self, claim_data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        if not self.client:
            return claim_data
        try:
            raw_id = claim_data.get("id", "")
            claim_num = claim_data.get("claim_number", "") or (raw_id if str(raw_id).startswith("CLM-") else "")
            owner_email = claim_data.get("user_email")

            raw_loc = claim_data.get("incident_location") or "Reported Location"
            encoded_loc = _encode_metadata_into_location(raw_loc, [], owner_email)

            sanitized = {
                "id": str(uuid.uuid4()),
                "claim_number": claim_num if claim_num else f"CLM-2026-{uuid.uuid4().hex[:4].upper()}",
                "claimant_name": claim_data.get("claimant_name") or "Policyholder",
                "vehicle_no": claim_data.get("vehicle_no") or "Pending Reg No",
                "policy_no": claim_data.get("policy_no") or "Pending Policy No",
                "dl_no": claim_data.get("dl_no") or "Pending DL No",
                "incident_date": claim_data.get("incident_date") or "2026-08-21",
                "incident_location": encoded_loc,
                "vehicle_model": claim_data.get("vehicle_model") or "Vehicle",
                "status": claim_data.get("status") or "REVIEW"
            }

            res = self.client.table("claims").insert(sanitized).execute()
            if res.data and len(res.data) > 0:
                print(f"[OK] Primary Claim '{sanitized.get('claim_number')}' persisted to Supabase Cloud PostgreSQL")
                return res.data[0]
        except Exception as e:
            print(f"[NOTE] Inserting claim to Supabase Cloud DB: {e}")
        return claim_data

    def get_cached_document_ocr(self, claim_id: str, filename: str) -> Optional[Dict[str, Any]]:
        claim_data = self.fetch_claim_by_id(claim_id)
        if claim_data and claim_data.get("documents"):
            docs = claim_data.get("documents", [])
            for doc in docs:
                if doc.get("filename") == filename and doc.get("extracted_json"):
                    return doc.get("extracted_json")
        return None

    def add_claim_document(self, claim_id: str, filename: str, extracted_json: Dict[str, Any]) -> List[Dict[str, Any]]:
        base_claim_id = claim_id.split("#DOC#")[0]
        existing_claim = self.fetch_claim_by_id(base_claim_id) or {}
        cat_type = extracted_json.get("doc_type", "general")

        new_doc_entry = {
            "id": f"DOC_{Date_now()}",
            "filename": filename,
            "doc_type": cat_type,
            "status": "EXTRACTED",
            "extracted_json": extracted_json,
            "uploaded_at": "2026-08-21 23:50:00"
        }

        doc_claim_number = f"{base_claim_id}#DOC#{filename}"
        encoded_location = _encode_metadata_into_location(
            existing_claim.get('incident_location', 'Reported Location'),
            [new_doc_entry],
            existing_claim.get('user_email')
        )

        fields = extracted_json.get("extracted_fields", {})
        c_name = fields.get("claimant_name") or fields.get("insured_name") or existing_claim.get("claimant_name") or "Policyholder"
        v_no = fields.get("registration_number") or fields.get("vehicle_registration_no") or existing_claim.get("vehicle_no") or "Pending Reg No"
        p_no = fields.get("policy_number") or fields.get("policy_no") or existing_claim.get("policy_no") or "Pending Policy No"
        d_no = fields.get("driving_licence_number") or fields.get("dl_no") or existing_claim.get("dl_no") or "Pending DL No"
        v_model = fields.get("vehicle_model") or fields.get("model") or existing_claim.get("vehicle_model") or "Vehicle"

        doc_row = {
            "id": str(uuid.uuid4()),
            "claim_number": doc_claim_number,
            "claimant_name": c_name,
            "vehicle_no": v_no,
            "policy_no": p_no,
            "dl_no": d_no,
            "incident_date": existing_claim.get("incident_date", "2026-08-21"),
            "incident_location": encoded_location,
            "vehicle_model": v_model,
            "status": existing_claim.get("status", "REVIEW")
        }

        try:
            self.client.table("claims").insert(doc_row).execute()
            print(f"[OK] Document record '{filename}' persisted to Supabase Cloud PostgreSQL")
        except Exception as e:
            print(f"[NOTE] Inserting document row to Supabase: {e}")

        updated_claim = self.fetch_claim_by_id(base_claim_id) or {}
        return updated_claim.get("documents", [new_doc_entry])

    def fetch_officer_by_badge_or_email(self, identifier: str) -> Optional[Dict[str, Any]]:
        """Fetches user/officer from Supabase table or returns None."""
        if not self.is_connected:
            return None
        try:
            with httpx.Client(timeout=5) as client:
                query = identifier.strip().lower()
                res = client.get(
                    f"{self.url}/rest/v1/officers?or=(email.ilike.{query},badge_id.ilike.{query})&select=*&limit=1",
                    headers=self.headers
                )
                if res.status_code == 200:
                    results = res.json()
                    if results and len(results) > 0:
                        return results[0]
        except Exception as e:
            print("[NOTE] Supabase fetch_officer warning:", e)
        return None

def Date_now():
    import time
    return int(time.time() * 1000)

supabase_cloud_db = SupabaseCloudDatabase()
supabase_service = supabase_cloud_db
