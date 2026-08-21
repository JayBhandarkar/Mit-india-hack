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

def _encode_metadata_into_location(
    location_str: str, 
    docs: List[Dict[str, Any]], 
    user_email: Optional[str] = None,
    repair_estimate: Optional[Dict[str, Any]] = None
) -> str:
    base_loc = location_str.split("||DOCS:")[0].split("||USER:")[0].split("||ESTIMATE:")[0] if location_str else "Reported Location"
    result = base_loc
    if user_email:
        result += f"||USER:{user_email.strip().lower()}"
    if repair_estimate:
        result += f"||ESTIMATE:{json.dumps(repair_estimate)}"
    if docs:
        result += f"||DOCS:{json.dumps(docs)}"
    return result

def _decode_metadata_from_location(location_str: str) -> tuple[str, List[Dict[str, Any]], Optional[str], Optional[Dict[str, Any]]]:
    if not location_str:
        return "Reported Location", [], None, None
    user_email = None
    repair_estimate = None
    docs = []
    
    current = location_str
    
    # Extract DOCS if present
    if "||DOCS:" in current:
        parts = current.split("||DOCS:", 1)
        current = parts[0]
        try:
            docs = json.loads(parts[1])
            if not isinstance(docs, list):
                docs = []
        except Exception:
            docs = []
            
    # Extract ESTIMATE if present
    if "||ESTIMATE:" in current:
        parts = current.split("||ESTIMATE:", 1)
        current = parts[0]
        try:
            repair_estimate = json.loads(parts[1])
        except Exception:
            repair_estimate = None
            
    # Extract USER if present
    if "||USER:" in current:
        parts = current.split("||USER:", 1)
        current = parts[0]
        user_email = parts[1].strip().lower() if parts[1] else None

    base_loc = current or "Reported Location"
    return base_loc, docs, user_email, repair_estimate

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
                        "CLM-2026-04A9#EST#001", "e36bb2c2-d1e5-4402-8e05-d0de5f4142d2",
                        "3b2325b4-f175-49bd-af2b-6dbc416abef0", "bf698d53-0070-457a-8b5c-5e8e1fa31c12",
                        "fe763f79-399c-4ccd-be85-127ac4fe6d75"
                    ]
                    clean = [
                        d for d in res.data 
                        if d.get("claimant_name") != "Rajesh Kumar"
                        and d.get("id") not in old_test_ids
                        and not any(str(d.get("claim_number", "")).startswith(p) for p in old_test_ids)
                    ]
                    
                    # 1. Primary claim entries
                    for item in clean:
                        c_num = item.get("claim_number", "")
                        if c_num and "#DOC#" not in c_num and "#EST#" not in c_num:
                            loc_raw = item.get("incident_location", "")
                            loc_clean, doc_list, owner_email, repair_est = _decode_metadata_from_location(loc_raw)
                            if c_num not in claims_map:
                                item["incident_location"] = loc_clean
                                item["user_email"] = owner_email or ""
                                item["documents"] = doc_list or []
                                if repair_est:
                                    item["repair_estimate"] = repair_est
                                claims_map[c_num] = item
                            else:
                                if repair_est and not claims_map[c_num].get("repair_estimate"):
                                    claims_map[c_num]["repair_estimate"] = repair_est
                                if owner_email and not claims_map[c_num].get("user_email"):
                                    claims_map[c_num]["user_email"] = owner_email

                    # 2. Document and Estimation sub-records
                    for item in clean:
                        c_num = item.get("claim_number", "")
                        if c_num and ("#DOC#" in c_num or "#EST#" in c_num):
                            base_id = c_num.split("#DOC#")[0].split("#EST#")[0]
                            loc_raw = item.get("incident_location", "")
                            loc_clean, doc_list, owner_email, repair_est = _decode_metadata_from_location(loc_raw)
                            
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
                                    "documents": [],
                                    "repair_estimate": repair_est
                                }

                            for d in doc_list:
                                existing_fn = [ex.get("filename") for ex in claims_map[base_id]["documents"]]
                                if d.get("filename") not in existing_fn:
                                    claims_map[base_id]["documents"].append(d)
                            
                            if repair_est:
                                claims_map[base_id]["repair_estimate"] = repair_est
                            if owner_email and not claims_map[base_id].get("user_email"):
                                claims_map[base_id]["user_email"] = owner_email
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
            raw_id = claim_id.split("#DOC#")[0].split("#EST#")[0].strip()
            primary_record = None
            repair_estimate = None
            owner_email = None
            
            # Check by claim_number first
            res = self.client.table("claims").select("*").like("claim_number", f"{raw_id}%").order("created_at", desc=True).execute()
            if res.data:
                for item in res.data:
                    loc = item.get("incident_location", "")
                    _, _, r_owner, r_est = _decode_metadata_from_location(loc)
                    if r_est and not repair_estimate:
                        repair_estimate = r_est
                    if r_owner and not owner_email:
                        owner_email = r_owner
                    if "#DOC#" not in item.get("claim_number", "") and "#EST#" not in item.get("claim_number", "") and not primary_record:
                        primary_record = item
                if not primary_record and len(res.data) > 0:
                    primary_record = res.data[0]
            
            # If not found, check by primary UUID id
            if not primary_record:
                res_id = self.client.table("claims").select("*").eq("id", raw_id).execute()
                if res_id.data:
                    primary_record = res_id.data[0]
                    loc = primary_record.get("incident_location", "")
                    _, _, r_owner, r_est = _decode_metadata_from_location(loc)
                    if r_est and not repair_estimate:
                        repair_estimate = r_est
                    if r_owner and not owner_email:
                        owner_email = r_owner
            
            if not primary_record:
                return None

            claim_num = primary_record.get("claim_number", "")
            base_claim_id = claim_num.split("#DOC#")[0].split("#EST#")[0] if claim_num else raw_id

            # Fetch all attached document and estimation rows for this claim
            docs_list = []
            doc_res = self.client.table("claims").select("*").like("claim_number", f"{base_claim_id}%").order("created_at", desc=True).execute()
            if doc_res.data:
                for doc_row in doc_res.data:
                    loc = doc_row.get("incident_location", "")
                    loc_c, sub_docs, sub_owner, sub_est = _decode_metadata_from_location(loc)
                    if sub_est and not repair_estimate:
                        repair_estimate = sub_est
                    if sub_owner and not owner_email:
                        owner_email = sub_owner
                    for d in sub_docs:
                        existing_fn = [ex.get("filename") for ex in docs_list]
                        if d.get("filename") not in existing_fn:
                            docs_list.append(d)

            primary_record["id"] = base_claim_id
            primary_record["claim_number"] = base_claim_id
            primary_record["incident_location"] = primary_record.get("incident_location", "").split("||")[0]
            primary_record["user_email"] = owner_email or ""
            primary_record["documents"] = docs_list
            if repair_estimate:
                primary_record["repair_estimate"] = repair_estimate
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
            repair_est = claim_data.get("repair_estimate")

            raw_loc = claim_data.get("incident_location") or "Reported Location"
            encoded_loc = _encode_metadata_into_location(raw_loc, [], owner_email, repair_estimate=repair_est)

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
            if res.data:
                inserted = res.data[0]
                inserted["incident_location"] = raw_loc
                inserted["user_email"] = owner_email or ""
                inserted["repair_estimate"] = repair_est
                return inserted
            return sanitized
        except Exception as e:
            print(f"[NOTE] Supabase insert_claim note: {e}")
            return claim_data

    def add_repair_estimate(self, claim_id: str, repair_estimate: Dict[str, Any]) -> None:
        """Persist repair estimate permanently in Supabase Cloud DB"""
        if not self.client or not claim_id:
            return
        try:
            base_claim_id = claim_id.split("#DOC#")[0].split("#EST#")[0].strip()
            existing_claim = self.fetch_claim_by_id(base_claim_id) or {}
            
            docs = existing_claim.get("documents", []) or []
            owner_email = existing_claim.get("user_email")
            raw_loc = existing_claim.get("incident_location") or "Reported Location"
            encoded_location = _encode_metadata_into_location(raw_loc, docs, owner_email, repair_estimate=repair_estimate)

            est_record = {
                "id": str(uuid.uuid4()),
                "claim_number": f"{base_claim_id}#EST#{uuid.uuid4().hex[:4]}",
                "claimant_name": existing_claim.get("claimant_name", "Policyholder"),
                "vehicle_no": existing_claim.get("vehicle_no", "Pending Reg No"),
                "policy_no": existing_claim.get("policy_no", "Pending Policy No"),
                "dl_no": existing_claim.get("dl_no", "Pending DL No"),
                "incident_date": existing_claim.get("incident_date", "2026-08-21"),
                "incident_location": encoded_location,
                "vehicle_model": existing_claim.get("vehicle_model", "Vehicle"),
                "status": existing_claim.get("status", "REVIEW")
            }
            self.client.table("claims").insert(est_record).execute()
        except Exception as e:
            print(f"[NOTE] Adding repair estimate to Supabase DB: {e}")

    def add_claim_document(self, claim_id: str, filename: str, extracted_json: Dict[str, Any]) -> List[Dict[str, Any]]:
        if not self.client or not claim_id:
            return []
        try:
            base_claim_id = claim_id.split("#DOC#")[0].split("#EST#")[0].strip()
            existing_claim = self.fetch_claim_by_id(base_claim_id) or {}
            
            docs = existing_claim.get("documents", []) or []
            existing_fn = [d.get("filename") for d in docs]
            owner_email = existing_claim.get("user_email")
            repair_est = existing_claim.get("repair_estimate")

            doc_entry = {
                "id": f"DOC_{uuid.uuid4().hex[:6]}",
                "filename": filename,
                "file_name": filename,
                "uploaded_at": "2026-08-21",
                "extracted_json": extracted_json,
                "extracted_fields": extracted_json.get("extracted_fields", {}),
                "doc_type": extracted_json.get("doc_type", "general")
            }

            if filename not in existing_fn:
                docs.append(doc_entry)

            raw_loc = existing_claim.get("incident_location") or "Reported Location"
            encoded_location = _encode_metadata_into_location(raw_loc, docs, owner_email, repair_estimate=repair_est)

            doc_record = {
                "id": str(uuid.uuid4()),
                "claim_number": f"{base_claim_id}#DOC#{uuid.uuid4().hex[:4]}",
                "claimant_name": existing_claim.get("claimant_name", "Policyholder"),
                "vehicle_no": existing_claim.get("vehicle_no", "Pending Reg No"),
                "policy_no": existing_claim.get("policy_no", "Pending Policy No"),
                "dl_no": existing_claim.get("dl_no", "Pending DL No"),
                "incident_date": existing_claim.get("incident_date", "2026-08-21"),
                "incident_location": encoded_location,
                "vehicle_model": existing_claim.get("vehicle_model", "Vehicle"),
                "status": existing_claim.get("status", "REVIEW")
            }
            self.client.table("claims").insert(doc_record).execute()
            return docs
        except Exception as e:
            print(f"[NOTE] Adding claim document to Supabase DB: {e}")
            return []

    def get_cached_document_ocr(self, claim_id: str, filename: str) -> Optional[Dict[str, Any]]:
        claim = self.fetch_claim_by_id(claim_id)
        if claim and claim.get("documents"):
            for d in claim["documents"]:
                if d.get("filename") == filename or d.get("file_name") == filename:
                    if d.get("extracted_json"):
                        cached = d["extracted_json"]
                        cached["cached"] = True
                        return cached
        return None

    def fetch_officer_by_badge_or_email(self, identifier: str) -> Optional[Dict[str, Any]]:
        return None

supabase_cloud_db = SupabaseCloudDatabase()
supabase_service = supabase_cloud_db
