from fastapi import APIRouter, HTTPException, Form, UploadFile, File
from typing import List, Optional
from datetime import datetime
import uuid
import os
import json

from app.models.claim import ClaimItem, ClaimDecisionRequest
from app.db.mock_db import claim_db
from app.core.ocr_engine import ocr_engine
from app.core.verification import verification_engine
from app.core.vision_engine import vision_engine
from app.core.fraud_engine import fraud_engine
from app.core.docling_surya_ocr import docling_surya_processor

router = APIRouter()

@router.get("", response_model=List[ClaimItem])
def list_claims():
    """Returns list of all active motor insurance claims."""
    return claim_db.get_all()

@router.get("/{claim_id}", response_model=ClaimItem)
def get_claim_details(claim_id: str):
    """Returns detailed claim verification & records."""
    claim = claim_db.get_by_id(claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    return claim

@router.get("/{claim_id}/ocr-json")
def get_claim_ocr_json(claim_id: str):
    """Returns the saved Docling + Surya OCR extracted JSON payload if available."""
    json_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "db", "extracted_json")
    json_path = os.path.join(json_dir, f"{claim_id}.json")
    if not os.path.exists(json_path):
        return None
    with open(json_path, "r") as f:
        return json.load(f)

@router.post("/ocr-extract")
async def extract_ocr_json(
    doc_type: str = Form("CLAIM_FORM"),
    file_name: str = Form("document.pdf")
):
    """Docling + Surya OCR Extraction endpoint returning extracted JSON fields."""
    data = docling_surya_processor.extract_document_fields(doc_type, file_name)
    return data

@router.post("/submit", response_model=ClaimItem)
async def submit_claim(
    claimant_name: str = Form(...),
    vehicle_no: str = Form(...),
    policy_no: str = Form(...),
    dl_no: str = Form(...),
    incident_date: str = Form(...),
    incident_location: str = Form(...),
    vehicle_model: str = Form(...),
    claim_description: str = Form(...),
    files: Optional[List[UploadFile]] = File(None)
):
    """Submits a new motor insurance claim and performs document verification."""
    doc_items = []
    if files:
        for f in files:
            doc_items.append({"filename": f.filename, "content": await f.read()})
    else:
        doc_items.append({"filename": "Claim_Form_Signed.pdf", "content": b""})

    new_id = f"CLM-2026-{uuid.uuid4().hex[:4].upper()}"

    # 1. OCR Extraction (Docling + Surya OCR)
    extracted_docs = ocr_engine.extract_text_and_tables(doc_items)

    # 2. Cross-Document 1-to-1 Verification
    discrepancies = verification_engine.cross_verify(extracted_docs)

    # 3. Save extracted OCR JSON bundle
    doc_bundle_descriptors = [
        {"doc_type": d.document_type, "file_name": d.file_name} for d in extracted_docs
    ]
    docling_surya_processor.process_and_save_claim_bundle(new_id, doc_bundle_descriptors)

    # 4. Vision Damage Analysis & Repair Cost Estimation
    repair_estimate = vision_engine.analyze_vehicle_damage("sample_front_damage.jpg")

    # 5. Fraud Risk Triage Scoring (0–100)
    fraud_risk = fraud_engine.calculate_risk(
        vehicle_no=vehicle_no,
        discrepancies=discrepancies,
        repair_estimate=repair_estimate
    )

    status = "REVIEW" if discrepancies or fraud_risk.risk_level == "HIGH" else "APPROVED"

    new_claim = ClaimItem(
        id=new_id,
        claim_number=new_id,
        claimant_name=claimant_name,
        vehicle_no=vehicle_no,
        policy_no=policy_no,
        dl_no=dl_no,
        incident_date=incident_date,
        incident_location=incident_location,
        vehicle_model=vehicle_model,
        claim_description=claim_description,
        status=status,
        documents=extracted_docs,
        discrepancies=discrepancies,
        repair_estimate=repair_estimate,
        fraud_risk=fraud_risk,
        created_at=datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
    )

    claim_db.add_claim(new_claim)
    return new_claim

@router.post("/{claim_id}/decision", response_model=ClaimItem)
def record_decision(claim_id: str, payload: ClaimDecisionRequest):
    """Claims Officer workflow decision action (APPROVE, REQUEST_INFO, REVIEW, SIU_INVESTIGATION)."""
    claim = claim_db.get_by_id(claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    status_map = {
        "APPROVE": "APPROVED",
        "REQUEST_INFO": "MORE_INFO",
        "REVIEW": "UNDER_INVESTIGATION",
        "SIU_INVESTIGATION": "SIU_ESCALATED"
    }
    claim.status = status_map.get(payload.action, claim.status)
    return claim
