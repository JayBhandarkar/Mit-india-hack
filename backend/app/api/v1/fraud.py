from fastapi import APIRouter
from typing import List
from app.models.claim import ClaimItem
from app.db.mock_db import claim_db

router = APIRouter()

@router.get("/queue", response_model=List[ClaimItem])
def get_fraud_investigation_queue():
    """Returns high risk claims requiring Fraud Investigation Team action."""
    all_claims = claim_db.get_all()
    return [c for c in all_claims if c.fraud_risk.risk_level in ["HIGH", "MEDIUM"]]
