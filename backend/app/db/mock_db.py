import time
from typing import List, Optional, Dict, Any
from app.models.claim import ClaimItem, DocumentExtraction, OcrField, RepairCostEstimate, DamagedPart, BoundingBox, FraudRiskScore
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

def _format_repair_estimate_for_pydantic(raw_est: Any) -> Optional[RepairCostEstimate]:
    if not raw_est or not isinstance(raw_est, dict):
        return None
    try:
        damaged_parts = []
        total_min = float(raw_est.get("total_min", 0.0))
        total_max = float(raw_est.get("total_max", 0.0))
        
        parts_list = raw_est.get("damaged_parts") or raw_est.get("DamagedParts") or []
        for part in parts_list:
            cost_min = float(part.get("cost_min", 0.0))
            cost_max = float(part.get("cost_max", 0.0))
            if cost_min == 0 and cost_max == 0 and part.get("RepairCost"):
                try:
                    parts_costs = str(part.get("RepairCost")).replace('INR', '').replace('₹', '').replace(',', '').split(' - ')
                    if len(parts_costs) == 2:
                        cost_min = float(parts_costs[0].strip())
                        cost_max = float(parts_costs[1].strip())
                except Exception:
                    pass
            
            if total_min == 0 and total_max == 0:
                total_min += cost_min
                total_max += cost_max
                
            sev_raw = str(part.get("severity") or part.get("DamageType") or "MINOR").upper()
            if sev_raw not in ("MINOR", "MODERATE", "SEVERE"):
                sev_raw = "MINOR"
                
            bbox_data = part.get("bounding_box") or part.get("BoundingBox")
            bbox = BoundingBox(**bbox_data) if isinstance(bbox_data, dict) else None
            
            damaged_parts.append(DamagedPart(
                part_name=part.get("part_name") or part.get("PartName") or "Vehicle Part",
                severity=sev_raw,
                cost_min=cost_min,
                cost_max=cost_max,
                confidence=float(part.get("confidence") or part.get("Confidence") or 0.85),
                bounding_box=bbox
            ))
            
        img_url = raw_est.get("image_url") or raw_est.get("ImageUrl")
        img_name = raw_est.get("image_name") or raw_est.get("ImageName")
        formatted_range = raw_est.get("formatted_range") or raw_est.get("EstimatedRepairCost") or f"INR {int(total_min):,} - {int(total_max):,}"
        
        return RepairCostEstimate(
            total_min=total_min,
            total_max=total_max,
            currency="INR",
            formatted_range=formatted_range,
            damaged_parts=damaged_parts,
            image_url=img_url,
            image_name=img_name
        )
    except Exception as e:
        print("[NOTE] Repair estimate format note:", e)
        return None

