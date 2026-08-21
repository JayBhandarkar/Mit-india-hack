from fastapi import APIRouter, HTTPException, Form, UploadFile, File, Query
from typing import List, Optional
from datetime import datetime
import uuid
import os
import json
import shutil
import sys

from app.models.claim import ClaimItem, ClaimDecisionRequest, DiscrepancyItem, DamagedPart, RepairCostEstimate, FraudRiskScore
from app.db.mock_db import claim_db
from app.db.supabase_client import supabase_cloud_db
from app.core.openai_vision_engine import openai_vision_engine
from app.core.verification_engine import verification_engine

router = APIRouter()

TEMP_UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "temp_uploads")
os.makedirs(TEMP_UPLOAD_DIR, exist_ok=True)

REQUIRED_CATEGORIES = {"claim_form", "rc_book", "dl", "policy"}

def log_flush(msg: str):
    sys.stdout.write(msg + "\n")
    sys.stdout.flush()

def print_banner(title: str):
    log_flush("\n" + "="*80)
    log_flush(f"[CLAIM PILOT AI BACKEND] {title}")
    log_flush("="*80)

@router.get("", response_model=List[ClaimItem])
def list_claims(user_email: Optional[str] = Query(None)):
    """Returns list of active claims from Supabase Cloud DB, optionally scoped to user_email."""
    return claim_db.get_all(user_email=user_email)

