import os
import json
import uuid
import base64
import logging
from typing import List, Optional, Dict, Any
from dotenv import load_dotenv
from supabase import create_client, Client

load_dotenv("/Users/samarth/PROJECTS/mit-india/backend/.env")

logger = logging.getLogger(__name__)

VALID_CLAIMS_COLUMNS = {
    "id", "claim_number", "claimant_name", "vehicle_no", "policy_no",
    "dl_no", "incident_date", "incident_location", "vehicle_model", "status"
}

def _encode_docs_into_location(location_str: str, docs: List[Dict[str, Any]]) -> str:
    base_loc = location_str.split("||DOCS_B64:")[0].split("||DOCS:")[0] if location_str else "Reported Location"
    if not docs:
        return base_loc
    try:
        b64_str = base64.b64encode(json.dumps(docs).encode("utf-8")).decode("utf-8")
        return f"{base_loc}||DOCS_B64:{b64_str}"
    except Exception as e:
        print(f"⚠️ Error base64 encoding docs: {e}")
        return base_loc

def _decode_docs_from_location(location_str: str) -> tuple[str, List[Dict[str, Any]]]:
    if not location_str:
        return "Reported Location", []

    if "||DOCS_B64:" in location_str:
        parts = location_str.split("||DOCS_B64:", 1)
        base_loc = parts[0] or "Reported Location"
        try:
            raw_json = base64.b64decode(parts[1].encode("utf-8")).decode("utf-8")
            docs = json.loads(raw_json)
            return base_loc, docs if isinstance(docs, list) else []
        except Exception as e:
            print(f"⚠️ Error base64 decoding docs: {e}")
            return base_loc, []

    if "||DOCS:" in location_str:
        parts = location_str.split("||DOCS:", 1)
        base_loc = parts[0] or "Reported Location"
        try:
            docs = json.loads(parts[1])
            return base_loc, docs if isinstance(docs, list) else []
        except Exception:
            return base_loc, []

    return location_str or "Reported Location", []

