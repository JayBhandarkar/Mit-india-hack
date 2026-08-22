from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime

class OcrField(BaseModel):
    field_name: str
    value: str
    confidence: float
    status: str # 'MATCH' | 'MISMATCH' | 'WARNING'

class DocumentExtraction(BaseModel):
    document_type: str # 'RC_BOOK' | 'DRIVING_LICENCE' | 'CLAIM_FORM' | 'POLICY'
    file_name: str
    status: str # 'VERIFIED' | 'NEEDS REVIEW' | 'MISSING'
    extracted_fields: List[OcrField]

class DiscrepancyItem(BaseModel):
    id: str
    field_compared: str
    doc1_type: str
    doc1_value: str
    doc2_type: str
    doc2_value: str
    severity: str # 'CRITICAL' | 'WARNING' | 'INFO'
    explanation: str

class BoundingBox(BaseModel):
    x1: float
    y1: float
    x2: float
    y2: float

class DamagedPart(BaseModel):
    part_name: str
    severity: str # 'MINOR' | 'MODERATE' | 'SEVERE'
    cost_min: float
    cost_max: float
    confidence: float
    bounding_box: Optional[BoundingBox] = None

class RepairCostEstimate(BaseModel):
    total_min: float
    total_max: float
    currency: str = "INR"
    formatted_range: str
    damaged_parts: List[DamagedPart]
    image_url: Optional[str] = None
    image_name: Optional[str] = None


class DamageItem(BaseModel):
    """One damage region identified by the hybrid YOLO + OpenAI Vision pipeline."""
    damage_type: str                          # YOLO class: dent, crack, scratch, etc.
    vehicle_part: str                         # OpenAI Vision: front_bumper, left_headlight, etc.
    severity: str                             # minor | moderate | severe | unknown
    affected_area_percent: Optional[float] = None  # % of the identified part affected
    visible_condition: str                    # short factual description of visible damage

class DamageAnalysisResult(BaseModel):
    """Structured output from the hybrid YOLO11-Seg + OpenAI Vision stage."""
    damages: List[DamageItem] = Field(default_factory=list)

class FraudIndicator(BaseModel):
    code: str
    weight: Optional[int] = 0
    title: str
    description: str
    severity: str # 'HIGH' | 'MEDIUM' | 'LOW'

class FraudRiskScore(BaseModel):
    risk_level: str # 'LOW' | 'MEDIUM' | 'HIGH'
    reasons: List[str] = Field(default_factory=list)
    recommendation: str = "MANUAL INVESTIGATION" # 'NORMAL PROCESSING' | 'MANUAL REVIEW' | 'MANUAL INVESTIGATION'
    recommendation_reason: Optional[str] = None
    indicators: List[FraudIndicator] = Field(default_factory=list)
    summary_explanation: str
    score: Optional[int] = None

class ClaimItem(BaseModel):
    id: str
    claim_number: str
    claimant_name: str
    user_email: Optional[str] = None
    vehicle_no: str
    policy_no: str
    dl_no: str
    incident_date: str
    incident_location: str
    vehicle_model: str
    claim_description: Optional[str] = None
    status: str # 'SUBMITTED' | 'APPROVED' | 'MORE_INFO' | 'REVIEW' | 'REJECTED' | 'SETTLED'
    documents: List[DocumentExtraction]
    discrepancies: List[DiscrepancyItem]
    repair_estimate: Optional[RepairCostEstimate] = None
    damage_analysis: Optional[DamageAnalysisResult] = None
    fraud_risk: FraudRiskScore
    created_at: str

class ClaimDecisionRequest(BaseModel):
    action: str # 'APPROVE' | 'REQUEST_INFO' | 'REVIEW' | 'REJECT'
    notes: Optional[str] = None
    officer_name: Optional[str] = "Claims Officer"

class ChatRequest(BaseModel):
    claim_id: str
    message: str

class ChatResponse(BaseModel):
    claim_id: str
    reply: str
    confidence: float = 0.95
    timestamp: str
