export type DocumentStatus = 'VERIFIED' | 'NEEDS REVIEW' | 'MISSING';
export type DamageSeverity = 'MINOR' | 'MODERATE' | 'SEVERE';
export type ClaimRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type RecommendationType = 'NORMAL PROCESSING' | 'MANUAL REVIEW' | 'MANUAL INVESTIGATION';

export interface OcrField {
  field_name: string;
  value: string;
  confidence: number;
  status: 'MATCH' | 'MISMATCH' | 'WARNING';
}

export interface DocumentExtraction {
  document_type: 'RC_BOOK' | 'DRIVING_LICENCE' | 'CLAIM_FORM' | 'POLICY';
  file_name: string;
  status: DocumentStatus;
  extracted_fields: OcrField[];
}

export interface DiscrepancyItem {
  id: string;
  field_compared: string;
  doc1_type: string;
  doc1_value: string;
  doc2_type: string;
  doc2_value: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  explanation: string;
}

export interface BoundingBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface DamagedPart {
  part_name: string;
  severity: DamageSeverity;
  cost_min: number;
  cost_max: number;
  confidence: number;
  bounding_box?: BoundingBox;
}

export interface CostBreakdownItem {
  category: string;
  range_text: string;
}

export interface RepairCostEstimate {
  total_min: number;
  total_max: number;
  currency: string;
  formatted_range: string;
  damaged_parts: DamagedPart[];
  cost_breakdown?: CostBreakdownItem[];
  disclaimer?: string;
  image_url?: string;
  image_name?: string;
}

export interface FraudIndicator {
  code: string;
  title: string;
  description: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface FraudRiskScore {
  risk_level: ClaimRiskLevel;
  reasons: string[];
  recommendation: RecommendationType;
  recommendation_reason?: string;
  indicators: FraudIndicator[];
  summary_explanation: string;
  score?: number; // Optional reference
}

export interface ClaimItem {
  id: string;
  claim_number: string;
  claimant_name: string;
  user_email?: string;
  vehicle_no: string;
  policy_no: string;
  dl_no: string;
  incident_date: string;
  incident_location: string;
  vehicle_model: string;
  claim_description?: string;
  status: 'SUBMITTED' | 'APPROVED' | 'MORE_INFO' | 'REVIEW' | 'REJECTED' | 'SETTLED';
  documents: DocumentExtraction[];
  discrepancies: DiscrepancyItem[];
  repair_estimate: RepairCostEstimate;
  fraud_risk: FraudRiskScore;
  created_at: string;
  accident_image_url?: string;
}