class MockDatabase:
    """
    High-Performance Database Manager backed 100% by Supabase Cloud PostgreSQL Client.
    Features smart micro-caching (3s TTL) for instant millisecond responses.
    """
    def __init__(self):
        self._claims_map: Dict[str, ClaimItem] = {}
        self._cached_all: List[ClaimItem] = []
        self._last_fetch_time: float = 0
        self.CACHE_TTL = 3.0

    def invalidate_cache(self):
        self._last_fetch_time = 0

    def _matches_user(self, claim: ClaimItem, user_email: str) -> bool:
        target = user_email.strip().lower()
        target_prefix = target.split("@")[0]
        c_owner = (claim.user_email or "").strip().lower()
        c_name = (claim.claimant_name or "").strip().lower()
        return c_owner == target or c_name == target or c_name == target_prefix

    def get_all(self, user_email: Optional[str] = None) -> List[ClaimItem]:
        now = time.time()
        # Serve from fast memory cache if within TTL
        if now - self._last_fetch_time < self.CACHE_TTL and self._cached_all:
            if user_email:
                return [c for c in self._cached_all if self._matches_user(c, user_email)]
            return self._cached_all

        # Fetch fresh data from Supabase Cloud DB
        supa_data = supabase_cloud_db.fetch_all_claims(user_email=None)
        if supa_data:
            fresh_list = []
            for d in supa_data:
                try:
                    canonical_id = d.get("claim_number") or d.get("id")
                    parsed_est = _format_repair_estimate_for_pydantic(d.get("repair_estimate"))
                    c = ClaimItem(
                        id=canonical_id,
                        claim_number=canonical_id,
                        claimant_name=d.get("claimant_name", "Policyholder"),
                        user_email=d.get("user_email") or "",
                        vehicle_no=d.get("vehicle_no", "Reg No"),
                        policy_no=d.get("policy_no", "Policy No"),
                        dl_no=d.get("dl_no", "DL No"),
                        incident_date=d.get("incident_date", "2026-02-09"),
                        incident_location=d.get("incident_location", "Location"),
                        vehicle_model=d.get("vehicle_model", "Vehicle"),
                        status=d.get("status", "REVIEW"),
                        documents=_format_docs_for_pydantic(d.get("documents", []) or []),
                        discrepancies=d.get("discrepancies", []) or [],
                        repair_estimate=parsed_est,
                        fraud_risk=FraudRiskScore(
                            score=d.get("fraud_score", 20),
                            risk_level=d.get("risk_level", "LOW"),
                            indicators=[],
                            summary_explanation="Persisted in Supabase Cloud DB"
                        ),
                        created_at=d.get("created_at", "2026-02-09")
                    )
                    fresh_list.append(c)
                    self._claims_map[canonical_id] = c
                except Exception as e:
                    print("[NOTE] MockDB claim parse note:", e)
            self._cached_all = fresh_list
            self._last_fetch_time = now

            if user_email:
                return [c for c in self._cached_all if self._matches_user(c, user_email)]
            return self._cached_all

        return list(self._claims_map.values())

    def get_by_id(self, claim_id: str) -> Optional[ClaimItem]:
        if claim_id in self._claims_map:
            cached = self._claims_map[claim_id]
            if cached.repair_estimate:
                return cached
        
        supa_rec = supabase_cloud_db.fetch_claim_by_id(claim_id)
        if supa_rec:
            canonical_id = supa_rec.get("claim_number") or supa_rec.get("id")
            parsed_est = _format_repair_estimate_for_pydantic(supa_rec.get("repair_estimate"))
            claim = ClaimItem(
                id=canonical_id,
                claim_number=canonical_id,
                claimant_name=supa_rec.get("claimant_name", "Policyholder"),
                user_email=supa_rec.get("user_email") or "",
                vehicle_no=supa_rec.get("vehicle_no", "Reg No"),
                policy_no=supa_rec.get("policy_no", "Policy No"),
                dl_no=supa_rec.get("dl_no", "DL No"),
                incident_date=supa_rec.get("incident_date", "2026-02-09"),
                incident_location=supa_rec.get("incident_location", "Location"),
                vehicle_model=supa_rec.get("vehicle_model", "Vehicle"),
                status=supa_rec.get("status", "REVIEW"),
                documents=_format_docs_for_pydantic(supa_rec.get("documents", []) or []),
                discrepancies=supa_rec.get("discrepancies", []) or [],
                repair_estimate=parsed_est,
                fraud_risk=FraudRiskScore(
                    score=supa_rec.get("fraud_score", 20),
                    risk_level=supa_rec.get("risk_level", "LOW"),
                    indicators=[],
                    summary_explanation="Persisted in Supabase Cloud DB"
                ),
                created_at=supa_rec.get("created_at") or ""
            )
            self._claims_map[canonical_id] = claim
            if claim_id != canonical_id:
                self._claims_map[claim_id] = claim
            return claim
        
        return None

    def add_claim(self, claim: ClaimItem, user_email: Optional[str] = None) -> ClaimItem:
        self.invalidate_cache()
        owner = user_email or claim.user_email or ""
        claim.user_email = owner
        self._claims_map[claim.id] = claim
        self._claims_map[claim.claim_number] = claim
        
        doc_list = [d.model_dump() if hasattr(d, "model_dump") else d for d in claim.documents]
        disc_list = [d.model_dump() if hasattr(d, "model_dump") else d for d in claim.discrepancies]
        est_dict = claim.repair_estimate.model_dump() if claim.repair_estimate and hasattr(claim.repair_estimate, "model_dump") else (claim.repair_estimate if isinstance(claim.repair_estimate, dict) else None)

        claim_dict = {
            "id": claim.id,
            "claim_number": claim.claim_number,
            "claimant_name": claim.claimant_name,
            "user_email": owner,
            "vehicle_no": claim.vehicle_no,
            "policy_no": claim.policy_no,
            "dl_no": claim.dl_no,
            "incident_date": claim.incident_date,
            "incident_location": claim.incident_location,
            "vehicle_model": claim.vehicle_model,
            "status": claim.status,
            "documents": doc_list,
            "discrepancies": disc_list,
            "repair_estimate": est_dict,
            "fraud_score": claim.fraud_risk.score if claim.fraud_risk else 20,
            "risk_level": claim.fraud_risk.risk_level if claim.fraud_risk else "LOW",
            "created_at": claim.created_at
        }
        supabase_cloud_db.insert_claim(claim_dict)
        return claim

    def update_status(self, claim_id: str, new_status: str) -> Optional[ClaimItem]:
        self.invalidate_cache()
        canonical_id = claim_id.split("#DOC#")[0].split("#EST#")[0].strip()

        claim = self.get_by_id(canonical_id)
        if claim:
            claim.status = new_status
            self._claims_map[canonical_id] = claim
            self._claims_map[claim_id] = claim
            if claim.claim_number:
                self._claims_map[claim.claim_number] = claim

        supabase_cloud_db.update_claim_status(canonical_id, new_status)
        return claim or (self._claims_map.get(canonical_id) or self._claims_map.get(claim_id))

    def update_repair_estimate(self, claim_id: str, repair_estimate: Dict[str, Any]) -> Optional[ClaimItem]:
        """Update repair estimate for a claim and persist 100% natively in Supabase"""
        self.invalidate_cache()
        claim = self.get_by_id(claim_id)
        if claim:
            parsed_est = _format_repair_estimate_for_pydantic(repair_estimate)
            claim.repair_estimate = parsed_est
            self._claims_map[claim_id] = claim
            self._claims_map[claim.claim_number] = claim

            supa_rec = supabase_cloud_db.fetch_claim_by_id(claim_id) or {}
            supa_rec["id"] = claim.id
            supa_rec["claim_number"] = claim.claim_number
            supa_rec["claimant_name"] = claim.claimant_name
            supa_rec["user_email"] = claim.user_email or supa_rec.get("user_email")
            supa_rec["vehicle_no"] = claim.vehicle_no
            supa_rec["policy_no"] = claim.policy_no
            supa_rec["dl_no"] = claim.dl_no
            supa_rec["incident_date"] = claim.incident_date
            supa_rec["incident_location"] = claim.incident_location
            supa_rec["vehicle_model"] = claim.vehicle_model
            supa_rec["status"] = claim.status
            supabase_cloud_db.add_repair_estimate(claim_id, repair_estimate)

            return claim
        return None

    def get_claim_by_id(self, claim_id: str) -> Optional[ClaimItem]:
        """Alias for get_by_id for compatibility"""
        return self.get_by_id(claim_id)

    def update_damage_analysis(self, claim_id: str, damage_analysis: Dict[str, Any]) -> Optional[ClaimItem]:
        """Persist the structured DamageAnalysisResult from the Vision stage."""
        from app.models.claim import DamageAnalysisResult, DamageItem
        claim = self.get_by_id(claim_id)
        if not claim:
            return None

        try:
            items = [
                DamageItem(
                    damage_type=d.get("damage_type", "unknown"),
                    vehicle_part=d.get("vehicle_part", "unknown"),
                    severity=d.get("severity", "unknown"),
                    affected_area_percent=d.get("affected_area_percent"),
                    visible_condition=d.get("visible_condition", ""),
                )
                for d in damage_analysis.get("damages", [])
            ]
            claim.damage_analysis = DamageAnalysisResult(damages=items)
            self._claims_map[claim_id] = claim

            # Persist to Supabase alongside the existing repair_estimate field
            supa_rec = supabase_cloud_db.fetch_claim_by_id(claim_id) or {}
            supa_rec["damage_analysis"] = damage_analysis
            supabase_cloud_db.insert_claim(supa_rec)
        except Exception as e:
            import logging
            logging.getLogger(__name__).warning(f"update_damage_analysis error: {e}")

        return claim


ClaimDatabase = MockDatabase
claim_db = MockDatabase()
