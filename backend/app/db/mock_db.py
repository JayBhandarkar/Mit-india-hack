from typing import List, Optional, Dict, Any
from app.models.claim import ClaimItem, RepairCostEstimate, DamagedPart, FraudRiskScore
from app.db.supabase_client import supabase_cloud_db

class ClaimDatabase:
    def __init__(self):
        self._claims_map: Dict[str, ClaimItem] = {}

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
                        documents=d.get("documents", []) or [],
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
                documents=supa_rec.get("documents", []) or [],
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
                created_at=supa_rec.get("created_at", "2026-02-09")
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
        claim = self.get_by_id(claim_id)
        if claim:
            claim.status = new_status
            self._claims_map[claim_id] = claim
            
            supa_rec = supabase_cloud_db.fetch_claim_by_id(claim_id) or {}
            supa_rec["status"] = new_status
            supabase_cloud_db.insert_claim(supa_rec)
            return claim
        return None

claim_db = ClaimDatabase()