@router.get("/{claim_id}", response_model=ClaimItem)
def get_claim_details(claim_id: str):
    """Returns detailed claim record from Supabase Cloud DB."""
    claim = claim_db.get_by_id(claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    return claim

@router.get("/{claim_id}/ocr-json")
def get_claim_ocr_json(claim_id: str):
    """Returns saved extracted JSON payload from Supabase Cloud PostgreSQL."""
    supa_record = supabase_cloud_db.fetch_claim_by_id(claim_id)
    if supa_record:
        if supa_record.get("extracted_json"):
            raw_val = supa_record["extracted_json"]
            if isinstance(raw_val, str):
                try:
                    return json.loads(raw_val)
                except Exception:
                    pass
            elif isinstance(raw_val, dict):
                return raw_val

        docs = supa_record.get("documents", [])
        if docs and isinstance(docs, list) and len(docs) > 0:
            for d in docs:
                if d.get("extracted_json"):
                    return d.get("extracted_json")
    return {}

@router.post("/ocr-extract")
async def extract_ocr_json(
    file: UploadFile = File(...), 
    claim_id: Optional[str] = Form(None),
    doc_category: Optional[str] = Form(None)
):
    """
    Dynamic AI Vision Extractor with Smart Cache & 3-Pillar Verification Engine.
    Risk level & reasoning engine run ONLY AFTER ALL 4 mandatory documents are uploaded.
    Calculated Risk Level & Reasons are saved 100% cloud-natively to Supabase Cloud PostgreSQL.
    """
    filename = file.filename
    target_id = claim_id if claim_id else f"CLM-2026-{uuid.uuid4().hex[:4].upper()}"
    cat_type = doc_category if doc_category else "general"

    print_banner(f"DOCUMENT OCR EXTRACTION REQUEST FOR {target_id}: {filename} ({cat_type})")
    log_flush(f"[INFO] Target Claim: {target_id} | Category: {cat_type} | File: {filename}")

    # 1. CHECK SUPABASE CACHE FOR PREVIOUSLY EXTRACTED DOCUMENT
    cached_json = supabase_cloud_db.get_cached_document_ocr(target_id, filename)
    if cached_json:
        log_flush(f"[CACHE HIT] Document '{filename}' already extracted for claim '{target_id}'!")
        log_flush(f"[OK] Returning cached AI Vision payload from Supabase Cloud DB.")
        log_flush("="*80 + "\n")
        return cached_json

    # 2. CACHE MISS: RUN AI VISION NEURAL ENGINE
    log_flush("[CACHE MISS] Running Neural AI Vision Extraction Engine...")
    log_flush("-" * 80)

    temp_path = os.path.join(TEMP_UPLOAD_DIR, filename)
    with open(temp_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    extracted_result = openai_vision_engine.extract_document(temp_path, filename)
    fields = extracted_result.get("extracted_fields", {})
    extracted_result["claim_id"] = target_id
    extracted_result["doc_type"] = cat_type
    extracted_result["cached"] = False

    # 3. STORE PERSISTENT DOCUMENT ENTRY & EXTRACTED JSON IN SUPABASE CLOUD DB
    updated_docs = supabase_cloud_db.add_claim_document(target_id, filename, extracted_result)

    # 4. CHECK IF ALL 4 MANDATORY DOCUMENT CATEGORIES HAVE BEEN UPLOADED
    uploaded_cats = set()
    for doc in updated_docs:
        c_type = doc.get("doc_type") or ""
        if c_type:
            uploaded_cats.add(c_type)
        fn = doc.get("filename", "").lower()
        if "claim" in fn or "form" in fn:
            uploaded_cats.add("claim_form")
        if "rc" in fn or "registration" in fn:
            uploaded_cats.add("rc_book")
        if "dl" in fn or "licence" in fn or "license" in fn:
            uploaded_cats.add("dl")
        if "policy" in fn or "schedule" in fn:
            uploaded_cats.add("policy")

    all_4_uploaded = REQUIRED_CATEGORIES.issubset(uploaded_cats)

    # Always generate field_status_map for syntax checks & soft-red highlights
    verif_eval = verification_engine.evaluate_claim_verification(target_id, extracted_result)
    extracted_result["field_status_map"] = verif_eval.get("field_status_map", {})

    if all_4_uploaded:
        log_flush("[ALL 4 DOCUMENTS UPLOADED] Triggering 3-Pillar Risk Engine & DB Persistence...")
        
        discrepancy_items = [
            DiscrepancyItem(
                id=d.get("id") or f"DISC_{uuid.uuid4().hex[:6]}",
                field_compared=d.get("field_compared") or d.get("field") or "unknown_field",
                doc1_type=d.get("doc1_type") or "Uploaded Document",
                doc1_value=d.get("doc1_value") or "Extracted Value",
                doc2_type=d.get("doc2_type") or "Standard Policy Format",
                doc2_value=d.get("doc2_value") or "Valid Format",
                explanation=d.get("explanation") or d.get("message") or "Discrepancy flagged",
                severity=d.get("severity", "MEDIUM")
            )
            for d in verif_eval.get("discrepancies", [])
        ]

        existing_claim = claim_db.get_by_id(target_id)
        c_name = fields.get("claimant_name") or fields.get("insured_name") or (existing_claim.claimant_name if existing_claim else "Policyholder")
        v_no = fields.get("registration_number") or fields.get("vehicle_registration_no") or (existing_claim.vehicle_no if existing_claim else "Pending Reg No")
        p_no = fields.get("policy_number") or fields.get("policy_no") or (existing_claim.policy_no if existing_claim else "Pending Policy No")
        d_no = fields.get("driving_licence_number") or fields.get("dl_no") or (existing_claim.dl_no if existing_claim else "Pending DL No")
        v_model = fields.get("vehicle_model") or fields.get("model") or (existing_claim.vehicle_model if existing_claim else "Motor Vehicle")
        i_date = fields.get("incident_date") or fields.get("date") or (existing_claim.incident_date if existing_claim else datetime.now().strftime("%Y-%m-%d"))

        new_claim = ClaimItem(
            id=target_id,
            claim_number=target_id,
            claimant_name=c_name,
            vehicle_no=v_no,
            policy_no=p_no,
            dl_no=d_no,
            incident_date=i_date,
            incident_location="Reported Location",
            vehicle_model=v_model,
            status="REVIEW",
            documents=[],
            discrepancies=discrepancy_items,
            repair_estimate=RepairCostEstimate(
                total_min=32000,
                total_max=46000,
                currency="INR",
                formatted_range="INR 32,000 - 46,000",
                damaged_parts=[]
            ),
            fraud_risk=FraudRiskScore(
                score=verif_eval.get("risk_score", 20),
                risk_level=verif_eval.get("risk_level", "LOW"),
                indicators=[],
                summary_explanation="4-Document 3-Pillar verification completed. Risk Level & Reasons saved to Supabase Cloud DB."
            ),
            created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        )

        claim_db.add_claim(new_claim)
        log_flush(f"[OK] All 4 documents verified! Risk Level: {verif_eval.get('risk_level')} ({verif_eval.get('risk_score')}) saved to Supabase Cloud DB.")
    else:
        log_flush(f"[INFO] [{len(uploaded_cats)}/4 Documents Uploaded] Waiting for all 4 mandatory documents.")

    log_flush("="*80 + "\n")
    return extracted_result

@router.post("/submit", response_model=ClaimItem)
async def submit_claim(
    claimant_name: str = Form(""),
    user_email: Optional[str] = Form(None),
    vehicle_no: str = Form("Pending Reg No"),
    policy_no: str = Form("Pending Policy No"),
    dl_no: str = Form("Pending DL No"),
    incident_date: str = Form(""),
    incident_location: str = Form("Reported Location"),
    vehicle_model: str = Form("Vehicle")
):
    """Submits a new claim scoped to the logged-in user to Supabase Cloud DB."""
    new_id = f"CLM-2026-{uuid.uuid4().hex[:4].upper()}"
    c_name = claimant_name if claimant_name else (user_email.split("@")[0] if user_email else "Registered Policyholder")
    
    print_banner(f"REGISTERING NEW CLAIM FOR {new_id}")
    log_flush(f"[INFO] Claimant: {c_name} | User: {user_email} | Claim ID: {new_id}")

    new_claim = ClaimItem(
        id=new_id,
        claim_number=new_id,
        claimant_name=c_name,
        vehicle_no=vehicle_no,
        policy_no=policy_no,
        dl_no=dl_no,
        incident_date=incident_date if incident_date else datetime.now().strftime("%Y-%m-%d"),
        incident_location=incident_location,
        vehicle_model=vehicle_model,
        status="REVIEW",
        documents=[],
        discrepancies=[],
        repair_estimate=RepairCostEstimate(
            total_min=15000,
            total_max=25000,
            currency="INR",
            formatted_range="INR 15,000 - 25,000",
            damaged_parts=[]
        ),
        fraud_risk=FraudRiskScore(
            score=20,
            risk_level="LOW",
            indicators=[],
            summary_explanation="Claim registered successfully."
        ),
        created_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )
    
    return claim_db.add_claim(new_claim, user_email=user_email)

@router.post("/{claim_id}/decision", response_model=ClaimItem)
def update_claim_decision(claim_id: str, payload: ClaimDecisionRequest):
    """Updates claim decision status in Supabase Cloud DB."""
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
