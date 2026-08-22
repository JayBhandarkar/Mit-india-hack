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
            'minor': (1500, 5000),
            'moderate': (5000, 12000),
            'severe': (12000, 30000)
        },
        'tire flat': {
            'minor': (3000, 8000),
            'moderate': (8000, 15000),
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
            
            model_path = hf_hub_download(
                repo_id=self.REPO_ID,
                filename=self.MODEL_FILE
            )
            
            log_stream(f"✅ Model downloaded to: {model_path}")
            self.model = YOLO(model_path)
            log_stream(f"✅ YOLOv11 model loaded successfully")
            log_stream(f"📋 Detected classes: {self.model.names}")
            return True
            
        except Exception as e:
            log_stream(f"[NOTE] Error loading model: {str(e)}")
            return False
    
    def detect_damage(self, image_path: str) -> List[Dict[str, Any]]:
        """
        Run YOLOv11 inference on damage image.

        Returns a list of detections. Each detection includes:
          - damage_type, confidence, bounding_box   (always present)
          - mask_area_px, image_width, image_height  (when mask available — used by Vision stage)

        Note: confidence and mask internals are retained for the Vision prompt
        but are NOT exposed in the final damage_analysis JSON shown to users.
        """
        if self.model is None:
            if not self.load_model():
                return []
        
        try:
            log_stream(f"[INFO] Running YOLOv11 inference on: {os.path.basename(image_path)}")
            
            results = self.model.predict(
                source=image_path,
                imgsz=1024,
                conf=0.05,
                device=self.device,
                verbose=True
            )
            
            result = results[0]
            img_h, img_w = result.orig_shape  # (height, width)

            log_stream(f"✅ Detection complete - Found {len(result.boxes)} damage regions")
            if result.masks is not None:
                log_stream(f"[OK] Segmentation masks: {len(result.masks)}")
            
            detections = []
            
            for i, box in enumerate(result.boxes):
                class_id = int(box.cls[0])
                confidence = float(box.conf[0])
                x1, y1, x2, y2 = box.xyxy[0].tolist()
                damage_type = self.model.names[class_id]

                detection = {
                    'damage_id': i + 1,
                    'damage_type': damage_type,
                    'confidence': round(confidence, 4),
                    'bounding_box': {
                        'x1': round(x1, 2),
                        'y1': round(y1, 2),
                        'x2': round(x2, 2),
                        'y2': round(y2, 2)
                    },
                    'image_width': img_w,
                    'image_height': img_h,
                }

                # Extract segmentation mask area (pixel count) when available
                if result.masks is not None and i < len(result.masks):
                    try:
                        mask_tensor = result.masks.data[i]  # shape (H, W)
                        mask_area = int(mask_tensor.sum().item())
                        detection['mask_area_px'] = mask_area
                    except Exception:
                        pass

                detections.append(detection)

                log_stream(f"\n🔧 Damage {i + 1}:")
                log_stream(f"   Type: {damage_type}")
                log_stream(f"   Confidence: {round(confidence, 4)}")
                log_stream(f"   Bounding box: [{round(x1, 2)}, {round(y1, 2)}, {round(x2, 2)}, {round(y2, 2)}]")
            
            return detections
            
        except Exception as e:
            log_stream(f"[NOTE] Error during detection: {str(e)}")
            return []
    
    def estimate_severity(self, confidence: float) -> str:
        """Estimate damage severity based on detection confidence (used for cost estimation only)."""
        if confidence > 0.85:
            return 'severe'
        elif confidence > 0.70:
            return 'moderate'
        else:
            return 'minor'
    
    def estimate_repair_cost(self, damage_type: str, confidence: float) -> Dict[str, Any]:
        """Estimate repair cost range based on damage type and confidence."""
        severity = self.estimate_severity(confidence)
        
        if damage_type in self.DAMAGE_COSTS:
            min_cost, max_cost = self.DAMAGE_COSTS[damage_type][severity]
        else:
            min_cost, max_cost = 5000, 15000
        
        return {
            'severity': severity,
            'min_cost_inr': min_cost,
            'max_cost_inr': max_cost,
            'estimated_cost_inr': (min_cost + max_cost) // 2
        }
    
    def generate_damage_report(self, image_path: str, image_name: str) -> Dict[str, Any]:
        """
        Generate a damage assessment report for one accident image.

        Pipeline:
          1. YOLO11-Seg  — detect damage regions + segmentation masks.
                           Result may be empty (low confidence / clean image).
          2. OpenAI Vision — always called, even when YOLO finds nothing.
                             Receives the original image + YOLO context (or an
                             explicit no-detection note) and returns structured JSON.

        Returns the report dict. 'damage_analysis' is always present.
        """
        log_stream(f"\n{'='*80}")
        log_stream(f"[DAMAGE ASSESSMENT] Processing: {image_name}")
        log_stream(f"{'='*80}\n")

        # ── Stage 1: YOLO detection ──────────────────────────────────────────
        detections = self.detect_damage(image_path)

        if not detections:
            log_stream("⚠️ YOLO found no damage regions — forwarding to Vision for final check…")
        else:
            log_stream(f"✅ YOLO detected {len(detections)} region(s) — forwarding to Vision…")

        # ── Stage 2: OpenAI Vision (always called) ───────────────────────────
        from app.core.openai_vision_engine import openai_vision_engine
        damage_analysis = openai_vision_engine.analyze_damage_with_vision(
            image_path=image_path,
            yolo_detections=detections,          # may be empty list
        )

        vision_count = len(damage_analysis.get("damages", []))
        status = "success" if (detections or vision_count > 0) else "no_damage_detected"

        report = {
            "image_name": image_name,
            "status": status,
            "total_damages": len(detections),
            "detections": detections,
            "damage_analysis": damage_analysis,
        }

        log_stream(f"\n{'='*80}")
        log_stream(f"✅ DAMAGE DETECTION COMPLETE")
        log_stream(f"{'='*80}")
        log_stream(f"YOLO regions: {len(detections)} | Vision items: {vision_count}")
        log_stream(f"{'='*80}\n")

        return report

# Global singleton instance
damage_estimator = DamageEstimator()
