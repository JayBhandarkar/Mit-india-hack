"""
Cost Estimation API Endpoint
POST /cost-estimation/estimate
"""

from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Any, Dict, Optional

from app.core.cost_estimation_agent import run_cost_estimation_agent
from app.db.mock_db import claim_db

router = APIRouter()


class CostEstimationRequest(BaseModel):
    claim_id: str
    # Optional overrides — if omitted, data is loaded from the claim record
    rc_data:         Optional[Dict[str, Any]] = None
    damage_analysis: Optional[Dict[str, Any]] = None


@router.post("/estimate")
async def estimate_repair_cost(payload: CostEstimationRequest):
    """
    Run the LangChain cost estimation agent for a claim.

    Uses RC vehicle data and Vision damage analysis already stored on the claim,
    or accepts overrides in the request body.

    Returns structured cost breakdown with:
      - Per-part line items (repair vs replace decision + price range + source)
      - Total cost range
      - Insurance advice
      - GPT-4o generated summary
      - Full agent reasoning chain (for explainability)
    """
    # ── Load claim ──────────────────────────────────────────────────────────
    claim = claim_db.get_by_id(payload.claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail=f"Claim {payload.claim_id} not found")

    # ── Build RC data dict from claim fields ────────────────────────────────
    rc_data = payload.rc_data or {}
    if not rc_data:
        # Extract from the claim's document OCR fields
        rc_doc = next(
            (d for d in claim.documents if "RC" in d.document_type.upper()),
            None,
        )
        if rc_doc:
            for field in rc_doc.extracted_fields:
                rc_data[field.field_name] = field.value

        # Always include core claim fields so the agent has vehicle context
        rc_data.setdefault("vehicle_model",    claim.vehicle_model)
        rc_data.setdefault("vehicle_no",       claim.vehicle_no)
        rc_data.setdefault("claimant_name",    claim.claimant_name)
        rc_data.setdefault("incident_location", claim.incident_location)

    # ── Build damage analysis dict ──────────────────────────────────────────
    damage_analysis = payload.damage_analysis or {}
    if not damage_analysis and claim.damage_analysis:
        damage_analysis = claim.damage_analysis.model_dump()

    if not damage_analysis.get("damages"):
        raise HTTPException(
            status_code=422,
            detail=(
                "No damage analysis found for this claim. "
                "Please run Vision damage analysis first (POST /damage/analyze-damage)."
            ),
        )

    # ── Run agent ───────────────────────────────────────────────────────────
    try:
        result = run_cost_estimation_agent(
            rc_data=rc_data,
            damage_analysis=damage_analysis,
        )
        result["claim_id"]     = claim.id
        result["claim_number"] = claim.claim_number

        return JSONResponse(content={"status": "success", "estimation": result})

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/estimate/{claim_id}")
async def get_cached_estimation(claim_id: str):
    """
    Re-run cost estimation for a claim using stored damage_analysis.
    Convenience GET endpoint for quick re-fetches.
    """
    claim = claim_db.get_by_id(claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail=f"Claim {claim_id} not found")

    if not claim.damage_analysis or not claim.damage_analysis.damages:
        raise HTTPException(
            status_code=422,
            detail="No damage analysis found. Run Vision analysis first.",
        )

    rc_data = {
        "vehicle_model":     claim.vehicle_model,
        "vehicle_no":        claim.vehicle_no,
        "claimant_name":     claim.claimant_name,
        "incident_location": claim.incident_location,
    }

    try:
        result = run_cost_estimation_agent(
            rc_data=rc_data,
            damage_analysis=claim.damage_analysis.model_dump(),
        )
        result["claim_id"]     = claim.id
        result["claim_number"] = claim.claim_number
        return JSONResponse(content={"status": "success", "estimation": result})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