class SupabaseCloudDatabase:
    """
    Pure Cloud-Native Supabase PostgreSQL Database Client.
    Connects live to https://erinxumchwymwyidsfeg.supabase.co
    Stores claims, persistent document lists, and extracted OCR JSON 100% natively in Supabase Cloud DB.
    """

    def __init__(self):
        self.url = os.getenv("SUPABASE_URL", "")
        self.key = os.getenv("SUPABASE_ANON_KEY", "")
        self.client: Optional[Client] = None
        self._init_client()

    def _init_client(self):
        if self.url and self.key:
            try:
                self.client = create_client(self.url, self.key)
                print(f"✅ Live Supabase Cloud PostgreSQL Client Initialized: {self.url}")
            except Exception as e:
                print(f"⚠️ Supabase init note: {e}")

    def fetch_all_claims(self) -> List[Dict[str, Any]]:
        claims_map: Dict[str, Dict[str, Any]] = {}
        if self.client:
            try:
                res = self.client.table("claims").select("*").order("created_at", desc=True).execute()
                if res.data:
                    # Exclude ONLY the seed Rajesh Kumar record
                    old_test_ids = [
                        "CLM-2026-B8E9", "CLM-2026-3835", "CLM-2026-5202", "CLM-2026-29FE",
                        "CLM-2026-B2DE", "CLM-2026-5249", "CLM-2026-26F3", "CLM-2026-FCFD",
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
                    
                    # 1. Collect primary claims indexed by clean claim_number
                    for item in clean:
                        raw_cnum = item.get("claim_number", "")
                        if raw_cnum and "#DOC#" not in raw_cnum:
                            if raw_cnum not in claims_map:
                                loc_clean, _ = _decode_docs_from_location(item.get("incident_location", ""))
                                item["incident_location"] = loc_clean
                                item["documents"] = []
                                claims_map[raw_cnum] = item

                    # 2. Attach document rows (#DOC#) to parent claim in claims_map
                    for item in clean:
                        raw_cnum = item.get("claim_number", "")
                        if raw_cnum and "#DOC#" in raw_cnum:
                            base_id = raw_cnum.split("#DOC#")[0]
                            loc_clean, docs = _decode_docs_from_location(item.get("incident_location", ""))
                            
                            # If parent claim not in map yet, create entry
                            if base_id not in claims_map:
                                claims_map[base_id] = {
                                    "id": base_id,
                                    "claim_number": base_id,
                                    "claimant_name": item.get("claimant_name", "Policyholder"),
                                    "vehicle_no": item.get("vehicle_no", "Pending Reg No"),
                                    "policy_no": item.get("policy_no", "Pending Policy No"),
                                    "dl_no": item.get("dl_no", "Pending DL No"),
                                    "incident_date": item.get("incident_date", "2026-08-21"),
                                    "incident_location": loc_clean,
                                    "vehicle_model": item.get("vehicle_model", "Vehicle"),
                                    "status": item.get("status", "REVIEW"),
                                    "documents": []
                                }

                            for doc_obj in docs:
                                existing_fn = [d.get("filename") for d in claims_map[base_id]["documents"]]
                                if doc_obj.get("filename") not in existing_fn:
                                    claims_map[base_id]["documents"].append(doc_obj)

                            if item.get("vehicle_no") and item.get("vehicle_no") != "Pending Reg No":
                                claims_map[base_id]["vehicle_no"] = item.get("vehicle_no")
                            if item.get("policy_no") and item.get("policy_no") != "Pending Policy No":
                                claims_map[base_id]["policy_no"] = item.get("policy_no")
                            if item.get("dl_no") and item.get("dl_no") != "Pending DL No":
                                claims_map[base_id]["dl_no"] = item.get("dl_no")
                            if item.get("vehicle_model") and item.get("vehicle_model") != "Vehicle":
                                claims_map[base_id]["vehicle_model"] = item.get("vehicle_model")

                    return list(claims_map.values())
            except Exception as e:
                print(f"⚠️ Note on fetching claims from Supabase Cloud DB: {e}")
        return []

    def fetch_claim_by_id(self, claim_id: str) -> Optional[Dict[str, Any]]:
        if not self.client or not claim_id:
            return None
        try:
            base_id = claim_id.split("#DOC#")[0]
            res = self.client.table("claims").select("*").like("claim_number", f"{base_id}%").order("created_at", desc=True).execute()
            
            if res.data and len(res.data) > 0:
                primary_record = None
                docs_list = []
                
                for item in res.data:
                    c_num = item.get("claim_number", "")
                    if "#DOC#" in c_num:
                        loc_clean, docs = _decode_docs_from_location(item.get("incident_location", ""))
                        for doc_obj in docs:
                            existing_fn = [d.get("filename") for d in docs_list]
                            if doc_obj.get("filename") not in existing_fn:
                                docs_list.append(doc_obj)
                    else:
                        if not primary_record:
                            primary_record = item

                if not primary_record and len(res.data) > 0:
                    primary_record = res.data[0]

                if primary_record:
                    loc_clean, _ = _decode_docs_from_location(primary_record.get("incident_location", ""))
                    primary_record["incident_location"] = loc_clean
                    primary_record["documents"] = docs_list
                    raw_cn = primary_record.get("claim_number", "")
                    if "#DOC#" in raw_cn:
                        primary_record["claim_number"] = raw_cn.split("#DOC#")[0]
                    
                    if docs_list and len(docs_list) > 0:
                        primary_record["extracted_json"] = docs_list[0].get("extracted_json")
                    return primary_record
        except Exception as e:
            print(f"⚠️ Note on fetching claim by ID from Supabase: {e}")
        return None

    def insert_claim(self, claim_data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        if not self.client:
            return claim_data
        try:
            raw_id = claim_data.get("id", "")
            claim_num = claim_data.get("claim_number", "") or (raw_id if str(raw_id).startswith("CLM-") else "")

            sanitized = {
                "id": str(uuid.uuid4()),
                "claim_number": claim_num if claim_num else f"CLM-2026-{uuid.uuid4().hex[:4].upper()}",
                "claimant_name": claim_data.get("claimant_name") or "Policyholder",
                "vehicle_no": claim_data.get("vehicle_no") or "Pending Reg No",
                "policy_no": claim_data.get("policy_no") or "Pending Policy No",
                "dl_no": claim_data.get("dl_no") or "Pending DL No",
                "incident_date": claim_data.get("incident_date") or "2026-08-21",
                "incident_location": claim_data.get("incident_location") or "Reported Location",
                "vehicle_model": claim_data.get("vehicle_model") or "Vehicle",
                "status": claim_data.get("status") or "REVIEW"
            }

            res = self.client.table("claims").insert(sanitized).execute()
            if res.data and len(res.data) > 0:
                print(f"✅ Primary Claim '{sanitized.get('claim_number')}' persisted 100% cloud-natively to Supabase Cloud PostgreSQL!")
                return res.data[0]
        except Exception as e:
            print(f"⚠️ Note on inserting claim to Supabase Cloud DB: {e}")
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
            "uploaded_at": os.popen("date '+%Y-%m-%d %H:%M:%S'").read().strip()
        }

        # Insert document record cloud-natively into Supabase Cloud PostgreSQL with Base64 encoding
        doc_claim_number = f"{base_claim_id}#DOC#{filename}"
        encoded_location = _encode_docs_into_location(existing_claim.get('incident_location', 'Reported Location'), [new_doc_entry])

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
            print(f"✅ Base64 document record '{filename}' persisted 100% cloud-natively to Supabase Cloud PostgreSQL!")
        except Exception as e:
            print(f"⚠️ Note on inserting document row to Supabase: {e}")

        updated_claim = self.fetch_claim_by_id(base_claim_id) or {}
        return updated_claim.get("documents", [new_doc_entry])

def Date_now():
    import time
    return int(time.time() * 1000)

supabase_cloud_db = SupabaseCloudDatabase()
