from fastapi import APIRouter, HTTPException
from datetime import datetime
from app.models.claim import ChatRequest, ChatResponse
from app.db.mock_db import claim_db

router = APIRouter()

@router.post("/chat", response_model=ChatResponse)
def chat_with_ai_agent(payload: ChatRequest):
    """Conversational Explainable AI Agent answering Claims Officer queries about a claim."""
    claim = claim_db.get_by_id(payload.claim_id)
    if not claim:
        claim = claim_db.get_by_id("CLM-2026-9948")
        
    msg_lower = payload.message.lower()
    
    if "why" in msg_lower or "flag" in msg_lower or "risk" in msg_lower or "fraud" in msg_lower:
        reply = (
            f"Claim {claim.claim_number} is flagged with a **{claim.fraud_risk.risk_level} Fraud Risk Score ({claim.fraud_risk.score}/100)**. "
            f"Key evidence: {claim.fraud_risk.summary_explanation} "
            f"Specifically, we detected a vehicle registration mismatch across submitted RC & DL documents, and found a duplicate RC record in past claims."
        )
    elif "cost" in msg_lower or "repair" in msg_lower or "damage" in msg_lower:
        reply = (
            f"Our Vision Damage AI estimated the repair cost range for {claim.vehicle_model} at **{claim.repair_estimate.formatted_range}**. "
            f"Damaged parts identified: " + ", ".join([f"{p.part_name} ({p.severity})" for p in claim.repair_estimate.damaged_parts]) + "."
        )
    elif "recommend" in msg_lower or "action" in msg_lower or "do" in msg_lower:
        reply = (
            f"Based on the 4-stage AI analysis, I recommend placing this claim under **Manual Review / Fraud Investigation**. "
            f"Do not auto-approve until the claims officer verifies the original physical Driving Licence and checks past claim CLM-2026-8812."
        )
    else:
        reply = (
            f"Hello Officer! I am your ClaimPilot AI Agent. For claim {claim.claim_number} (Claimant: {claim.claimant_name}, Vehicle: {claim.vehicle_no}), "
            f"I have verified {len(claim.documents)} documents. Fraud risk is currently {claim.fraud_risk.risk_level} ({claim.fraud_risk.score}/100). How can I assist your review?"
        )

    return ChatResponse(
        claim_id=payload.claim_id,
        reply=reply,
        confidence=0.96,
        timestamp=datetime.now().strftime("%H:%M:%S")
    )
