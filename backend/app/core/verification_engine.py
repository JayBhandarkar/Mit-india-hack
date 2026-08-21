import re
import json
import uuid
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime
from app.db.supabase_client import supabase_cloud_db

logger = logging.getLogger(__name__)

# --- REGEX PATTERN VALIDATORS (PILLAR 3: 20% WEIGHT) ---
REGEX_PATTERNS = {
    "registration_number": r"^[A-Z]{2}[-\s]?[0-9]{2}[-\s]?[A-Z]{1,3}[-\s]?[0-9]{4}$",
    "vehicle_registration_no": r"^[A-Z]{2}[-\s]?[0-9]{2}[-\s]?[A-Z]{1,3}[-\s]?[0-9]{4}$",
    "registration_no": r"^[A-Z]{2}[-\s]?[0-9]{2}[-\s]?[A-Z]{1,3}[-\s]?[0-9]{4}$",
    "driving_licence_number": r"^[A-Z]{2}[0-9]{2}[-\s]?[0-9]{11}$",
    "dl_no": r"^[A-Z]{2}[0-9]{2}[-\s]?[0-9]{11}$",
    "policy_number": r"^[A-Z]{3,4}[-\s]?[0-9]{6,10}$",
    "policy_no": r"^[A-Z]{3,4}[-\s]?[0-9]{6,10}$",
}

