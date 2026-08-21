from typing import List, Dict, Optional
from app.models.claim import ClaimItem
from app.core.ocr_engine import ocr_engine
from app.core.verification import verification_engine
from app.core.vision_engine import vision_engine
from app.core.fraud_engine import fraud_engine

class MockClaimRepository:
    def __init__(self):
        self._claims: Dict[str, ClaimItem] = {}
        self._seed_initial_claims()

    def _seed_initial_claims(self):
        # Claim 1: HIGH RISK (Featured Demo Claim)
        claim1 = ClaimItem(
            id="CLM-2026-9948",
            claim_number="CLM-2026-9948",
            claimant_name="Rajesh Kumar",
            vehicle_no="KA-05-MB-5678",
            policy_no="POL-99482104",
            dl_no="DL-KA05-2019004821",
            incident_date="2026-08-18",
            incident_location="Outer Ring Road, Marathahalli, Bengaluru",
            vehicle_model="Hyundai Creta 1.5 SX (2022)",
            status="REVIEW",
            documents=[
                ocr_engine.process_claim_form("Rajesh Kumar", "KA-05-MB-5678", "POL-99482104", "DL-KA05-2019004821", "2026-08-18"),
                ocr_engine.process_rc_book("KA-05-MB-5678", "Rajesh Kumar"),
                ocr_engine.process_driving_licence("DL-KA05-2019004821", "Rajesh Kumar M.", is_mismatch=True)
            ],
            discrepancies=verification_engine.evaluate_cross_doc_consistency(is_high_risk=True),
            repair_estimate=vision_engine.estimate_repair_cost(is_severe=True),
            fraud_risk=fraud_engine.calculate_risk(is_high_risk=True),
            created_at="2026-08-19 10:14:22"
        )

        # Claim 2: LOW RISK (Genuine Auto-Approved Claim)
        claim2 = ClaimItem(
            id="CLM-2026-9912",
            claim_number="CLM-2026-9912",
            claimant_name="Ananya Sharma",
            vehicle_no="MH-12-PQ-4321",
            policy_no="POL-88310922",
            dl_no="DL-MH12-2020009182",
            incident_date="2026-08-19",
            incident_location="Koregaon Park, Pune",
            vehicle_model="Tata Nexon EV Max (2023)",
            status="APPROVED",
            documents=[
                ocr_engine.process_claim_form("Ananya Sharma", "MH-12-PQ-4321", "POL-88310922", "DL-MH12-2020009182", "2026-08-19"),
                ocr_engine.process_rc_book("MH-12-PQ-4321", "Ananya Sharma"),
                ocr_engine.process_driving_licence("DL-MH12-2020009182", "Ananya Sharma", is_mismatch=False)
            ],
            discrepancies=verification_engine.evaluate_cross_doc_consistency(is_high_risk=False),
            repair_estimate=vision_engine.estimate_repair_cost(is_severe=False),
            fraud_risk=fraud_engine.calculate_risk(is_high_risk=False),
            created_at="2026-08-19 11:30:00"
        )

        # Claim 3: MEDIUM RISK (Pending Review)
        claim3 = ClaimItem(
            id="CLM-2026-9870",
            claim_number="CLM-2026-9870",
            claimant_name="Suresh Menon",
            vehicle_no="DL-03-CC-8901",
            policy_no="POL-77291044",
            dl_no="DL-DL03-2017003411",
            incident_date="2026-08-17",
            incident_location="Cyber City, Gurugram",
            vehicle_model="Honda City 1.5 i-VTEC (2021)",
            status="MORE_INFO",
            documents=[
                ocr_engine.process_claim_form("Suresh Menon", "DL-03-CC-8901", "POL-77291044", "DL-DL03-2017003411", "2026-08-17"),
                ocr_engine.process_rc_book("DL-03-CC-8901", "Suresh Menon"),
                ocr_engine.process_driving_licence("DL-DL03-2017003411", "Suresh Menon", is_mismatch=False)
            ],
            discrepancies=verification_engine.evaluate_cross_doc_consistency(is_high_risk=False),
            repair_estimate=vision_engine.estimate_repair_cost(is_severe=False),
            fraud_risk=fraud_engine.calculate_risk(is_high_risk=False),
            created_at="2026-08-18 16:45:10"
        )

        self._claims[claim1.id] = claim1
        self._claims[claim2.id] = claim2
        self._claims[claim3.id] = claim3

    def get_all(self) -> List[ClaimItem]:
        return list(self._claims.values())

    def get_by_id(self, claim_id: str) -> Optional[ClaimItem]:
        return self._claims.get(claim_id)

    def add_claim(self, claim: ClaimItem) -> ClaimItem:
        self._claims[claim.id] = claim
        return claim

    def update_status(self, claim_id: str, new_status: str) -> Optional[ClaimItem]:
        claim = self._claims.get(claim_id)
        if claim:
            claim.status = new_status
        return claim

claim_db = MockClaimRepository()
