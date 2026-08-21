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
    """Returns detailed claim verification & AI risk assessment."""
    claim = claim_db.get_by_id(claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    return claim

@router.get("/{claim_id}/ocr-json")
def get_claim_ocr_json(claim_id: str):
    """Returns the saved Docling + Surya OCR extracted JSON payload."""
    json_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "db", "extracted_json")
    json_path = os.path.join(json_dir, f"{claim_id}.json")
    if not os.path.exists(json_path):
        return docling_surya_processor.process_and_save_claim_bundle(
            claim_id,
            [
                {"doc_type": "CLAIM_FORM", "file_name": "Motor_Claim_Form_Signed.pdf"},
                {"doc_type": "RC_BOOK", "file_name": "Registration_Certificate_RC.jpg"},
                {"doc_type": "DRIVING_LICENCE", "file_name": "Driving_Licence_Front.jpg"},
                {"doc_type": "POLICY", "file_name": "Insurance_Policy_Schedule.pdf"}
            ]
        )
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
    dl_no: Optional[str] = Form(""),
    incident_date: str = Form(...),
    incident_location: str = Form(...),
    vehicle_model: str = Form(...),
    claim_description: Optional[str] = Form("")
):
    """Submits a new claim and runs 4-layer automated AI analysis."""
    new_id = f"CLM-2026-{uuid.uuid4().hex[:4].upper()}"
    dl_val = dl_no if dl_no else f"DL-{vehicle_no[:4].replace('-', '')}-202001"

    # Save Docling + Surya OCR bundle for inspection
    try:
        files_meta = [
            {"doc_type": "CLAIM_FORM", "file_name": "Motor_Claim_Form_Signed.pdf"},
            {"doc_type": "RC_BOOK", "file_name": "Registration_Certificate_RC.jpg"},
            {"doc_type": "DRIVING_LICENCE", "file_name": "Driving_Licence_Front.jpg"}
        ]
        docling_surya_processor.process_and_save_claim_bundle(new_id, files_meta)
    except Exception as e:
        print("OCR bundle save warning:", e)

    docs = [
        ocr_engine.process_claim_form(claimant_name, vehicle_no, policy_no, dl_val, incident_date),
        ocr_engine.process_rc_book(vehicle_no, claimant_name),
        ocr_engine.process_driving_licence(dl_val, claimant_name, is_mismatch=False)
    ]

    discrepancies = verification_engine.evaluate_cross_doc_consistency(is_high_risk=False)
    repair = vision_engine.estimate_repair_cost(is_severe=False)
    risk = fraud_engine.calculate_risk(is_high_risk=False)

    new_claim = ClaimItem(
        id=new_id,
        claim_number=new_id,
        claimant_name=claimant_name,
        vehicle_no=vehicle_no,
        policy_no=policy_no,
        dl_no=dl_val,
        incident_date=incident_date,
        incident_location=incident_location,
        vehicle_model=vehicle_model,
        claim_description=claim_description,
        status="REVIEW",
        documents=docs,
        discrepancies=discrepancies,
        repair_estimate=repair,
        fraud_risk=risk,
        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )

    return claim_db.add_claim(new_claim)

@router.post("/{claim_id}/decision", response_model=ClaimItem)
def update_claim_decision(claim_id: str, payload: ClaimDecisionRequest):
    """Updates claim decision status (APPROVE, REQUEST_INFO, REVIEW, REJECT)."""
    status_map = {
        "APPROVE": "APPROVED",
        "REQUEST_INFO": "MORE_INFO",
        "REVIEW": "REVIEW",
        "REJECT": "REJECTED"
    }
    target_status = status_map.get(payload.action, "REVIEW")
    updated = claim_db.update_status(claim_id, target_status)
    if not updated:
        raise HTTPException(status_code=404, detail="Claim not found")
    return updated