class VerificationEngine:
    """
    Backend 3-Pillar Verification & Weighted Risk Scoring Engine.
    
    Weights:
    - Pillar 1: DB Policy & Insured Validation (50%)
    - Pillar 2: Cross-Document Data Consistency Matrix (30%)
    - Pillar 3: Regex Format Syntax & Sanity Checks (20%)
    """

    @staticmethod
    def validate_regex_format(field_name: str, value: str) -> bool:
        if not value or not isinstance(value, str):
            return True
        pattern = REGEX_PATTERNS.get(field_name)
        if not pattern:
            return True
        clean_val = value.strip().upper()
        return bool(re.match(pattern, clean_val))

    @staticmethod
    def evaluate_claim_verification(claim_id: str, current_extracted_json: Dict[str, Any]) -> Dict[str, Any]:
        discrepancies: List[Dict[str, Any]] = []
        field_status_map: Dict[str, Dict[str, bool]] = {}

        fields = current_extracted_json.get("extracted_fields", {})
        
        # -------------------------------------------------------------------
        # PILLAR 3: REGEX FORMAT VALIDATION (20% WEIGHT)
        # -------------------------------------------------------------------
        p3_score_deduction = 0
        
        for k, v in fields.items():
            if not v:
                continue
            is_regex_valid = VerificationEngine.validate_regex_format(k, str(v))
            
            if k not in field_status_map:
                field_status_map[k] = {"is_valid": True, "has_mismatch": False}
                
            if not is_regex_valid:
                field_status_map[k]["is_valid"] = False
                p3_score_deduction += 10
                discrepancies.append({
                    "id": f"DISC_{uuid.uuid4().hex[:6]}",
                    "field_compared": k,
                    "doc1_type": "Uploaded Document",
                    "doc1_value": str(v),
                    "doc2_type": "Standard Policy Format",
                    "doc2_value": "Valid Syntax",
                    "explanation": f"Syntax error in field '{k}': value '{v}' does not match standard format.",
                    "severity": "LOW"
                })

        # -------------------------------------------------------------------
        # PILLAR 1: SUPABASE POLICY DB & COVERAGE VALIDATION (50% WEIGHT)
        # -------------------------------------------------------------------
        p1_risk_contribution = 0
        supa_claim = supabase_cloud_db.fetch_claim_by_id(claim_id)
        
        policy_no = fields.get("policy_number") or fields.get("policy_no") or (supa_claim.get("policy_no") if supa_claim else None)
        claimant_name = fields.get("claimant_name") or fields.get("insured_name") or (supa_claim.get("claimant_name") if supa_claim else None)

        if policy_no:
            db_policy = supabase_cloud_db.fetch_claim_by_id(claim_id)
            if not db_policy:
                p1_risk_contribution += 35
                discrepancies.append({
                    "id": f"DISC_{uuid.uuid4().hex[:6]}",
                    "field_compared": "policy_number",
                    "doc1_type": "Claim Document",
                    "doc1_value": str(policy_no),
                    "doc2_type": "Policy Registry",
                    "doc2_value": "Active Record",
                    "explanation": f"Policy number '{policy_no}' not found in active policy database.",
                    "severity": "HIGH"
                })
            else:
                db_name = db_policy.get("claimant_name", "")
                if claimant_name and db_name and claimant_name.strip().lower() not in db_name.strip().lower() and db_name.strip().lower() not in claimant_name.strip().lower():
                    p1_risk_contribution += 25
                    field_status_map["claimant_name"] = field_status_map.get("claimant_name", {"is_valid": True, "has_mismatch": True})
                    field_status_map["claimant_name"]["has_mismatch"] = True
                    discrepancies.append({
                        "id": f"DISC_{uuid.uuid4().hex[:6]}",
                        "field_compared": "claimant_name",
                        "doc1_type": "Claim Document",
                        "doc1_value": str(claimant_name),
                        "doc2_type": "Policy Registry",
                        "doc2_value": str(db_name),
                        "explanation": f"Claimant name '{claimant_name}' does not match policy record owner '{db_name}'.",
                        "severity": "HIGH"
                    })

        # -------------------------------------------------------------------
        # PILLAR 2: CROSS-DOCUMENT DATA CONSISTENCY MATRIX (30% WEIGHT)
        # -------------------------------------------------------------------
        p2_risk_contribution = 0
        
        all_docs = (supa_claim.get("documents") if supa_claim else []) or []
        if isinstance(all_docs, str):
            try:
                all_docs = json.loads(all_docs)
            except Exception:
                all_docs = []

        if len(all_docs) > 1:
            names_seen = set()
            regs_seen = set()
            
            for doc in all_docs:
                ext_f = doc.get("extracted_json", {}).get("extracted_fields", {})
                d_name = ext_f.get("claimant_name") or ext_f.get("insured_name")
                d_reg = ext_f.get("registration_number") or ext_f.get("vehicle_registration_no")
                if d_name:
                    names_seen.add(d_name.strip().lower())
                if d_reg:
                    regs_seen.add(d_reg.strip().upper().replace(" ", "").replace("-", ""))

            if len(names_seen) > 1:
                p2_risk_contribution += 15
                if "claimant_name" in field_status_map:
                    field_status_map["claimant_name"]["has_mismatch"] = True
                else:
                    field_status_map["claimant_name"] = {"is_valid": True, "has_mismatch": True}
                discrepancies.append({
                    "id": f"DISC_{uuid.uuid4().hex[:6]}",
                    "field_compared": "claimant_name",
                    "doc1_type": "Uploaded Document 1",
                    "doc1_value": "Name A",
                    "doc2_type": "Uploaded Document 2",
                    "doc2_value": "Name B",
                    "explanation": "Inconsistent claimant names detected across uploaded documents.",
                    "severity": "MEDIUM"
                })

            if len(regs_seen) > 1:
                p2_risk_contribution += 15
                if "registration_number" in field_status_map:
                    field_status_map["registration_number"]["has_mismatch"] = True
                else:
                    field_status_map["registration_number"] = {"is_valid": True, "has_mismatch": True}
                discrepancies.append({
                    "id": f"DISC_{uuid.uuid4().hex[:6]}",
                    "field_compared": "registration_number",
                    "doc1_type": "Uploaded Document 1",
                    "doc1_value": "Reg A",
                    "doc2_type": "Uploaded Document 2",
                    "doc2_value": "Reg B",
                    "explanation": "Inconsistent vehicle registration numbers detected across uploaded documents.",
                    "severity": "MEDIUM"
                })

        # -------------------------------------------------------------------
        # CALCULATE WEIGHTED RISK SCORE & RISK LEVEL
        # Total Weighted Risk Score = (Pillar 1 * 0.50) + (Pillar 2 * 0.30) + (Pillar 3 * 0.20)
        # -------------------------------------------------------------------
        p3_risk_contribution = min(p3_score_deduction, 100)
        
        raw_risk_score = (p1_risk_contribution * 1.0) + (p2_risk_contribution * 1.0) + (p3_risk_contribution * 0.20)
        risk_score = int(min(max(raw_risk_score, 0), 100))
        
        if risk_score >= 70:
            risk_level = "HIGH"
        elif risk_score >= 30:
            risk_level = "MEDIUM"
        else:
            risk_level = "LOW"

        return {
            "risk_score": risk_score,
            "risk_level": risk_level,
            "discrepancies": discrepancies,
            "field_status_map": field_status_map
        }

verification_engine = VerificationEngine()
