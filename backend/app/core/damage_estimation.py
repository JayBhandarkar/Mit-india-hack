"""
YOLOv11 Vehicle Damage Detection & Cost Estimation Engine
Uses harpreetsahota/car-dd-segmentation-yolov11 from HuggingFace
"""

import os
import sys
import logging
from typing import Dict, List, Any, Optional

try:
    import torch
except ImportError:
    torch = None

try:
    from ultralytics import YOLO
except ImportError:
    YOLO = None

try:
    from huggingface_hub import hf_hub_download
except ImportError:
    hf_hub_download = None

logger = logging.getLogger(__name__)

def log_stream(msg: str):
    """Stream log messages to stdout"""
    sys.stdout.write(msg + "\n")
    sys.stdout.flush()

class DamageEstimator:
    """
    Vehicle Damage Detection using YOLOv11 Segmentation Model
    """
    
    # Model configuration from HuggingFace
    REPO_ID = "harpreetsahota/car-dd-segmentation-yolov11"
    MODEL_FILE = "best.pt"
    
    # Damage classes from the model
    DAMAGE_CLASSES = {
        0: 'crack',
        1: 'dent', 
        2: 'glass shatter',
        3: 'lamp broken',
        4: 'scratch',
        5: 'tire flat'
    }
    
    # Cost estimation mapping (INR) - based on damage type and severity
    DAMAGE_COSTS = {
        'crack': {
            'minor': (3000, 8000),
            'moderate': (8000, 20000),
            'severe': (20000, 50000)
        },
        'dent': {
            'minor': (2000, 6000),
            'moderate': (6000, 15000),
            'severe': (15000, 40000)
        },
        'glass shatter': {
            'minor': (5000, 15000),
            'moderate': (15000, 35000),
            'severe': (35000, 75000)
        },
        'lamp broken': {
            'minor': (3000, 10000),
            'moderate': (10000, 25000),
            'severe': (25000, 60000)
        },
        'scratch': {
            'minor': (1000, 3000),
            'moderate': (3000, 8000),
            'severe': (8000, 20000)
        },
        'tire flat': {
            'minor': (500, 1500),
            'moderate': (1500, 5000),
            'severe': (15000, 35000)
        }
    }
    
    def __init__(self):
        self.model = None
        self.device = None
        self._initialize_device()
    
    def _initialize_device(self):
        """Auto-detect CUDA GPU or fallback to CPU"""
        if torch is not None and hasattr(torch, "cuda") and torch.cuda.is_available():
            self.device = 0
            log_stream("[OK] CUDA GPU detected - using device: cuda:0")
        else:
            self.device = 'cpu'
            log_stream("[INFO] Using CPU device for damage inference")
    
    def load_model(self) -> bool:
        """
        Download and load YOLOv11 model from HuggingFace
        Returns True if successful
        """
        if YOLO is None or hf_hub_download is None:
            log_stream("[NOTE] ultralytics or huggingface_hub not installed. YOLO inference skipped.")
            return False

        try:
            if self.model is not None:
                log_stream("[OK] YOLOv11 Model already loaded")
                return True
            
            log_stream(f"[INFO] Downloading YOLOv11 model from HuggingFace: {self.REPO_ID}")
            
            # Download model using HuggingFace hub
            model_path = hf_hub_download(
                repo_id=self.REPO_ID,
                filename=self.MODEL_FILE
            )
            
            log_stream(f"[OK] Model downloaded to: {model_path}")
            
            # Load YOLO model
            self.model = YOLO(model_path)
            
            log_stream(f"[OK] YOLOv11 model loaded successfully")
            log_stream(f"[INFO] Detected classes: {self.model.names}")
            
            return True
            
        except Exception as e:
            log_stream(f"[NOTE] Error loading model: {str(e)}")
            return False
    
    def detect_damage(self, image_path: str) -> List[Dict[str, Any]]:
        """
        Run YOLOv11 inference on damage image
        
        Args:
            image_path: Path to the damage image
            
        Returns:
            List of detected damages with bounding boxes, masks, confidence
        """
        if self.model is None:
            if not self.load_model():
                return []
        
        try:
            log_stream(f"[INFO] Running YOLOv11 inference on: {os.path.basename(image_path)}")
            
            # Run prediction with exact pipeline from HuggingFace
            results = self.model.predict(
                source=image_path,
                imgsz=1024,
                conf=0.25,
                device=self.device,
                save=False
            )
            
            detections = []
            
            if len(results) > 0:
                result = results[0]
                
                # Extract boxes and classes
                boxes = result.boxes
                if boxes is not None:
                    for i, box in enumerate(boxes):
                        cls_id = int(box.cls[0].item())
                        conf = float(box.conf[0].item())
                        xyxy = box.xyxy[0].tolist()  # [x1, y1, x2, y2]
                        
                        damage_name = self.DAMAGE_CLASSES.get(cls_id, f"damage_{cls_id}")
                        
                        # Calculate bbox dimensions and area
                        x1, y1, x2, y2 = xyxy
                        width = x2 - x1
                        height = y2 - y1
                        area = width * height
                        
                        # Determine severity based on bounding box area relative to image
                        img_h, img_w = result.orig_shape
                        img_area = img_h * img_w
                        relative_area = area / img_area if img_area > 0 else 0
                        
                        if relative_area < 0.05:
                            severity = 'minor'
                        elif relative_area < 0.20:
                            severity = 'moderate'
                        else:
                            severity = 'severe'
                        
                        detections.append({
                            'damage_type': damage_name,
                            'class_id': cls_id,
                            'confidence': round(conf, 4),
                            'severity': severity,
                            'bbox': {
                                'x1': round(x1, 1),
                                'y1': round(y1, 1),
                                'x2': round(x2, 1),
                                'y2': round(y2, 1),
                                'width': round(width, 1),
                                'height': round(height, 1)
                            },
                            'relative_area': round(relative_area, 4)
                        })
            
            log_stream(f"[OK] Detected {len(detections)} damage(s)")
            for d in detections:
                log_stream(f"   - {d['damage_type'].upper()} ({d['severity']}) - {d['confidence']*100:.1f}% conf")
            
            return detections
            
        except Exception as e:
            log_stream(f"[NOTE] Error during damage detection: {str(e)}")
            return []
    
    def estimate_costs(self, detections: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Calculate repair cost estimates based on detected damages
        
        Args:
            detections: Output from detect_damage()
            
        Returns:
            Cost breakdown dictionary
        """
        if not detections:
            return {
                'total_min_inr': 0,
                'total_max_inr': 0,
                'damages': [],
                'summary': "No damage detected"
            }
        
        damaged_parts = []
        total_min = 0
        total_max = 0
        
        for det in detections:
            damage_type = det['damage_type']
            severity = det['severity']
            
            # Lookup cost range
            cost_range = self.DAMAGE_COSTS.get(damage_type, {}).get(severity, (2000, 10000))
            cost_min, cost_max = cost_range
            
            total_min += cost_min
            total_max += cost_max
            
            damaged_parts.append({
                'PartName': f"Vehicle Body - {damage_type.title()}",
                'DamageType': severity.capitalize(),
                'RepairCost': f"INR {cost_min:,} - {cost_max:,}",
                'Confidence': det['confidence'],
                'BoundingBox': {
                    'x': int(det['bbox']['x1']),
                    'y': int(det['bbox']['y1']),
                    'w': int(det['bbox']['width']),
                    'h': int(det['bbox']['height'])
                },
                'Details': {
                    'damage_class': damage_type,
                    'severity': severity,
                    'cost_min_inr': cost_min,
                    'cost_max_inr': cost_max
                }
            })
        
        return {
            'EstimatedRepairCost': f"INR {total_min:,} - {total_max:,}",
            'TotalDamageScore': min(100, len(detections) * 20),
            'Confidence': round(sum(d['confidence'] for d in detections) / len(detections), 2) if detections else 0.0,
            'DamagedParts': damaged_parts,
            'Summary': f"Detected {len(detections)} damaged area(s) using YOLOv11. Estimated total repair cost: INR {total_min:,} - {total_max:,}",
            'RawDetections': detections,
            'TotalMinINR': total_min,
            'TotalMaxINR': total_max
        }
    
    def process_claim_damage_photos(self, image_paths: List[str]) -> Dict[str, Any]:
        """
        Process multiple damage photos for a claim and aggregate results
        
        Args:
            image_paths: List of file paths to damage images
            
        Returns:
            Comprehensive damage report and cost estimate
        """
        all_detections = []
        photo_results = []
        
        log_stream(f"[INFO] Processing {len(image_paths)} damage photos...")
        
        for idx, img_path in enumerate(image_paths, 1):
            log_stream(f"[INFO] Processing photo {idx}/{len(image_paths)}: {os.path.basename(img_path)}")
            
            detections = self.detect_damage(img_path)
            all_detections.extend(detections)
            
            photo_cost = self.estimate_costs(detections)
            photo_results.append({
                'photo_index': idx,
                'filename': os.path.basename(img_path),
                'detections': detections,
                'cost_estimate': photo_cost
            })
        
        # Aggregate across all photos
        combined_cost = self.estimate_costs(all_detections)
        
        return {
            'total_photos_processed': len(image_paths),
            'total_damages_detected': len(all_detections),
            'combined_cost_summary': {
                'estimated_range': combined_cost['EstimatedRepairCost'],
                'total_min_inr': combined_cost.get('TotalMinINR', 0),
                'total_max_inr': combined_cost.get('TotalMaxINR', 0),
                'total_estimated_cost_inr': (combined_cost.get('TotalMinINR', 0) + combined_cost.get('TotalMaxINR', 0)) // 2,
                'damaged_parts_count': len(combined_cost['DamagedParts'])
            },
            'damaged_parts': combined_cost['DamagedParts'],
            'damage_score': combined_cost['TotalDamageScore'],
            'confidence': combined_cost['Confidence'],
            'summary': combined_cost['Summary'],
            'per_photo_breakdown': photo_results
        }

# Global singleton instance
damage_estimator = DamageEstimator()
