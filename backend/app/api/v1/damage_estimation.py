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
    Upload damage images and run YOLOv11 detection + cost estimation
    
    Args:
        claim_id: ID of the claim
        images: List of damage photos
        
    Returns:
        Combined damage report with all detections and cost estimates
    """
    try:
        # Verify claim exists
        claim = claim_db.get_claim_by_id(claim_id)
        if not claim:
            raise HTTPException(status_code=404, detail=f"Claim {claim_id} not found")
        
        print(f"\n{'='*80}")
        print(f"📸 Processing {len(images)} damage photo(s) for claim: {claim.claim_number}")
        print(f"{'='*80}\n")
        
        all_detections = []
        total_min_cost = 0
        total_max_cost = 0
        image_reports = []
        
        # Process each uploaded image
        for idx, image in enumerate(images, 1):
            # Save uploaded file
            file_path = UPLOAD_DIR / f"{claim_id}_{idx}_{image.filename}"
            
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(image.file, buffer)
            
            print(f"\n📷 Processing image {idx}/{len(images)}: {image.filename}")
            
            # Run YOLOv11 detection
            report = damage_estimator.generate_damage_report(
                str(file_path),
                image.filename
            )
            
            image_reports.append(report)
            
            # Aggregate results
            if report['status'] == 'success':
                all_detections.extend(report['detections'])
                total_min_cost += report['cost_summary']['total_min_cost_inr']
                total_max_cost += report['cost_summary']['total_max_cost_inr']
        
        # Create combined report
        combined_report = {
            'claim_id': claim_id,
            'claim_number': claim.claim_number,
            'total_images_processed': len(images),
            'total_damages_detected': len(all_detections),
            'image_reports': image_reports,
            'all_detections': all_detections,
            'combined_cost_summary': {
                'total_min_cost_inr': total_min_cost,
                'total_max_cost_inr': total_max_cost,
                'total_estimated_cost_inr': (total_min_cost + total_max_cost) // 2
            }
        }
        
        first_img_name = images[0].filename if len(images) > 0 else "damage.jpg"
        first_saved_name = f"{claim_id}_1_{first_img_name}"
        first_img_url = f"http://localhost:8000/uploads/damage_photos/{first_saved_name}"

        # Update claim with repair estimate
        repair_estimate = {
            'EstimatedRepairCost': f"INR {total_min_cost:,} - {total_max_cost:,}",
            'ImageUrl': first_img_url,
            'ImageName': first_img_name,
            'DamagedParts': []
        }
        
        # Group damages by type
        damage_groups = {}
        for detection in all_detections:
            damage_type = detection['damage_type']
            if damage_type not in damage_groups:
                damage_groups[damage_type] = []
            damage_groups[damage_type].append(detection)
        
        # Create damaged parts list
        for damage_type, detections in damage_groups.items():
            # Find highest severity
            severities = [d['severity'] for d in detections]
            max_severity = 'severe' if 'severe' in severities else 'moderate' if 'moderate' in severities else 'minor'
            
            # Sum costs
            part_min = sum(d['min_cost_inr'] for d in detections)
            part_max = sum(d['max_cost_inr'] for d in detections)
            
            # Average confidence
            avg_confidence = sum(d['confidence'] for d in detections) / len(detections)

            # Use bounding box of the first (highest-area) detection
            first_bbox = detections[0].get('bounding_box')
            
            repair_estimate['DamagedParts'].append({
                'PartName': damage_type.title(),
                'DamageType': max_severity.title(),
                'RepairCost': f"₹{part_min:,} - ₹{part_max:,}",
                'Confidence': round(avg_confidence, 2),
                'DetectionCount': len(detections),
                'BoundingBox': first_bbox
            })
        
        # Update claim in database
        claim_db.update_repair_estimate(claim_id, repair_estimate)
        
        print(f"\n{'='*80}")
        print(f"✅ DAMAGE ANALYSIS COMPLETE")
        print(f"{'='*80}")
        print(f"Total Images: {len(images)}")
        print(f"Total Damages: {len(all_detections)}")
        print(f"Estimated Cost: ₹{total_min_cost:,} - ₹{total_max_cost:,}")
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
