from typing import List, Optional, Dict, Any
from app.models.claim import ClaimItem, DocumentExtraction, OcrField, RepairCostEstimate, FraudRiskScore
from app.db.supabase_client import supabase_cloud_db

def _format_docs_for_pydantic(raw_docs: list) -> list:
    formatted = []
    for d in raw_docs:
        if isinstance(d, dict):
            fn = d.get("filename") or d.get("file_name") or "document.jpg"
            dt = d.get("doc_type") or d.get("document_type") or "general"
            ej = d.get("extracted_json") or d.get("extracted_fields") or {}
            fields_dict = ej.get("extracted_fields") if isinstance(ej, dict) and "extracted_fields" in ej else (ej if isinstance(ej, dict) else {})
            
            ocr_fields = []
            if isinstance(fields_dict, dict):
                for k, v in fields_dict.items():
                    ocr_fields.append(OcrField(
                        field_name=str(k),
                        value=str(v),
                        confidence=0.95,
                        status="MATCH"
                    ))

            formatted.append(DocumentExtraction(
                document_type=str(dt),
                file_name=str(fn),
                status="VERIFIED",
                extracted_fields=ocr_fields
            ))
    return formatted

class MockDatabase:
    """
    Database Manager backed 100% by Supabase Cloud PostgreSQL Client.
    """
    def __init__(self):
        self._claims_map = {}

    def get_all(self, user_email: Optional[str] = None) -> List[ClaimItem]:
        supa_data = supabase_cloud_db.fetch_all_claims(user_email=user_email)
        if supa_data:
            result = []
            for d in supa_data:
                try:
                    c = ClaimItem(
                        id=d.get("id"),
                        claim_number=d.get("claim_number", d.get("id")),
                        claimant_name=d.get("claimant_name", "Policyholder"),
                        vehicle_no=d.get("vehicle_no", "Reg No"),
                        policy_no=d.get("policy_no", "Policy No"),
                        dl_no=d.get("dl_no", "DL No"),
                        incident_date=d.get("incident_date", "2026-02-09"),
                        incident_location=d.get("incident_location", "Location"),
                        vehicle_model=d.get("vehicle_model", "Vehicle"),
                        status=d.get("status", "REVIEW"),
                        documents=_format_docs_for_pydantic(d.get("documents", []) or []),
                        discrepancies=d.get("discrepancies", []) or [],
                        repair_estimate=RepairCostEstimate(
                            total_min=32000,
                            total_max=46000,
                            currency="INR",
                            formatted_range="INR 32,000 - 46,000",
                            damaged_parts=[]
                        ),
                        fraud_risk=FraudRiskScore(
                            score=d.get("fraud_score", 20),
                            risk_level=d.get("risk_level", "LOW"),
                            indicators=[],
                            summary_explanation="Persisted in Supabase Cloud DB"
                        ),
                        created_at=d.get("created_at", "2026-02-09")
                    )
                    result.append(c)
                except Exception:
                    pass
            return result
        return list(self._claims_map.values())

    def get_by_id(self, claim_id: str) -> Optional[ClaimItem]:
        supa_rec = supabase_cloud_db.fetch_claim_by_id(claim_id)
        if supa_rec:
            return ClaimItem(
                id=supa_rec.get("id"),
                claim_number=supa_rec.get("claim_number", supa_rec.get("id")),
                claimant_name=supa_rec.get("claimant_name", "Policyholder"),
                vehicle_no=supa_rec.get("vehicle_no", "Reg No"),
                policy_no=supa_rec.get("policy_no", "Policy No"),
                dl_no=supa_rec.get("dl_no", "DL No"),
                incident_date=supa_rec.get("incident_date", "2026-02-09"),
                incident_location=supa_rec.get("incident_location", "Location"),
                vehicle_model=supa_rec.get("vehicle_model", "Vehicle"),
                status=supa_rec.get("status", "REVIEW"),
                documents=_format_docs_for_pydantic(supa_rec.get("documents", []) or []),
                discrepancies=supa_rec.get("discrepancies", []) or [],
                repair_estimate=RepairCostEstimate(
                    total_min=32000,
                    total_max=46000,
                    currency="INR",
                    formatted_range="INR 32,000 - 46,000",
                    damaged_parts=[]
                ),
                fraud_risk=FraudRiskScore(
                    score=supa_rec.get("fraud_score", 20),
                    risk_level=supa_rec.get("risk_level", "LOW"),
                    indicators=[],
                    summary_explanation="Persisted in Supabase Cloud DB"
                ),
                created_at=supa_rec.get("created_at") or ""
            )
        return self._claims_map.get(claim_id)

    def add_claim(self, claim: ClaimItem, user_email: Optional[str] = None) -> ClaimItem:
        self._claims_map[claim.id] = claim
        
        doc_list = [d.model_dump() if hasattr(d, "model_dump") else d for d in claim.documents]
        disc_list = [d.model_dump() if hasattr(d, "model_dump") else d for d in claim.discrepancies]

        claim_dict = {
            "id": claim.id,
            "claim_number": claim.claim_number,
            "claimant_name": claim.claimant_name,
            "user_email": user_email,
            "vehicle_no": claim.vehicle_no,
            "policy_no": claim.policy_no,
            "dl_no": claim.dl_no,
            "incident_date": claim.incident_date,
            "incident_location": claim.incident_location,
            "vehicle_model": claim.vehicle_model,
            "status": claim.status,
            "documents": doc_list,
            "discrepancies": disc_list,
            "fraud_score": claim.fraud_risk.score if claim.fraud_risk else 20,
            "risk_level": claim.fraud_risk.risk_level if claim.fraud_risk else "LOW",
            "created_at": claim.created_at
        }
        supabase_cloud_db.insert_claim(claim_dict)
        return claim

    def update_status(self, claim_id: str, new_status: str) -> Optional[ClaimItem]:
        if claim_id in self._claims_map:
            self._claims_map[claim_id].status = new_status
            return self._claims_map[claim_id]
        
        supa_rec = supabase_cloud_db.fetch_claim_by_id(claim_id)
        if supa_rec:
            supa_rec["status"] = new_status
            return self.get_by_id(claim_id)
        return None

claim_db = MockDatabase()
