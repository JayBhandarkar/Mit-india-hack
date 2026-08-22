"""
Damage Estimation API Endpoints
"""

from fastapi import APIRouter, UploadFile, File, HTTPException, Form
from fastapi.responses import JSONResponse
from typing import List, Optional
import os
import shutil
from pathlib import Path
import json

from app.core.damage_estimation import damage_estimator
from app.db.mock_db import claim_db

router = APIRouter()

# Create upload directory
UPLOAD_DIR = Path("app/uploads/damage_photos")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

@router.post("/analyze-damage")
async def analyze_damage_image(
    claim_id: str = Form(...),
    images: List[UploadFile] = File(...)
):
    """
    Upload damage images and run YOLO11-Seg detection + OpenAI Vision analysis + cost estimation.

    Pipeline per image:
      1. YOLO11-Seg  → damage regions + masks
      2. OpenAI Vision → vehicle part, severity, affected area, visible condition
      3. Cost estimator → repair cost range (existing logic, unchanged)
    """
    try:
        claim = claim_db.get_claim_by_id(claim_id)
        if not claim:
            raise HTTPException(status_code=404, detail=f"Claim {claim_id} not found")
        
        print(f"\n{'='*80}")
        print(f"📸 Processing {len(images)} damage photo(s) for claim: {claim.claim_number}")
        print(f"{'='*80}\n")
        
        all_detections = []
        all_damage_items = []   # aggregated from Vision stage across all images
        image_reports = []

        for idx, image in enumerate(images, 1):
            file_path = UPLOAD_DIR / f"{claim_id}_{idx}_{image.filename}"

            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(image.file, buffer)

            print(f"\n📷 Processing image {idx}/{len(images)}: {image.filename}")

            report = damage_estimator.generate_damage_report(
                str(file_path),
                image.filename
            )

            image_reports.append(report)

            if report['status'] == 'success':
                all_detections.extend(report['detections'])

                # Collect structured damage items from Vision stage
                vision_damages = report.get('damage_analysis', {}).get('damages', [])
                all_damage_items.extend(vision_damages)

        # ── Build combined report ────────────────────────────────────────
        combined_damage_analysis = {'damages': all_damage_items}

        combined_report = {
            'claim_id': claim_id,
            'claim_number': claim.claim_number,
            'total_images_processed': len(images),
            'total_damages_detected': len(all_detections),
            'image_reports': image_reports,
            'all_detections': all_detections,
            'damage_analysis': combined_damage_analysis,
        }

        # ── Persist damage_analysis only (no cost) ───────────────────────
        claim_db.update_damage_analysis(claim_id, combined_damage_analysis)

        print(f"\n{'='*80}")
        print(f"✅ DAMAGE ANALYSIS COMPLETE")
        print(f"{'='*80}")
        print(f"Total Images: {len(images)}")
        print(f"Total Damages (YOLO): {len(all_detections)}")
        print(f"Structured Damage Items (Vision): {len(all_damage_items)}")
        print(f"Updated claim: {claim.claim_number}")
        print(f"{'='*80}\n")

        return JSONResponse(content={
            'status': 'success',
            'message': f'Analyzed {len(images)} image(s), detected {len(all_detections)} damage(s)',
            'report': combined_report
        })
        
    except Exception as e:
        print(f"❌ Error analyzing damage: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/assessment/{claim_id}")
async def get_damage_assessment(claim_id: str):
    """
    Get damage assessment for a specific claim
    
    Args:
        claim_id: ID of the claim
        
    Returns:
        Claim with repair estimate
    """
    try:
        claim = claim_db.get_claim_by_id(claim_id)
        if not claim:
            raise HTTPException(status_code=404, detail=f"Claim {claim_id} not found")
        
        return {
            'claim_id': claim.id,
            'claim_number': claim.claim_number,
            'repair_estimate': claim.repair_estimate
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/assessments")
async def get_all_assessments():
    """
    Get all damage assessments
    
    Returns:
        List of all claims with repair estimates
    """
    try:
        claims = claim_db.get_all_claims()
        
        assessments = [
            {
                'claim_id': c.id,
                'claim_number': c.claim_number,
                'vehicle_no': c.vehicle_no,
                'vehicle_model': c.vehicle_model,
                'repair_estimate': c.repair_estimate
            }
            for c in claims
            if c.repair_estimate is not None
        ]
        
        return {'assessments': assessments, 'total': len(assessments)}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
